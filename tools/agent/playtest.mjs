// The automatic playtester. It drives a headless game through the link, thousands of ticks per real second, and proves
// each finding by replaying the same input from the start: games are deterministic, so two replays that differ in one key
// differ only because of that key.
import { writeFileSync, rmSync, readFileSync, readdirSync, existsSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { Refusal, ROOT, rel, busy, gpuBusy, reads, asks, nearest } from './core.mjs'
import { start, unwanted, Link, forget, wholeLog, remedy, logged } from './link.mjs'
import { troubles } from './shaders.mjs'
import { mistakes, problems } from './told.mjs'
import { compile, fromFile, isFile, toFile, keyName, padName, EV, chunks, shown } from './script.mjs'
import { Lab, Run, EVERY, PAD, AXIS, SIZE, released, onPad } from './lab.mjs'
import { suspicious, load, save, sheet } from './png.mjs'
import { browse, pages } from './browser.mjs'
import { dull, dullText } from './dull.mjs'
import { lastWay, keepWay, goAgain } from './way.mjs'

/// The random search for one goal ends after this many ms.
const SEARCH = 60000
const DEFAULT = { forward: 26, back: 22, left: 4, right: 7, jump: 44, enter: 40, use: 8 }
const secs = t => (t / 60).toFixed(1) + ' s', at = p => p ? `(${p.slice(0, 3).map(x => x.toFixed(1)).join(', ')})` : 'nowhere'
const flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2])
/// What the game says about itself, without timing: equal texts mean equal states.
export const signature = s => JSON.stringify([s.player, s.values, s.notes, s.goals, s.markers, s.cues, s.audio[1], s.heading])
/// The same without what depends on when the game was asked, such as how loud a sound has been so far, or drawn,
/// such as the kit's note about its screens: for comparing a replay with the run it repeats.
export const proof = s => JSON.stringify([s.player, s.values, { ...s.notes, interface: 0 }, s.markers, Object.entries(s.cues).map(([k, v]) => [k, v[0], v[1]])])
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a))
/// What `agent` says of a camera that does not serve the player, see engine/agent/film.blood: kind, text, hint.
const far = x => x.toFixed(1) + ' m', CUT = 'if the game wants it so, let it say `agent.busy("scene")` for as long'
export const CAMERA = {
  jumps: (a, b) => ['camera jumps', `from ${far(a)} to ${far(b)} away from the player in one frame, with the view turned by less than 3 degrees`, `let the rig move it: change \`rig.desc\`, not the view, and give \`follow\` the walls; ${CUT}`],
  walled: a => ['camera behind a wall', `for 0.4 s something solid stands between the camera, ${far(a)} away, and the player`, `give \`follow\` the first wall of a ray, and the rig a radius above 0; ${CUT}`],
  gone: a => ['camera loses the player', `for ${a.toFixed(0)} s the player is not in the picture`, `follow the one whom \`agent.player\` names; ${CUT}`],
  hidden: a => ['camera loses the player', `for ${a.toFixed(0)} s something solid hides the player from the camera`, `a steeper pitch, a lower wall, or a rig with a radius above 0, which walls push in; ${CUT}`],
}
function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6d2b79f5 >>> 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
async function pool(list, n, f) { const out = []; let i = 0; await Promise.all(Array.from({ length: Math.min(n, list.length) }, async () => { while (i < list.length) { const k = i++; out[k] = await f(list[k], k) } })); return out }

/// States after `base`, every 6 ticks, while `keysAt` (a function of the tick) acts on top of the held keys. `first` are events of the first tick.
async function watch(w, base, keysAt, ticks = 90, first = []) {
  const r = await Run.open(w, base), held = [...r.held], out = []
  try { for (let t = 0; t < ticks; t += EVERY) { await r.step(EVERY, [...held, ...keysAt(t)], t ? [] : first); out.push(r.state) } return out } catch (e) { if (e.crash) e.history = r.history; throw e } finally { r.close() }
}
const same = (a, b) => a.length === b.length && a.every((s, i) => signature(s) === signature(b[i]))
const differs = (a, b) => { const out = new Set(); a.forEach((s, i) => { for (const part of ['values', 'notes', 'goals', 'markers', 'cues']) for (const k of Object.keys(s[part])) if (JSON.stringify(s[part][k]) !== JSON.stringify(b[i][part][k])) out.add(k); if (JSON.stringify(s.player) !== JSON.stringify(b[i].player)) out.add('player') }); return [...out] }

/// Learns what each control does from a standing start: { key, name, move: [right, back] per tick, turn, rise, alive }.
/// `yaw(state)` is the heading that "forward" follows: the camera's, the player's, or that of the world.
async function learn(w, base, controls) {
  const HOLD = 48, idle = await watch(w, base, () => []), list = await pool(controls, 4, async c => ({ ...c, seen: await watch(w, base, t => t < HOLD ? [c.key] : []) })), k = HOLD / EVERY - 1
  const face = s => s.player?.[3] ?? 0, view = s => s.heading ?? face(s), v0 = view(idle[0]), refs = [view, face, () => v0]; let yaw = view
  const toLocal = (dx, dz, a) => [dx * Math.cos(a) - dz * Math.sin(a), dx * Math.sin(a) + dz * Math.cos(a)]
  const read = (seen, ref) => { const a = seen[k].player, b = ref[k].player; if (!a || !b || a.includes(null) || b.includes(null)) return { move: [0, 0], turn: 0, rise: 0 }; const [x, z] = toLocal(a[0] - b[0], a[2] - b[2], v0); return { move: [x / HOLD, z / HOLD], turn: wrap(yaw(seen[k]) - yaw(ref[k])) / HOLD, rise: Math.max(...seen.map((s, i) => (s.player?.[1] ?? 0) - (ref[i].player?.[1] ?? 0))) } }
  for (const c of list) { Object.assign(c, read(c.seen, idle)); c.alive = !same(c.seen, idle); if (c.alive) c.proof = { base, with: [] } }
  // Put elsewhere at once, as by a key that brings a car back to the road, is not walking; on a board of squares all of them do that.
  const jumped = ({ seen }) => { const [p, a, q, b] = [seen[0], idle[0], seen[k], idle[k]].map(x => x.player); return p && a && q && b && flat(p, a) > 0.5 && flat(p, a) > flat(q, b) * 0.6 }
  const speed = c => Math.hypot(...c.move), moving = list.filter(c => speed(c) > 0.004); if (moving.length === 1 || !moving.every(jumped)) for (const c of moving.filter(jumped)) c.move = [0, 0]
  // Forward before backward, or a car would learn its wheel in reverse.
  const rank = c => speed(c) * (-c.move[1] > Math.abs(c.move[0]) ? 2 : 1), movers = moving.filter(c => speed(c) > 0), best = movers.toSorted((a, b) => rank(b) - rank(a))[0]
  if (!best) return { idle, controls: list, yaw, movers, turners: [], jumps: [], speed: 0, mouse: 0 }
  // Steering wheels and sprint keys only show while something moves the player.
  const along = await watch(w, base, () => [best.key]), runs = [along]
  await pool(list.filter(c => c !== best && speed(c) < 0.004), 4, async c => { const seen = await watch(w, base, t => t < HOLD ? [best.key, c.key] : [best.key]); if (same(seen, along)) return; if (!c.alive) { c.alive = true; c.proof = { base, with: [best.key] } } c.both = seen; runs.push(seen); const rise = read(seen, along).rise; if (rise > c.rise) c.rise = rise })
  // Which heading does the best key follow? Turn, by keys and by mouse, then see which one predicts where it leads.
  const other = movers.find(c => c !== best && Math.abs(c.move[0] * best.move[0] + c.move[1] * best.move[1]) < 0.5 * speed(c) * speed(best)); if (other) runs.push((await watch(w, base, t => t < 48 ? [other.key] : [best.key], 96)).slice(8))
  const px = 60, looked = w.look ? await watch(w, base, () => [best.key], 90, [{ kind: EV.delta, x: px }]) : null; if (looked) runs.push(looked)
  // The mean over the way travelled, 0 to 2: where a boat drifts before it answers its helm says little.
  const wrong = (ref, runs) => { let e = 0, far = 0; for (const r of runs) for (let i = 3; i + 1 < r.length; i++) { const a = r[i].player, b = r[i + 1].player; if (!a || !b || a.includes(null) || b.includes(null)) continue; const [x, z] = toLocal(b[0] - a[0], b[2] - a[2], ref(r[i])), n = Math.hypot(x, z); if (n > 0.01) { far += n; e += Math.hypot(x - n * best.move[0] / speed(best), z - n * best.move[1] / speed(best)) } } return e / (far || 1) }
  const follows = runs => { const errors = refs.map(ref => wrong(ref, runs)); return refs[errors.findIndex(e => e <= Math.min(...errors) + 0.02)] }; yaw = follows(runs)
  // Along the axes of the world, though a key turns it on the way: what floats or slides first goes on as before and follows its bow later. Look for longer.
  const swings = yaw === refs[2] && list.find(c => c.both && Math.abs(wrap(face(c.both[k]) - face(along[k]))) / HOLD > 0.002)
  if (swings) yaw = follows([(await watch(w, base, t => t < 60 ? [best.key] : [best.key, swings.key], 240)).slice(15)])
  for (const c of list) { c.turn = wrap(yaw(c.seen[k]) - yaw(idle[k])) / HOLD; if (c.both) { const t = wrap(yaw(c.both[k]) - yaw(along[k])) / HOLD; if (Math.abs(t) > 0.002) c.turn = t } }
  const mouse = looked && yaw !== refs[2] ? wrap(yaw(looked[0]) - yaw(along[0])) / px : 0
  // What still gathers speed after a second and turns by keys is a vehicle: it is driven, not walked.
  const pace = (a, b) => along[a].player && along[b].player ? flat(along[a].player, along[b].player) / (b - a) : 0, gathers = pace(along.length - 4, along.length - 1) > pace(0, 4) * 2, steers = c => c !== best && Math.abs(c.turn) > 0.002
  // Standing or hardly rolling, a wheel turns nothing: once more after two seconds under way.
  if (gathers && !list.some(steers)) {
    const from = 120, till = from + HOLD, way = await watch(w, base, () => [best.key], till)
    await pool(list.filter(c => c !== best && c.move[1] <= 0.004 + Math.abs(c.move[0])), 4, async c => { const seen = await watch(w, base, t => t < from ? [best.key] : [best.key, c.key], till), t = wrap(yaw(seen.at(-1)) - yaw(way.at(-1))) / HOLD; if (Math.abs(t) > 0.002) c.turn = t })
  }
  const turners = list.filter(c => Math.abs(c.turn) > 0.002), drives = gathers && turners.some(steers)
  // What goes on by itself without a key flies: no key to hold, but one for up, one for down and perhaps one that slows it and one that gives power.
  const last = idle.length - 1, drift = idle[0].player && idle[last].player ? flat(idle[0].player, idle[last].player) / (last * EVERY) : 0
  if (drift > 0.1) {
    const lift = c => (c.seen[k].player?.[1] ?? 0) - (idle[k].player?.[1] ?? 0), by = list.toSorted((a, b) => lift(b) - lift(a)), up = by[0], down = by.at(-1), wheel = list.filter(c => c !== up && c !== down && Math.abs(c.turn) > 0.0002), rest = list.filter(c => ![up, down, ...wheel].includes(c)).toSorted((a, b) => b.move[1] - a.move[1])
    if (wheel.length && lift(up) > 0.3 && lift(down) < -0.3) return { idle, controls: list, yaw, movers, drives: true, wings: { up, down, slow: rest.find(c => c.move[1] > 0.001), power: rest.findLast(c => c.move[1] < -0.001) }, turners: wheel, jumps: [], speed: drift, mouse: 0, best }
  }
  return { idle, controls: list, yaw, movers, drives, turners, jumps: list.filter(c => c.rise > 0.15 && speed(c) < 0.004), speed: speed(best), mouse: Math.abs(mouse) > 1e-4 ? mouse : 0, best }
}

