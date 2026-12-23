// The automatic playtester. It drives a headless game through the link, thousands of ticks per real second, and proves
// each finding by replaying the same input from the start: games are deterministic, so two replays that differ in one key
// differ only because of that key.
import { writeFileSync } from 'node:fs'
import { Refusal, rel, busy, gpuBusy } from './core.mjs'
import { start, Link, forget, readLog } from './link.mjs'
import { compile, fromFile, isFile, toFile, keyName, EV, chunks } from './script.mjs'
import { suspicious, load } from './png.mjs'

const EVERY = 6, SIZE = '320x180'
/// The random search for one goal ends after this many ms: every try of it starts the game again.
const SEARCH = 60000
const DEFAULT = { forward: 26, back: 22, left: 4, right: 7, jump: 44, enter: 40, use: 8 }
const secs = t => (t / 60).toFixed(1) + ' s', at = p => p ? `(${p.slice(0, 3).map(x => x.toFixed(1)).join(', ')})` : 'nowhere'
const flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2])
/// What the game says about itself, without timing: equal texts mean equal states.
export const signature = s => JSON.stringify([s.player, s.values, s.notes, s.goals, s.markers, s.cues, s.audio[1]])
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a))
function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6d2b79f5 >>> 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
async function pool(list, n, f) { const out = []; let i = 0; await Promise.all(Array.from({ length: Math.min(n, list.length) }, async () => { while (i < list.length) { const k = i++; out[k] = await f(list[k], k) } })); return out }

/// One process and the input it has received. `base` is a history to replay first.
class Run {
  static async open(w, base = { events: [], t: 0 }) {
    if (w.signal?.aborted) throw new Refusal('cancelled')
    const p = start(w.session, w.game, { exe: w.exe, size: SIZE, env: w.env, paused: true, idle: 120 }), r = new Run(), t0 = Date.now(); w.runs.add(p.r)
    Object.assign(r, { w, p, events: base.events.filter(e => e.t < base.t), t: base.t, held: new Set() })
    try {
      r.link = await Link.open(p.r, { dead: () => p.code !== undefined, say: t => { if (!w.told) { w.told = true; w.say(t) } } }); w.starts.push(Date.now() - t0)
      if (base.t) { r.state = await r.link.play(r.events, base.t, { draw: 'none' }); for (const e of r.events) if (e.kind === EV.down) r.held.add(e.code); else if (e.kind === EV.up) r.held.delete(e.code) } else r.state = await r.link.ask('state')
      return r
    } catch (e) { await r.close(); throw e }
  }
  get history() { return { events: [...this.events], t: this.t } }
  /// Holds exactly `keys` for n ticks.
  step(n, keys = [], extra = []) {
    const want = new Set(keys)
    return this.send(n, [...[...this.held].filter(k => !want.has(k)).map(k => ({ kind: EV.up, code: k })), ...[...want].filter(k => !this.held.has(k)).map(k => ({ kind: EV.down, code: k })), ...extra])
  }
  async send(n, events) {
    const list = events.map(e => ({ x: 0, y: 0, ...e, t: this.t })), from = this.t
    for (const e of list) if (e.kind === EV.down) this.held.add(e.code); else if (e.kind === EV.up) this.held.delete(e.code)
    this.events.push(...list); this.t += n; this.w.ticks += n
    try { this.state = await this.link.ask(`step ${n} none ${list.map(e => `${e.kind}:${e.code}:${e.x}:${e.y}`).join(' ')}`) } catch (e) {
      if (e.gone) { await Promise.race([this.p.exited, new Promise(r => setTimeout(r, 500))]); e.crash = { tick: from, code: this.p.code, log: readLog(this.p.r, 40) } } throw e
    }
    for (const [k, [count, tick, peak]] of Object.entries(this.state.cues)) { const c = this.w.cues[k] ??= { peak: 0 }; c.peak = Math.max(c.peak, peak); if (tick !== c.tick) Object.assign(c, { tick, count, history: this.history }) }
    return this.state
  }
  /// Plays recorded events in pieces of at most `piece` ticks; `each` may stop it by returning true.
  async follow(events, frames, piece, each) {
    for (let t = 0; t < frames;) { const now = events.filter(e => e.t === t), next = Math.min(frames, t + piece, ...events.filter(e => e.t > t).map(e => e.t)); await this.send(next - t, now); t = next; if (each(this.state)) return }
  }
  close() { this.link?.close(); this.w.runs.delete(this.p.r); forget(this.p.r) }
}

/// Signatures after `base`, every 6 ticks, while `press` (key, or a function of the tick) acts on top of the held keys.
async function watch(w, base, keysAt, ticks = 90) {
  const r = await Run.open(w, base), held = [...r.held], out = []
  try { for (let t = 0; t < ticks; t += EVERY) { await r.step(EVERY, [...held, ...keysAt(t)]); out.push(r.state) } return out } catch (e) { if (e.crash) e.history = r.history; throw e } finally { r.close() }
}
const same = (a, b) => a.length === b.length && a.every((s, i) => signature(s) === signature(b[i]))
const differs = (a, b) => { const out = new Set(); a.forEach((s, i) => { for (const part of ['values', 'notes', 'goals', 'markers', 'cues']) for (const k of Object.keys(s[part])) if (JSON.stringify(s[part][k]) !== JSON.stringify(b[i][part][k])) out.add(k); if (JSON.stringify(s.player) !== JSON.stringify(b[i].player)) out.add('player') }); return [...out] }

