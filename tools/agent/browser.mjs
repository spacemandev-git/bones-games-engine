// The browser half of a playtest. The simulation is the same to the bit in a native and in a browser build, so the browser
// is not explored again: it repeats what was played natively and must end up in the same states at every step.
import { start, ahead, loaded, Link, Runs, forget, wholeLog, remedy, loggedOnPage } from './link.mjs'
import { troubles } from './shaders.mjs'
import { mistakes, problems } from './told.mjs'
import { EV, compile, KEYS, keyName, shown } from './script.mjs'
import { EVERY, SIZE, PAD, Run, press, release } from './lab.mjs'
import { ROOT, Refusal, lock, rel, settings, game } from './core.mjs'
import { build } from './build.mjs'
import { driver, NO_DRIVER } from '../browser.mjs'; import { quiet } from '../quiet.mjs'
import { existsSync, mkdtempSync, readFileSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'

const RECORD = 60
/// What must agree, by name. How loud a sound has been so far depends on when it is asked, so only its count and tick matter.
const parts = s => [['the player', s.player], ...[['value', s.values], ['note', s.notes], ['marker', s.markers], ['sound', s.cues]].flatMap(([p, l]) => Object.entries(l || {}).map(([k, v]) => [`the ${p} "${k}"`, p === 'sound' ? v.slice(0, 2) : v]))]
/// The first thing two states disagree about, in words, or null. `names` says whose they are.
export function difference(web, native, names = ['in the browser', 'natively']) {
  const a = new Map(parts(web)), say = v => v === undefined ? 'nothing' : JSON.stringify(v)
  for (const [k, v] of parts(native)) if (JSON.stringify(a.get(k)) !== JSON.stringify(v)) return `${k} is ${say(a.get(k))} ${names[0]} and ${say(v)} ${names[1]}`
  return null
}
// Where no program can be played natively, on Windows, `webDir` is the page that the tester plays in, and stands for it here too.
const host = (w, web) => [w.session, w.game, { exe: w.exe, web: web ? w.web : w.webDir, size: SIZE, env: w.env, paused: true, idle: 600, lazy: true, blind: !web }]
/// Has the two pages that `browse` wants load already.
export const pages = w => { for (let i = 0; i < 2; i++) ahead(...host(w, true), true) }
/// One game from its first tick: `events` in the order they happen, a state every `piece` ticks. `real` sends keys through the page itself.
async function record(w, web, events, ticks, piece, { real = false, draw = 'none' } = {}) {
  // The native half goes to a process of the playtest that is there and has loaded the game, where games can go back.
  const early = events.some(e => e.t < 1), run = !web && !early && w.lab && !w.lab.closed && w.copies ? await Run.open(w, { events: [], t: 1 }) : null, p = run ? run.p : start(...host(w, web), early), states = [], times = [], lit = real ? [] : shown(events); w.runs.add(p.r)
  try {
    const from = run ? 1 : await loaded(p), l = run ? run.link : await Link.open(p.r, { dead: () => p.code !== undefined })
    for (const at of [...new Set([from, ...events.map(e => e.t), ...lit.flat(), ...Array.from({ length: Math.ceil(ticks / piece) }, (_, i) => i * piece)])].filter(t => t >= from && t < ticks).sort((a, b) => a - b).map((t, i, all) => [t, all[i + 1] ?? ticks])) {
      let now = events.filter(e => e.t === at[0]); if (web && real) { for (const e of now) if (e.kind === EV.down || e.kind === EV.up) await l.ask(`key ${e.kind === EV.down ? 'down' : 'up'} ${e.code}`); now = now.filter(e => e.kind !== EV.down && e.kind !== EV.up) }
      const t0 = performance.now(); states.push([at[1], await l.ask(`step ${at[1] - at[0]} ${lit.some(([a, b]) => at[0] >= a && at[0] < b) ? 'all' : draw} ${now.map(e => `${e.kind}:${e.code}:${e.x ?? 0}:${e.y ?? 0}`).join(' ')}`)]); if (at[0] > 30) times.push(performance.now() - t0)
    }
    const state = states.at(-1)[1], errors = web ? (await l.ask('frames 0')).errors : 0; if (!run) l.close(); return { states, gpu: state.gpuErrors, errors, times, log: wholeLog(p.r) }
  } finally { if (run) run.close(); else { w.runs.delete(p.r); w.leave(p.r) } }
}
/// A game that stands still in the browser is a finding with its place, and no end of the playtest.
const held = run => run.catch(e => { if (!/IN THE BROWSER/.test(e.message)) throw e; return { stopped: e.message } })
const compare = (web, native, names) => { for (let i = 0; i < native.states.length; i++) { const d = difference(web.states[i][1], native.states[i][1], names); if (d) return { t: native.states[i][0], text: d } } return null }

/// Presses every control on the real keyboard and then the pad, and repeats the best run with pictures. `keys` and `pads` are lists
/// of { name, code, with }, codes as in lab.mjs; `with` are keys without which it does nothing, such as walking for a sprint. Reports through `w.report`; returns what to say about it.
export async function browse(w, best, keys, pads) {
  const presses = []; let t = 30; for (const c of [...keys, ...pads]) { for (const k of c.with ?? []) presses.push({ ...press(k), t, c }, { ...release(k), t: t + 24, c }); presses.push({ ...press(c.code), t: t + 6, c }, { x: 0, ...release(c.code), t: t + 24, c }); t += 42 }
  const inputs = presses.toSorted((a, b) => a.t - b.t), [here, there, a, b] = await Promise.all([record(w, false, inputs, t, EVERY), record(w, true, inputs, t, EVERY, { real: true }), record(w, false, best.events, best.t, RECORD), record(w, true, best.events, best.t, RECORD, { draw: 'last' })].map(held))
  // Nothing is to be compared then: what stands still is the browser's.
  const best_ = [a, b].find(r => r.stopped), keyed = [here, there].find(r => r.stopped), run = best_ ? best : { events: inputs.map(({ c, ...e }) => ({ code: 0, x: 0, y: 0, ...e })), t }
  if (best_ ?? keyed) { w.report('browser stopped', (best_ ?? keyed).stopped, { events: run.events, t: run.t }, `${w.webDir ? '' : 'natively the same input plays to its end; '}see it again: bones screenshot ${w.game} --web --play "…"`, null, true); return 'the game does not go on in the browser' }
  const names = w.webDir ? ['with real keys in the page', 'with those of the tester'] : undefined, off = compare(there, here, names), facts = [], file = l => l.map(({ c, ...e }) => ({ code: 0, x: 0, y: 0, ...e }))
  if (off) { const c = inputs.findLast(e => e.t < off.t)?.c, pad = c?.code >= PAD; w.report('browser differs', `${off.text}${c ? `, after "${c.name}" on the ${pad ? 'gamepad' : `keyboard (${keyName(c.code)})`}` : ', before any input'}`, { events: file(inputs), t: off.t }, c ? 'does the page see this input? look at engine/rhi/web/host.js and at what depends on the platform' : 'look for what depends on the platform or on when files arrive', null, true) } else facts.push(`browser: ${keys.length} keys${pads.length ? ` and ${pads.length} pad inputs` : ''} do the same as ${w.webDir ? 'those of the tester' : 'natively'}`)
  const far = compare(b, a, w.webDir && ['where it is drawn', 'where it is not'])
  if (far) { if (!off) w.report('browser differs', `the best run goes another way: ${far.text}`, { events: best.events, t: far.t }, 'look for clocks, unseeded random numbers and what depends on when files arrive', null, true) } else facts.push(`the best run ends in the same state ${w.webDir ? 'in two pages' : 'there'}`)
  const both = `${there.log}\n${b.log}`, log = [...troubles(both, w.game), ...both.split('\n')], first = re => log.find(l => re.test(l))?.slice(0, 900)
  if (there.gpu + b.gpu) w.report('GPU error', `in the browser: ${there.gpu + b.gpu} errors: ${first(/shader refused|\[bones gpu\]|gpu error/i) ?? 'see the log'}`, { events: best.events, t: best.t }, 'the message names the call; browsers check more than native drivers', null, true)
  else if (there.errors + b.errors) w.report('page error', `${there.errors + b.errors} errors in the page: ${first(/page error|error/i) ?? 'see the log'}`, { events: best.events, t: best.t }, remedy(both) || 'the message is the browser\'s own', null, true)
  else facts.push('no page or GPU errors'); return facts.join(', ')
}

const help = 'Enter, hold W 2s, Space, move 320 180, click, wait 500ms, shot finish'
/** A keyboard and a mouse, in real time. Use the same codes and times as play. */
export function stepsOf(text) {
  const names = new Set(), steps = []
  for (const word of text.split(/[,;\n]/).map(s => s.trim()).filter(Boolean)) {
    const shot = /^shot\s+([\w-]{1,60})$/i.exec(word)?.[1]
    if (shot) {
      if (names.has(shot.toLowerCase())) throw new Refusal('give every shot a different name: ' + shot)
      names.add(shot.toLowerCase()); steps.push({ shot }); continue
    }
    const s = word.split('+').every(k => Object.hasOwn(KEYS, k.toLowerCase())) ? 'press ' + word : word
    if (!/^(?:(?:hold|press) [\w+]+(?: [\d.]+(?:ms|s|f)?)?|(?:down|up) \w+|wait [\d.]+(?:ms|s|f)?|move \d+ \d+|click(?: (?:left|right|middle))?(?: \d+ \d+)?|wheel -?\d+)$/i.test(s)) throw new Refusal(/^(look|tap|type|pad\d?|stick\d?|trigger\d?|\d+\s*x)\b/i.test(s) ? `"${word}" is a step for bones play and playtest --play: the page is played with a real keyboard and a real mouse` : 'unknown step "' + word + '"', `${help}; also press W, down W … up W, wheel -1`)
    steps.push(compile(s))
  }
  if (steps.length > 500 || steps.reduce((n, s) => n + (s.frames ?? 0), 0) > 60 * 600) throw new Refusal('use at most 500 steps and ten minutes')
  return steps
}

// One browser per session. A different executable, driver or host must start afresh.
async function visitLink(ctx) {
  const { session } = ctx, host = join(ROOT, 'tools/agent/web-host.mjs')
  const version = JSON.stringify([process.env.CHROME, process.env.BROWSER, process.env.GPU, process.env.VK_DRIVER_FILES, ...[host, join(ROOT, 'tools/agent/web-start.mjs'), join(ROOT, 'tools/browser.mjs')].map(f => statSync(f).mtimeMs)])
  await quiet({ signal: ctx.signal })
  for (const r of Runs.parts(session, 'web-visit', 'browser')) {
    if (r.version === version) {
      try { return await Link.open(r, { timeout: 1000 }) } catch {}
    }
    Runs.stop(session, r)
  }
  const p = start(session, 'web-visit', { exe: process.execPath, args: [host, '--visit'], part: 'browser' })
  const r = Object.assign(p.r, { web: true, linked: true, version })
  try {
    const link = await Link.open(r, { dead: () => p.code !== undefined, say: ctx.progress })
    Runs.keep(session, r)
    return link
  } catch (e) { forget(r); throw e }
}

/// Settings as the address of the page has them, `START=boss`. Of a folder nobody knows what its game reads.
export const address = a => new URLSearchParams(a.folder ? a.env ?? {} : settings(a.game, a.env)).toString()
async function delivered(ctx, a) {
  if (!driver()) throw new Refusal(...NO_DRIVER)
  const other = Object.keys(a).find(k => !['game', 'web', 'keys', 'folder', 'quick', 'env'].includes(k))
  if (other) throw new Refusal('--' + other + ' belongs to the automatic playtest', 'give the steps with --keys')
  if (a.folder && a.quick) throw new Refusal('--folder takes a page as it is, so omit --quick')
  // A game that is not there is refused with the nearest one, before anything reads its folder.
  if (!a.folder) game(a.game)
  const steps = stepsOf(a.keys ?? ''), query = address(a), began = performance.now()
  const folder = a.folder && resolve(a.game)
  if (folder && !existsSync(join(folder, 'index.html'))) throw new Refusal('no index.html in ' + folder)
  const out = mkdtempSync(ctx.session.path('playtest', 'page-'))
  return lock(ctx.session.name + '-visit', async () => {
    // Browser startup overlaps the build. Never leave an open client if the other half fails.
    const [program, browser] = await Promise.allSettled([folder || build(ctx, a.game, true), visitLink(ctx)])
    if (program.status === 'rejected') { browser.value?.close(); throw program.reason }
    if (browser.status === 'rejected') throw browser.reason
    const dir = program.value, link = browser.value, stop = () => Runs.stop(ctx.session, link.r)
    ctx.signal?.addEventListener('abort', stop, { once: true })
    try {
      if (ctx.signal?.aborted) throw new Refusal('cancelled')
      const start = performance.now()
      const { result: r } = await link.ask('visit ' + JSON.stringify({ dir, steps, out, folder: !!folder, query }), { timeout: 960000 })
      const ok = !r.errors && !r.gpu && !r.outside && r.first !== undefined
      const mode = a.quick || r.preview ? 'QUICK, DO NOT SHIP' : a.folder ? 'folder' : 'delivery'
      const first = r.first === undefined ? 'no picture' : 'first picture ' + r.first + ' ms (' + Math.round(start - began + r.first) + ' ms with build and browser)'
      const report = [`${ok ? 'PASS' : 'FAIL'} ${mode} ${a.game}: ${first}${query && ', ?' + query}, ${steps.length} step${steps.length === 1 ? '' : 's'}, ${r.errors} errors, ${r.warnings} warnings, ${r.gpu} GPU errors, ${r.outside} outside`, r.issue, 'console: ' + rel(r.file)]
      const said = existsSync(r.file) ? readFileSync(r.file, 'utf8') : '', wrong = mistakes(said), cure = r.errors ? remedy(said) : ''; if (ok && wrong.size) report[0] = report[0].replace('PASS', 'FAIL'); if (cure) report.splice(2, 0, 'That is: ' + cure); report.push(loggedOnPage(said, r.file))
      return { ok: ok && !wrong.size, text: report.filter(Boolean).join('\n') + problems(wrong), images: r.images }
    } finally { ctx.signal?.removeEventListener('abort', stop); link.close() }
  }, { signal: ctx.signal })
}

/** CLI only. A folder from outside the workspace must never become an MCP argument. */
export function webOptions(ops) {
  for (const name of ['build', 'screenshot', 'playtest']) {
    const op = ops[name], run = op.run
    op.args.quick = { type: 'boolean', about: 'try a single-thread browser build in build/try, never for delivery' }
    if (name === 'playtest') {
      op.args.keys = { type: 'string', about: 'visit the actual page with real input instead of goal search, e.g. ' + help }
      op.args.folder = { type: 'boolean', about: 'GAME is a folder with index.html, served as delivered. No sources needed.' }
    }
    op.run = async (ctx, a) => {
      if (a.quick) ctx = { ...ctx, quick: true }
      if (name === 'playtest' && (a.keys !== undefined || a.folder || a.quick)) return delivered(ctx, a)
      if (!a.quick) return run(ctx, a)
      const r = await run(ctx, { ...a, web: true })
      return { ...r, text: 'QUICK, DO NOT SHIP. For delivery run tools/build-web.sh ' + a.game + '\n' + r.text }
    }
  }
}
