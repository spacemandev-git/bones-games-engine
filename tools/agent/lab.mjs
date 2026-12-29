// Running games for the playtester. Starting a game costs seconds, playing a minute of it milliseconds, so a few processes
// are used again and again: a game whose `main` calls agent.rewind keeps copies of itself and goes back to them; any
// other is started ahead of need and used once.
import { availableParallelism, freemem } from 'node:os'
import { Refusal } from './core.mjs'
import { start, Link, forget, readLog } from './link.mjs'
import { EV, LOOK, shown } from './script.mjs'

export const EVERY = 6, SIZE = '320x180', KEEP = 10
/// Gamepad input beside key codes: 1000 + button, 2000 + axis * 2 (towards -1) or + 1 (towards 1).
export const PAD = 1000, AXIS = 2000
export const press = k => k >= AXIS ? { kind: EV.axis, code: k - AXIS >> 1, x: k & 1 ? 1 : -1 } : k >= PAD ? { kind: EV.pad, code: k - PAD, x: 1 } : { kind: EV.down, code: k }
export const release = k => k >= AXIS ? { kind: EV.axis, code: k - AXIS >> 1, x: 0 } : k >= PAD ? { kind: EV.pad, code: k - PAD, x: 0 } : { kind: EV.up, code: k }
/// The same hands on a gamepad: WASD on the left stick, the mouse on the right one, every other key on the button the game bound to
/// it, and Enter on the one that says yes. `keys` and `buttons` are a state's `controls` and `pads`.
export const onPad = (keys, buttons) => new Map([[40, PAD], ...Object.entries(keys).filter(([n]) => buttons[n] !== undefined).map(([n, k]) => [k, PAD + buttons[n]]), [26, AXIS + 2], [22, AXIS + 3], [4, AXIS], [7, AXIS + 1]])
/// How far the right stick goes out to turn, in one step, as far as the mouse would. A stick is slower: a wide turn takes several steps.
const onStick = e => e.kind !== EV.delta || !e.x ? e : { kind: EV.axis, code: 2, x: +(Math.sign(e.x) * (0.15 + 0.8 * Math.min(1, Math.sqrt(Math.abs(e.x) * LOOK / (2.8 * EVERY / 60))))).toFixed(3) }
/// Follows what is held down through a list of events.
function hold(set, e) {
  if (e.kind === EV.down) set.add(e.code); else if (e.kind === EV.up) set.delete(e.code)
  else if (e.kind === EV.pad) e.x ? set.add(PAD + e.code) : set.delete(PAD + e.code)
  else if (e.kind === EV.axis) { set.delete(AXIS + e.code * 2); set.delete(AXIS + e.code * 2 + 1); if (e.x) set.add(AXIS + e.code * 2 + (e.x > 0 ? 1 : 0)) }
  return set
}
export const heldAt = h => h.events.reduce((s, e) => e.t < h.t ? hold(s, e) : s, new Set())
/// A history with everything let go at its last tick.
export const released = h => ({ events: [...h.events.filter(e => e.t < h.t), ...[...heldAt(h)].map(k => ({ x: 0, y: 0, ...release(k), t: h.t - 1 }))], t: h.t })
/// Stands for the input before tick `t`: equal texts, equal pasts.
const past = (events, t) => events.filter(e => e.t < t).map(e => `${e.t}:${e.kind}:${e.code}:${e.x}:${e.y}`).join(' ')