/// Learns what each control does from a standing start: { key, name, move: [right, back] per tick, turn, rise, alive }.
async function learn(w, base, controls) {
  const HOLD = 48, idle = await watch(w, base, () => []), list = await pool(controls, 4, async c => ({ ...c, seen: await watch(w, base, t => t < HOLD ? [c.key] : []) })), k = HOLD / EVERY - 1
  const yaw0 = idle[0].player?.[3] ?? 0, toLocal = (dx, dz, yaw) => [dx * Math.cos(yaw) - dz * Math.sin(yaw), dx * Math.sin(yaw) + dz * Math.cos(yaw)]
  const read = (seen, ref) => { const a = seen[k].player, b = ref[k].player; if (!a || !b || a.includes(null) || b.includes(null)) return { move: [0, 0], turn: 0, rise: 0 }; const [x, z] = toLocal(a[0] - b[0], a[2] - b[2], yaw0); return { move: [x / HOLD, z / HOLD], turn: wrap(a[3] - b[3]) / HOLD, rise: Math.max(...seen.map((s, i) => (s.player?.[1] ?? 0) - (ref[i].player?.[1] ?? 0))) } }
  for (const c of list) { Object.assign(c, read(c.seen, idle)); c.alive = !same(c.seen, idle) }
  const speed = c => Math.hypot(...c.move), movers = list.filter(c => speed(c) > 0.004), best = movers.toSorted((a, b) => speed(b) - speed(a))[0]
  // Steering wheels and sprint keys only show while something moves the player.
  if (best) await pool(list.filter(c => c !== best && speed(c) < 0.004), 4, async c => { const seen = await watch(w, base, t => t < HOLD ? [best.key, c.key] : [best.key]), ref = await watch(w, base, () => [best.key]); if (!same(seen, ref)) { c.alive = true; const r = read(seen, ref); if (Math.abs(r.turn) > 0.002) c.turn = r.turn; if (r.rise > c.rise) c.rise = r.rise } })
  // Do the keys follow the heading, or the world? Turn first, then look where the best key leads.
  let frame = 'heading'; const other = movers.find(c => c !== best && Math.abs(c.move[0] * best.move[0] + c.move[1] * best.move[1]) < 0.5 * speed(c) * speed(best))
  if (other) { const s = await watch(w, base, t => t < 48 ? [other.key] : [best.key], 96), a = s[7].player, b = s[15].player; if (a && b && Math.abs(wrap(a[3] - yaw0)) > 0.2) { const [x, z] = toLocal(b[0] - a[0], b[2] - a[2], a[3]), [u, v] = toLocal(b[0] - a[0], b[2] - a[2], yaw0), err = (p, q) => Math.hypot(p / 48 - best.move[0], q / 48 - best.move[1]); if (err(u, v) < err(x, z)) frame = 'world' } }
  return { idle, controls: list, frame, yaw0, movers, turners: list.filter(c => Math.abs(c.turn) > 0.002), jumps: list.filter(c => c.rise > 0.15 && speed(c) < 0.004), speed: best ? speed(best) : 0 }
}

