// The browser half of a playtest. The simulation is the same to the bit in a native and in a browser build, so the browser
// is not explored again: it repeats what was played natively and must end up in the same states at every step.
import { start, Link, forget, readLog } from './link.mjs'
import { EV, chunks, keyName } from './script.mjs'
import { EVERY, SIZE, PAD, AXIS, press, release } from './lab.mjs'

const RECORD = 60
/// What must agree, by name. How loud a sound has been so far depends on when it is asked, so only its count and tick matter.
const parts = s => [['the player', s.player], ...[['value', s.values], ['note', s.notes], ['marker', s.markers], ['sound', s.cues]].flatMap(([p, l]) => Object.entries(l || {}).map(([k, v]) => [`the ${p} "${k}"`, p === 'sound' ? v.slice(0, 2) : v]))]
/// The first thing two states disagree about, in words, or null.
export function difference(web, native) {
  const a = new Map(parts(web)), say = v => v === undefined ? 'nothing' : JSON.stringify(v)
  for (const [k, v] of parts(native)) if (JSON.stringify(a.get(k)) !== JSON.stringify(v)) return `${k} is ${say(a.get(k))} in the browser and ${say(v)} natively`
  return null
}
/// One game from its first tick: `events` in the order they happen, a state every `piece` ticks. `real` sends keys through the page itself.
async function record(w, web, events, ticks, piece, { real = false, draw = 'none' } = {}) {
  const p = start(w.session, w.game, { exe: w.exe, web: web && w.web, size: SIZE, env: w.env, paused: true, idle: 600, lazy: true }), states = [], times = []; w.runs.add(p.r)
  try {
    const l = await Link.open(p.r, { dead: () => p.code !== undefined, timeout: 90000 })
    for (const at of [...new Set([0, ...events.map(e => e.t), ...Array.from({ length: Math.ceil(ticks / piece) }, (_, i) => i * piece)])].filter(t => t < ticks).sort((a, b) => a - b).map((t, i, all) => [t, all[i + 1] ?? ticks])) {
      let now = events.filter(e => e.t === at[0]); if (web && real) { for (const e of now) if (e.kind === EV.down || e.kind === EV.up) await l.ask(`key ${e.kind === EV.down ? 'down' : 'up'} ${e.code}`); now = now.filter(e => e.kind !== EV.down && e.kind !== EV.up) }
      const t0 = performance.now(); states.push([at[1], await l.ask(`step ${at[1] - at[0]} ${draw} ${now.map(e => `${e.kind}:${e.code}:${e.x ?? 0}:${e.y ?? 0}`).join(' ')}`)]); if (at[0] > 30) times.push(performance.now() - t0)
    }
    const state = states.at(-1)[1], errors = web ? (await l.ask('frames 0')).errors : 0; l.close(); return { states, gpu: state.gpuErrors, errors, times, log: readLog(p.r, 400) }
  } finally { w.runs.delete(p.r); forget(p.r) }
}
const compare = (web, native) => { for (let i = 0; i < native.states.length; i++) { const d = difference(web.states[i][1], native.states[i][1]); if (d) return { t: native.states[i][0], text: d } } return null }

/// Presses every control on the real keyboard and then the pad, and repeats the best run with pictures. `keys` and `pads` are lists
/// of { name, code, with }, codes as in lab.mjs; `with` are keys without which it does nothing, such as walking for a sprint. Reports through `w.report`; returns what to say about it.
export async function browse(w, best, keys, pads) {
  const presses = []; let t = 30; for (const c of [...keys, ...pads]) { for (const k of c.with ?? []) presses.push({ ...press(k), t, c }, { ...release(k), t: t + 24, c }); presses.push({ ...press(c.code), t: t + 6, c }, { x: 0, ...release(c.code), t: t + 24, c }); t += 42 }
  const inputs = presses.toSorted((a, b) => a.t - b.t), [here, there] = [await record(w, false, inputs, t, EVERY), await record(w, true, inputs, t, EVERY, { real: true })], off = compare(there, here), facts = [], file = l => l.map(({ c, ...e }) => ({ code: 0, x: 0, y: 0, ...e }))
  if (off) { const c = inputs.findLast(e => e.t < off.t)?.c, pad = c?.code >= PAD; w.report('browser differs', `${off.text}${c ? `, after "${c.name}" on the ${pad ? 'gamepad' : `keyboard (${keyName(c.code)})`}` : ', before any input'}`, { events: file(inputs), t: off.t }, c ? 'does the page see this input? look at engine/rhi/web/host.js and at what depends on the platform' : 'look for what depends on the platform or on when files arrive', null, true) } else facts.push(`browser: ${keys.length} keys${pads.length ? ` and ${pads.length} pad inputs` : ''} do the same as natively`)
  const a = await record(w, false, best.events, best.t, RECORD), b = await record(w, true, best.events, best.t, RECORD, { draw: 'last' }), far = compare(b, a)
  if (far) { if (!off) w.report('browser differs', `the best run goes another way: ${far.text}`, { events: best.events, t: far.t }, 'look for clocks, unseeded random numbers and what depends on when files arrive', null, true) } else facts.push(`the best run ends in the same state there`)
  const log = [...there.log.split('\n'), ...b.log.split('\n')], first = re => log.find(l => re.test(l))?.slice(0, 240)
  if (there.gpu + b.gpu) w.report('GPU error', `in the browser: ${there.gpu + b.gpu} errors: ${first(/\[bones gpu\]|gpu error/i) ?? 'see the log'}`, { events: best.events, t: best.t }, 'the message names the call; browsers check more than native drivers', null, true)
  else if (there.errors + b.errors) w.report('page error', `${there.errors + b.errors} errors in the page: ${first(/page error|error/i) ?? 'see the log'}`, { events: best.events, t: best.t }, 'the message is the browser\'s own', null, true)
  else facts.push('no page or GPU errors'); return facts.join(', ')
}