/// One process. `saves` are its copies: the tick, the input that led there, when last used.
class Host {
  /// Shaders are compiled when first used, or a process would take seconds to begin. That stops the picture in the middle of play, so one whose frames are `timed` compiles all at the start, as for a player.
  /// Only those are drawn. Who looks for the way sees nothing of the pictures: such a process begins without the graphics card, a second sooner, and leaves it to the others.
  /// A game loads in its first tick, a level for seconds. So every process plays that one as soon as it is there, all side by side, and nobody waits for one after the other; only one that is `bare` stands before it.
  constructor(w, timed = false, bare = false) { this.w = w; this.timed = timed; this.bare = bare; this.saves = []; this.used = 0; this.t = 0; this.p = start(w.session, w.game, { exe: w.exe, web: w.webDir, size: SIZE, env: w.env, paused: true, idle: 600, lazy: !timed, blind: w.blind || !timed }); this.born = Date.now(); w.runs.add(this.p.r); this.up = this.boot(); this.up.catch(() => {}) }
  async boot() {
    const { w } = this; this.link = await Link.open(this.p.r, { dead: () => this.p.code !== undefined, say: t => { if (!w.told) { w.told = true; w.say(t) } } }); w.starts.push(Date.now() - this.born); this.first = await this.link.ask('state')
    if (this.bare) return; if (!this.timed) return this.ready(); this.first = await this.link.ask('step 1 all'); this.t = 1
    if (this.w.brief && this.w.copies !== false) try { await this.link.ask('save 0'); this.saves = [{ t: 1, past: '', used: 0 }] } catch (e) { if (e.gone) throw e }
  }
  /// Plays the first tick, which most games spend on loading, and tries to keep a copy of it.
  async ready() {
    if (this.t) return
    this.first = await this.link.ask('step 1 none'); this.t = 1; if (this.w.copies === false) return
    try { await this.link.ask('save 0'); this.saves = [{ t: 1, past: '', used: 0 }]; this.w.copies = true } catch (e) { if (e.gone) throw e; this.w.copies = false; if (Date.now() - this.born < 1500) this.w.lab.size = Math.max(this.w.lab.size, 4) }
  }
  /// The latest copy on the way to `base`.
  best(base) { let b = -1; this.saves.forEach((s, i) => { if (s.t <= base.t && (b < 0 || s.t > this.saves[b].t) && s.past === past(base.events, s.t)) b = i }); return b }
  async save(h) {
    const text = past(h.events, h.t); if (this.saves.some(s => s.t === h.t && s.past === text)) return
    // A copy is a whole game, of a large land a hundred megabytes: where memory runs short the oldest makes room.
    const n = this.saves.length; let i = n; if (n >= KEEP || n > 1 && process.platform === 'linux' && freemem() < 3e9) { i = 1; for (let k = 2; k < n; k++) if (this.saves[k].used < this.saves[i].used) i = k }
    await this.link.ask('save ' + i); this.saves[i] = { t: h.t, past: text, used: ++this.used }
  }
  end() { this.link?.close(); this.w.runs.delete(this.p.r); this.w.lab.all.delete(this); this.w.leave ? this.w.leave(this.p.r) : forget(this.p.r) }
}

/// Lends out at most `size` processes at a time.
export class Lab {
  constructor(w, size) { this.w = w; this.size = size; this.all = new Set(); this.free = []; this.queue = []; this.closed = false }
  /// More than two only where memory is plentiful or games are light: a big one takes a few hundred megabytes.
  /// Every process loads the whole game, so there is one for every two cores at most, and two are enough where the way is known.
  static room(known) { return !known && process.platform === 'linux' && freemem() > 12e9 && availableParallelism() > 7 ? 4 : 2 }
  add(timed, bare) { if (this.w.signal?.aborted) throw new Refusal('cancelled'); const h = new Host(this.w, timed, bare); this.all.add(h); return h }
  /// As many as there may be, at once: the first trials want all of them, and each takes its time to begin. With `timed` also the one that is drawn in the end: it begins slowest, and stands paused until then.
  fill(timed) { while (this.all.size < this.size) this.free.push(this.add()); if (timed) this.drawn = this.add(true) }
  get full() { return [...this.all].filter(h => !h.timed).length >= this.size }
  /// A process for `base`; `fresh` asks for one that has simulated nothing yet, `timed` for a new one whose frame times count, which has played the first tick unless it is asked for `early`.
  async take(base, fresh, early, timed) {
    for (;;) {
      if (this.w.signal?.aborted) throw new Refusal('cancelled')
      if (timed && this.drawn && !early) { const h = this.drawn; this.drawn = null; if (h.p.code === undefined) return h; h.end() }
      for (const h of this.free.filter(h => h.p.code !== undefined)) { this.free.splice(this.free.indexOf(h), 1); h.end() }
      const none = h => h.t === 0 && h.bare, fits = h => fresh ? none(h) : early ? none(h) || h.best(base) >= 0 : h.t === 0 || h.saves.length || h.t === 1 && !h.used, list = this.free.filter(h => h.timed === !!timed && fits(h))
      const h = list.toSorted((a, b) => { const [i, k] = [a.best(base), b.best(base)]; return (b.saves[k]?.t ?? 0) - (a.saves[i]?.t ?? 0) })[0]
      if (h) { this.free.splice(this.free.indexOf(h), 1); return h }
      if (!this.full) return this.add(timed, fresh && !timed || early)
      // The one that is drawn takes nobody's place, and is wanted again where a slow frame is looked at twice.
      const idle = this.free.findLastIndex(h => !h.timed); if (idle >= 0) { this.free.splice(idle, 1)[0].end(); continue }
      await new Promise(ok => this.queue.push(ok))
    }
  }
  give(h) {
    if (h.p.code !== undefined || h.link?.closed || !h.saves.length) { h.end(); if (!this.closed && this.w.copies === false && !this.full) this.free.push(this.add()) } else this.free.push(h)
    this.queue.shift()?.()
  }
  /// Stops what is idle: only fresh processes are wanted from here on, one at a time, and what can go back to draw the run once more.
  finish() { this.closed = true; for (const h of this.free.splice(0)) if (h.timed) this.free.push(h); else h.end() }
}