/// Steers with a learned model over a map it draws by walking into things.
class Pilot {
  constructor(w, model, run) { this.w = w; this.m = model; this.run = run; this.deadly = new Set(); this.combos = [[], ...model.movers.map(c => [c]), ...model.turners.filter(c => !model.movers.includes(c)).map(c => [c]), ...pairs([...new Set([...model.movers, ...model.turners])])].map(l => ({ keys: l.map(c => c.key), move: clamp(l.reduce((s, c) => [s[0] + c.move[0], s[1] + c.move[1]], [0, 0]), model.speed), turn: l.reduce((s, c) => s + c.turn, 0) })) }
  /// The keys that bring the player nearest to a point a moment from now.
  choose(p, to) {
    let best, cost = Infinity
    for (const c of this.combos) {
      let x = p[0], z = p[2], yaw = this.m.frame === 'world' ? this.m.yaw0 : p[3]; const turn = this.m.frame === 'world' ? 0 : c.turn; let near = Infinity
      for (let i = 0; i < 6; i++) { x += (c.move[0] * Math.cos(yaw) + c.move[1] * Math.sin(yaw)) * 4; z += (c.move[1] * Math.cos(yaw) - c.move[0] * Math.sin(yaw)) * 4; yaw += turn * 4; near = Math.min(near, Math.hypot(to[0] - x, to[1] - z)) }
      const aim = this.m.turners.length ? Math.abs(wrap(Math.atan2(-(to[0] - x), -(to[1] - z)) - yaw)) * this.m.speed * 12 : 0, k = near + aim; if (k < cost - 1e-9) { cost = k; best = c }
    }
    return best.keys
  }
  /// Walks to `goal`'s marker and does what may be needed there. Resolves to { done } or { why }.
  async seek(goal, find, limit) {
    const { w, m } = this; let cell = Math.min(4, Math.max(0.5, m.speed * 15)), tries = 0
    while (tries < 3) { const r = await this.leg(goal, find, limit, cell); if (r.done || r.stop) return r; this.why = r.why; tries++; cell *= tries === 1 ? 0.6 : 1.4 }
    return { why: this.why }
  }
  async leg(goal, find, limit, cell) {
    const run = () => this.run, blocked = new Set(), key = (x, z) => `${Math.floor(x / cell)},${Math.floor(z / cell)}`, t0 = this.run.t; let trail = [], bumps = [], cleared = 0, near = Infinity, seenGoals = JSON.stringify(this.run.state.goals)
    const deadly = new Set([...this.deadly].map(s => key(...JSON.parse(s))))
    for (;;) {
      const s = run().state, p = s.player, target = find(s)
      if (s.goals[goal]) return { done: true }
      const bad = hazard(this.w, s); if (bad) { const again = await this.recover(bad, trail, cell); if (!again) return { stop: true, why: bad.text }; deadly.add(key(...again)); trail = []; bumps = []; continue }
      if (!target) return { why: 'its marker disappeared' }
      if (run().t - t0 > limit) return { why: `not there after ${secs(limit)} of trying` }
      if (JSON.stringify(s.goals) !== seenGoals) { seenGoals = JSON.stringify(s.goals); blocked.clear(); cleared = 0 }
      const d = flat(p, target); near = Math.min(near, d); if (d < this.w.closest.d) this.w.closest = { d, history: run().history, p }
      if (d < cell * 0.45 || d < cell * 1.6 && bumps.length && bumps.at(-1).t === run().t) { if (await this.act(goal)) return { done: true }; if (hazard(this.w, run().state)) continue; const still = flat(run().state.player, target) < cell * 2; if (still) return { why: `at the marker (${d.toFixed(1)} m away) nothing the player can press completes it` } }
      const path = route(p, target, cell, key, blocked, deadly, this.w.bounds)
      if (!path) { if (++cleared > 2) return { why: `every way there is blocked; closest ${near.toFixed(1)} m` }; blocked.clear(); continue }
      const free = to => { const n = Math.hypot(to[0] - p[0], to[1] - p[2]) || 1, u = (to[0] - p[0]) / n, v = (to[1] - p[2]) / n; for (let k = 0; k < n; k += cell * 0.4) for (const e of [-0.35, 0, 0.35]) { const c = key(p[0] + u * k - v * e * cell, p[2] + v * k + u * e * cell); if (blocked.has(c) || deadly.has(c)) return false } return true }
      const to = path.length < 3 ? [target[0], target[2]] : path.slice(2, 6).findLast(free) ?? path[1], keys = this.choose(p, to); trail.push({ t: run().t, p }); await run().step(EVERY, keys)
      const old = trail.at(-5); if (!old || old.t < (bumps.at(-1)?.t ?? -1)) continue
      const q = run().state.player; if (!q || q.includes(null) || flat(old.p, q) > this.m.speed * (run().t - old.t) * 0.3) continue
      // Something is in the way. Over it, or around it?
      const len = Math.hypot(to[0] - q[0], to[1] - q[2]) || 1, dir = [(to[0] - q[0]) / len, (to[1] - q[2]) / len]; let over = false
      for (const j of this.m.jumps) { await run().step(4, [...keys, j.key]); for (let i = 0; i < 6; i++) await run().step(EVERY, keys); const n = run().state.player; if (!n || n.includes(null)) break; if ((n[0] - q[0]) * dir[0] + (n[2] - q[2]) * dir[1] > cell * 0.7) { over = true; break } }
      if (!over && !hazard(this.w, run().state)) { let k = 0.5; const here = key(q[0], q[2]); while (key(q[0] + dir[0] * cell * k, q[2] + dir[1] * cell * k) === here && k < 2) k += 0.25; blocked.add(key(q[0] + dir[0] * cell * k, q[2] + dir[1] * cell * k)) }
      bumps.push({ t: run().t, p: run().state.player ?? q }); const last = bumps.slice(-5)
      if (last.length === 5 && last.every(b => flat(b.p, last[0].p) < cell * 0.25)) { const kind = await jammed(this.w, run().history, this.m); if (kind) { this.w.report(kind.kind, kind.text, kind.history, kind.hint); if (kind.kind === 'soft lock' || ++this.w.jams > 3) return { stop: true, why: kind.text }; const again = await this.back(kind.history.t - 60); this.deadly.add(JSON.stringify([last[0].p[0], last[0].p[2]])); deadly.add(key(last[0].p[0], last[0].p[2])); deadly.delete(key(again[0], again[2])); trail = [] } bumps = [] }
    }
  }
  /// Tries every control that is not for walking, then waits a little.
  async act(goal) {
    const others = this.m.controls.filter(c => !this.m.movers.includes(c)); for (const c of others) { await this.run.step(6, [c.key]); await this.run.step(12); if (this.run.state.goals[goal] || hazard(this.w, this.run.state)) return !!this.run.state.goals[goal] }
    for (let i = 0; i < 10; i++) { await this.run.step(12); if (this.run.state.goals[goal]) return true } return false
  }
  /// Reports a hazard, then takes the run back to before it and remembers the place.
  async recover(bad, trail, cell) {
    this.w.report(bad.kind, bad.text, this.run.history, bad.hint); if (bad.kind !== 'fell out of the world' || ++this.w.falls > 14) return null
    let i = trail.length - 1; while (i > 0 && trail[i - 1].p[1] >= trail[i].p[1] - 0.001 && trail[i - 1].p[1] > trail[i].p[1] + 0.02) i--
    const edge = trail[i] ?? { t: 0, p: this.w.start }, next = trail[Math.min(i + 1, trail.length - 1)]?.p ?? edge.p; await this.back(edge.t - 24); const spot = [next[0], next[2]]; this.deadly.add(JSON.stringify(spot)); return spot
  }
  async back(t) { t = Math.max(1, t); const h = { events: this.run.events, t }; this.run.close(); this.run = await Run.open(this.w, h); return this.run.state.player }
}
const pairs = l => l.flatMap((a, i) => l.slice(i + 1).map(b => [a, b])), clamp = (v, m) => { const n = Math.hypot(...v); return n > m && n ? [v[0] * m / n, v[1] * m / n] : v }