/// What to say when rounds were lost on the way to a goal that was not reached.
export const lostText = ends => ends.length ? `; the round ended${ends.length > 1 ? ` ${ends.length} times, first` : ''} at ${secs(ends[0].t)} ("${ends[0].text}") and began again` : ''
/// What a player sees of a camera that hopped, from the states before and after that frame: { slight, text }. Slight is what hardly anybody sees: less than 7 degrees round the player and less than 0.35 m or an eighth nearer or farther.
export function hop(was, now, events = []) {
  if (![was?.camera?.at, was?.player, now?.camera?.at, now?.player].every(p => p && !p.includes(null))) return null
  const off = s => [0, 1, 2].map(i => s.camera.at[i] - s.player[i] - (i === 1 ? 0.9 : 0)), [a, b] = [off(was), off(now)], [m, n] = [Math.hypot(...a), Math.hypot(...b)], turn = Math.acos(Math.max(-1, Math.min(1, (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / (m * n || 1)))) * 180 / Math.PI, went = Math.hypot(...[0, 1, 2].map(i => now.player[i] - was.player[i]))
  const also = [...Object.keys(now.notes ?? {}).filter(k => k !== 'interface' && now.notes[k] !== was.notes?.[k]).map(k => `${k} became "${now.notes[k]}"`), ...Object.keys(now.goals ?? {}).filter(k => now.goals[k] && !was.goals?.[k]).map(k => `goal "${k}" was reached`), ...went > 0.5 ? [`the player was moved ${went.toFixed(1)} m`] : [], ...events.filter(e => e.kind === EV.down).map(e => `${keyName(e.code)} was pressed`), ...now.busy !== was.busy ? [`"${now.busy ?? was.busy}" ${now.busy ? 'began' : 'ended'}`] : []]
  // What the level saw between the camera's own place and the player in these frames.
  const met = n < m ? now.camera.met ?? was.camera.met : undefined
  return { slight: turn < 7 && Math.abs(m - n) < Math.max(0.35, m / 8), met, text: `${turn.toFixed(0)} degrees round them; in that frame ${also.length ? also.slice(0, 3).join(', ') : met ? 'nothing else changed' : `nothing else changed, so it looks like ${turn >= 15 ? 'another camera' : n < m ? 'a wall that came between them or a zoom' : 'a wall that no longer stood between them or a zoom'}`}` }
}
/// For a camera that jumped in because a thing of the scene came between it and the player: { text, hint }, where that thing stands in the scene and the one line that keeps
/// it out of the way. What is low the camera can look over. Round the rest it must begin on the player's side.
export function between(name, g, root = ROOT) {
  const at = f => relative(root, f).replaceAll(sep, '/'), dir = join(root, 'games', g), assets = join(dir, 'assets'), scenes = existsSync(assets) ? readdirSync(assets, { recursive: true }).filter(f => f.endsWith('.scene')).sort().map(f => join(assets, f)) : []
  let where = '', top = null, start = null
  for (const f of scenes) {
    const lines = readFileSync(f, 'utf8').split('\n'), block = i => { const out = []; for (let k = i + 1; k < lines.length && /^\s+\S/.test(lines[k]) && !/^\s*entity\b/.test(lines[k]); k++) out.push(lines[k]); return out }
    lines.forEach((l, i) => {
      const m = /^\s*entity\s+(\S+)(.*)$/.exec(l); if (!m) return
      if (m[1] === name && !where) { where = ` (${at(f)}:${i + 1})`; const y = Number(/\bat=[^,\s]+,([^,\s]+)/.exec(m[2])?.[1] ?? 0); for (const b of block(i)) { const size = /^\s*mesh\b.*\bsize=[^,\s]+,([^,\s]+)/.exec(b); if (size) top = Math.max(top ?? 0, y + Number(size[1])) } }
      if (!start && (m[1] === 'start' || block(i).some(b => /^\s*spawn\b(?!.*\bwho=(?!player))/.test(b)))) start = { line: l.trim().replace(/\s*\/\/.*$/, ''), at: `${at(f)}:${i + 1}` }
    })
  }
  const text = `"${name}"${where} came between the camera and the player`
  if (top !== null && top <= 2.6) {
    for (const f of existsSync(dir) ? readdirSync(dir).filter(f => f.endsWith('.blood')).sort() : []) {
      const lines = readFileSync(join(dir, f), 'utf8').split('\n'), i = lines.findIndex(l => /\bcamera:\s*"[^"]*"/.test(l)); if (i < 0) continue
      const old = /\bcamera:\s*"([^"]*)"/.exec(lines[i])[1], steep = /\bpitch\s+-?[\d.]+/.test(old) ? old.replace(/\bpitch\s+-?[\d.]+/, 'pitch -30') : old + ' pitch -30'
      return { text, hint: `it is ${top.toFixed(1)} m high: let the camera look over it, ${at(join(dir, f))}:${i + 1}: camera: "${steep}"` }
    }
    return { text, hint: `it is ${top.toFixed(1)} m high: let the camera look over it with a steeper pitch, "pitch -30" in the words of the rig` }
  }
  const turned = start && (/\byaw=/.test(start.line) ? start.line.replace(/\byaw=(-?[\d.]+)/, (_, y) => `yaw=${(Number(y) + 180) % 360}`) : start.line + ' yaw=180')
  return { text, hint: `if the camera begins behind it, ${turned ? `turn the start, ${start.at}: ${turned}, or ` : ''}keep 6 m between it and where the player starts` }
}
/// A game's own words for telling the tester something, read from its source, so that a line of a hint works when it is copied: who
/// speaks (`g.k.agent`), where such lines stand, the places it names already, and what stands in its scenes.
export function wording(g) {
  const dir = join(ROOT, 'games', g ?? ''), text = {}; try { if (g) for (const f of readdirSync(dir)) if (f.endsWith('.blood') && !/_tests?\.blood$|^package\.blood$/.test(f)) text[f] = readFileSync(join(dir, f), 'utf8') } catch {}
  const all = Object.values(text).join('\n'), count = new Map(); for (const m of all.matchAll(/\b((?:[a-z_]\w*\.)*agent)\.(?:goal|marker|probe|note|entity)\(/g)) count.set(m[1], (count.get(m[1]) ?? 0) + 1)
  // Where: beside the goals it has, else in the function that runs every tick. Who: as the game says it already, else the kit of that function.
  let where = null, tick = null
  for (const [f, t] of Object.entries(text)) for (const [i, l] of t.split('\n').entries()) { if (!where && /\.agent\.goal\(|\bagent\.goal\(/.test(l)) where = { file: `games/${g}/${f}`, line: i + 1 }; const m = /^(?:pub )?fn (\w+)\.(step|tick)\((?:mut )?(\w+): \1\b/.exec(l); if (m && (!tick || m[2] === 'step' && tick.fn.endsWith('.tick'))) tick = { file: `games/${g}/${f}`, line: i + 1, fn: `${m[1]}.${m[2]}`, self: m[3] } }
  const kit = /\b(\w+): kit\.Kit\b/.exec(all)?.[1], own = /\b(\w+): agent\.Agent\b/.exec(all)?.[1], level = /\b(\w+): kit\.Level\b/.exec(all)?.[1]
  const voice = [...count].sort((a, b) => b[1] - a[1])[0]?.[0] ?? (tick && kit ? `${tick.self}.${kit}.agent` : tick && own ? `${tick.self}.${own}` : 'agent'), self = voice.includes('.') ? voice.split('.')[0] : tick?.self
  // Places it names already: `g.k.agent.marker("gate", g.gate)`.
  const spots = new Map(); for (const m of all.matchAll(/\.(?:marker|entity)\(([^,()\n]+),\s*/g)) { let d = 0, e = m.index + m[0].length, i = e; for (; i < all.length; i++) { const c = all[i]; if ('([{'.includes(c)) d++; else if (')]}'.includes(c)) { if (!d) break; d-- } else if (c === ',' && !d || c === '\n') break } if (i > e) spots.set(m[1].trim().replace(/^"([^"$]*)"$/, '$1'), all.slice(e, i).trim()) }
  const things = []; try { for (const f of readdirSync(join(dir, 'assets'))) if (f.endsWith('.scene')) for (const m of readFileSync(join(dir, 'assets', f), 'utf8').matchAll(/^entity (\w+)/gm)) if (!/^(view|air|ground|trail|start|sun|sky|camera)$/.test(m[1]) && !things.includes(m[1])) things.push(m[1]) } catch {}
  return { voice, where: where ?? tick, tick, spots, things, level: level && self ? `${self}.${level}` : null, flat: !level && /\b(sprite|tiles)\.[A-Z]/.test(all) }
}
/// The line that says where a goal is, in the game's own words: a place it names already or a thing of its scene when the name is near, else what to fill in.
export function placeLine(goal, g, guess = true) {
  const w = wording(g), near = guess ? nearest(goal, [...w.spots.keys(), ...w.things])[0] : null, line = p => `${w.voice}.marker("${goal}", ${p})`
  if (near && w.spots.has(near)) return { line: line(w.spots.get(near)), note: ` (as the line for "${near}" has it)`, w }
  if (near && w.level) return { line: line(`${w.level}.find("${near}") ?? math.Vec3.ZERO`), note: ` ("${near}" stands in your scene)`, w }
  if (w.level && w.things.length) return { line: line(`${w.level}.find("NAME") ?? math.Vec3.ZERO`), note: ` (NAME: an entity of your scene, such as ${w.things.slice(0, 6).join(', ')})`, w }
  const any = [...w.spots][0]; if (any) return { line: line('PLACE'), note: ` (PLACE as the game has it for ${any[0]}: ${any[1]})`, w }
  if (g && w.flat) return { line: line('math.Vec3.new(X, 0.0, Y)'), note: ' (on a flat map its x and y go into x and z, in the numbers the player moves in)', w }
  if (g && w.tick) return { line: line('math.Vec3.new(X, Y, Z)'), note: ' (metres, as "player" in bones state)', w }
  return { line: line('PLACE'), note: '', w }
}
const beside = w => w.where ? `, in ${w.where.file}:${w.where.line}` : ''
/// How a maker gives the tester a hand, where it is at the marker (`here`) or did not come there.
/// For a goal that says nowhere where it is.
export const placing = (goal, g) => { const p = placeLine(goal, g); return `say where it is, every tick${beside(p.w)}: ${p.line}${p.note}, for things to gather the nearest one that is left (\`pickup\` blocks of a scene are walked to without a word, each a goal of its own); a goal that is no place tells how far it is: ${p.w.voice}.probe("${goal} distance", WHAT_IS_LEFT); or ` }
/// Why nobody even set out for a goal: who has a marker (`marked`) needs a player whose place is known, and a key that moves them.
export const unled = (goal, marked, s) => marked ? s.player ? 'it has a marker, but no key moves the player there' : 'it has a marker, but the game does not tell where the player is, so nobody can walk there' : `it has no marker and no value named "${goal} distance" to walk towards`
/// For a game that declares no goal at all: the lines to write, where, and how two steps follow each other.
export const declaring = g => { const p = placeLine('won', g, false), w = p.w; return `no goals declared, so nothing was played towards. Every tick${beside(w)}: ${w.voice}.goal("won", DONE) with your own test for DONE, and ${p.line}${p.note} for where to walk. First this, then that: a goal with a marker for each, declared in that order` }
export const helping = (g, goal, here, again, v = wording(g).voice) => again ? `${here ? '' : 'open the way or move the goal; or '}as above, with ${v}.note("${goal} by", …)` : `${here ? '' : 'open the way or move the goal: see the picture; or '}say in \`frame\` what completes it: ${v}.note("${goal} by", "hold use 3s") (any input of --play, controls by name); or lead it there yourself: bones playtest ${g} --play "hold W 2s, look left 90, hold E 3s"`
/// The way out: a world in which nobody loses, for tests only.
export const calm = (g, env = {}) => env.CALM !== undefined ? 'even with CALM the round is lost: look at what ends it' : reads(g, 'CALM') ? `let the tester play without losing: bones playtest ${g} --env CALM=1` : `if a player can lose here, give the tester a calm world: where the game decides that a round is lost, ask \`app.env("CALM") is .Some(_)\` first, then run bones playtest ${g} --env CALM=1`

/// The speed that lets a vehicle at `p` take every bend of the way ahead: 8 m/s2 sideways in it, 6 m/s2 of brakes before it.
export function bendSpeed(p, way) {
  let most = Infinity, far = flat(p, way[0] ?? p); const at = way.map((q, i) => i ? far += flat(way[i - 1], q) : far)
  for (let i = 0, j, k; i < way.length; i++) {
    j = at.findIndex(x => x >= at[i] + 8); k = at.findIndex(x => x >= at[i] + 16); if (j < 0 || k < 0) break
    const [a, b, c] = [way[i], way[j], way[k]], turn = Math.abs(wrap(Math.atan2(c[0] - b[0], c[2] - b[2]) - Math.atan2(b[0] - a[0], b[2] - a[2])))
    most = Math.min(most, Math.sqrt(8 * flat(a, c) / 2 / Math.max(turn, 0.01) + 12 * at[i]))
  }
  return most
}
/// True when a marker went along with the player: a point kept ahead of a vehicle, not a place to walk to.
export const keepsAhead = (p0, p1, m0, m1) => { const [x, z] = [p1[0] - p0[0], p1[2] - p0[2]], n = Math.hypot(x, z); return n > 2 && ((m1[0] - m0[0]) * x + (m1[2] - m0[2]) * z) / (n * n) > 0.6 }

/// Says whether there is time left to reach a marker. A marker that jumps on once the player is there is a checkpoint, and the next
/// one gets as much time again, up to ten times; so it does as long as the game says that less is `left`.
export const checkpoints = limit => {
  let t0, first, was, near = Infinity, least = Infinity
  return (run, mark, left = null) => {
    const { t } = run, p = run.state.player; t0 ??= t; first ??= t; if (!p || !mark) return t - t0 < limit
    if (was && flat(was, mark) > 8 && near < flat(was, mark) && t - first < limit * 10) t0 = t
    if (left !== null && left < least - 1 && t - first < limit * 10) { least = left; t0 = t }
    if (!was || flat(was, mark) > 8) near = Infinity; was = mark; near = Math.min(near, flat(p, mark)); return t - t0 < limit
  }
}

/// Steers with a learned model over a map it draws by walking into things.
export class Pilot {
  constructor(w, model, run) { this.w = w; this.m = model; this.run = run; this.deadly = new Set(); this.luck = rng(11); this.combos = [[], ...model.movers.map(c => [c]), ...model.turners.filter(c => !model.movers.includes(c)).map(c => [c]), ...pairs([...new Set([...model.movers, ...model.turners])])].map(l => ({ keys: l.map(c => c.key), move: clamp(l.reduce((s, c) => [s[0] + c.move[0], s[1] + c.move[1]], [0, 0]), model.speed), turn: l.reduce((s, c) => s + c.turn, 0) })) }
  /// The keys that bring the player nearest to a point a moment from now, when it faces `now`.
  choose(p, to, now) {
    let best, cost = Infinity
    for (const c of this.combos) {
      let x = p[0], z = p[2], yaw = now, near = Infinity; const turn = c.turn
      for (let i = 0; i < 6; i++) { x += (c.move[0] * Math.cos(yaw) + c.move[1] * Math.sin(yaw)) * 4; z += (c.move[1] * Math.cos(yaw) - c.move[0] * Math.sin(yaw)) * 4; yaw += turn * 4; near = Math.min(near, Math.hypot(to[0] - x, to[1] - z)) }
      const aim = this.m.turners.length ? Math.abs(wrap(Math.atan2(-(to[0] - x), -(to[1] - z)) - yaw)) * this.m.speed * 12 : 0, k = near + aim; if (k < cost - 1e-9) { cost = k; best = c }
    }
    return best.keys
  }
  /// One step towards a point. Games that look with the mouse are turned towards it first.
  async go(to, n = EVERY, extra = []) {
    const p = this.run.state.player; let yaw = this.m.yaw(this.run.state), look = []
    if (this.m.mouse && Math.hypot(to[0] - p[0], to[1] - p[2]) > 0.4) { const by = Math.max(-0.7, Math.min(0.7, wrap(Math.atan2(-(to[0] - p[0]), -(to[1] - p[2])) - yaw))); if (Math.abs(by) > 0.03) { look = [{ kind: EV.delta, x: Math.round(by / this.m.mouse) }]; yaw += by } }
    const keys = this.choose(p, to, yaw); await this.run.step(n, [...keys, ...extra], look); return keys
  }
  /// Walks to `goal`'s marker and does what may be needed there. Resolves to { done } or { why }.
  async seek(goal, find, limit) {
    const { m } = this; this.least = this.rest(goal); this.useful = null; this.tried = ''; this.vain = this.lost = 0; let cell = Math.min(4, Math.max(0.5, m.speed * 15)), tries = 0
    while (tries < (this.w.losses > 2 ? 3 : 1)) { let r = await this.leg(goal, find, limit, cell); if (r.ahead) { this.drives = await this.drive(goal, find, limit); r = this.drives; this.walks = !r.done } if (r.done || r.stop) return r; this.why = r.why; this.here = r.here; tries++; cell *= tries === 1 ? 0.6 : 1.4 }
    return { why: this.why, here: this.here }
  }
  /// Lets the autopilot of the game play on, with the hands off the keys.
  async ride(goal, find, limit) {
    const { w } = this, clock = checkpoints(limit), round = this.run.round
    while (clock(this.run, find(this.run.state))) {
      if (this.run.met.has(goal)) return { done: true }; if (this.run.round !== round) return { why: 'the round ended under the autopilot' }
      if (this.run.t - (this.run.kept ?? 0) > 240) await this.run.keep()
      const s = this.run.state, bad = hazard(w, s), to = find(s); if (bad) { w.report(bad.kind, bad.text, this.run.history, bad.hint, s); return { stop: true, why: bad.text } }
      if (to && s.player && flat(s.player, to) < w.closest.d) w.closest = { d: flat(s.player, to), history: this.run.history, p: s.player, state: s }
      await this.run.step(EVERY, [])
    }
    return this.run.met.has(goal) ? { done: true } : { why: `the autopilot was not there after ${secs(limit)}` }
  }
  /// Follows a marker that keeps ahead, as on a road: holds the key that goes, and steers.
  /// A marker that stands still is the goal itself: it goes slower the nearer it comes, but never below 4 m/s, for what
  /// floats does not answer its helm then; and one inside its turning circle it leaves behind for a while, longer each time, or it would go round it for ever.
  async drive(goal, find, limit) {
    const { w, m } = this, air = m.wings, go = air ? null : m.best, back = air ? air.slow : m.movers.find(c => c.move[0] * go.move[0] + c.move[1] * go.move[1] < 0), clock = checkpoints(limit), round = this.run.round; let last = this.run.state.player, since = this.run.t, moved = false, astern = 0, stuck = 0, missed = 0, swing = 4, helm = null, was = null, before = null, fixed = false, yaw = m.yaw(this.run.state), turning = since, away = 0, due = 0, lift = 0
    while (clock(this.run, find(this.run.state), this.rest(goal))) {
      await this.run.guide(goal); const s = this.run.state, p = s.player, to = find(s); if (this.run.met.has(goal)) return { done: true }
      // Lost, as at a rock or upside down: once more from some seconds earlier, a little later each time.
      if (this.run.round !== round) { if (++this.lost > w.losses) return { why: 'the round was lost on the way' }; await this.back(this.run.t - 480 * this.lost); await this.run.step(12 * this.lost); last = this.run.state.player; since = turning = this.run.t; was = before = null; astern = away = due = lift = 0; yaw = m.yaw(this.run.state); continue }
      if (this.run.t - (this.run.kept ?? 0) > 240) await this.run.keep()
      const bad = hazard(w, s); if (bad) { w.report(bad.kind, bad.text, this.run.history, bad.hint, s); return { stop: true, why: bad.text } }
      if (!p || !to) { if (await this.anew(find)) { was = before = null; continue } return { why: 'its marker disappeared' } }
      const d = flat(p, to); if (d < w.closest.d) w.closest = { d, history: this.run.history, p, state: s }
      if (flat(p, last) > 1) { last = p; since = this.run.t; moved = true } else if (this.run.t - since > 600) return { why: go ? `holding "${go.name}" moves the player no more` : 'it moves no more' }
      // It ran against something, as a boat ashore or a car at a wall: back from there with the wheel over, so that the nose swings towards the marker, longer each time.
      if (moved && go && back && m.turners.length && this.run.t - since > 120 && this.run.t >= astern) { const off = wrap(Math.atan2(p[0] - to[0], p[2] - to[2]) - m.yaw(s)); astern = this.run.t + 120 + 60 * Math.min(stuck++, 3); helm = m.turners.find(c => c !== go && Math.sign(c.turn) === -Math.sign(off)); away = due = 0; since = astern }
      if (this.run.t < astern) { before = p; was = null; yaw = m.yaw(s); await this.run.step(EVERY, [back, helm].filter(Boolean).map(c => c.key)); continue }
      const way = before ? flat(p, before) : 0, rise = before ? p[1] - before[1] : 0, far = was ? flat(p, was.p) : 0; before = p; if (far > 4) fixed = flat(to, was.to) < far * 0.3; if (!was || far > 4) was = { p, to }   // over some metres: a marker may go from one point of a road to the next
      // As a person taps the keys: the further off, the longer the press, less while it already swings that way; `due` keeps what no step was long enough for.
      const now = m.yaw(s), off = wrap(Math.atan2(p[0] - to[0], p[2] - to[2]) - now), t = this.run.t; due += t < away ? -due : Math.max(-1, Math.min(1, off * 2.5 - wrap(now - yaw) / EVERY * 90)); yaw = now
      // A marker that stands and no longer swings in towards the bow lies inside the turning circle.
      if (!fixed || Math.abs(off) < 0.6) { turning = t; swing = 4 } else if (Math.abs(off) < swing - 0.1) { turning = t; swing = Math.abs(off) } else if (t - turning > 180) { away = t + 180 + 60 * Math.min(missed++, 6); turning = away; swing = 4 }
      const side = Math.abs(due) > 0.5 ? m.turners.find(c => c !== go && Math.sign(c.turn) === Math.sign(due)) : null; due = side ? due - Math.sign(due) : Math.max(-1, Math.min(1, due))
      // Too fast for a marker that stands: it would overrun it. Too fast on a road: the bend towards the marker needs more than the 8 m/s2 that tyres hold.
      const v = way * 60 / EVERY, fast = t < away ? air ? 0 : v / Math.max(d * 0.4, 5) : fixed ? v / Math.max(d * (Math.abs(off) > 0.7 ? 0.2 : 0.3), 4) : Math.max(v * v * Math.sin(Math.min(Math.abs(off), 1.57)) / (d * 4), air || !s.way ? 0 : (v / bendSpeed(p, s.way)) ** 2)
      // In the air also up and down, by the slope to the marker and the one it flies.
      let tilt = null; if (air) { lift = Math.max(-1, Math.min(1, lift + Math.max(-1, Math.min(1, ((to[1] - p[1]) / Math.max(d, 1) - rise / Math.max(way, 0.1)) * 6)))); if (Math.abs(lift) > 0.5) { tilt = lift > 0 ? air.up : air.down; lift -= Math.sign(lift) } }
      // Full power for climbing, and when it has lost a tenth of its speed, or it would stall; less on the way down, or it would float on for ever.
      const sinks = air && p[1] - to[1] > d * 0.06, slow = air && v > d   // less than a second ahead
      const pace = fast < 1 && go ? go : fast > 1.3 && (!air || fixed) || sinks && v > m.speed * 60 || slow ? back : air && !sinks && !slow && fast < 1 && (tilt === air.up || v < m.speed * 54) ? air.power : null; await this.run.step(EVERY, [pace, side, tilt].filter(Boolean).map(c => c.key))
    }
    return this.run.met.has(goal) ? { done: true } : { why: `not there after ${secs(limit)} of driving` }
  }
  async leg(goal, find, limit, cell) {
    const first = this.run.state.player, mark = find(this.run.state); if (this.m.drives && !this.walks && mark) return { ahead: true }
    const run = () => this.run, blocked = new Set(),  key = (x, z) => `${Math.floor(x / cell)},${Math.floor(z / cell)}`, clock = checkpoints(limit); let trail = [], bumps = [], cleared = 0, off = 0, near = Infinity, seenGoals = JSON.stringify(this.run.state.goals), round = this.run.round
    const deadly = new Set([...this.deadly].map(s => key(...JSON.parse(s))))
    for (;;) {
      await run().guide(goal); const s = run().state, p = s.player, target = find(s)
      if (run().met.has(goal)) return { done: true }
      if (run().t - (run().kept ?? 0) > 240) await run().keep()
      // The round has ended, or more is left than before: the fight was lost. Once more from some seconds earlier, a little later each time.
      const left = this.rest(goal), ended = run().round !== round; if (ended && this.lost >= this.w.losses) return { why: 'the round was lost again and again' }
      if ((ended || left !== null && left > this.least) && ++this.lost <= this.w.losses) { await this.back(run().t - 180 * this.lost); await run().step(12 * this.lost); this.least = this.rest(goal); this.vain = 0; trail = []; bumps = []; continue }
      // Sent back to a start or a checkpoint: something here is deadly.
      const was = trail.at(-1); if (was && p && Math.hypot(p[0] - was.p[0], p[1] - was.p[1], p[2] - was.p[2]) > Math.max(3, this.m.speed * (run().t - was.t) * 5) && ++this.w.falls < 40) { if (await this.leap(trail, find)) { trail = []; bumps = []; continue } const again = await this.retreat(trail); deadly.add(key(...again)); trail = []; bumps = []; continue }
      const bad = hazard(this.w, s); if (bad) { if (bad.kind === 'fell out of the world' && await this.leap(trail, find)) { trail = []; bumps = []; continue } const again = await this.recover(bad, trail); if (!again) return { stop: true, why: bad.text }; deadly.add(key(...again)); trail = []; bumps = []; continue }
      if (!target) { if (await this.anew(find)) { trail = []; bumps = []; continue } return { why: 'its marker disappeared' } }
      if (!this.walks && first && mark && (this.drives || keepsAhead(first, p, mark, target))) return { ahead: true }
      if (!clock(run(), target)) return { why: `not there after ${secs(limit)} of trying` }
      if (JSON.stringify(s.goals) !== seenGoals) { seenGoals = JSON.stringify(s.goals); blocked.clear(); cleared = 0 }
      const d = flat(p, target); near = Math.min(near, d); if (d < this.w.closest.d) this.w.closest = { d, history: run().history, p, state: s }
      const under = s.way?.length > 1 && Math.abs(p[1] - target[1]) > 1.5   // a storey away: the way there is longer than it looks
      // A marker that has gone elsewhere meanwhile, as to the next of many beds to sow, is followed there.
      if (!under && (d < cell * 0.45 || d < cell * 1.6 && bumps.length && bumps.at(-1).t === run().t)) { if (await this.known(goal, target, trail, find)) return run().met.has(goal) ? { done: true } : this.leg(goal, find, limit, cell); if (await this.act(goal)) return { done: true }; if (hazard(this.w, run().state) || run().round !== round) continue; if (this.fight(goal)) continue; const next = find(run().state); if (next && flat(next, target) > cell * 0.5) { trail = []; bumps = []; continue } const still = flat(run().state.player, target) < cell * 2; if (still && await this.hands(goal, target, trail, limit, find)) { return run().met.has(goal) ? { done: true } : this.leg(goal, find, limit, cell) } if (still) return { here: true, why: `at the marker (${d.toFixed(1)} m away) nothing the player can press completes it${this.tried ? `. Tried: ${this.tried}` : ''}${p[1] - target[1] > 0.6 ? `; the marker lies ${(p[1] - target[1]).toFixed(1)} m below the feet: bones scene fix GAME lifts what is buried` : ''}` } }
      // The game's own way first, unless it has just led into something.
      const way = run().t >= off && s.way?.length > 1 ? s.way.slice(1).find((c, i, l) => i === l.length - 1 || Math.hypot(c[0] - p[0], c[2] - p[2]) > Math.max(0.5, this.m.speed * 5)) : null
      const path = way ? [] : route(p, target, cell, key, blocked, deadly, this.w.bounds)
      if (!path) { if (++cleared > 2) return { why: `every way there is blocked; closest ${near.toFixed(1)} m` }; blocked.clear(); continue }
      const free = to => { const n = Math.hypot(to[0] - p[0], to[1] - p[2]) || 1, u = (to[0] - p[0]) / n, v = (to[1] - p[2]) / n; for (let k = 0; k < n; k += cell * 0.4) for (const e of [-0.35, 0, 0.35]) { const c = key(p[0] + u * k - v * e * cell, p[2] + v * k + u * e * cell); if (blocked.has(c) || deadly.has(c)) return false } return true }
      const to = way ? [way[0], way[2]] : path.length < 3 ? [target[0], target[2]] : path.slice(2, 6).findLast(free) ?? path[1], from = { t: run().t, p }; await this.go(to); trail.push(from); if (trail.length > 400) trail.shift()
      const old = trail.at(-5); if (!old || old.t < (bumps.at(-1)?.t ?? -1)) continue
      const q = run().state.player; if (!q || q.includes(null) || flat(old.p, q) > this.m.speed * (run().t - old.t) * (way ? 0.1 : 0.3)) continue   // the game's own way may be slow: pushing something, or wading
      // Something is in the way. Over it, or around it?
      const len = Math.hypot(to[0] - q[0], to[1] - q[2]) || 1, dir = [(to[0] - q[0]) / len, (to[1] - q[2]) / len]; let over = false
      for (const j of this.m.jumps) { await this.go(to, 4, [j.key]); for (let i = 0; i < 6 && run().state.player; i++) await this.go(to); const n = run().state.player; if (!n || n.includes(null)) break; if ((n[0] - q[0]) * dir[0] + (n[2] - q[2]) * dir[1] > cell * 0.7) { over = true; break } }
      if (!over && !hazard(this.w, run().state)) { let k = 0.5; const here = key(q[0], q[2]); while (key(q[0] + dir[0] * cell * k, q[2] + dir[1] * cell * k) === here && k < 2) k += 0.25; blocked.add(key(q[0] + dir[0] * cell * k, q[2] + dir[1] * cell * k)) }
      if (!over) off = run().t + 150; bumps.push({ t: run().t, p: run().state.player ?? q }); const last = bumps.slice(-5)
      if (last.length === 5 && last.every(b => flat(b.p, last[0].p) < cell * 0.25)) { if (await this.talk(goal, true)) { bumps = []; blocked.clear(); off = 0; continue } const h = run().history; await run().keep(); run().close(); const kind = await jammed(this.w, h, this.m); this.run = await Run.open(this.w, h); if (kind) { this.w.report(kind.kind, kind.text, kind.history, kind.hint, kind.state); if (kind.kind === 'soft lock' || ++this.w.jams > 3) return { stop: true, why: kind.text }; const again = await this.back(kind.history.t - 60); this.deadly.add(JSON.stringify([last[0].p[0], last[0].p[2]])); deadly.add(key(last[0].p[0], last[0].p[2])); deadly.delete(key(again[0], again[2])); trail = [] } bumps = [] }
    }
  }
  /// A round that is over shows no markers: begins the next one, with the controls that are not for moving or with Enter, as menus take it.
  async anew(find) {
    for (const c of [{ key: 40 }, ...this.m.controls.filter(c => !this.m.movers.includes(c) && !this.m.turners.includes(c))]) for (let i = 0; i < 2; i++) { await this.run.step(30); await this.run.step(6, [c.key]); await this.run.step(12); if (find(this.run.state)) return true }
    return false
  }
  /// What the game says is left of a goal, when it says so.
  rest(goal) { return this.run.state.values[goal + ' distance'] ?? null }
  /// Some goals take many blows: go on as long as what is left of one falls now and then.
  fight(goal) { const now = this.rest(goal); if (now === null) return false; if (now < this.least) { this.least = now; this.vain = 0 } return ++this.vain < 12 }
  /// Tries every control that is not for walking, first the one that helped before, then waits a little. As long as the game says something new
  /// (its notes) it goes on, in another order each time, for one answer may lead where another does not: so it gets through conversations.
  async act(goal) {
    const others = this.m.controls.filter(c => !this.m.movers.includes(c)); if (this.useful) others.splice(0, others.length, this.useful, this.useful); else if (this.knack && others.includes(this.knack.c)) others.unshift(...others.splice(others.indexOf(this.knack.c), 1))
    for (const c of others) { const was = this.rest(goal); await this.run.step(6, [c.key]); await this.run.step(12); if (this.run.met.has(goal) && !this.knack) this.knack = { c, ticks: 6, say: `press "${c.name}"` }; if (this.run.met.has(goal) || hazard(this.w, this.run.state)) return this.run.met.has(goal); if (was !== null && this.rest(goal) < was) this.useful = c }
    if (this.useful) return false
    if (await this.talk(goal)) return this.run.met.has(goal)
    for (let i = 0; i < 10; i++) { await this.run.step(12); if (this.run.met.has(goal)) return true } return false
  }
  /// Turns to a point: the view with the mouse, the figure with the keys that turn it, or by a short walk that way.
  async face(to) {
    const { m } = this, off = yaw => { const p = this.run.state.player; return p ? wrap(Math.atan2(p[0] - to[0], p[2] - to[1]) - yaw) : 0 }, seen = () => off(m.yaw(this.run.state)), own = () => off(this.run.state.player?.[3] ?? 0), keys = m.turners.some(c => !m.movers.includes(c)), near = m.mouse || keys ? 0.15 : 0.42   // four keys lead eight ways, not every way
    if (m.mouse) for (let i = 0; i < 12 && Math.abs(seen()) > 0.05; i++) await this.run.step(3, [], [{ kind: EV.delta, x: Math.round(Math.max(-0.7, Math.min(0.7, seen())) / m.mouse) }])
    for (let i = 0, was = null; i < 8 && Math.abs(own()) > near && (i < 3 || Math.abs(was - own()) > 0.02); i++) {
      was = own(); const turn = m.turners.find(c => !m.movers.includes(c) && Math.sign(c.turn) === Math.sign(was))
      await this.run.step(turn ? Math.max(1, Math.min(EVERY, Math.round(Math.abs(was / turn.turn)))) : 3, turn ? [turn.key] : this.choose(this.run.state.player, to, m.yaw(this.run.state)))
    }
    await this.run.step(EVERY)
  }
  /// Walks to a point near by; true when it stands there.
  async stand(to) {
    const far = () => { const p = this.run.state.player; return p ? Math.hypot(p[0] - to[0], p[2] - to[1]) : Infinity }
    for (let i = 0, was = Infinity; i < 30 && far() > 0.2 && far() < was - 0.005 | i % 4; i++) { if (i % 4 === 0) was = far(); await this.go(to, far() < 0.6 ? 3 : EVERY) } return far() < 0.5
  }
  /// The ways to stand before a thing whose marker is `mark`: a step back on the way one came, turned to it; right at it, turned to four sides; a step away on its other sides; right at it, turned between those four.
  /// From the eyes also looking at its own height.
  stances(mark, trail) {
    const { m, w } = this, p = this.run.state.player, from = trail.findLast(q => flat(q.p, mark) > 1.3 && flat(q.p, mark) < 2.6)?.p, a = from ? Math.atan2(from[0] - mark[0], from[2] - mark[2]) : (p[3] ?? 0), d = 1.4, seen = this.run.state.camera?.at
    const off = turn => [mark[0] + Math.sin(a + turn) * d, mark[2] + Math.cos(a + turn) * d], half = Math.PI / 2, tilt = m.mouse && !w.pad && (!seen || Math.hypot(seen[0] - p[0], seen[2] - p[2]) < 0.6) ? Math.atan2((seen?.[1] ?? p[1] + 1.6) - mark[1], d) : 0   // through somebody's eyes there is no camera to tell of
    return [{ at: off(0), say: 'turned to it' }, ...Math.abs(tilt) > 0.2 ? [{ at: off(0), tilt, say: `turned to it, looking ${tilt > 0 ? 'down' : 'up'} at it` }] : [], ...[0, 1, 2, 3].map(k => ({ side: a + Math.PI + k * half, say: 'standing on it' })), ...[1, 2, 3].map(k => ({ at: off(k * half), say: 'turned to it' })), ...[0, 1, 2, 3].map(k => ({ side: a + Math.PI + (k + 0.5) * half, say: 'standing on it' }))]
  }
  /// Takes such a stance; false where one cannot stand so.
  async take(s, mark) {
    const nod = async a => { if (a) await this.run.step(EVERY, [], [{ kind: EV.delta, y: Math.round(a / this.w.look) }]) }; await nod(-(this.nod ?? 0)); this.nod = 0
    if (s.at && !await this.stand(s.at)) return false; if (!s.at) await this.stand([mark[0], mark[2]]); const p = this.run.state.player; if (!p) return false
    await this.face(s.at ? [mark[0], mark[2]] : [p[0] - Math.sin(s.side) * 9, p[2] - Math.cos(s.side) * 9]); this.nod = s.tilt ?? 0; await nod(this.nod); return true
  }
  /// Holds one key until the goal is met, its marker goes on to the next place or `ticks` are over, longer while the game says that less is left. The ticks it took, or 0.
  async hold(goal, c, ticks, find) {
    const t = this.run.t; let was = find(this.run.state); for (let least = this.rest(goal), end = t + ticks; this.run.t < end && this.run.t < t + 1800;) { await this.run.step(EVERY, [c.key]); const at = find(this.run.state); if (this.run.met.has(goal) || at && was && flat(at, was) > 1) return this.run.t - t; was = at; const now = this.rest(goal); if (now !== null && now < least) { least = now; end = this.run.t + ticks } }
    await this.run.step(12); return this.run.met.has(goal) ? this.run.t - t : 0
  }
  /// What the game itself says completes a goal, `agent.note("lever by", "hold use 3s")`, as events; the names of controls stand for their keys.
  by(goal) {
    const t = this.run.state.notes[goal + ' by']; if (!t) return null; const keys = new Map(this.m.controls.map(c => [c.name.toLowerCase(), keyName(c.key)])), key = k => k.split('+').map(x => keys.get(x.toLowerCase()) ?? x).join('+')
    try { return compile(keys.has(t.trim().toLowerCase()) ? `press ${key(t.trim())}` : t.replace(/\b(hold|press|down|up)\s+([^\s,;()]+)/gi, (_, v, k) => `${v} ${key(k)}`), { look: this.w.look || undefined }) } catch (e) { if (e.refusal) e.message = `the note "${goal} by" of the game: ${e.message}`; throw e }
  }
  async told(goal, { events, frames }) { await this.run.follow(events, frames, EVERY, () => this.run.met.has(goal)); await this.run.step(12); const ok = this.run.met.has(goal); if (ok) for (const c of this.m.controls) if (events.some(e => e.kind === EV.down && e.code === c.key)) c.alive = true; return ok }
  /// First what the game says, or else what a goal before this one needed. True when the goal is met or its marker went on.
  async known(goal, mark, trail, find) {
    const told = this.by(goal), k = this.knack; if (this.tried || !told && !(k?.ticks > 6)) return false; const list = this.stances(mark, trail)
    if (!told) return await this.take(list[k.stance] ?? list[0], mark) && !!await this.hold(goal, k.c, Math.max(240, k.ticks + 60), find)
    for (const s of list) if (await this.take(s, mark) && await this.told(goal, told)) return true
    this.tried = `what its note "${goal} by" says, "${this.run.state.notes[goal + ' by']}", turned to it and standing on it, from every side`; return false
  }
  /// Nothing helped that is only pressed: turns to the thing and holds each action, up to 4 s. What worked is remembered for the next goal; what did not is taken back.
  async hands(goal, mark, trail, limit, find) {
    if (this.tried || !this.run.state.player) return false; const { m, w } = this, acts = m.controls.filter(c => !m.movers.includes(c) && !m.turners.includes(c)).toSorted((a, b) => m.jumps.includes(a) - m.jumps.includes(b)); if (!acts.length) return false
    const HOLD = 240, start = this.run.history, ends = w.ends?.length, round = this.run.round, list = this.stances(mark, trail), did = new Map(), bad = new Set(); await this.run.keep()
    search: for (const [stance, s] of list.entries()) for (const c of acts) {
      if (this.run.t - start.t > Math.max(limit, 14400)) break search; if (bad.has(c)) continue; if (!await this.take(s, mark)) break; const p = this.run.state.player, ticks = await this.hold(goal, c, HOLD, find), q = this.run.state.player; did.set(s.say, (did.get(s.say) ?? new Set()).add(c.name))
      if (ticks) { this.knack = { c, ticks, stance, say: `hold "${c.name}" ${secs(ticks)}, ${s.say}` }; w.learned = this.knack.say; return true }
      // This key leads away from here, as to a menu or a new round.
      if (this.run.round !== round || hazard(w, this.run.state) || !q || flat(p, q) > 3) { bad.add(c); this.nod = 0; await this.restore(start) }
    }
    if (w.ends) w.ends.length = ends; this.nod = 0; await this.restore(start)
    this.tried = did.size ? `${acts.map(c => `${c.name} (${keyName(c.key)})`).join(', ')}, each tapped, and held ${HOLD / 60} s ${[...did.keys()].map(k => k === 'turned to it' ? 'turned to it, from up to four sides' : k === 'standing on it' ? 'standing on it, to eight sides' : k).join('; ')}` : ''
    return false
  }
  says() { return JSON.stringify({ ...this.run.state.notes, interface: 0 }) }
  /// Goes on with a conversation until the goal is met or nothing new is said for a while; `held` when it only stands in the way, until the player can walk again.
  /// True when something was said.
  async talk(goal, held, find) {
    const others = this.m.controls.filter(c => !this.m.movers.includes(c)), heard = new Set([this.says()]); let any = false
    for (let round = 0, dry = 0; dry < 8 && round < 60; round++, dry++) {
      const was = this.says(); let news = false
      for (const c of others.map(c => [this.luck(), c]).sort((a, b) => a[0] - b[0]).map(x => x[1])) {
        await this.run.step(6, [c.key]); await this.run.step(12); const now = this.says(); news ||= now !== was; if (!heard.has(now)) { heard.add(now); dry = 0 }
        if (this.run.met.has(goal) || find?.(this.run.state) || hazard(this.w, this.run.state)) return true
        if (held && now !== was) { const p = this.run.state.player; for (const m of this.m.movers.slice(0, 2)) { await this.run.step(12, [m.key]); const q = this.run.state.player; if (p && q && flat(p, q) > this.m.speed * 4) return true } }
      }
      if (!news) return any; any = true
    }
    return any
  }
  /// Reports a hazard, then takes the run back to before it and remembers the place.
  async recover(bad, trail) {
    this.w.report(bad.kind, bad.text, this.run.history, bad.hint, this.run.state); if (bad.kind !== 'fell out of the world' || ++this.w.falls > 14) return null
    return this.retreat(trail)
  }
  /// Where the player left the ground on its last walk.
  edge(trail) { let i = trail.length - 1; while (i > 0 && trail[i - 1].p[1] >= trail[i].p[1] - 0.001 && trail[i - 1].p[1] > trail[i].p[1] + 0.02) i--; return i }
  /// Goes back to before the edge and remembers it as deadly. Who falls there again and again stands still first, longer each time: it may be a ferry, a lift or a door that has to come.
  async retreat(trail) {
    const i = this.edge(trail), edge = trail[i] ?? { t: 0, p: this.w.start }, next = trail[Math.min(i + 1, trail.length - 1)]?.p ?? edge.p; await this.back(edge.t - 24); const spot = [next[0], next[2]]; this.deadly.add(JSON.stringify(spot))
    const falls = this.falls ??= [], again = falls.filter(q => Math.hypot(q[0] - spot[0], q[1] - spot[1]) < 2.5).length; falls.push(spot); if (again) await this.run.step(Math.min(again * 40, 600)); return spot
  }
  /// Goes back to before the edge and tries to jump over what lies behind it, taking off a little earlier each time.
  async leap(trail, find) {
    const i = this.edge(trail), edge = trail[i], j = this.m.jumps[0]; if (!edge || !j || trail.length < 3 || this.leaps?.has(at(edge.p))) return false
    const saved = this.run.history, a = trail[Math.max(0, i - 3)].p, n = Math.hypot(edge.p[0] - a[0], edge.p[2] - a[2]) || 1, dir = [(edge.p[0] - a[0]) / n, (edge.p[2] - a[2]) / n], to = [edge.p[0] + dir[0] * 20, edge.p[2] + dir[1] * 20], fine = () => { const p = this.run.state.player; return p && !p.includes(null) && !hazard(this.w, this.run.state) && p[1] > edge.p[1] - 2 && flat(p, edge.p) < 14 }
    const target = find(this.run.state)
    for (const early of [2, 8, 14, 20, 26]) {
      await this.back(edge.t - early); let good = true; await this.go(to, 4, [j.key])
      for (let k = 0; k < 14 && good; k++) { const p = this.run.state.player; await this.go(target && flat(p, target) < 3 ? [target[0], target[2]] : k < 7 ? to : [p[0] + dir[0] * 0.01, p[2] + dir[1] * 0.01]); good = fine() }
      const p = this.run.state.player; if (good && (p[0] - edge.p[0]) * dir[0] + (p[2] - edge.p[2]) * dir[1] > 0.5) { await this.run.keep(); return true }
    }
    ;(this.leaps ??= new Set()).add(at(edge.p)); this.run.close(); this.run = await Run.open(this.w, saved); return false
  }
  async restore(h) { this.run.close(); this.run = await Run.open(this.w, h) }
  async back(t) { t = Math.max(1, t); await this.restore({ events: this.run.events, t }); return this.run.state.player }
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
  const ticks = 24 * m.controls.length, free = released(h), [idle, busy] = await Promise.all([watch(w, free, () => [], ticks), watch(w, free, mash(m), ticks)])
  if (same(idle, busy)) {
    // Find the moment input stopped mattering.
    let lo = 0, hi = h.t; while (hi - lo > 3) { const mid = lo + hi >> 1, b = { events: h.events, t: mid }, c = released(b); const [i, j] = await Promise.all([watch(w, c, () => [], ticks), watch(w, c, mash(m), ticks)]); if (same(i, j)) hi = mid; else lo = mid }
    return { kind: 'soft lock', text: `from ${secs(hi)} no input changes anything`, history: { events: h.events, t: hi }, hint: `the last input before it was: ${lastInput(h, hi)}` }
  }
  const p = busy[0].player, far = Math.max(...busy.map(s => s.player ? flat(s.player, p) : 0)); if (far > m.speed * 10) return null
  // Since when has it been here?
  const r = await Run.open(w, { events: [], t: 0 }, { fresh: true }); let t = 0; try { await r.follow(h.events, h.t, EVERY, s => { if (flat(s.player, p) > 0.05) t = r.t }) } finally { r.close() }
  return { kind: 'stuck', text: `the player cannot leave ${at(p)}: no control moves it`, history: { events: h.events, t: Math.min(h.t, t + EVERY) }, hint: 'push the player out, or let it jump free' }
}
const lastInput = (h, t) => { const e = h.events.filter(e => e.t < t && e.kind === EV.down).at(-1); return e ? `${keyName(e.code)} at ${secs(e.t)}` : 'none' }

/// Random keys from a state, looking for crashes, falls and locks.
async function monkey(w, base, m, seed, ticks, over) {
  let r = await Run.open(w, base); const rand = rng(seed), keys = m.controls.map(c => c.key); let still = 0, last = ''
  try {
    while (r.t < base.t + ticks) {
      const n = 6 + Math.floor(rand() * 5) * 6, pick = keys.filter(() => rand() < 0.3), extra = w.look && rand() < 0.3 ? [{ kind: EV.delta, code: 0, x: Math.round((rand() - 0.5) * 400), y: 0 }] : []; await r.step(n, pick, extra)
      const bad = hazard(w, r.state); if (bad) { w.report(bad.kind, bad.text, r.history, bad.hint, r.state); return }
      const p = r.state.player, now = p ? p.map(x => x.toFixed(2)).join() : signature(r.state); still = now === last ? still + n : 0; last = now
      if (still > 240 && !over) { const h = r.history; await r.keep(); r.close(); const k = await jammed(w, h, m); if (k) { w.report(k.kind, k.text, k.history, k.hint); return } r = await Run.open(w, h); still = 0 }
    }
  } catch (e) { if (!e.crash) throw e; crash(w, e, r.history) } finally { r.close() }
}
/// The language's own message comes first: graphics drivers also write harmless lines with "error" in them.
const crash = (w, e, h) => w.report('crash', `the game stopped${e.crash.code !== null && e.crash.code !== undefined ? ` with exit code ${e.crash.code}` : ''}: ${e.crash.log.split('\n').find(l => /^blood (trap|failure)/.test(l)) || e.crash.log.split('\n').find(l => /trap|fail|error/i.test(l)) || e.crash.log.split('\n').at(-1) || 'no message'}`, { events: h.events, t: e.crash.tick }, `${remedy(e.crash.log) || 'read the line it names'}; the last input was: ${lastInput(h, h.t)}`)

/// Short moves, always continuing from the one that came nearest: random keys, or towards the goal with waits and jumps.
async function climb(w, goal, find, distance, m, seed) {
  const rand = rng(seed); let best = w.closest.history ? { d: w.closest.d, h: w.closest.history } : null, dry = 0; if (!best) return null
  const pick = (n, of) => n * (1 + Math.floor(rand() * of)), aimed = m.movers.length > 0
  for (let round = 0, stop = Date.now() + SEARCH; round < 24 && dry < 6 && Date.now() < stop; round++) {
    const plans = Array.from({ length: 8 }, (_, i) => Array.from({ length: 4 }, (_, k) => aimed && i % 2 ? { n: k || rand() < 0.4 ? pick(6, 5) : pick(12, 10), wait: !k && rand() < 0.5, jump: rand() < 0.5 } : { n: pick(6, 7), keys: m.controls.filter(() => rand() < 0.28).map(c => c.key) }))
    const got = await pool(plans, 4, async plan => {
      const r = await Run.open(w, best.h), pilot = new Pilot(w, m, r)
      try {
        let d = Infinity, h = null; for (const p of plan) {
          const to = p.keys || p.wait ? null : find(r.state); if (!to) await r.step(p.n, p.keys || []); else { if (p.jump && m.jumps.length) await pilot.go(to, 4, [m.jumps[0].key]); for (let t = 0; t < p.n; t += EVERY) await pilot.go(find(r.state) || to) }
          if (hazard(w, r.state)) break; const x = r.met.has(goal) ? -1 : distance(r.state); if (x < d) { d = x; h = r.history; if (d < best.d - 0.05) await r.keep() }
        } return { d, h }
      } catch (e) { if (!e.crash) throw e; crash(w, e, r.history); return { d: Infinity } } finally { r.close() }
    })
    const top = got.toSorted((a, b) => a.d - b.d)[0]; if (top.d < best.d - 0.05) { best = top; dry = 0; if (top.d < 0) return { done: true, h: top.h } } else dry++
  }
  w.closest = { d: best.d, history: best.h }; return { h: best.h }
}

/// Plays a run once more in a new process and draws it: every tick for `seconds`, then every sixth for as long again, then
/// about one a second to the end, so that a GPU error late in the run is seen on a slow machine too.
/// Returns the time of each tick [[tick, ms]], how many were drawn in a row, the GPU errors [{ t, n }], the log and the last state.
///
/// While somebody works at the game it draws what is looked at: how play begins, the moments around each goal, and one frame a second. The time of a tick without a picture counts, too: a slow step of the game shows there.
async function film(w, h, ticks, goals = [], seconds = 8) {
  const r = await Run.open(w, { events: h.events.filter(e => e.t < 1), t: w.brief ? 1 : 0 }, { fresh: !w.brief, timed: true }), errors = [], lit = shown(h.events), looks = w.brief ? [[0, 60], ...goals.map(t => [Math.max(0, t - EVERY), t + EVERY])] : [], within = (l, t) => l.some(([a, b]) => t >= a && t < b), pictures = []; let t0 = Date.now(), last = 0, row = 0, drawn = 0, state
  try {
    await r.link.ask('profile start')
    for (const [n, e] of chunks(h.events, ticks, r.from, [...lit, ...looks].flat())) for (let left = n, ev = e; left > 0; left -= EVERY, ev = '') {
      const age = (Date.now() - t0) / 1000, how = w.blind ? 'none' : w.brief ? within(looks, state?.tick ?? 1) ? 'all' : !state || state.tick - drawn >= 60 ? 'last' : 'none' : age < seconds ? 'all' : age < seconds * 2 || !state || state.tick - drawn >= 60 ? 'last' : 'none'
      const now = state?.tick ?? 0; state = await r.link.ask(`step ${Math.min(left, EVERY)} ${within(lit, now) ? 'all' : how} ${ev}`); if (how === 'all') pictures.push([now, state.tick]); r.link.heard.take(state.tick); if (how === 'all') row = state.tick; if (how !== 'none') drawn = state.tick; if (state.gpuErrors > last) { errors.push({ t: state.tick, n: state.gpuErrors - last }); last = state.gpuErrors }
      // The first picture waits for shaders: that is not play.
      if (state.tick <= EVERY) t0 = Date.now()
    }
    return { times: (await r.link.ask('profile stop')).frames.map(f => [f[0], f[2]]), row, drawn: t => within(pictures, t), errors, state, log: wholeLog(r.p.r), said: logged(r.link.heard.lines, r.p.r, w.keep) }
  } finally { r.close() }
}

/// Does each pad button do something where its key does? Then the left stick, if the player walks. A key that moves the player and has a button of its own, as one that puts them at the start, is no walking; the directional pad (11 to 14) is.
async function pads(w, m, buttons) {
  const bad = [], tries = m.controls.filter(c => c.alive && c.proof && buttons[c.name] !== undefined).map(c => ({ name: c.name, key: keyName(c.key), pad: PAD + buttons[c.name], label: padName(buttons[c.name]), ...c.proof }))
  const walk = m.best && [m.best, ...m.movers].find(c => !(buttons[c.name] < 11))
  if (tries.length && walk) tries.push({ name: 'walking', key: keyName(walk.key), pad: AXIS + (Math.abs(walk.move[0]) > Math.abs(walk.move[1]) ? walk.move[0] < 0 ? 0 : 1 : walk.move[1] < 0 ? 2 : 3), label: 'left stick', ...walk.proof })
  await pool(tries, 4, async c => { const { hold = 18 } = c, [x, y] = await Promise.all([watch(w, c.base, () => c.with, hold + 42), watch(w, c.base, t => t < hold ? [...c.with, c.pad] : c.with, hold + 42)]); if (same(x, y)) bad.push(c) })
  return { bad, count: tries.length }
}

/// Which slow frames, [tick, ms], count against the game, and what to say about the others. While other programs use the GPU any frame may wait for them, however
/// often it is drawn; and one lone frame can be late every time when more programs want to run than there are cores.
export function judged(spikes, crowded, load) {
  const why = crowded || (spikes.length === 1 && load); if (!why || !spikes.length) return { spikes }
  const [k, ms] = spikes.toSorted((x, y) => y[1] - x[1])[0]
  return { spikes: [], note: `${spikes.length === 1 ? 'one slow frame' : `${spikes.length} slow frames`} (${ms.toFixed(0)} ms at ${secs(k)}) not judged, because ${why.split(':')[0]}: test again when it is calm` }
}

/// The browser half of a playtest: every control that did something, on the keys and on the pad, and the best run.
async function inBrowser(w, best, model, buttons, report) {
  await w.web
  const alive = model.controls.filter(c => c.alive), of = (c, code) => ({ name: c.name, code, with: c.proof?.with })
  return browse({ ...w, report }, best, alive.map(c => of(c, c.key)), alive.filter(c => buttons[c.name] !== undefined).map(c => of(c, PAD + buttons[c.name])))
}

/// `o.web` may be the promise of a browser build: whatever needs no page is played until it is there.
/// With `o.again` the way that won last time is played first, and the search is left out as long as it still wins.
export async function playtest(ctx, g, o = {}) {
  const way = lastWay(ctx, g, o), w = { session: ctx.session, signal: ctx.signal, game: g, exe: o.exe, webDir: o.exe ? undefined : o.web, env: way?.env ?? o.env ?? {}, runs: new Set(), ticks: 0, cues: {}, findings: [], falls: 0, jams: 0, closest: { d: Infinity }, look: 0, copies: o.copies, blind: o.draw === false, brief: ctx.quick, web: o.web, starts: [] }, t0 = Date.now(), limit = (o.seconds || 60) * 60, laps = []
  if (o.paths) w.paths = []; const say = t => { w.lap = t; laps.push([t, Date.now() - t0]); ctx.progress?.(t) }; let crowded = o.crowded ?? gpuBusy(); w.say = say; w.lab = new Lab(w, o.jobs ?? Lab.room(w.brief && way))
  w.report = (kind, text, h, hint, state, web) => { const same = w.findings.find(f => f.kind === kind && (kind !== 'goal not reached' || f.text === text)); if (same) { same.more = (same.more || 0) + 1; return } w.findings.push({ kind, text, hint, web, proof: state && proof(state), history: { events: [...h.events].filter(e => e.t < h.t), t: h.t } }) }
  // The same moment is met again whenever a run goes back to before it. Of several jumps the widest is shown.
  const met = new Set(), wide = f => f.camera?.[0] === 'jumps' ? Math.abs(f.camera[2] - f.camera[3]) : 0
  w.filmed = (faults, run) => { for (const c of faults) { const [what, tick, a, b] = c, id = c.join(); if (met.has(id)) continue; met.add(id); const [kind, text, hint] = CAMERA[what](a, b), h = { events: run.events.filter(e => e.t <= tick), t: tick + 1 }, old = w.findings.find(f => f.kind === kind); w.report(kind, text, h, hint); if (!old) { w.findings.at(-1).camera = c; continue } if (what !== 'jumps') continue; const mine = { text, history: h, camera: c }, hops = old.hops ??= []; if (Math.abs(a - b) > wide(old)) { hops.push({ text: old.text, history: old.history, camera: old.camera }); Object.assign(old, mine) } else hops.push(mine); hops.sort((a, b) => wide(b) - wide(a)) } }
  // A cancelled playtest stops its games at once: the server may be about to end.
  w.wrong = new Map(); w.leave = r => { mistakes(wholeLog(r), w.wrong); forget(r) }
  const halt = () => { for (const r of w.runs) w.leave(r); w.runs.clear() }; w.signal?.addEventListener('abort', halt)
  // A round of a game with a calm world for the tester is lost twice at most, and each goal tried once, before it is played in there.
  const helped = () => w.env.CALM === undefined && reads(g, 'CALM'); w.losses = helped() ? 2 : 8
  const strategies = new Set(o.strategy && o.strategy !== 'all' ? [o.strategy] : ['seek', 'climb', 'monkey']), calmed = o.calmed ?? way?.calmed, facts = calmed ? [`played with CALM=1, because without it ${calmed}`] : []; if (o.lost) facts.push(o.lost)
  // The pages load while the way is looked for. Where all may be played once more with CALM=1 they wait until that is settled, for their settings are another then.
  // Not where the tester itself plays in pages: a browser each, and those would stand beside them all the time.
  let soon = () => { soon = () => {}; if (!w.exe) return; if (w.web) Promise.resolve(w.web).then(d => { w.web = d; if (!w.over && !w.signal?.aborted) pages(w) }).catch(() => {}); ctx.soon?.(w.env) }
  try {
    say('starting'); w.lab.fill(!w.blind); if (way ? w.web : !helped()) soon(); let base = { events: [], t: 30 }; const first = await Run.open(w, base), zero = await first.link.ask('state'); first.close()
    w.bounds = zero.bounds; w.look = zero.look; const names = Object.keys(zero.goals), declared = Object.keys(zero.controls).length > 0, controls = Object.entries(declared ? zero.controls : DEFAULT).map(([name, key]) => ({ name, key })); w.start = zero.player; w.floor = Math.min(zero.player?.[1] ?? 0, ...Object.values(zero.markers).map(m => m[1])) - 15
    let again; if (way) { say('the way of last time'); try { again = await goAgain(w, way, names, s => hazard(w, s)) } catch (e) { if (!e.crash) throw e; crash(w, e, e.history) } }
    if (again?.lost) return await playtest(ctx, g, { ...o, again: false, lost: `the way that won last time wins no more (${again.lost}), so another was looked for` })
    // Natively the picture's game waits until the way is played: begun beside the others on four full cores it only took longer.
    if (way) soon(); if (again) facts.push('the way that won last time still wins, so no other was looked for (--full does)')
    // Same input, same game? In two processes, then once more after going back in one of them.
    const mixed = () => watch(w, base, mashAll(controls), 240), [a, b] = await Promise.all([mixed(), mixed()]), sure = same(a, b)
    if (!sure) w.report('not deterministic', `two runs with the same input differ in: ${differs(a, b).join(', ')}`, { events: [], t: 60 }, 'look for clocks, unseeded random numbers or work that depends on threads')
    else if (w.copies) { const c = await mixed(); if (!same(a, c)) { facts.push(`going back with agent.rewind changed ${differs(a, c).join(', ')}, so every trial started the game anew`); w.copies = false; for (const h of w.lab.all) h.saves = []; w.lab.finish(); w.lab.closed = false } }
    say('learning the controls'); let model = await learn(w, base, controls)
    // Nothing moves yet, as in the countdown of a race: once more a little later.
    const waited = async () => { for (const t of [120, 240, 420]) { const h = { events: [], t }, m = await learn(w, h, controls); if (m.movers.length) { base = h; model = m; return } } }
    // A title screen: some key starts the game, or leads through what people say first when it is pressed again and again. A script knows its own way in.
    const pressed = async (times, t) => { for (const c of model.controls.filter(c => c.alive)) { const h = { events: Array.from({ length: times }, (_, i) => [EV.down, EV.up].map((kind, k) => ({ t: 30 + i * 30 + k * 6, kind, code: c.key, x: 0, y: 0 }))).flat(), t }, m = await learn(w, h, controls); if (m.movers.length) { base = h; Object.assign(m.controls.find(x => x.key === c.key), { alive: true, proof: c.proof }); model = m; return } } }
    if (!model.movers.length && !strategies.has('scripted')) await pressed(1, 90)
    if (!model.movers.length && !strategies.has('scripted')) await waited()
    if (!model.movers.length && !strategies.has('scripted')) await pressed(28, 930)
    let run = way && !again ? null : await Run.open(w, again?.history ?? base); const done = [], missed = []; w.far = () => `goals reached so far ${done.length}/${names.length}${done.length ? ': ' + done.map(([n, t]) => `${n} at ${secs(t)}`).join(', ') : ''}`; w.closest = { d: Infinity }
    if (o.script) { say('playing the script'); const s = isFile(o.script) ? fromFile(o.script) : compile(o.script, { look: w.look || undefined }); run.close(); run = await Run.open(w, { events: s.events.filter(e => e.t < 1), t: 1 }); try { await run.follow(s.events.filter(e => e.t >= 1).map(e => ({ ...e, t: e.t - 1 })), s.frames - 1, 30, x => { const bad = hazard(w, x); if (bad) w.report(bad.kind, bad.text, run.history, bad.hint, x); return bad }) } catch (e) { if (!e.crash) throw e; crash(w, e, run.history); run.close(); run = null } }
    if (o.pad) { if (!Object.keys(zero.pads ?? {}).length) throw new Refusal(`${g} says nothing of its gamepad buttons`, 'bind controls with k.bind, or tell them with agent.pad'); w.pad = onPad(zero.controls, zero.pads); facts.push('played on a gamepad') }
    const pilot = new Pilot(w, model, run)
    // A goal without a place is often the sum of others ("all coins" beside the coins that `kit.Level` tells of): it waits until those with a place are played.
    const order = run ? [...names] : [], late = new Set(), placed = (s, x) => s.markers[x] || `${x} distance` in s.values
    for (let n = 0; n < order.length; n++) {
      const goal = order[n]
      if (w.findings.some(f => f.kind === 'crash' || f.kind === 'soft lock')) { missed.push(goal); continue }
      if (again || pilot.run.state.goals[goal] || pilot.run.met.has(goal)) { done.push([goal, again?.at[goal] ?? pilot.run.t]); continue }
      say(`goal "${goal}"`); w.ends = []; w.closest = { d: Infinity }; let via = null; const twin = new Map(), other = s => { const k = Object.keys(s.markers).join('\n'); if (!twin.has(k)) twin.set(k, nearest(goal, Object.keys(s.markers).filter(x => !names.includes(x)))[0] ?? null); return twin.get(k) }, mark = s => s.markers[goal] ?? (other(s) ? (via = other(s), s.markers[via]) : undefined), measured = `${goal} distance` in pilot.run.state.values, distance = s => measured ? s.values[goal + ' distance'] : mark(s) && s.player ? Math.hypot(flat(s.player, mark(s)), Math.max(0, Math.abs(s.player[1] - mark(s)[1]) - 1)) : Infinity, before = w.findings.length, from = pilot.run.t; let r = { why: !strategies.has('seek') && (mark(pilot.run.state) || measured) ? 'nobody walked to it: with this strategy only the given input is played' : unled(goal, !!mark(pilot.run.state), pilot.run.state) }
      try {
        // Nowhere to go yet: people may want to say something first.
        if (strategies.has('seek') && model.movers.length && !measured && !mark(pilot.run.state) && !pilot.run.met.has(goal)) { await pilot.talk(goal, false, mark); if (pilot.run.met.has(goal)) r = { done: true } }
        if (!r.done && strategies.has('seek') && !mark(pilot.run.state) && pilot.by(goal) && await pilot.told(goal, pilot.by(goal))) r = { done: true }
        if (r.done) {} else if (strategies.has('seek') && pilot.run.state.values.autopilot > 0.5) r = await pilot.ride(goal, mark, limit); else if (strategies.has('seek') && model.movers.length && mark(pilot.run.state)) r = await pilot.seek(goal, mark, limit); else if (measured) w.closest = { d: distance(pilot.run.state), history: { events: [...pilot.run.events], t: pilot.run.t } }
        if (!r.done && !r.stop && !helped() && strategies.has('climb') && Number.isFinite(w.closest.d)) { say(`goal "${goal}": searching`); if (w.closest.state) w.closest.d = distance(w.closest.state); pilot.run.close(); const c = await climb(w, goal, mark, distance, model, 7); pilot.run = await Run.open(w, c?.h ?? pilot.run.history); if (c?.done) r = { done: true }; else if (c?.h && strategies.has('seek') && mark(pilot.run.state) && model.movers.length) { const again = await pilot.leg(goal, mark, limit / 2, Math.max(0.5, model.speed * 10)); if (again.done) r = again } }
      } catch (e) { if (!e.crash) throw e; crash(w, e, e.history ?? pilot.run.history); missed.push(goal); continue }
      if (r.done) { done.push([goal, pilot.run.t]); if (via) facts.push(`"${goal}" has no marker of its own name: the tester walked to "${via}"`); continue }
      if (!late.has(goal) && w.findings.length === before && !placed(pilot.run.state, goal) && !pilot.by(goal) && order.slice(n + 1).some(x => !pilot.run.state.goals[x] && placed(pilot.run.state, x))) { late.add(goal); order.push(goal); say(`goal "${goal}" has no place: after the others`); continue }
      // The game has a calm world for the tester: play all of it once more in there.
      if (!w.findings.length && helped()) { say('once more with CALM=1'); return await playtest(ctx, g, { ...o, env: { ...w.env, CALM: '1' }, asked: o.env ?? {}, calmed: `"${goal}" was not reached${lostText(w.ends)}` }) }
      missed.push(goal); const c = w.closest.history || pilot.run.history; if (r.here && pilot.tried) { if (w.tried === pilot.tried) r.why = r.why.replace(`Tried: ${w.tried}`, 'Tried the same as before'); else w.tried = pilot.tried }
      if (w.findings.length === before) { w.report('goal not reached', `"${goal}": ${r.why}${Number.isFinite(w.closest.d) ? `; closest ${w.closest.d.toFixed(1)} m${w.closest.p ? ` at ${at(w.closest.p)}` : ''}` : ''}, tried for ${secs(pilot.run.t - from)}${lostText(w.ends)}`, c, w.ends.length ? calm(g, o.env) : (r.why.startsWith('it has no marker') ? placing(goal, g) : r.why.includes('where the player is') ? `say where the player is, every tick: ${wording(g).voice}.player(FEET, YAW); or ` : '') + helping(g, goal, r.here, w.helped)); w.helped ||= !w.ends.length }
      else w.findings[before].text += `; goal "${goal}" was not reached`
    }
    const broken = w.findings.some(f => f.kind === 'crash'), final = w.findings.find(f => f.kind === 'crash')?.history ?? pilot.run?.history ?? base, ended = !broken && pilot.run && proof(pilot.run.state); if (!broken && pilot.run) { try { await pilot.run.keep(); await pilot.run.step(60) } catch {} } pilot.run?.close()
    const unseen = pilot.run?.state?.notes?.unseen; if (unseen) w.report('out of sight', `the camera never shows ${unseen}`, base, 'move it out from behind that, turn it to the camera, or take a steeper pitch')
    const best = { events: final.events.filter(e => e.t <= final.t), t: final.t }, won = names.length > 0 && missed.length === 0
    // While somebody works at the game its best run is drawn, watched and disturbed by random input all at once.
    const drawing = () => { const p = film(w, best, best.t, done.map(d => d[1])); p.catch(() => {}); return p }, log = ctx.session.path('playtest', `${g}-best.log`), dulled = won && sure && !w.findings.length && !o.script && !zero.shared; let early, watched
    if (w.brief) { w.keep = log; if (!broken) early = drawing(); if (dulled) { watched = dull(w, { base, model, best, won: best.t - base.t }); watched.catch(() => {}) } }
    soon(); if (strategies.has('monkey')) { say('random input'); const rounds = [[base, 1], [base, 2], ...(won || broken ? [] : [[best, 3]])]; await pool(rounds, 3, ([h, seed]) => monkey(w, h, model, seed, (o.monkey ?? 20) * 60, won && h === best)) }
    // What makes a game dull is told beside the answer, once it can be won.
    let plays = []; if (dulled && !w.findings.length) { say('how it plays'); try { plays = await (watched ?? dull(w, { base, model, best, won: best.t - base.t })) } catch (e) { if (!e.crash) throw e } }
    // A control that did nothing at the start gets more chances along the way: beside things, in the air, while moving.
    const quiet = model.controls.filter(c => !c.alive), dead = []
    if (quiet.length && broken) facts.push(`not judged because of the crash: ${quiet.map(c => c.name).join(', ')}`)
    else if (quiet.length && sure) {
      say('dead controls'); const end = w.findings.find(f => f.kind === 'soft lock')?.history.t ?? best.t, some = Array.from({ length: 14 }, (_, i) => Math.round(base.t + (end - base.t) * (i + 0.5) / 14)).filter((t, i, l) => t > 0 && l.indexOf(t) === i), rest = new Map()
      const still = (t, n) => { const k = `${t} ${n}`; if (!rest.has(k)) rest.set(k, watch(w, { events: best.events, t }, () => [], n)); return rest.get(k) }
      // As long as it was held then, for some things ask for a key held for seconds: first where a goal was met by it, then the longest.
      const long = c => { const is = (e, down) => e.kind === (down ? EV.down : EV.up) && e.code === c.key || e.kind === EV.pad && e.code === zero.pads?.[c.name] && !!e.x === down; return best.events.filter(e => is(e, true) && e.t < end).map(e => [e.t, Math.min(300, Math.max(18, (best.events.find(u => is(u, false) && u.t > e.t)?.t ?? best.t) - e.t))]).toSorted((a, b) => hit(b) - hit(a) || b[1] - a[1]).slice(0, 12) }, hit = ([t, n]) => done.some(d => d[1] > t && d[1] <= t + n + 12)
      for (const c of quiet) { const spots = [...long(c), ...some.map(t => [t, 18])]; for (let i = 0; i < spots.length && !c.alive; i += 4) await pool(spots.slice(i, i + 4), 4, async ([t, hold]) => { try { const h = { events: best.events, t }, n = hold + 42, [x, y] = await Promise.all([still(t, n), watch(w, h, k => k < hold ? [c.key] : [], n)]); if (!same(x, y)) { c.alive = true; c.proof ??= { base: h, with: [], hold } } } catch (e) { if (!e.crash) throw e; c.alive = true } }); if (!c.alive) dead.push(c) }
      // A key that the game does ask for works somewhere: the tester only never came there.
      const away = declared ? dead.filter(c => asks(g, c.name)) : []; for (const c of away) dead.splice(dead.indexOf(c), 1)
      if (away.length) facts.push(`${away.map(c => `"${c.name}" (${keyName(c.key)})`).join(', ')} did nothing where the tester came, though the game asks for ${away.length > 1 ? 'them' : 'it'}: a goal with a marker where ${away.length > 1 ? 'they work' : 'it works'} leads it there`)
      if (declared) for (const c of dead) w.report('dead control', `"${c.name}" (${keyName(c.key)}) changes nothing: tried standing, moving and at ${some.length} moments of the run`, { events: [{ t: 60, kind: EV.down, code: c.key, x: 0, y: 0 }], t: 90 }, 'connect the key, or remove agent.control for it; if it works only at one place, set a goal with a marker there')
      if (dead.length > 1 && declared) w.findings.find(f => f.kind === 'dead control').text = `${dead.map(c => `"${c.name}" (${keyName(c.key)})`).join(', ')} change nothing: tried standing, moving and at ${some.length} moments of the run`
    }
    if (!declared && model.controls.every(c => !c.alive)) w.report('dead control', 'no usual key changes anything (W A S D, Space, Enter, E)', { events: [], t: 60 }, 'name the keys with agent.control, and make agent.probe or agent.player show what they change')
    if (sure && !broken && Object.keys(zero.pads ?? {}).length) {
      say('gamepad'); const { bad, count } = await pads(w, model, zero.pads); facts.push(`gamepad ${count - bad.length}/${count} work`)
      if (bad.length) w.report('dead gamepad control', `${bad.map(c => `"${c.name}" works on ${c.key} but not on the pad (${c.label})`).join(', ')}`, { events: bad[0].base.events, t: bad[0].base.t + 1 }, 'bind the button, or remove agent.pad for it')
    }
    for (const [name, c] of Object.entries(w.cues)) if (c.peak < 0.001) w.report('silent sound', `the sound "${name}" was started ${c.count} time${c.count > 1 ? 's' : ''} but nothing was audible`, { events: c.history.events, t: Math.min(c.history.t, c.tick + 30) }, 'check volume, that the samples are loaded, and that agent.audio gets the final mix')
    // Draw the best run in a new process: it must end in the same state, and a slow frame counts only when it is slow every time.
    let frames = []
    const replay = ctx.session.path('playtest', `${g}-best.txt`); writeFileSync(replay, toFile(best.events, `best run of ${g}, ${best.t} frames`)); if (!broken) ctx.best?.({ replay: rel(replay), frames: best.t, env: w.env })
    // The browser plays while the run is drawn here. What it finds is told in its turn.
    const told = [], web = w.web && !broken && sure ? inBrowser(w, best, model, zero.pads ?? {}, (...x) => told.push(x)) : null; web?.catch(() => {}); web?.finally(() => w.lab.finish()).catch(() => {}); if (!web) w.lab.finish()
    if (!broken) {
      say(w.blind ? 'repeating the run' : 'drawing the run')
      // Undisplayed frames run ahead of the graphics chip, which then holds up every fourth or so: a slow frame counts only when its neighbours cannot make up for it.
      const even = l => l.map(([k, ms], i) => [k, ms, l.slice(Math.max(0, i - 3), i + 1).reduce((s, f) => s + f[1], 0) / Math.min(4, i + 1)])
      w.keep = log; const one = await (early ?? drawing()); w.keep = undefined; w.said = one.said; const seen = w.brief ? one.times.filter(f => f[0] > 30 && one.drawn(f[0])) : one.times.slice(30, one.row), t = even(seen).map(f => f[2]).sort((x, y) => x - y), mid = t[t.length >> 1] || 0, line = Math.max(o.spike ?? 25, mid * 5), slow = (l, r = one) => even(l).filter(([k, ms, near]) => k > 30 && ms > line && (near > mid * 3 || w.brief && !r.drawn(k))); frames = t
      if (sure && w.copies && ended && proof(one.state) !== ended) { await web?.catch(() => {}); for (const r of w.runs) forget(r); return await playtest(ctx, g, { ...o, copies: false }) }
      let spikes = w.blind ? [] : slow(one.times); const judge = load => { const j = judged(spikes, crowded, load); if (j.note) facts.push(j.note); spikes = j.spikes }; judge('')
      // A slow frame is looked at again when the browser is through. On a busy machine hiccups can meet by chance, but not four times.
      if (spikes.length) await web
      for (let i = 0; i < 3 && spikes.length; i++) { const more = await film(w, best, Math.min(best.t, spikes.at(-1)[0] + EVERY), done.map(d => d[1])), again = new Map(slow(more.times, more)); spikes = spikes.filter(([k]) => again.has(k)).map(([k, ms]) => [k, Math.min(ms, again.get(k))]) }
      if (spikes.length && o.crowded === undefined) { await new Promise(r => setTimeout(r, 1500)); crowded = gpuBusy() }   // others may have begun since; our own games are closed by now
      judge(o.load ?? busy())
      if (spikes.length) { const [k, ms] = spikes.toSorted((x, y) => y[1] - x[1])[0]; w.report('frame spike', `${spikes.length} slow frame${spikes.length > 1 ? 's' : ''}, every time the run was drawn; worst ${ms.toFixed(0)} ms at ${secs(k)}, usual ${mid.toFixed(1)} ms`, { events: best.events, t: k }, `profile it: bones profile ${g}`) }
      // GPU errors have a report of their own, and a run that broke off never comes here.
      const told = troubles(one.log, g), gpu = /shader refused|\[bones gpu\]/, other = told.filter(t => !gpu.test(t) && !/^mistake: |^and \d+ more/.test(t)); if (other.length) w.report('missing', other.join('\n   '), { events: [], t: 60 }, 'bring the file: the game put something in its place')
      if (one.errors.length) w.report('GPU error', `${one.errors.reduce((s, e) => s + e.n, 0)} errors, first at ${secs(one.errors[0].t)}: ${told.find(t => gpu.test(t))?.replace('[bones gpu] ', '').slice(0, 900) || 'see the log'}`, { events: best.events, t: one.errors[0].t }, 'the message names the call; look for bad handles, sizes and layouts')
    }
    if (web) { say('the browser'); facts.push(await web); for (const x of told) w.report(...x) }
    // Each finding is replayed from the start in a new process, which also takes its picture.
    if (w.blind) facts.push('nothing was drawn: no pictures, frame times or GPU errors')
    say(w.findings.length ? 'proving findings' : 'done'); const images = [], env = Object.entries(w.env).map(([k, v]) => ` --env ${k}=${v}`).join('')
    const slight = [], prove = async (f, i) => {
      const n = `${g}-${i + 1}-${f.kind.replace(/\W+/g, '-').toLowerCase()}`; f.script = ctx.session.path('playtest', n + '.txt'); writeFileSync(f.script, toFile(f.history.events, `${f.kind}: ${f.text}`))
      if (w.signal?.aborted) throw new Refusal('cancelled'); const p = start(w.session, g, { exe: w.exe, web: f.web ? w.web : w.webDir, size: '960x540', env: w.env, paused: true, idle: 60, blind: w.blind }); w.runs.add(p.r); try { const l = await Link.open(p.r, { dead: () => p.code !== undefined }), file = ctx.session.path('playtest', n + '.png'), { t } = f.history, jump = f.camera?.[0] === 'jumps' && t > 1, first = file.replace(/png$/, 'before.png')
        // A jump shows in two pictures, the frame before it and its own.
        let was; if (jump) { was = await l.play(f.history.events, t - 1); if (!w.blind) await l.ask('shot ' + first) }
        const s = await l.play(f.history.events, Math.max(1, t), { draw: w.blind ? 'none' : 'settle', from: jump ? t - 1 : 0 }); f.gone = sure && (f.proof ? proof(s) !== f.proof : f.camera && !s.camera?.faults?.some(c => c[0] === f.camera[0] && c[1] === f.camera[1])); const how = jump && hop(was, s, f.history.events.filter(e => e.t >= t - 2 && e.t < t)); if (!f.gone && how?.slight) { slight.push(t); f.gone = f.slight = true; rmSync(first, { force: true }); return } if (how) f.text += `, ${how.text}`; if (how?.met) { const b = between(how.met, g); f.text += `: ${b.text}`; f.hint = b.hint } if (w.blind) return; await l.ask('shot ' + file); l.close(); if (jump) { save(file, sheet([load(first), load(file)], [`FRAME ${t - 1}`, `FRAME ${t}`], 960)); rmSync(first, { force: true }) } f.picture = file; const odd = suspicious(load(file)); if (odd) f.text += `; ${odd}`; images[i] = file } catch (e) { if (!e.refusal) throw e } finally { w.runs.delete(p.r); w.leave(p.r) }
    }
    // Hardly seen: the next widest jump of this run may be a real one.
    await pool(w.findings, Math.min(2, w.lab.size), async (f, i) => { await prove(f, i); for (let n = 0; f.slight && f.hops?.length && n < 6; n++) { Object.assign(f, f.hops.shift(), { gone: false, slight: false }); await prove(f, i) } })
    if (slight.length && w.findings.some(f => f.slight)) facts.push(`the camera hops a little at ${secs(slight[0])}, hardly to be seen`)
    const lost = w.findings.filter(f => f.gone && !f.slight); if (lost.length) { facts.push(`left out, because they did not happen again in a new process: ${lost.map(f => f.kind).join(', ')}`) } w.findings = w.findings.filter(f => !f.gone)
    facts.unshift(`goals ${done.length}/${names.length}${done.length ? ': ' + done.map(([n, t]) => `${n} at ${secs(t)}`).join(', ') : ''}`, `controls ${model.controls.filter(c => c.alive).length}/${model.controls.length} work`)
    facts.push(...(frames.length ? [`frame ${frames[frames.length >> 1].toFixed(1)} ms median, ${frames.at(-1).toFixed(1)} ms worst at ${SIZE}${w.brief ? `, ${frames.length} pictures of the run looked at (--full draws all it can)` : frames.length + 90 < best.t ? `, only the first ${secs(frames.length + 30)} timed (busy machine)` : ''}`] : []), `${Math.round(w.ticks / 60)} s played in ${((Date.now() - t0) / 1000).toFixed(1)} s`)
    if (w.learned) facts.push(`learned: ${w.learned}`)
    if (busy()) facts.push(busy())
    const wait = w.starts.toSorted((x, y) => x - y)[w.starts.length >> 1] / 1000; if (w.copies === false && wait > 2) facts.push(`the game started ${w.starts.length} times and took ${wait.toFixed(1)} s each time${w.webDir ? ', for in a browser no copy of it is kept: give' : ': call agent.rewind in main, or give'} a setting with --env that does less in init, and the test gets faster`)
    if (!names.length) facts.push(declaring(g))
    const found = w.findings, traced = w.paths && ctx.session.path('playtest', `${g}-paths.txt`); if (traced) writeFileSync(traced, pathsText(g, w, zero, done, missed, found))
    for (const r of w.runs) mistakes(wholeLog(r), w.wrong); const n = w.wrong.size, many = [found.length && `${found.length} finding${found.length > 1 ? 's' : ''}`, n && `${n} mistake${n > 1 ? 's' : ''}`].filter(Boolean).join(' and ')
    const text = `${many ? `FAIL ${g}: ${many}` : `PASS ${g}`}\n${facts.join('; ')}\n` + found.map((f, i) => `${i + 1}. ${f.kind.toUpperCase()} at ${secs(f.history.t)}: ${f.text}${f.more ? ` (${f.more} more)` : ''}\n   hint: ${f.hint}\n   replay: bones play ${g} --script ${rel(f.script)} --frame ${f.history.t}${f.web ? ' --web' : ''}${env}${f.picture ? `\n   picture: ${rel(f.picture)}` : ''}`).join('\n') + (found.length ? '\n' : '') + `best run: ${rel(replay)}${best?.t ? ` (to its end: bones play ${g} --script ${rel(replay)} --frame ${best.t})` : ''}${traced ? `\npaths: ${rel(traced)}` : ''}${many ? '' : dullText(plays)}${w.said ?? ''}${problems(w.wrong)}`
    const ok = !found.length && !n; if (!way) keepWay(ctx, g, o, ok && won && sure, { events: best.events, t: best.t, env: w.env, calmed })
    return { ok, text, images: images.filter(Boolean), findings: found, done, missed, laps, replay: rel(replay), frames: best?.t ?? 0 }
  } catch (e) {
    // Stopped by a time limit or by hand: what is known by now is worth having.
    if (e.refusal && w.signal?.aborted && w.far) throw new Refusal(`cancelled after ${Math.round((Date.now() - t0) / 1000)} s; ${w.far()}${w.findings.map(f => `\n${f.kind.toUpperCase()} at ${secs(f.history.t)}: ${f.text}`).join('')}`, 'give it more time; --seconds 20 tries each goal for less')
    throw e
  } finally { w.over = true; w.signal?.removeEventListener('abort', halt); halt(); if (!ctx.soon) unwanted(ctx.session) /* else whoever wanted something soon has yet to take it, and ends the rest */ }
}
/// Every run as text: what was being tried, the tick it began at, then the tick and the place of the player at each step, in metres.
function pathsText(g, w, zero, done, missed, found) {
  const n = v => +v.toFixed(2), l = [`# bones playtest ${g}: ${Math.round(w.ticks / 60)} s played in ${w.paths.length} runs`]
  for (const [name, m] of Object.entries(zero.markers)) l.push(`marker ${m.slice(0, 3).map(n).join(' ')} ${name}`)
  for (const [name, t] of done) l.push(`reached ${t} ${name}`); for (const name of missed) l.push(`missed ${name}`)
  for (const f of found) l.push(`finding ${f.history.t} ${f.kind}: ${f.text}`)
  for (const p of w.paths) if (p.at.length > 1) l.push(`run ${p.lap}`, p.at.map(a => a.map(n).join(',')).join(' '))
  return l.join('\n') + '\n'
}
const mashAll = l => t => [l[Math.floor(t / 18) % l.length].key]