/// A game being played, and the input it has received. `base` is a history to replay first.
export class Run {
  static async open(w, base = { events: [], t: 0 }, { fresh = false, timed = false } = {}) {
    // Input in the very first tick: only a new process, or one that has been there, will do.
    const early = base.events.some(e => e.t < 1), h = await w.lab.take(base, fresh, early, timed), r = new Run(); r.w = w; r.host = h
    try {
      await h.up; if (!fresh && !early && base.t > 0) await h.ready()
      const i = fresh ? -1 : h.best(base); let from = h.t; r.link = h.link; r.p = h.p; r.state = h.first
      if (i >= 0) { h.saves[i].used = ++h.used; from = h.saves[i].t; await h.link.ask('load ' + i); if (base.t === from) r.state = await h.link.ask('state') }
      h.used++; r.from = Math.max(from, base.t); h.t = Math.max(h.t, 1); r.events = base.events.filter(e => e.t < base.t); r.t = base.t; r.held = heldAt(base); r.met = new Set()
      if (base.t > from) { r.state = await h.link.play(r.events, base.t, { from, draw: 'none' }); w.ticks += base.t - from }
      if (early && !fresh && i < 0 && w.copies !== false) try { await h.link.ask('save 0'); h.saves = [{ t: base.t, past: past(base.events, base.t), used: 0 }]; w.copies = true } catch (e) { if (e.gone) throw e; w.copies = false }
      if (h.saves.length && base.t - from > 60) await r.keep()
      r.round = r.state.notes?.['last round']
      if (w.paths) { r.path = { lap: w.lap, t: r.t, at: [] }; w.paths.push(r.path); r.mark() }
      return r
    } catch (e) { r.close(); throw e }
  }
  get history() { return { events: [...this.events], t: this.t } }
  /// Notes where the player is, for `paths`.
  mark() { const p = this.state.player; if (this.path && p && !p.includes(null)) this.path.at.push([this.t, ...p.slice(0, 3)]) }
  /// Remembers this moment, so that coming back to it is cheap.
  async keep() { this.kept = this.t; if (this.host.saves.length) await this.host.save(this) }
  /// Asks the game for the way to a marker; it shows in `state.way` from the next step on. What stands there now leads elsewhere: a process that is used again was asked for another marker before.
  async guide(name) { if (this.guided !== name) { this.guided = name; await this.link.ask('way ' + name); delete this.state.way } }
  /// Holds exactly `keys` for n ticks; on a gamepad when the world has one, see `onPad`.
  step(n, keys = [], extra = []) {
    if (this.w.pad) { keys = keys.map(k => this.w.pad.get(k) ?? k); extra = extra.map(onStick) }
    const want = new Set(keys)
    return this.send(n, [...[...this.held].filter(k => !want.has(k)).map(release), ...[...want].filter(k => !this.held.has(k)).map(press), ...extra])
  }
  async send(n, events, draw = 'none') {
    const list = events.map(e => ({ code: 0, x: 0, y: 0, ...e, t: this.t })), from = this.t
    for (const e of list) hold(this.held, e)
    this.events.push(...list); this.t += n; this.w.ticks += n
    try { this.state = await this.link.ask(`step ${n} ${draw} ${list.map(e => `${e.kind}:${e.code}:${e.x}:${e.y}`).join(' ')}`) } catch (e) {
      if (e.gone) { await Promise.race([this.p.exited, new Promise(r => setTimeout(r, 500))]); e.crash = { tick: from, code: this.p.code, log: readLog(this.p.r, 40) } } throw e
    }
    // Games on kit say when a round has ended, and begin the next at once.
    const round = this.state.notes['last round']; if (round !== this.round) { this.round = round; if (round) this.w.ends?.push({ t: this.t, text: round.replace(/^\d+: /, '') }) }
    for (const [k, done] of Object.entries(this.state.goals)) if (done) this.met.add(k)
    for (const [k, [count, tick, peak]] of Object.entries(this.state.cues)) { const c = this.w.cues[k] ??= { peak: 0 }; c.peak = Math.max(c.peak, peak); if (tick !== c.tick) Object.assign(c, { tick, count, history: this.history }) }
    if (this.state.camera?.faults) this.w.filmed?.(this.state.camera.faults, this)
    this.mark()
    return this.state
  }
  /// Plays recorded events in pieces of at most `piece` ticks; `each` may stop it by returning true.
  async follow(events, frames, piece, each) {
    const lit = shown(events), cuts = [...events.map(e => e.t), ...lit.flat()]
    for (let t = 0; t < frames;) { const now = events.filter(e => e.t === t), next = Math.min(frames, t + piece, ...cuts.filter(c => c > t)); await this.send(next - t, now, lit.some(([a, b]) => t >= a && t < b) ? 'all' : 'none'); t = next; if (each(this.state)) return }
  }
  close() { if (this.shut) return; this.shut = true; this.w.lab.give(this.host) }
}