/// Shortest way over a grid where only known obstacles count. Returns points, starting with the player's place.
function route(p, target, cell, key, blocked, deadly, box) {
  const at = v => [Math.floor(v[0] / cell), Math.floor(v[2] / cell)], [sx, sz] = at(p), [gx, gz] = at(target), id = (x, z) => x + ',' + z, open = [[0, sx, sz]], cost = new Map([[id(sx, sz), 0]]), from = new Map(), reach = Math.hypot(gx - sx, gz - sz) + 40
  const bad = (x, z) => blocked.has(id(x, z)) || deadly.has(id(x, z)) || box && ((x + 0.5) * cell < box[0] || (x + 0.5) * cell > box[3] || (z + 0.5) * cell < box[2] || (z + 0.5) * cell > box[5]) || Math.hypot(x - sx, z - sz) > reach
  for (let n = 0; open.length && n < 20000; n++) {
    let b = 0; for (let i = 1; i < open.length; i++) if (open[i][0] < open[b][0]) b = i; const [, x, z] = open.splice(b, 1)[0]
    if (x === gx && z === gz) { const out = []; let c = id(x, z); while (c) { const [u, v] = c.split(',').map(Number); out.unshift([(u + 0.5) * cell, (v + 0.5) * cell]); c = from.get(c) } return out }
    for (let i = -1; i < 2; i++) for (let k = -1; k < 2; k++) { if (!i && !k) continue; const u = x + i, v = z + k; if ((u !== gx || v !== gz) && bad(u, v) || deadly.has(id(u, v)) || i && k && (bad(x + i, z) || bad(x, z + k))) continue; const c = cost.get(id(x, z)) + Math.hypot(i, k); if (c < (cost.get(id(u, v)) ?? Infinity) - 1e-9) { cost.set(id(u, v), c); from.set(id(u, v), id(x, z)); open.push([c + Math.hypot(u - gx, v - gz), u, v]) } }
  }
  return null
}

/// What no healthy game shows: broken numbers, or the player outside the world.
function hazard(w, s) {
  const nan = [['player', s.player], ...Object.entries(s.values), ...Object.entries(s.markers)].find(([, v]) => v === null || Array.isArray(v) && v.includes(null)); if (nan) return { kind: 'broken number', text: `"${nan[0]}" became NaN or infinite`, hint: 'look for a division by zero or a normalised zero vector just before this moment' }
  const p = s.player; if (!p) return null; const b = w.bounds
  if (b ? p[0] < b[0] || p[1] < b[1] || p[2] < b[2] || p[0] > b[3] || p[1] > b[4] || p[2] > b[5] : p[1] < w.floor) return { kind: 'fell out of the world', text: `the player left the world at ${at(p)}`, hint: 'close the hole, or bring the player back when it falls' }
  return null
}
/// Every control in turn, movers longest.
const mash = m => t => { const l = m.controls, k = Math.floor(t / 24) % l.length; return [l[k].key] }
/// The player does not move: does any input still matter? Two replays decide.
async function jammed(w, h, m) {
  const ticks = 24 * m.controls.length, free = { events: [...h.events, ...heldAt(h).map(k => ({ t: h.t - 1, kind: EV.up, code: k, x: 0, y: 0 }))], t: h.t }, [idle, busy] = await Promise.all([watch(w, free, () => [], ticks), watch(w, free, mash(m), ticks)])
  if (same(idle, busy)) {
    // Find the moment input stopped mattering.
    let lo = 0, hi = h.t; while (hi - lo > 3) { const mid = lo + hi >> 1, b = { events: h.events, t: mid }, c = { events: [...h.events.filter(e => e.t < mid), ...heldAt(b).map(k => ({ t: mid - 1, kind: EV.up, code: k, x: 0, y: 0 }))], t: mid }; const [i, j] = await Promise.all([watch(w, c, () => [], ticks), watch(w, c, mash(m), ticks)]); if (same(i, j)) hi = mid; else lo = mid }
    return { kind: 'soft lock', text: `from ${secs(hi)} no input changes anything`, history: { events: h.events, t: hi }, hint: `the last input before it was: ${lastInput(h, hi)}` }
  }
  const p = busy[0].player, far = Math.max(...busy.map(s => s.player ? flat(s.player, p) : 0)); if (far > m.speed * 10) return null
  // Since when has it been here?
  const r = await Run.open(w); let t = 0; try { await r.follow(h.events, h.t, EVERY, s => { if (flat(s.player, p) > 0.05) t = r.t }) } finally { r.close() }
  return { kind: 'stuck', text: `the player cannot leave ${at(p)}: no control moves it`, history: { events: h.events, t: Math.min(h.t, t + EVERY) }, hint: 'push the player out, or let it jump free' }
}
const heldAt = h => { const s = new Set(); for (const e of h.events) if (e.t < h.t) if (e.kind === EV.down) s.add(e.code); else if (e.kind === EV.up) s.delete(e.code); return [...s] }
const lastInput = (h, t) => { const e = h.events.filter(e => e.t < t && e.kind === EV.down).at(-1); return e ? `${keyName(e.code)} at ${secs(e.t)}` : 'none' }

/// Random keys from a state, looking for crashes, falls and locks.
async function monkey(w, base, m, seed, ticks, over) {
  const r = await Run.open(w, base), rand = rng(seed), keys = m.controls.map(c => c.key); let still = 0, last = ''
  try {
    while (r.t < base.t + ticks) {
      const n = 6 + Math.floor(rand() * 5) * 6, pick = keys.filter(() => rand() < 0.3), extra = w.look && rand() < 0.3 ? [{ kind: EV.delta, code: 0, x: Math.round((rand() - 0.5) * 400), y: 0 }] : []; await r.step(n, pick, extra)
      const bad = hazard(w, r.state); if (bad) { w.report(bad.kind, bad.text, r.history, bad.hint); return }
      const p = r.state.player, now = p ? p.map(x => x.toFixed(2)).join() : signature(r.state); still = now === last ? still + n : 0; last = now
      if (still > 240 && !over) { const k = await jammed(w, r.history, m); if (k) { w.report(k.kind, k.text, k.history, k.hint); return } still = 0 }
    }
  } catch (e) { if (!e.crash) throw e; crash(w, e, r.history) } finally { r.close() }
}
/// The language's own message comes first: graphics drivers also write harmless lines with "error" in them.
const crash = (w, e, h) => w.report('crash', `the game stopped${e.crash.code !== null && e.crash.code !== undefined ? ` with exit code ${e.crash.code}` : ''}: ${e.crash.log.split('\n').find(l => /^blood (trap|failure)/.test(l)) || e.crash.log.split('\n').find(l => /trap|fail|error/i.test(l)) || e.crash.log.split('\n').at(-1) || 'no message'}`, { events: h.events, t: e.crash.tick }, `the last input was: ${lastInput(h, h.t)}`)

/// Random short moves, always continuing from the one that came nearest.
async function climb(w, goal, distance, m, seed) {
  const rand = rng(seed); let best = w.closest.history ? { d: w.closest.d, h: w.closest.history } : null, dry = 0; if (!best) return null
  for (let round = 0, stop = Date.now() + SEARCH; round < 24 && dry < 6 && Date.now() < stop; round++) {
    const plans = Array.from({ length: 8 }, () => Array.from({ length: 4 }, () => [6 + 6 * Math.floor(rand() * 7), m.controls.filter(() => rand() < 0.28).map(c => c.key)]))
    const got = await pool(plans, 4, async plan => { const r = await Run.open(w, best.h); try { let d = Infinity, h = null; for (const [n, keys] of plan) { await r.step(n, keys); if (hazard(w, r.state)) break; const x = r.state.goals[goal] ? -1 : distance(r.state); if (x < d) { d = x; h = r.history } } return { d, h } } catch (e) { if (!e.crash) throw e; crash(w, e, r.history); return { d: Infinity } } finally { r.close() } })
    const top = got.toSorted((a, b) => a.d - b.d)[0]; if (top.d < best.d - 0.05) { best = top; dry = 0; if (top.d < 0) return { done: true, h: top.h } } else dry++
  }
  w.closest = { d: best.d, history: best.h }; return { h: best.h }
}

/// GPU errors of a replay that draws every sixth tick, for at most 25 seconds: [{ t, n }] and the log.
async function scan(w, h, ticks) {
  const r = await Run.open(w), errors = [], stop = Date.now() + 25000; let last = 0
  try { for (const [n, e] of chunks(h.events, ticks)) for (let left = n, ev = e; left > 0 && Date.now() < stop; left -= 6, ev = '') { const s = await r.link.ask(`step ${Math.min(left, 6)} last ${ev}`); if (s.gpuErrors > last) { errors.push({ t: s.tick, n: s.gpuErrors - last }); last = s.gpuErrors } } return { errors, log: readLog(r.p.r, 400) } } finally { r.close() }
}
/// The time of every frame of a replay that draws them all, or as many as fit in 15 seconds: [[tick, ms]].
async function film(w, h, ticks) {
  const r = await Run.open(w), stop = Date.now() + 15000
  try {
    await r.link.ask('profile start'); for (const [n, e] of chunks(h.events, ticks)) for (let left = n, ev = e; left > 0 && Date.now() < stop; left -= 12, ev = '') await r.link.ask(`step ${Math.min(left, 12)} all ${ev}`)
    return (await r.link.ask('profile stop')).frames.map(f => [f[0], f[2]])
  } finally { r.close() }
}

/// Which slow frames, [tick, ms], count against the game, and what to say about the others. While other programs use the GPU any frame may wait for them, however
/// often it is drawn; and one lone frame can be late every time when more programs want to run than there are cores.
export function judged(spikes, crowded, load) {
  const why = crowded || (spikes.length === 1 && load); if (!why || !spikes.length) return { spikes }
  const [k, ms] = spikes.toSorted((x, y) => y[1] - x[1])[0]
  return { spikes: [], note: `${spikes.length === 1 ? 'one slow frame' : `${spikes.length} slow frames`} (${ms.toFixed(0)} ms at ${secs(k)}) not judged, because ${why.split(':')[0]}: test again when it is calm` }
}

export async function playtest(ctx, g, o = {}) {
  const w = { session: ctx.session, signal: ctx.signal, game: g, exe: o.exe, env: o.env || {}, runs: new Set(), ticks: 0, cues: {}, findings: [], falls: 0, jams: 0, closest: { d: Infinity }, look: 0, starts: [], say: t => ctx.progress?.(t) }, t0 = Date.now(), limit = (o.seconds || 60) * 60, { say } = w; let crowded = o.crowded ?? gpuBusy()
  w.report = (kind, text, h, hint) => { const same = w.findings.find(f => f.kind === kind && (kind !== 'goal not reached' || f.text === text)); if (same) { same.more = (same.more || 0) + 1; return } w.findings.push({ kind, text, hint, history: { events: [...h.events].filter(e => e.t < h.t), t: h.t } }) }
  const strategies = new Set(o.strategy && o.strategy !== 'all' ? [o.strategy] : ['seek', 'climb', 'monkey']), facts = []
  try {
    say('starting'); const first = await Run.open(w), zero = (await first.step(1), await first.link.ask('state')); first.close()
    w.bounds = zero.bounds; w.look = zero.look; const names = Object.keys(zero.goals), declared = Object.keys(zero.controls).length > 0, controls = Object.entries(declared ? zero.controls : DEFAULT).map(([name, key]) => ({ name, key })); w.start = zero.player; w.floor = Math.min(zero.player?.[1] ?? 0, ...Object.values(zero.markers).map(m => m[1])) - 15
    // Same input, same game?
    let base = { events: [], t: 30 }; const [a, b] = await Promise.all([watch(w, base, mashAll(controls), 240), watch(w, base, mashAll(controls), 240)]), sure = same(a, b)
    if (!sure) w.report('not deterministic', `two runs with the same input differ in: ${differs(a, b).join(', ')}`, { events: [], t: 60 }, 'look for clocks, unseeded random numbers or work that depends on threads')
    say('learning the controls'); let model = await learn(w, base, controls)
    // A title screen: some key starts the game.
    if (!model.movers.length) for (const c of model.controls.filter(c => c.alive)) { const h = { events: [{ t: 30, kind: EV.down, code: c.key, x: 0, y: 0 }, { t: 36, kind: EV.up, code: c.key, x: 0, y: 0 }], t: 90 }, m = await learn(w, h, controls); if (m.movers.length) { base = h; m.controls.find(x => x.key === c.key).alive = true; model = m; break } }
    let run = await Run.open(w, base); const done = [], missed = []; w.far = () => `goals reached so far ${done.length}/${names.length}${done.length ? ': ' + done.map(([n, t]) => `${n} at ${secs(t)}`).join(', ') : ''}`; w.closest = { d: Infinity }
    if (o.script) { say('playing the script'); const s = isFile(o.script) ? fromFile(o.script) : compile(o.script, { look: w.look || undefined }); run.close(); run = await Run.open(w); try { await run.follow(s.events, s.frames, 30, x => { const bad = hazard(w, x); if (bad) w.report(bad.kind, bad.text, run.history, bad.hint); return bad }) } catch (e) { if (!e.crash) throw e; crash(w, e, run.history); run.close(); run = null } }
    const pilot = new Pilot(w, model, run)
    for (const goal of run ? names : []) {
      if (w.findings.some(f => f.kind === 'crash' || f.kind === 'soft lock')) { missed.push(goal); continue }
      if (pilot.run.state.goals[goal]) { done.push([goal, pilot.run.t]); continue }
      say(`goal "${goal}"`); w.closest = { d: Infinity }; const mark = s => s.markers[goal], measured = `${goal} distance` in pilot.run.state.values, distance = s => measured ? s.values[goal + ' distance'] : mark(s) && s.player ? flat(s.player, mark(s)) : Infinity, before = w.findings.length, from = pilot.run.t; let r = { why: 'it has no marker and no value named "' + goal + ' distance" to walk towards' }
      try {
        if (strategies.has('seek') && model.movers.length && mark(pilot.run.state)) r = await pilot.seek(goal, mark, limit); else if (measured) w.closest = { d: distance(pilot.run.state), history: { events: [...pilot.run.events], t: pilot.run.t } }
        if (!r.done && !r.stop && strategies.has('climb') && Number.isFinite(w.closest.d)) { say(`goal "${goal}": searching`); const c = await climb(w, goal, distance, model, 7); if (c?.h) { pilot.run.close(); pilot.run = await Run.open(w, c.h); if (c.done) r = { done: true }; else if (strategies.has('seek') && mark(pilot.run.state) && model.movers.length) { const again = await pilot.leg(goal, mark, limit / 2, Math.max(0.5, model.speed * 10)); if (again.done) r = again } } }
      } catch (e) { if (!e.crash) throw e; crash(w, e, pilot.run.history); missed.push(goal); continue }
      if (r.done) { done.push([goal, pilot.run.t]); continue }
      missed.push(goal); const c = w.closest.history || pilot.run.history
      if (w.findings.length === before) w.report('goal not reached', `"${goal}": ${r.why}${Number.isFinite(w.closest.d) ? `; closest ${w.closest.d.toFixed(1)} m${w.closest.p ? ` at ${at(w.closest.p)}` : ''}` : ''}, tried for ${secs(pilot.run.t - from)}`, c, 'open the way, or move the goal; look at the picture of the closest approach')
      else w.findings[before].text += `; goal "${goal}" was not reached`
    }
    const broken = w.findings.some(f => f.kind === 'crash'), final = w.findings.find(f => f.kind === 'crash')?.history ?? pilot.run?.history ?? base; if (!broken && pilot.run) { try { await pilot.run.step(60) } catch {} } pilot.run?.close()
    const best = { events: final.events.filter(e => e.t <= final.t), t: final.t }, won = names.length > 0 && missed.length === 0
    if (strategies.has('monkey')) { say('random input'); const rounds = [[base, 1], [base, 2], ...(won || broken ? [] : [[best, 3]])]; await pool(rounds, 3, ([h, seed]) => monkey(w, h, model, seed, (o.monkey ?? 20) * 60, won && h === best)) }
    // A control that did nothing at the start gets more chances along the way: beside things, in the air, while moving.
    const quiet = model.controls.filter(c => !c.alive), dead = []
    if (quiet.length && broken) facts.push(`not judged because of the crash: ${quiet.map(c => c.name).join(', ')}`)
    else if (quiet.length && sure) {
      say('dead controls'); const end = w.findings.find(f => f.kind === 'soft lock')?.history.t ?? best.t, some = Array.from({ length: 14 }, (_, i) => Math.round(base.t + (end - base.t) * (i + 0.5) / 14)).filter((t, i, l) => t > 0 && l.indexOf(t) === i)
      for (const c of quiet) { let works = false; const spots = [...new Set([...best.events.filter(e => e.kind === EV.down && e.code === c.key && e.t < end).map(e => e.t).slice(0, 12), ...some])]; for (let i = 0; i < spots.length && !works; i += 4) works = (await pool(spots.slice(i, i + 4), 4, async t => { try { const h = { events: best.events, t }, [x, y] = await Promise.all([watch(w, h, () => [], 60), watch(w, h, k => k < 18 ? [c.key] : [], 60)]); return !same(x, y) } catch (e) { if (e.crash) return true; throw e } })).some(Boolean); c.alive = works; if (!works) dead.push(c) }
      if (declared) for (const c of dead) w.report('dead control', `"${c.name}" (${keyName(c.key)}) changes nothing: tried standing, moving and at ${some.length} moments of the run`, { events: [{ t: 60, kind: EV.down, code: c.key, x: 0, y: 0 }], t: 90 }, 'connect the key, or remove agent.control for it')
      if (dead.length > 1 && declared) w.findings.find(f => f.kind === 'dead control').text = `${dead.map(c => `"${c.name}" (${keyName(c.key)})`).join(', ')} change nothing: tried standing, moving and at ${some.length} moments of the run`
    }
    if (!declared && model.controls.every(c => !c.alive)) w.report('dead control', 'no usual key changes anything (W A S D, Space, Enter, E)', { events: [], t: 60 }, 'name the keys with agent.control, and make agent.probe or agent.player show what they change')
    for (const [name, c] of Object.entries(w.cues)) if (c.peak < 0.001) w.report('silent sound', `the sound "${name}" was started ${c.count} time${c.count > 1 ? 's' : ''} but nothing was audible`, { events: c.history.events, t: Math.min(c.history.t, c.tick + 30) }, 'check volume, that the samples are loaded, and that agent.audio gets the final mix')
    // Draw the best run again and again: a slow frame counts only when it is slow every time.
    let frames = []
    if (!broken) {
      say('drawing the run'); const ticks = Math.min(Math.max(best.t, 300), 3600), gpu = await scan(w, best, best.t), one = await film(w, best, ticks), slow = new Map(crowded ? one : await film(w, best, ticks)), t = one.slice(30).map(f => f[1]).sort((x, y) => x - y), mid = t[t.length >> 1] || 0, line = Math.max(o.spike ?? 25, mid * 5); frames = t
      let spikes = one.filter(([k, ms]) => k > 30 && ms > line && slow.get(k) > line).map(([k, ms]) => [k, Math.min(ms, slow.get(k))])
      if (spikes.length && !crowded && o.crowded === undefined) { await new Promise(r => setTimeout(r, 1500)); crowded = gpuBusy() }   // others may have begun since; our own games are closed by now
      const judge = load => { const j = judged(spikes, crowded, load); if (j.note) facts.push(j.note); spikes = j.spikes }; judge('')
      // On a busy machine two hiccups can meet by chance; four do not.
      for (let i = 0; i < 2 && spikes.length; i++) { const again = new Map(await film(w, best, ticks)); spikes = spikes.filter(([k]) => again.get(k) > line).map(([k, ms]) => [k, Math.min(ms, again.get(k))]) }
      judge(o.load ?? busy())
      if (spikes.length) { const [k, ms] = spikes.toSorted((x, y) => y[1] - x[1])[0]; w.report('frame spike', `${spikes.length} slow frame${spikes.length > 1 ? 's' : ''}, every time the run was drawn; worst ${ms.toFixed(0)} ms at ${secs(k)}, usual ${mid.toFixed(1)} ms`, { events: best.events, t: k }, `profile it: bones profile ${g}`) }
      if (gpu.errors.length) w.report('GPU error', `${gpu.errors.reduce((s, e) => s + e.n, 0)} errors, first at ${secs(gpu.errors[0].t)}: ${/\[bones gpu\] (.*)/.exec(gpu.log)?.[1]?.slice(0, 200) || 'see the log'}`, { events: best.events, t: gpu.errors[0].t }, 'the message names the call; look for bad handles, sizes and layouts')
    }
    say('taking pictures'); const images = []
    await pool(w.findings, 3, async (f, i) => {
      const n = `${g}-${i + 1}-${f.kind.replace(/\W+/g, '-').toLowerCase()}`; f.script = ctx.session.path('playtest', n + '.txt'); writeFileSync(f.script, toFile(f.history.events, `${f.kind}: ${f.text}`))
      const p = start(w.session, g, { exe: w.exe, size: '960x540', env: w.env, paused: true, idle: 60 }); w.runs.add(p.r); try { const l = await Link.open(p.r, { dead: () => p.code !== undefined }), file = ctx.session.path('playtest', n + '.png'); await l.play(f.history.events, Math.max(1, f.history.t)); await l.ask('shot ' + file); l.close(); f.picture = file; const s = suspicious(load(file)); if (s) f.text += `; ${s}`; images[i] = file } catch (e) { if (!e.refusal) throw e } finally { w.runs.delete(p.r); forget(p.r) }
    })
    const replay = ctx.session.path('playtest', `${g}-best.txt`); writeFileSync(replay, toFile(best.events, `best run of ${g}, ${best.t} frames`))
    facts.push(`goals ${done.length}/${names.length}${done.length ? ': ' + done.map(([n, t]) => `${n} at ${secs(t)}`).join(', ') : ''}`, `controls ${model.controls.filter(c => c.alive).length}/${model.controls.length} work`, ...(frames.length ? [`frame ${frames[frames.length >> 1].toFixed(1)} ms median, ${frames.at(-1).toFixed(1)} ms worst at ${SIZE}${frames.length + 90 < Math.min(best.t, 3600) ? `, only the first ${secs(frames.length + 30)} drawn (busy machine)` : ''}`] : []), `${Math.round(w.ticks / 60)} s played in ${((Date.now() - t0) / 1000).toFixed(1)} s`)
    const wait = w.starts.toSorted((x, y) => x - y)[w.starts.length >> 1] / 1000; if (wait > 2) facts.push(`the game started ${w.starts.length} times and took ${wait.toFixed(1)} s each time: a setting that does less in init, given with --env, makes the test faster`)
    if (busy()) facts.push(busy())
    if (!names.length) facts.push('no goals declared: add agent.goal and agent.marker for a real test')
    const found = w.findings, env = Object.entries(w.env).map(([k, v]) => ` --env ${k}=${v}`).join('')
    const text = `${found.length ? `FAIL ${g}: ${found.length} finding${found.length > 1 ? 's' : ''}` : `PASS ${g}`}\n${facts.join('; ')}\n` + found.map((f, i) => `${i + 1}. ${f.kind.toUpperCase()} at ${secs(f.history.t)}: ${f.text}${f.more ? ` (${f.more} more)` : ''}\n   hint: ${f.hint}\n   replay: bones play ${g} --script ${rel(f.script)} --frame ${f.history.t}${env}${f.picture ? `\n   picture: ${rel(f.picture)}` : ''}`).join('\n') + (found.length ? '\n' : '') + `best run: ${rel(replay)}`
    return { ok: !found.length, text, images: images.filter(Boolean), findings: found, done, missed }
  } catch (e) {
    // Stopped by a time limit or by hand: what is known by now is worth having.
    if (e.refusal && w.signal?.aborted && w.far) throw new Refusal(`cancelled after ${Math.round((Date.now() - t0) / 1000)} s; ${w.far()}${w.findings.map(f => `\n${f.kind.toUpperCase()} at ${secs(f.history.t)}: ${f.text}`).join('')}`, 'give it more time; --seconds 20 tries each goal for less')
    throw e
  } finally { for (const r of w.runs) forget(r) }
}
const mashAll = l => t => [l[Math.floor(t / 18) % l.length].key]
