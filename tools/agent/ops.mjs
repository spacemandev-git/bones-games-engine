// Every operation, once. The command line (cli.mjs) and the MCP server (mcp.mjs) are two doors to this table.
// An operation gets checked arguments and a context { session, signal, progress } and returns { text, images?, ok? }.
import { writeFileSync, readFileSync, rmSync, existsSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'; import { pathToFileURL } from 'node:url'
import { ENGINE, HOME, ROOT, Refusal, real, nearest, game, games, pkg, packages, summary, hasAgent, mute, settings, inside, output, rel, lock, busy, gpuBusy, exec, alive, sleep } from './core.mjs'
import { start, ahead, unwanted, loaded, forget, Runs, Link, using, readLog, wholeLog, logged, shaderFile, reason, progress, starting, teller, tier } from './link.mjs'
import { compile, EV, fromFile, isFile, toFile, keyName, HELP, PAD_NUMBERS, LOOK } from './script.mjs'
import * as blood from './build.mjs'
import { search } from './docs.mjs'
import { apiOp } from './api.mjs'
import { troubles, browserRules } from './shaders.mjs'
export { TROUBLE, troubles } from './shaders.mjs'
import { gathered } from './told.mjs'
import { load, save, shrink, compare, sheet, suspicious } from './png.mjs'
import { playtest } from './playtest.mjs'
import { MAKE } from './make.mjs'
import { CHARACTER } from './character.mjs'
import { LIBRARY } from './library.mjs'
import { ORGAN } from './organ.mjs'
import { GRAFT } from './graft.mjs'
import { UI } from './ui.mjs'
import { FEATURE } from './feature.mjs'
import { TEAM } from './team.mjs'
import { FONT } from './font.mjs'
import { WORDS } from './words.mjs'
import { PUPPET } from './puppet.mjs'
import { VIDEO } from './video.mjs'
import { judge, told } from '../videos.mjs'
import { PHONE } from './phone.mjs'
import { PACK } from './pack.mjs'
import { preflight } from './preflight.mjs'
import { isWorld, serverOf, crowd } from './world.mjs'
import { parts, clickThing, inTime } from './thing.mjs'
import { guide, hasGuide, wholes } from './guide.mjs'
import { advice, ideaArg, plan, sceneSettings, settingsFor } from './gameplay.mjs'
import { digest, report, trace, regressions, saveBaseline } from './profile.mjs'
import * as browser from './profile-web.mjs'
import { driver, NO_DRIVER } from '../browser.mjs'
import { misread } from './recipes.mjs'
import { closed } from './tell.mjs'
import { answer, onMoon, understand } from './idea.mjs'
import { MOON } from './empty.mjs'
import { core, once, part, wanted } from './parts.mjs'

const GAME = { type: 'string', pos: 0, required: true, about: 'a game in games/' }, LIVE = { type: 'string', pos: 0, about: 'a running game, when several run' }
const DRAW = { type: 'boolean', about: 'no: draw nothing, as without a graphics chip; default yes' }
const WEB = { type: 'boolean', about: 'the browser build' }
const SIZE = { type: 'string', about: 'such as 1280x720' }
const FULL = { type: 'boolean', about: 'of the build that players get; the quick one shows the same' }
const ENV = { type: 'object', about: 'settings of the game; it reads them with app.env (in a browser: from the page\'s address). For a late moment give it one of its own, app.env("START") in the first tick, then --env START=boss' }
const PLAY = { type: 'string', about: `input to play first. ${HELP}` }
const SCRIPT = { type: 'string', about: 'a file with such input' }
const OUT = { type: 'string', about: 'a PNG under build/' }

let shots = 0
const shotFile = (ctx, g, out) => out ? output(out, '.png') : ctx.session.path('shots', `${g}-${Date.now().toString(36)}${(shots++).toString(36)}.png`)
const sized = (s, d = '1280x720') => { if (s === undefined) return d; const m = /^(\d{2,4})x(\d{2,4})$/.exec(s); if (!m || +m[1] > 4096 || +m[2] > 4096 || +m[1] < 16 || +m[2] < 16) throw new Refusal(`"${s}" is not a picture size`, 'write WIDTHxHEIGHT, 16 to 4096, such as 1280x720'); return s }
const vec = (s, n, what) => { const v = String(s).split(',').map(Number); if (v.length !== n || v.some(x => !Number.isFinite(x))) throw new Refusal(`${what} needs ${n} numbers separated by commas, not "${s}"`); return v }
const range = (v, lo, hi, what) => { if (v < lo || v > hi) throw new Refusal(`${what} must be from ${lo} to ${hi}, not ${v}`); return v }
/// Input from `play` or `script`: { events, frames }.
function input(a, look) { if (a.play !== undefined && a.script !== undefined) throw new Refusal('give play or script, not both'); const t = a.script !== undefined ? readText(a.script) : a.play; return t === undefined ? null : isFile(t) ? fromFile(t) : compile(t, { look: look || LOOK }) }
const readText = f => { try { return readFileSync(inside(f, ROOT, 'script'), 'utf8') } catch (e) { if (e.refusal) throw e; throw new Refusal(`cannot read ${f}`, 'check the path') } }
/// The browser build of a game that is about to be opened in a browser.
const page = (ctx, g) => { if (!driver()) throw new Refusal(...NO_DRIVER); return blood.build(ctx, g, true) }
/// Games for Windows open no link, so tools cannot play them (docs/WINDOWS.md). There whatever plays a game or looks at it takes the browser build, asked for or not; a window stays native.
const PAGES = process.platform === 'win32'
const target = async (ctx, g, web) => web ? { web: await page(ctx, g) } : { exe: await blood.build(ctx, g, false) }
/// Looking at a game takes the quick build, as `go` does: the picture is the same. `full` asks for what players get.
const trying = (ctx, a) => ({ ...ctx, quick: ctx.quick ?? !a.full })
const complaints = r => troubles(wholeLog(r), r.game)
/// The same for a run that was started with `shaders`, and what a browser would refuse of them. Ask before the run is forgotten.
async function verdicts(ctx, r) {
  const said = complaints(r); if (r.web || said.some(s => /shader refused|\[bones gpu\]/.test(s))) return said
  return [...said, ...await browserRules(r.game, shaderFile(r), ctx.session.path('shaders.json'))]
}

/// Starts a game paused, plays `events` for `frames`, hands the link to `f`, and cleans up. Needs engine/agent.
const paused = o => ({ lazy: true, ...o, paused: true, idle: 120 })
async function session(ctx, g, o, f, first = false) {
  const p = start(ctx.session, g, paused(o), first), stop = () => forget(p.r); ctx.signal?.addEventListener('abort', stop)
  try { const from = await loaded(p), l = await Link.open(p.r, { dead: () => p.code !== undefined, say: teller(ctx) }); try { return await f(l, p.r, from) } finally { l.close() } } finally { ctx.signal?.removeEventListener('abort', stop); stop() }
}
/// The input of a command. Turning by degrees needs the mouse speed of the game, which it tells after its first tick.
async function prepare(ctx, g, a, o) {
  const text = a.script !== undefined ? readText(a.script) : a.play, turns = hasAgent(g) && text !== undefined && !isFile(text) && /\blook\b/i.test(text)
  return input(a, turns ? await session(ctx, g, { ...o, size: '64x64', lazy: true }, async l => { await l.ask('step 1 none'); return (await l.ask('state')).look }) : 0)
}
/// Who types needs a field, and a game lays out its interface only in frames that are drawn.
const drawn = i => i?.events.some(e => e.kind === EV.text) ? 'all' : 'settle'
/// A round that ended while a tool played: the kit begins the next at once, without its closing screen. Whoever pressed a button there hears why nothing came of it.
export function unmet(g, events, over, controls = {}) {
  const free = k => !Object.values(controls).includes(k), late = events.find(e => e.t >= over.t && (e.kind === EV.press || e.kind === EV.touch || e.kind === EV.down && [40, 41].includes(e.code) && free(e.code))), clicks = events.some(e => e.t < over.t && e.kind === EV.press)
  const why = `the round ended by frame ${over.t} ("${over.text}"), and for tools the next begins at once, without the closing screen (that screen alone: bones screenshot ${g} --until over)`, way = `As a player has it, from the title on: bones screenshot ${g} --menus --play "press Enter, …"`
  return late && !clicks ? `${why}: the ${late.kind === EV.down ? keyName(late.code) : 'click'} of frame ${late.t} met no button. ${way}` : { note: `${why}. ${way}` }
}
/// The round that ended last, as the kit notes it for tools: "2: Lost in the dark, 0 stars".
const roundOf = s => { const m = /^(\d+): (.*), (\d+ stars|won|lost)$/.exec(s?.notes?.['last round'] ?? ''); return m && { n: +m[1], won: m[3] === 'won' || parseInt(m[3]) > 0, text: `${m[2]}, ${m[3]}` } }
const UNTIL = 'lost, won or over (a round ends so) · "lives < 3" · "score changes" (a value or note that the game tells: bones state) · "goal door" (it is done) · "time >= 90" (seconds) · "log dressed" (a line with these words in its log)'
/// `--until`: the moment a picture waits for, as a test of the state after a step against the one before it.
export function moment(text) {
  const t = String(text).trim(), w = t.toLowerCase(), bare = x => x.trim().replace(/^(["'`])(.*)\1$/, '$2'), show = v => typeof v === 'number' ? n(v) : `"${v}"`, same = (a, b) => a.toLowerCase() === b.toLowerCase()
  const read = (s, k) => { if (same(k, 'time')) return (s.tick ?? 0) / 60; for (const part of [s.values, s.notes]) for (const [name, v] of Object.entries(part ?? {})) if (same(name, k)) return v }
  if (['lost', 'won', 'over'].includes(w)) return { round: true, says: w === 'over' ? 'a round ends' : `a round is ${w}`, met: (s, was) => { const r = roundOf(s); return r && r.n !== roundOf(was)?.n && (w === 'over' || r.won === (w === 'won')) ? `the round ended: "${r.text}"` : null } }
  let m = /^log\s+(?!changes$|[<>=!])(.+)$/i.exec(t); if (m) { const k = bare(m[1]).toLowerCase(); return { log: true, says: `a line with "${bare(m[1])}" in the log`, met: (s, was, log) => { const l = log?.split('\n').find(l => l.toLowerCase().includes(k)); return l === undefined ? null : `the log says: ${l.trim().slice(0, 160)}` } } }
  m = /^goal\s+(.+)$/i.exec(t); if (m) { const k = bare(m[1]), of = s => Object.entries(s.goals ?? {}).find(([name]) => same(name, k)); return { name: k, goal: true, known: s => !!of(s), says: `goal "${k}" is done`, met: s => of(s)?.[1] ? `goal "${of(s)[0]}" is done` : null } }
  m = /^(.+?)\s+changes$/i.exec(t); if (m) { const k = bare(m[1]); return { name: k, known: s => read(s, k) !== undefined, says: `${k} changes`, met: (s, was) => { const a = read(was, k), b = read(s, k); return a !== undefined && b !== undefined && a !== b ? `${k} went from ${show(a)} to ${show(b)}` : null } } }
  m = /^(.+?)\s*(<=|>=|!=|==|=|<|>)\s*(.+)$/.exec(t)
  if (m) {
    const k = bare(m[1]), op = m[2] === '==' ? '=' : m[2], v = bare(m[3]), x = Number(v), num = v !== '' && Number.isFinite(x); if (/[<>]/.test(op) && !num) throw new Refusal(`"${v}" in "${t}" is not a number`, `write: ${UNTIL}`)
    const test = b => typeof b === 'number' ? num && { '<': b < x, '<=': b <= x, '>': b > x, '>=': b >= x, '=': Math.abs(b - x) < 1e-6, '!=': Math.abs(b - x) >= 1e-6 }[op] : /^!?=$/.test(op) && same(String(b), v) === (op === '=')
    return { name: k, known: s => read(s, k) !== undefined, says: `${k} ${op} ${v}`, met: s => { const b = read(s, k); return b !== undefined && b !== null && test(b) ? `${k} is ${show(b)}` : null } }
  }
  throw new Refusal(`"${text}" is not a moment to wait for`, `write: ${UNTIL}`)
}
/// Game time that `--until` plays when no frame is given, and how often it looks: a value that flickers for a tick is still seen.
const LONG = 36000, EVERY = 2
/// Plays without drawing until the moment comes: { frame, hit, round, log }. For a line of the log it draws, as for a player: much loads only for a picture.
/// The input first, where there is any, then no key at all.
async function awaited(ctx, g, a) {
  if (!hasAgent(g)) throw new Refusal(`${g} has no link, so nothing in it can be waited for`, `film a time: bones screenshot ${g} --frame 600; or add engine/agent to it: docs/AGENTS_GUIDE.md`)
  const w = moment(a.until), t = await target(ctx, g, a.web), env = settings(g, a.env), i = await prepare(ctx, g, a, { ...t, env }), events = i?.events ?? [], most = Math.round(a.frame !== undefined ? range(a.frame, 1, 108000, 'frame') : Math.max(w.log ? LONG / 10 : LONG, (i?.frames ?? 0) + (w.log ? LONG / 10 : LONG / 2))), rounds = []
  return session(ctx, g, { ...t, size: sized(a.size), env }, async (l, r) => {
    const names = s => Object.keys(w.goal ? s.goals ?? {} : { ...s.values, ...s.notes }), kind = w.goal ? 'goal' : 'value or note'
    let was = await l.play(events, EVERY, { draw: w.log ? 'all' : 'none' })
    // A slip in a name is told at once, not after ten minutes of play. A name that is far from all others may come later, as a note does.
    if (w.name && !w.known(was)) { const near = nearest(w.name, names(was)); if (near.length) throw new Refusal(`${g} tells no ${kind} "${w.name}"; near it: ${near.join(', ')}`, `write: bones screenshot ${g} --until "${a.until.replace(w.name, near[0])}"`) }
    for (let at = EVERY; at < most;) {
      const to = Math.min(most, at + EVERY), s = await l.play(events, to, { from: at, draw: w.log || drawn(i) === 'all' && at < (i?.frames ?? 0) ? 'all' : 'none' }); at = to
      const o = roundOf(s); if (o && o.n !== roundOf(was)?.n) rounds.push(`"${o.text}" at ${(at / 60).toFixed(1)} s`)
      const hit = w.met(s, was, w.log && wholeLog(r)); if (hit) return { frame: at, hit, round: w.round, log: w.log && w.met }
      was = s
    }
    const s = { markers: {}, cues: {}, values: {}, notes: {}, goals: {}, ...was, ...(await l.ask('state')) }, told = describe(s).split('\n').filter(x => /^(values|notes|goals): /.test(x))
    throw new Refusal(`${w.says}: that did not happen in ${Math.round(most / 60)} s of play ${i ? 'after this input' : 'without any input'}`, [
      w.log ? 'a game writes such a line with app.log(TEXT)' : w.name && !w.known(s) ? `${g} tells no ${kind} "${w.name}"${names(s).length ? `, only: ${names(s).join(', ')}` : ''}. ${w.goal ? 'A goal' : 'A value'} of your own, every tick: ${w.goal ? `agent.goal("${w.name}", DONE)` : `agent.probe("${w.name}", NUMBER)`}` : null,
      rounds.length ? `rounds that ended: ${rounds.slice(0, 4).join('; ')}${rounds.length > 4 ? ` and ${rounds.length - 4} more` : ''}` : w.round ? `no round ended. A game on engine/kit ends one with k.ended or k.over; another game tells a value to wait for: --until "lives < 1"` : null,
      told.length ? `at the end: ${told.join('; ')}` : null,
      `lead it there: --play "hold W 3s" is played first, then no key; more time: --frame ${Math.min(108000, most * 3)}`
    ].filter(Boolean).join('\n'))
  })
}
/// Pictures at the given frames; works for every game. Returns { files, notes, state }.
async function film(ctx, g, a, frames) {
  const t = await target(ctx, g, a.web), size = sized(a.size), env = settings(g, a.env), files = frames.map(() => shotFile(ctx, g)), end = Math.max(...frames)
  // As a player has it: the title first. Without a window the kit would begin in the round, as it does for tools; and the closing screen of a
  // round that `until` found is filmed from the round on, tick for tick as the tool played it.
  if (a.menus && env.KIT_MENU === undefined) env.KIT_MENU = a.closing ? 'play' : 'title'
  const i = await prepare(ctx, g, a, { ...t, env })
  if (hasAgent(g) && !a.menus) return session(ctx, g, { ...t, size, env, shaders: true }, async (l, r, from) => {
    let at = from, state, over; const how = a.log ? 'all' : drawn(i)
    for (const k of frames.map((n, j) => j).sort((x, y) => frames[x] - frames[y])) { const n = Math.max(at, frames[k]); if (n > at) state = await l.play(i?.events ?? [], n, { from: at, draw: how, each: s => { if (s.notes?.['last round']) over ??= { t: s.tick, text: s.notes['last round'].replace(/^\d+: /, '') } } }); at = n; if (n === end && a.log) for (; at < end + 600 && !a.log(state, state, wholeLog(r)); at += EVERY) state = await l.play(i?.events ?? [], at + EVERY, { from: at, draw: how }); if (a.camera) await l.ask(`camera ${vec(a.camera, 6, 'camera').join(' ')}`); await l.ask('shot ' + files[k]) }
    state = { ...state, ...(await l.ask('state')) }; return { files, notes: [...await verdicts(ctx, r), ...over ? [unmet(g, i?.events ?? [], over, state.controls)] : []], state, said: logged(l.heard.take(state.tick ?? at), r, ctx.session.path('logs', `${g}-last.log`)) }
  }, i?.events.some(e => e.t < 1))
  if (a.camera && a.menus) throw new Refusal('camera and menus cannot be combined')
  if (a.camera) { const m = mute(g); throw new Refusal(`${g} has no free camera: ${m[0]}`, m[1]) }
  const script = i ? ctx.session.path('scripts', `${g}-${process.pid}-${Math.random().toString(36).slice(2, 8)}.txt`) : undefined; if (i) writeFileSync(script, toFile(i.events)); const notes = [], live = new Set(), stopAll = () => { for (const r of live) forget(r) }
  const begin = o => { if (ctx.signal?.aborted) throw new Refusal('cancelled'); const p = start(ctx.session, g, { ...t, size, env, script, plain: true, ...o }); live.add(p.r); return p }
  ctx.signal?.addEventListener('abort', stopAll); try {
  if (a.web) for (const [k, n] of frames.entries()) {
    const p = begin({ frames: n })
    try { const l = await Link.open(p.r, { dead: () => p.code !== undefined, say: teller(ctx) }); await l.ask(`frames ${n + 1}`); await l.ask('picture ' + files[k]); l.close(); notes.push(...complaints(p.r)) } finally { forget(p.r) }
  } else for (let k = 0; k < frames.length; k += 3) await Promise.all(frames.slice(k, k + 3).map(async (n, j) => {
    const p = begin({ frames: n, shot: files[k + j], shaders: n === end }), timer = setInterval(() => { if (!starting(p.r) && progress(p.r).age > 120000) forget(p.r) }, 1000); await p.exited; clearInterval(timer)
    const log = reason(p.r); notes.push(...await verdicts(ctx, p.r)); forget(p.r); if (ctx.signal?.aborted) throw new Refusal('cancelled'); if (p.code !== 0) throw new Refusal(`${g} stopped before frame ${n} (${p.sig || 'exit code ' + p.code})`, `read what it said:\n${log}`)
    if (!existsSync(files[k + j])) throw new Refusal(`${g} ended by itself and left no picture of frame ${n}`, `is it a game with a window that runs that long? It said:\n${log}`)
  })) } finally { ctx.signal?.removeEventListener('abort', stopAll); stopAll(); if (script) rmSync(script, { force: true }) }
  return { files, notes: gathered(notes), end }
}
/// What is worth a line but no fault of the game.
const asides = notes => notes.filter(n => n.note).map(n => '\nnote: ' + n.note).join('')
const verdict = (files, notes) => { const bad = [...files.map(f => { const s = suspicious(load(f)); return s && `${rel(f)}: ${s}` }).filter(Boolean), ...notes.filter(n => !n.note)]; return { ok: !bad.length, text: asides(notes) + (bad.length ? '\nPROBLEM ' + bad.join('\nPROBLEM ') : '') } }

const n = x => x === null ? 'NaN' : Number.isInteger(x) ? String(x) : Math.abs(x) >= 100 ? x.toFixed(1) : String(+x.toFixed(3)), pos = p => `(${p.slice(0, 3).map(n).join(', ')})`
/// The state of a game as a few lines of text.
function describe(s, part) {
  const o = [], list = (name, l) => { if (l.length) o.push(`${name}: ${l.join(', ')}`) }
  const near = Object.entries(s.markers).map(([k, m]) => ({ k, m, d: s.player ? Math.hypot(m[0] - s.player[0], m[1] - s.player[1], m[2] - s.player[2]) : 0 })).sort((a, b) => a.d - b.d), rows = near.map(({ k, m, d }) => `  ${k} ${pos(m)}${s.player ? ` ${d.toFixed(1)} m away` : ''}${m[3] ? ` "${m[3]}"` : ''}`)
  if (part === 'entities') return rows.length ? rows.join('\n') : 'no entities: the game names none with agent.marker or agent.entity'
  o.push(`tick ${s.tick} (${(s.tick / 60).toFixed(1)} s)${s.paused ? ', paused' : ''}${s.speed !== undefined && s.speed !== 1 ? `, speed ${n(s.speed)}` : ''}${s.size ? `, ${s.size.join('x')}` : ''}`)
  if (s.player) o.push(`player ${pos(s.player)} heading ${n(+(s.player[3] * 180 / Math.PI).toFixed(1))} degrees`)
  if (s.camera?.at && !s.camera.at.includes(null)) o.push(`camera ${pos(s.camera.at)}${s.camera.far ? `, ${n(+s.camera.far.toFixed(1))} m from the player` : ''}${s.camera.met ? `; "${s.camera.met}" stands between them and keeps it nearer` : ''}`)
  list('values', Object.entries(s.values).map(([k, v]) => `${k} ${n(v)}${s.ranges?.[k] ? ` [set ${n(s.ranges[k][0])}..${n(s.ranges[k][1])}]` : ''}`)); list('notes', Object.entries(s.notes).map(([k, v]) => `${k} "${v}"`)); list('goals', Object.entries(s.goals).map(([k, v]) => `${k} ${v ? 'done' : 'open'}`))
  if (s.commands) list('commands', Object.keys(s.commands)); if (s.controls) list('controls', Object.entries(s.controls).map(([k, v]) => `${k} ${keyName(v)}`))
  list('sounds', Object.entries(s.cues).map(([k, [c, , peak]]) => `${k} x${c}${peak < 0.001 ? ' SILENT' : ''}`)); if (rows.length) o.push('entities, nearest first:', ...rows); if (s.gpuErrors) o.push(`GPU ERRORS: ${s.gpuErrors}, the first of them above or in bones log`); return o.join('\n')
}
const live = (ctx, a) => Runs.need(ctx.session, a.game)
const seen = r => { if (r.blind) throw new Refusal(`${r.game} runs without drawing, so there is no picture`, `start it without --draw=false: bones run ${r.game}`); return r }
const liveShot = async (ctx, l, g, out) => { const f = shotFile(ctx, g, out); await l.ask('shot ' + f); return f }

/// `profile` with `web`: the game runs as fast as the screen asks, with a player's keys, not tick by tick over the link.
async function profileWeb(ctx, a) {
  game(a.game); const size = sized(a.size, '1280x720'), dpr = range(a.dpr ?? 1, 0.5, 4, 'dpr'), seconds = range(a.seconds ?? 10, 1, 100, 'seconds'), query = new URLSearchParams(settings(a.game, { ...tier(), ...a.env })).toString(); if (a.play !== undefined && a.script !== undefined) throw new Refusal('give play or script, not both')
  const dir = await page(ctx, a.game), crowded = gpuBusy(), m = await browser.measure(dir, { seconds, size, dpr, query, cold: a.cold, traced: true, play: a.script !== undefined ? readText(a.script) : a.play, signal: ctx.signal }), d = browser.digest(m), load = busy()
  const key = `${a.game}-${size}${dpr === 1 ? '' : '@' + dpr}-chrome${a.cold ? '-cold' : ''}`, base = join(ROOT, 'build/agent/baselines', key + '.json'), r = existsSync(base) ? browser.compare(JSON.parse(readFileSync(base, 'utf8')), d, !crowded, !load) : { bad: 0, text: 'no baseline yet; keep this one with --save' }, file = ctx.session.path('profile', key + '.json'); writeFileSync(file, browser.trace(m, a.game))
  if (a.save) { mkdirSync(join(base, '..'), { recursive: true }); writeFileSync(base, JSON.stringify(browser.keep(d))) }
  return { ok: !m.gpuErrors && !m.errors.length && (!r.bad || !!a.save), text: `${browser.report(d, a.game)}\n${r.text}${a.save ? `\nbaseline saved: ${rel(base)}` : ''}${[load, crowded].filter(Boolean).map(n => '\nnote: ' + n).join('')}\ntrace: ${rel(file)} (open in ui.perfetto.dev)` }
}

/// The ready screens that an idea asks for: a bag, a shop, abilities. Coins alone ask for no shop.
const screensFor = (idea, g) => understand(idea).needs.map(n => n.id === 'money' && !/\b(shop|store|buy|sell|trade|market|merchant)/i.test(idea) ? null : /`bones ui add my_game (\w+)`/.exec(n.use)?.[1]).filter(Boolean).map(n => `bones ui add ${g} ${n}`).join(', ')
/// What `new` says of an idea in which it knows no technique. The game is made all the same.
function unmatched(idea, kind, ready) {
  const { left } = understand(idea), ask = idea.length > 80 ? '"your idea"' : JSON.stringify(idea)
  if (ready && !left.length) return `The plan for it: bones guide ${ask}`
  return `Not matched, which is no fault: ${left.length ? left.join(', ') : 'no word of the idea names a ready technique'}${kind === undefined ? '; no kind of game either, so this is the plain starter (--kind picks one)' : ''}. The plan for it: bones guide ${ask}`
}

export const OPS = {
  review: (await import('./eye.mjs')).review({ GAME, WEB, SIZE, PLAY, ENV, OUT, target, session, film, sized, complaints }),
  list: { about: 'Games and engine packages with one line each.', args: {}, run: () => ({ text: 'games\n' + games().map(g => `  ${g}: ${summary('games/' + g)}${hasAgent(g) ? ' [observable]' : ''}`).join('\n') + '\npackages\n' + packages().filter(p => p.startsWith('engine/')).map(p => `  ${p}: ${summary(p)}`).join('\n') + '\norgans, modules that extend the engine\n' + packages().filter(p => p.startsWith('organs/')).map(p => `  ${p}: ${summary(p)}`).join('\n') }) },
  api: apiOp,
  docs: { about: 'Offline documentation. A symbol (gfx.Batch.push, Camera, agent) answers with exact signatures, fields and methods; other words search guides and doc comments.', args: { query: { type: 'string', pos: 0, rest: true, required: true, about: 'symbol, package or words' } }, run: (ctx, a) => { const t = a.query.trim() && search(a.query.slice(0, 200)); if (!t) throw new Refusal(`nothing found for "${a.query}"`, 'try one word, a type name, or a package name from: bones list; for the standard library: blood guide std'); return { text: t } } },
  new: {
    about: 'Creates games/NAME: with a kind a small complete game on engine/kit (world in a scene file, menus, sound, goals), without one the starter: a landscape, a walking hero, something to do.',
    args: { name: { type: 'string', pos: 0, required: true, about: 'small letters, digits and _' }, idea: ideaArg, kind: { type: 'string', about: `game to begin from: ${[...Object.keys(blood.kinds()), ...Object.keys(blood.BARE)].join(', ')}` }, empty: { type: 'boolean', about: 'for a game of your own: the same kind, wired and running, with nothing of another game in it; third without a kind' }, walk: { type: 'string', choices: ['keys', 'click'], about: 'with --kind world: click for a world walked with clicks and taps, which knows a player who comes back; always an empty one' } },
    run: (ctx, a) => lock('new', () => {
      if (a.walk === 'click') { if (a.kind !== undefined && blood.kindOf(a.kind) !== 'world') throw new Refusal(`--walk click is for shared worlds, not for ${a.kind}`, 'alone one walks with clicks in: bones new NAME --kind click'); a = { ...a, kind: 'world', empty: true } }
      const design = a.idea === undefined ? null : plan(a.idea); if ((a.kind === undefined ? design?.kind : blood.kindOf(a.kind)) in blood.BARE) a = { ...a, empty: true }
      // An empty game for an idea: the kind is the one its words name, and the answer is all there is to read before the first line.
      const told = design && a.empty ? answer(a.idea, { ops: OPS, feel: design.hits, skip: design.omit, kind: design.kind }) : null
      const kind = a.kind === undefined ? design?.kind ?? (a.empty ? told?.kind ?? 'third' : undefined) : blood.kindOf(a.kind)
      const settings = design && !a.empty ? settingsFor(kind, design) : []
      const lighting = design ? sceneSettings(kind, design) : []
      const to = blood.create(a.name, kind, settings, lighting, a.empty, a.walk, design && onMoon(a.idea)), where = HOME ? `${real(join(ROOT, to))}, a folder of its own: stand in it and call ${ENGINE}/tools/bones (AGENTS.md there says how)` : to, world = join(ROOT, to, 'assets/world.scene'), moon = a.empty && existsSync(world) && readFileSync(world, 'utf8').includes(MOON)
      const applied = [...moon ? [MOON] : [], ...settings.map(([key, , value]) => key + ' = ' + value), ...lighting.map(([block, field, value]) => block + ' ' + field + '=' + value)].join(', ')
      const screens = design ? screensFor(a.idea, a.name) : ''
      const tips = design ? (applied ? '\nApplied  ' + applied : '') + '\n' + (design.hits.length || design.omit.length || design.rules.length ? advice({ ...design, kind: undefined }) : unmatched(a.idea, kind, screens)) + (screens ? `\nReady screens for it, text files with their Blood: ${screens}` : '') : ''
      const main = `${to}/${a.name}.blood`
      if (told && wholes.includes(kind)) {
        // What the plan says of this idea alone: who the player is, the calls for what was asked, what is not ready. The rest of a plan is on the page.
        const lines = told.text.split('\n'), from = lines.findIndex(l => /^(What you asked for|Nothing ready for|Not understood)/.test(l)), to_ = lines.findIndex(l => l === 'Order of work'), own = [...lines.filter(l => /^Player: /.test(l)), ...(from < 0 ? [] : lines.slice(from, to_ < 0 ? lines.length : to_))].map(l => l.replace(/ \((?:see games\/|in the starter)[^)]*\)/g, ''))
        const all = wanted(a.idea), full = all.slice(0, 3), rest = all.slice(3).map(p => p.name)
        const why = a.kind !== undefined ? '' : told.kind === kind && !/do not say from where/.test(told.text) ? ', the kind your words name' : `; your words do not say from where it is seen (others: bones guide)`
        // The rules stand in what the plan says already.
        const more = own.includes('What you asked for, as rules') ? [] : design.rules
        return { text: [`made ${where}, an empty game of kind ${kind}${why}. This answer is all you read before you write.${applied ? '\nApplied  ' + applied : ''}`, ...(own.length ? ['', 'For your idea', ...own] : []), ...(design.hits.length || design.omit.length || more.length ? [advice({ ...design, rules: more, kind: undefined })] : []), '', core(kind, a.name, true, f => { const at = join(ROOT, to, f); return existsSync(at) ? readFileSync(at, 'utf8') : null }),
          ...(full.length ? ['', `Parts that your idea names${rest.length ? ` (also: tools/bones guide ${kind} ${rest.join(' ')})` : ''}:`, '', once(full.map(p => part(kind, p, a.name).text)).join('\n\n')] : [])].join('\n') }
      }
      const page = kind in blood.BARE ? `next: bones guide ${kind} says what to change, and how the playtester is told what to press; the game is ${main}, its head says where everything goes` : a.empty && wholes.includes(kind) ? `next: these are the files that bones guide ${kind} prints. If you have not read that page, read it now and not the files: it also names the parts to add` : null
      const next = page ?? (a.empty ? `next: read ${main} whole, ${readFileSync(join(ROOT, main), 'utf8').split('\n').length} lines: its head says where everything goes` : `next: edit ${main}${kind === undefined ? '' : ` and ${to}/assets/`}`)
      return { text: `made ${where}${a.empty ? `, an empty game of kind ${kind}` : design && kind ? ' from ' + kind : ''}${tips}\n${next}, then: bones check, bones screenshot ${a.name}, bones playtest ${a.name}${kind === 'world' ? `\nshared: bones run ${a.name} starts its server and a player, again another player, with --crowd 100 simulated ones` : ''}${blood.flat(a.name) ? `\nyour own art: put hero.png, hero.aseprite or level.tmx (Tiled) into ${to}/assets/, see it with: bones sprite show FILE, and play it with art.Shelf: bones guide art` : ''}${a.empty ? '' : `\na game of your own instead, with nothing of this one in it: bones new NAME --kind ${kind ?? 'KIND'} --empty`}` } })
  },
  check: { about: 'Type checks one game with only what it uses, or the whole workspace. Errors: file:line:col, reason, source line and fix. Of a game also every recipe, scene and level in source and assets. Its TELLS too, and whether every call of telemetry is named there. A wrong word, or the name of something that is not there (a sound, gesture, file, place, font …), comes with its line and the words that exist.', args: { game: { ...GAME, required: false } }, run: async (ctx, a) => {
    // The recipes of a game are read by a program that draws: without the fetched libraries it cannot be built, and that is said before a minute is spent.
    if (a.game) { game(a.game); blood.native('studio') }
    const text = await blood.check(ctx, a.game); if (!a.game) return { text }
    // A word that a sound or an effect does without is worth a line; anything else is a mistake that the game would hide behind flat land or a grey box.
    const { count, wrong, lost, untold, notes } = await misread(ctx, a.game), idle = wrong.filter(l => /^\S+ \w+ words: /.test(l)), bad = [...wrong.filter(l => !idle.includes(l)), ...lost, ...untold]
    const what = [[bad.length - lost.length - untold.length, 'mistake', 'in its recipes'], [untold.length, 'mistake', 'in what it tells'], [lost.length, 'name', `that point${lost.length > 1 ? '' : 's'} to nothing`]].filter(x => x[0]).map(([n, one, where]) => `${n} ${one}${n > 1 ? 's' : ''} ${where}`).join(' and ')
    if (bad.length) throw new Refusal(`${text}, but there ${bad.length === 1 ? 'is' : 'are'} ${what}\n${bad.slice(0, 16).join('\n')}${bad.length > 16 ? `\n… ${bad.length - 16} more` : ''}${idle.length ? '\n' + idle.join('\n') : ''}`)
    return { text: `${text}${count ? `, and ${count === 1 ? 'its recipe reads' : `its ${count} recipes read`} well` : ''}${[...idle, ...notes, ...told(judge(join(ROOT, 'games', a.game, 'assets')))].map(n => '\nnote: ' + n).join('')}` }
  } },
  test: { about: 'Runs the tests of one package, or of all.', args: { package: { type: 'string', pos: 0, about: 'engine/NAME, games/NAME or just NAME' }, name: { type: 'string', about: 'only tests whose title contains this' } }, run: async (ctx, a) => ({ text: await blood.test(ctx, a.package && pkg(a.package), a.name) }) },
  lint: { about: 'Style and correctness advice for our own files.', args: { package: { type: 'string', pos: 0, about: 'engine/NAME, games/NAME or just NAME' } }, run: async (ctx, a) => ({ text: await blood.lint(ctx, a.package && pkg(a.package)) }) },
  build: { about: 'Builds a game natively or, with web, for the browser, into this session\'s folder. To publish it: guide browser.', args: { game: GAME, web: WEB }, run: async (ctx, a) => { const p = await blood.build(ctx, a.game, a.web); return { text: `built ${rel(p)}${a.web ? `/ (index.html, host.js, game.wasm; serve the folder over http)\nplayers have WebGPU; a plainly started headless browser has not, and draws a smaller, plainer picture on the processor: no reason to change the game. What players see: bones screenshot ${a.game} --web, or launch() of tools/browser.mjs in a script of yours` : ''}` } } },
  screenshot: {
    about: 'Builds a game, plays input if given, and returns a picture. Reports refused shaders (also those that only a browser refuses) at their line, GPU errors, what the engine could not take of scenes, recipes and names, and black or flat pictures. Always starts fresh; look films the running game. What the game logged (`app.log`) ends the answer.',
    args: { game: GAME, frame: { type: 'number', about: 'frame to film, 60 per second; default 60, or just after the input' }, play: PLAY, script: SCRIPT, size: SIZE, web: WEB, full: FULL, env: ENV, camera: { type: 'string', about: 'free camera, eye and target: "x,y,z,x,y,z"' }, menus: { type: 'boolean', about: 'as a player has it: from the title (press Enter) to the closing screen; without it a tool starts in the round' }, until: { type: 'string', about: 'film the moment this happens: lost, won, over (a round ends) · "lives < 3" · "score changes" · "goal door" · "time >= 90" · "log dressed" (a line of its log). Input first, then no key' }, out: OUT },
    run: async (ctx, a) => {
      game(a.game); if (a.out) output(a.out, '.png'); ctx = trying(ctx, a)
      // `--menus` beside `--until` is taken, not refused: a round that ends is filmed as a player has it anyway, so the word asks for nothing more. Before any other
      // moment the round is played as a tool plays it, from its first tick, and the answer says so.
      const both = a.until !== undefined && a.menus; if (both) a = { ...a, menus: undefined }
      // A round that ended: the closing screen, as a player has it, has come in half a second later. Any other moment is filmed in the tick in which it was seen.
      const met = a.until !== undefined ? await awaited(ctx, a.game, a) : null; if (met?.round) a = { ...a, menus: true, closing: true }
      // What loads takes its own time, so the run that is filmed waits for the line once more.
      if (met?.log) a = { ...a, log: met.log }
      const i = input(a), f = met ? met.frame + (met.round ? 36 : 0) : Math.round(range(a.frame ?? (i ? i.frames + 6 : 60), 1, 108000, 'frame'))
      // `shot NAME` among the steps is a picture of that moment; one at the very end is the picture that is taken anyway.
      const marks = (i?.shots ?? []).filter(s => s.t < f), last = marks.at(-1)?.t >= (i?.frames ?? 0) - 1 ? marks.pop() : null, r = await film(ctx, a.game, a, [...marks.map(s => Math.max(1, s.t)), f]); let file = r.files.at(-1)
      if (a.out) { const o = output(a.out, '.png'); writeFileSync(o, readFileSync(file)); file = o } const all = [...r.files.slice(0, -1), file], v = verdict(all, r.notes)
      return { ok: v.ok, text: `${marks.map((s, k) => `${rel(all[k])}: shot ${s.name}, frame ${Math.max(1, s.t)}\n`).join('')}${rel(file)}: ${a.game} at frame ${met?.log ? r.state.tick : f}${met ? ` (${((met.log ? r.state.tick : f) / 60).toFixed(1)} s), ${met.hit}${met.round ? '; this is its closing screen, as a player has it' : both ? '; --menus was left out: before that moment the round is played as a tool plays it, from its first tick (a closing screen as a player has it: --until lost, won or over)' : ''}` : ''}${last ? `, shot ${last.name}` : ''}${a.web ? ', web' : ''}${r.state ? '\n' + describe(r.state) : ''}${r.said ?? ''}${v.text}`, images: all, state: r.state }
    }
  },
  sheet: {
    about: 'One picture with many moments (times) or many cameras (cameras, or orbit around the player).',
    args: { game: GAME, times: { type: 'string', about: 'seconds: "0.5,1,2,4"' }, cameras: { type: 'string', about: 'eye and target of each, "x,y,z,x,y,z", separated by ;' }, orbit: { type: 'number', about: 'number of cameras around the player' }, distance: { type: 'number', about: 'metres from the player for orbit, default 8' }, play: PLAY, script: SCRIPT, size: SIZE, web: WEB, full: FULL, env: ENV, out: OUT },
    run: async (ctx, a) => {
      game(a.game); if ([a.times, a.cameras, a.orbit].filter(x => x !== undefined).length > 1) throw new Refusal('choose one of times, cameras and orbit'); ctx = trying(ctx, a); const out = shotFile(ctx, a.game + '-sheet', a.out); let files, labels, notes
      if (a.cameras !== undefined || a.orbit !== undefined) {
        { const m = mute(a.game); if (m) throw new Refusal(`${a.game} has no free camera: ${m[0]}`, `use times; or ${m[1]}`) } if (a.orbit !== undefined) range(a.orbit, 2, 24, 'orbit')
        const t = await target(ctx, a.game, a.web), env = settings(a.game, a.env), i = await prepare(ctx, a.game, a, { ...t, env }); await session(ctx, a.game, { ...t, size: sized(a.size, '960x540'), env, shaders: true }, async (l, r) => {
          const s = await l.play(i?.events ?? [], i ? i.frames + 6 : 60, { draw: drawn(i) }), p = s.player?.every(x => x !== null) ? s.player : [0, 0, 0], d = a.distance ?? 8
          const cams = a.cameras !== undefined ? a.cameras.split(';').filter(x => x.trim()).map(c => vec(c, 6, 'each camera')) : Array.from({ length: Math.round(a.orbit) }, (_, k) => { const w = k / Math.round(a.orbit) * Math.PI * 2; return [p[0] + Math.sin(w) * d, p[1] + d * 0.45, p[2] + Math.cos(w) * d, p[0], p[1] + 0.6, p[2]] }); range(cams.length, 1, 24, 'the number of cameras')
          files = []; labels = []; for (const [k, c] of cams.entries()) { await l.ask('camera ' + c.join(' ')); files.push(await liveShot(ctx, l, a.game)); labels.push(a.orbit ? `${Math.round(k / cams.length * 360)} deg` : `cam ${k + 1}`) } notes = await verdicts(ctx, r)
        })
      } else { const times = (a.times ?? '0.25,1,2,3,4,6').split(',').map(x => { const v = Number(x); if (!(v >= 0) || x.trim() === '') throw new Refusal(`"${x}" is not a time in seconds`); return v }); range(times.length, 1, 24, 'the number of times'); const r = await film(ctx, a.game, { ...a, size: sized(a.size, '960x540') }, times.map(t => Math.max(1, Math.round(range(t, 0, 1800, 'a time') * 60)))); files = r.files; notes = r.notes; labels = times.map(t => `${t} s`) }
      const pics = files.map(load); save(out, sheet(pics, labels)); const bad = [...pics.map((x, i) => { const s = suspicious(x); return s && `${labels[i]}: ${s}` }).filter(Boolean), ...notes.filter(n => !n.note)]
      return { ok: !bad.length, text: `${rel(out)}: ${labels.length} pictures of ${a.game}: ${labels.join(', ')}${asides(notes)}${bad.length ? '\nPROBLEM ' + bad.join('\nPROBLEM ') : ''}`, images: [out] }
    }
  },
  compare: {
    about: 'Compares two pictures of the same size: share of changed pixels, where, and a picture with the changes in red.', args: { a: { type: 'string', pos: 0, required: true, about: 'PNG file' }, b: { type: 'string', pos: 1, required: true, about: 'PNG file' }, tolerance: { type: 'number', about: 'ignored difference per channel, 0..255, default 8' }, out: OUT },
    run: (ctx, a) => { const r = compare(load(inside(a.a)), load(inside(a.b)), range(a.tolerance ?? 8, 0, 255, 'tolerance')), out = shotFile(ctx, 'compare', a.out); if (!r.box) return { text: `same: no pixel differs by more than ${a.tolerance ?? 8}` }; save(out, r.image); return { text: `${(r.changed * 100).toFixed(r.changed < 0.01 ? 3 : 1)}% of the pixels changed, mean difference ${r.mean.toFixed(2)} of 255, inside x ${r.box[0]}..${r.box[2]}, y ${r.box[1]}..${r.box[3]}\n${rel(out)}`, images: [out] } }
  },
  run: {
    about: 'Starts a game that stays running for play, look, state, set, call, time and log. Without window it is headless and waits, paused at tick 0, for play or time. A shared world gets a server on this machine, and each further run another player.',
    args: { game: GAME, window: { type: 'boolean', about: 'a window that runs in real time, for a person to watch' }, crowd: { type: 'number', about: 'for a shared world (new --kind world): so many simulated players instead of one of your own' }, web: WEB, size: SIZE, env: ENV, draw: DRAW },
    run: async (ctx, a) => {
      game(a.game); if (a.draw === false && (a.window || a.web)) throw new Refusal('a window and a browser always draw', 'leave out --draw=false, or --window and --web'); if (a.window && a.web) throw new Refusal('window and web cannot be combined'); if (!hasAgent(a.game) && !a.window) throw new Refusal(`${a.game} has no link, so it cannot be driven while it runs`, `use screenshot, sheet or profile, open it with --window, or add engine/agent to it: docs/AGENTS_GUIDE.md`)
      // Nobody sees how fast a paused game is; a window is for a person.
      const env = { ...settings(a.game, a.env), ...ctx.tell ? { BONES_TELL: ctx.tell } : {} }, t = await target(a.window ? ctx : trying(ctx, a), a.game, a.web), shared = isWorld(a.game), world = shared && !env.REALM_URL
      if (a.crowd !== undefined && !world) throw new Refusal(`${a.game} has no server of its own to send a crowd to`, 'make a shared world with: bones new NAME --kind world'); if (a.crowd !== undefined) range(a.crowd, 1, 500, 'crowd')
      const old = shared ? [] : Runs.list(ctx.session).filter(r => r.game === a.game); for (const r of old) Runs.stop(ctx.session, r); let served = '', fresh
      if (world) {
        const exe = await blood.build(ctx, a.game, false), s = await serverOf(ctx, a.game, exe); Object.assign(env, s.env); fresh = s.fresh; served = `the server ${s.fresh ? 'has started' : 'is running'}: REALM_URL=${s.env.REALM_URL} REALM_KEY=${s.env.REALM_KEY}\n`
        if (a.crowd !== undefined) { crowd(ctx, a.game, exe, s.env, Math.round(a.crowd)); return { text: `${served}${Math.round(a.crowd)} simulated players are on their way\nnext: bones run ${a.game} --window, bones stop ${a.game}` } }
      }
      const p = start(ctx.session, a.game, { ...t, size: sized(a.size), env, headless: !a.window, paused: !a.window && !shared, lazy: !a.window, blind: a.draw === false }); Runs.keep(ctx.session, p.r)
      try { if (p.r.linked) { const l = await Link.open(p.r, { dead: () => p.code !== undefined, say: teller(ctx) }); await l.ask('state'); l.close() } else await Promise.race([p.exited, new Promise(r => setTimeout(r, 700))]); if (p.code !== undefined) throw new Refusal(`${a.game} stopped at once`, `read what it said:\n${reason(p.r)}`) } catch (e) {
        Runs.stop(ctx.session, p.r)
        // The server that was started for this player goes with them; one that ran before stays.
        if (fresh) { const parts = Runs.parts(ctx.session, a.game, 'server'); for (const r of parts) Runs.stop(ctx.session, r); e.message += '\nthe server that was started for it has been stopped too' }
        throw e
      }
      return { text: `${served}${p.r.id} is running (process ${p.r.pid})${a.window ? ' in a window' : `${a.web ? ', web' : ', headless'}${shared ? '' : ', paused at tick 0'}${a.draw === false ? ', drawing nothing' : ''}`}${old.length ? '; the older one was stopped' : ''}\nnext: bones play ${a.game} "hold W 2s"${a.draw === false ? '' : ', bones look'}, bones state, bones stop` }
    }
  },
  status: { about: 'Games running in this session.', args: {}, run: ctx => { const l = Runs.list(ctx.session); return { text: l.length ? l.map(r => `${r.id}: process ${r.pid}, ${r.part ?? (r.web ? 'web' : r.window ? 'window' : 'headless')}, ${Math.round((Date.now() - r.started) / 1000)} s${Object.keys(r.env).length ? ', ' + Object.entries(r.env).map(([k, v]) => `${k}=${v}`).join(' ') : ''}, log ${rel(r.log)}`).join('\n') : `nothing is running in session "${ctx.session.name}"` } } },
  stop: { about: 'Stops a running game, or all of this session.', args: { game: { type: 'string', pos: 0, about: 'game or run id; all when left out' } }, run: async (ctx, a) => { const l = Runs.list(ctx.session).filter(r => !a.game || a.game === 'all' || r.game === a.game || r.id === a.game); if (!l.length && a.game && a.game !== 'all') throw new Refusal(`${a.game} is not running`, 'see: bones status'); await Promise.all(l.map(closed)); for (const r of l) Runs.stop(ctx.session, r); for (const t0 = Date.now(); l.some(r => r.part && alive(r.pid)) && Date.now() - t0 < 10000;) await sleep(20); return { text: l.length ? `stopped ${l.map(r => r.id).join(', ')}` : 'nothing was running' } } },
  play: {
    about: 'Plays input. On the running game when there is one, else on a fresh one that is closed afterwards. Returns the state after it, what the game logged (`app.log`) and a picture.',
    args: { game: { ...LIVE, about: 'game name; the running one when left out' }, input: { type: 'string', pos: 1, about: HELP }, script: { ...SCRIPT, about: `${SCRIPT.about}: steps, or lines "frame kind code x y"; a gamepad in such lines: docs/CONTROLLERS.md` }, frame: { type: 'number', about: 'stop at this frame instead of the end of the input' }, fresh: { type: 'boolean', about: 'start a new game even if one runs' }, env: ENV, web: WEB, size: SIZE, out: OUT },
    run: async (ctx, a) => {
      const found = a.fresh || a.env ? null : Runs.find(ctx.session, a.game), r = a.web && !found?.web ? null : found; if (!r && !a.game) throw new Refusal('no game is running', 'name one: bones play GAME "hold W 2s"'); if (a.input === undefined && a.script === undefined) throw new Refusal('there is no input to play', HELP)
      // A thing to click is found while the game runs, so then a fresh one is played as a running one is.
      const things = a.script === undefined && parts(a.input).some(p => p.id) ? parts(a.input) : null; if (things && a.frame !== undefined) throw new Refusal('frame and "click thing" cannot be combined: how long it takes is not known before', 'leave out --frame'); for (const p of things ?? []) if (!p.id) compile(p)
      if (!r && !things) return OPS.screenshot.run(ctx, { game: a.game, play: a.script === undefined ? a.input : undefined, script: a.script, frame: a.frame, env: a.env, web: a.web, size: a.size, out: a.out })
      const on = async (l, r) => {
        const s = await l.ask('state'), real = !!r.env?.REALM_URL, play = (events, frames, o) => real ? inTime(l, events, frames, o) : l.play(events, frames, o), did = []; let i
        try {
          for (const p of things ?? [a.input]) if (p?.id) did.push(await clickThing(() => l.ask('state'), (n, events) => play(events, n, { draw: 'all' }), p)); else { i = input({ play: a.script === undefined ? p : undefined, script: a.script }, s.look); await play(i.events, Math.max(1, a.frame ?? i.frames), { draw: drawn(i) }) }
        } catch (e) { if (!s.paused && !l.closed) await l.ask('resume'); if (did.length) e.message += `\nbefore that: ${did.join('; ')}`; throw e }
        const after = await l.ask('state'), said = (did.length ? '\n' + did.join('\n') : '') + logged(l.heard.take(after.tick ?? 0), r, null); if (r.blind) return { ok: true, text: describe(after) + said }
        const f = await liveShot(ctx, l, r.game, a.out); if (!s.paused) await l.ask('resume'); const v = verdict([f], complaints(r)), between = i?.shots?.filter(x => x.t < i.frames - 1) ?? []
        return { ok: v.ok, text: `${describe(after)}${said}\n${rel(f)}${v.text}${between.length ? `\nshot ${between.map(x => x.name).join(', ')}: a running game gives one picture, after the last step. Pictures between: bones screenshot ${r.game} --play "…"` : ''}`, images: [f] }
      }
      if (r) return using(r, l => on(l, r))
      game(a.game); return session(ctx, a.game, { ...await target(trying(ctx, a), a.game, a.web), size: sized(a.size), env: settings(a.game, a.env) }, async (l, r) => { await l.ask('step 1 none'); return on(l, r) })
    }
  },
  look: {
    about: 'Films the running game as it is now, optionally from a free camera, which stays until camera "off".', args: { game: LIVE, camera: { type: 'string', about: 'eye and target, "x,y,z,x,y,z", or "off"' }, out: OUT },
    run: (ctx, a) => { const r = seen(live(ctx, a)), cam = a.camera === undefined ? null : a.camera === 'off' ? 'off' : vec(a.camera, 6, 'camera').join(' '); return using(r, async l => { if (cam) await l.ask('camera ' + cam); const f = await liveShot(ctx, l, r.game, a.out), v = verdict([f], complaints(r)); return { ok: v.ok, text: rel(f) + v.text, images: [f] } }) }
  },
  state: { about: 'Everything the running game shows about itself: player, values, goals, commands, controls, sounds, entities.', args: { game: LIVE, entities: { type: 'boolean', about: 'only the list of entities' } }, run: (ctx, a) => using(live(ctx, a), async l => ({ text: describe(await l.ask('state'), a.entities ? 'entities' : '') })) },
  set: { about: 'Changes a value the running game offers with agent.tune.', args: { name: { type: 'string', pos: 0, required: true, about: 'name of the value' }, value: { type: 'number', pos: 1, required: true, about: 'new value; it is clamped to the range of the game' }, game: { ...LIVE, pos: undefined } }, run: (ctx, a) => using(live(ctx, a), async l => ({ text: `${a.name} is ${n((await l.ask(`set ${a.value} ${a.name}`)).value)} from the next frame` })) },
  call: { about: 'Runs a command the game offers with agent.command, and one tick so that it takes effect.', args: { name: { type: 'string', pos: 0, required: true, about: 'name of the command' }, game: { ...LIVE, pos: undefined } }, run: (ctx, a) => using(live(ctx, a), async l => { await l.ask(`call ${a.name}`); const s = await l.ask('state'); if (s.paused) await l.ask('step 1 last'); return { text: `called ${a.name}\n${describe(await l.ask('state'))}` } }) },
  time: {
    about: 'Controls the clock of the running game.', args: { action: { type: 'string', pos: 0, required: true, choices: ['pause', 'resume', 'step', 'speed'], about: 'what to do' }, amount: { type: 'number', pos: 1, about: 'ticks for step (default 1), factor for speed (0.25 is slow motion)' }, game: { ...LIVE, pos: undefined } },
    run: (ctx, a) => { const r = live(ctx, a); if (a.action === 'resume' && !r.window && !r.web) throw new Refusal('a headless game has no real time to run in', 'advance it with: bones time step 60, or bones play'); if (a.action === 'speed' && a.amount === undefined) throw new Refusal('speed needs a factor', 'for example: bones time speed 0.25'); return using(r, async l => { if (a.action === 'step') { const s = await l.ask(`step ${range(Math.round(a.amount ?? 1), 1, 36000, 'step')} last`); return { text: describe(s) } } await l.ask(a.action === 'speed' ? `speed ${a.amount}` : a.action); return { text: `${a.action}${a.action === 'speed' ? ' ' + a.amount : ''}: ok` } }) }
  },
  log: { about: 'What a running game has printed.', args: { game: LIVE, lines: { type: 'number', about: 'how many from the end, default 40' }, filter: { type: 'string', about: 'only lines that contain this text' } }, run: (ctx, a) => { const t = readLog(live(ctx, a), a.filter ? 1e6 : range(Math.round(a.lines ?? 40), 1, 2000, 'lines')).split('\n').filter(l => !a.filter || l.includes(a.filter)).slice(-(a.lines ?? 40)).join('\n'); return { text: t.slice(-20000) || 'the log is empty' } } },
  profile: {
    about: 'Measures a game: CPU zones, GPU passes, percentiles, draws, allocations, memory; names the worst offender, compares with a saved baseline, writes a Chrome trace. With web the browser build as a player has it: loading, pauses and what ran in them, uploads, objects made while playing, and what holds it up (GPU, page thread, loading, pacing), with the first thing to try.',
    args: { game: GAME, seconds: { type: 'number', about: 'game time to measure, default 5; with web 10' }, size: { ...SIZE, about: 'default 1920x1080; with web 1280x720' }, play: PLAY, script: SCRIPT, web: WEB, env: ENV, cold: { type: 'boolean', about: 'with web: as on a first visit, nothing cached' }, dpr: { type: 'number', about: 'with web: pixels of the screen to one of the page, 2 on most laptops; default 1' }, save: { type: 'boolean', about: 'keep this measurement as the new baseline' } },
    run: async (ctx, a) => {
      if (a.web) return profileWeb(ctx, a); if (a.cold || a.dpr !== undefined) throw new Refusal('cold and dpr are for browsers', 'add --web')
      game(a.game); { const m = mute(a.game); if (m) throw new Refusal(`${a.game} cannot be measured: ${m[0]}`, `${m[1]}; zone_start and zone_end go around the parts of a frame`) } const size = sized(a.size, '1920x1080'), secs = range(a.seconds ?? 5, 0.5, 100, 'seconds'), env = settings(a.game, a.env), t = await target(ctx, a.game, false), i = await prepare(ctx, a.game, a, { ...t, env }), warm = 60, crowded = gpuBusy()
      const raw = await session(ctx, a.game, { ...t, size, env, lazy: false }, async l => { await l.play([], warm, { draw: 'all' }); await l.ask('profile start'); await l.play((i?.events ?? []).map(e => ({ ...e, t: e.t + warm })), warm + Math.round(i && a.seconds === undefined ? Math.max(30, i.frames) : secs * 60), { from: warm, draw: 'all' }); return l.ask('profile stop', { timeout: 60000 }) })
      const d = digest(raw), key = `${a.game}-${size}-native`, reg = regressions(key, d, !crowded), file = ctx.session.path('profile', key + '.json'); writeFileSync(file, trace(raw, a.game)); const saved = a.save ? `\nbaseline saved: ${saveBaseline(key, d)}` : ''
      return { ok: !reg.bad || !!a.save, text: `${report(d, `${a.game} ${size}`, raw)}\n${reg.text}${saved}${[busy(), crowded].filter(Boolean).map(n => '\nnote: ' + n).join('')}\ntrace: ${rel(file)} (open in ui.perfetto.dev)` }
    }
  },
  go: {
    about: 'After every edit of a game, in one call: check, its own tests, playtest and a picture of where the best run ended. A step that is wrong answers in full, and after a wrong check or test nothing else is run.',
    args: { game: GAME, play: { type: 'string', about: 'input for the playtest to play first, as in playtest' }, web: { type: 'boolean', about: 'playtest and picture of the browser build, too' }, full: { type: 'boolean', about: 'with the builds that players get and the whole search: a minute longer; before you hand a game in' } },
    run: async (ctx, a) => {
      game(a.game); const lines = [], head = t => t.split('\n')[0], left = step => { const all = ['check', 'tests', 'playtest', 'picture'], rest = all.slice(all.indexOf(step) + 1); return rest.length ? `\nnot run: ${rest.join(', ')}` : '' }
      // What does not need each other runs side by side: while the game is checked its tests are built, and the programs to play it with. Whoever finds a fault first ends the rest; the check has the first word.
      let tried = false; const over = new AbortController(), signal = AbortSignal.any([over.signal, ctx.signal].filter(Boolean)), quick = { ...ctx, signal, quick: !a.full, tried: () => { tried = true } }, begin = f => { const p = f(); p.catch(() => {}); return p }
      const stop = (step, e) => { over.abort(); unwanted(ctx.session); if (!e.refusal) throw e; return { ok: false, text: [`FAIL ${a.game}: ${step}`, ...lines, `${step}: ${e.message}`].join('\n') + left(step) } }
      if (PAGES) lines.push('on Windows playtest and picture are of the browser build: tools cannot play a native game there')
      const checked = begin(() => OPS.check.run({ ...ctx, signal }, { game: a.game })), tested = begin(() => blood.test({ ...ctx, signal }, pkg(a.game)))
      if (!PAGES && (!a.web || hasAgent(a.game))) begin(() => target(quick, a.game, false)); if (a.web) begin(() => target(quick, a.game, true))
      // The picture is of the end of the best run, a third of a second before its last frame: in that frame a round that was won is over, and for tools the next has begun. It is taken as soon as that run is known.
      let s, at; const film = best => { at = best?.frames > 40 ? best.frames - 20 : best?.frames; s = begin(() => OPS.screenshot.run(quick, { game: a.game, web: a.web, ...(at ? { script: best.replay, frame: at, env: best.env } : {}) })) }
      // Its game loads while the way is looked for.
      const soon = env => { target(quick, a.game, a.web).then(t => signal.aborted || ahead(ctx.session, a.game, paused({ ...t, size: sized(), env: settings(a.game, env), shaders: true }), true)).catch(() => {}) }
      const played = begin(() => OPS.playtest.run({ ...quick, best: film, soon }, { game: a.game, play: a.play, web: a.web, full: a.full }))
      try { lines.push('check: ' + (await checked).text.replace(/^ok: /, '')) } catch (e) { return stop('check', e) }
      let some = false; try { const t = await tested; some = /^not judged/m.test(t); lines.push('tests: ' + (/has no tests yet/.test(t) ? `none yet; a first one goes into games/${a.game}/${a.game}_tests.blood` : t.replace(/^ok: /, ''))) } catch (e) { return stop('tests', e) }
      // Played to its goals, where the game names any.
      let p = null, wrong = []; try { p = await played } catch (e) { if (!e.refusal || !/cannot be playtested/.test(e.message)) return stop('playtest', e); lines.push('playtest: left out, ' + head(e.message).replace(/^.*cannot be playtested: /, '')) }
      if (p) { const t = p.text.split('\n'), tail = t.findIndex(l => l.startsWith('best run: ')); if (p.ok) lines.push(`playtest: ${t[1]}`, ...t.slice(tail + 1)); else { wrong.push('playtest'); lines.push(...t.map((l, i) => i ? l : `playtest: ${l}`)) } }
      if (!s) film(p); try { s = await s } catch (e) { return stop('picture', e) } unwanted(ctx.session)
      if (s.ok) lines.push(`picture: ${head(s.text)}${at ? ', a moment before the end of the best run' : ''}`, ...(s.state?.notes?.interface ?? '').split('; ').filter(p => / overlap by /.test(p)).map(p => `on the screen: ${p}`)); else { wrong.push('picture'); lines.push(...s.text.split('\n').map((l, i) => i ? l : `picture: ${l}`)) }
      // The best run shows winning only; and a finished game is for a person.
      if (!wrong.length) { const st = s.state, value = Object.keys(st?.values ?? {}).find(k => !/ distance$|^autopilot$/.test(k)), ends = st?.notes?.['last round'] || st?.commands?.['menu over'], more = [ends && 'won', ends && value && `"${value} changes"`, '"NAME < 3"', '"goal NAME"', !ends && value && '"time >= 30"'].filter(Boolean).join(', ')
        lines.push(`a moment that this run does not pass: bones screenshot ${a.game} --until ${ends ? 'lost' : value ? `"${value} changes"` : '"time >= 30"'} (or ${more}; --play "hold W 2s" leads there first)`, PAGES ? `to play it yourself: bones build ${a.game} --web, then this serves it and says where: node -e "import('${pathToFileURL(join(ENGINE, 'tools/browser.mjs'))}').then(b => b.serve('${ctx.session.path('web', a.game).replaceAll('\\', '/')}')).then(s => console.log(s.home))"` : `to play it yourself: tools/bones run ${a.game} --window; in a browser: tools/build-web.sh ${a.game}, then python3 -m http.server -d build/web/${a.game} 8000 and open http://localhost:8000`) }
      return { ok: !wrong.length, text: [wrong.length ? `FAIL ${a.game}: ${wrong.join(', ')}` : `PASS ${a.game}: check, tests${some ? ' (not all could be judged)' : ''}, ${p ? 'playtest, ' : ''}picture`, ...lines, !tried ? 'played: the full builds, as players get them' : `played: QUICK builds, for trying only. Before you hand it in: bones go ${a.game}${a.web ? ' --web' : ''} --full`].join('\n'), images: [...s.images.slice(-1), ...(p?.images ?? [])].slice(0, 6) }
    }
  },
  playtest: {
    about: 'Plays the game by itself, thousands of ticks a second, towards its goals, and reports crashes, falls, stuck players, soft locks, dead controls, unreachable goals, silent sounds, slow frames, GPU errors, broken numbers and non-determinism, each with time, picture and a replayable input file, and what the game logged in the best run. With web the browser build must come to the same states.',
    args: { game: GAME, strategy: { type: 'string', choices: ['all', 'seek', 'climb', 'monkey', 'scripted'], about: 'all (default); seek walks to markers, climb searches at random for shorter distances, monkey presses anything, scripted only plays the input' }, play: PLAY, script: SCRIPT, seconds: { type: 'number', about: 'game time to try each goal for, default 60' }, spike: { type: 'number', about: 'a frame slower than this many ms is a spike, default 25' }, web: { type: 'boolean', about: 'also in the browser build: every control with real keys and pad, the best run, page and GPU errors' }, draw: DRAW, pad: { type: 'boolean', about: 'plays on a gamepad instead of the keys' }, paths: { type: 'boolean', about: 'also write where the player went in every run, as text' }, full: { type: 'boolean', about: 'looks for a way anew, though the one that won last time still wins' }, env: ENV },
    run: async (ctx, a) => {
      game(a.game); { const m = mute(a.game); if (m) throw new Refusal(`${a.game} cannot be playtested: ${m[0]}`, `${m[1]}. The playtester wants player, control, goal and marker, too. Without them: bones screenshot ${a.game} --play "hold W 1s"`) } if (a.strategy === 'scripted' && a.play === undefined && a.script === undefined) throw new Refusal('the scripted strategy needs play or script'); const env = settings(a.game, a.env); if (a.play !== undefined && a.script !== undefined) throw new Refusal('give play or script, not both')
      // Both builds run at once. What the browser lacks is said before either, not after minutes of the native one.
      if ((a.web || PAGES) && !driver()) throw new Refusal(...NO_DRIVER)
      const paged = a.web && target(ctx, a.game, true).then(t => t.web), web = PAGES ? await paged : paged || undefined; web?.catch?.(() => {}); const { exe } = PAGES ? {} : await target(ctx, a.game, false), r = await playtest(ctx, a.game, { exe, web, again: !a.full, draw: a.draw, pad: a.pad, paths: a.paths, env, strategy: a.strategy, seconds: range(a.seconds ?? 60, 5, 600, 'seconds'), spike: a.spike, script: a.script !== undefined ? readText(a.script) : a.play }); return { ok: r.ok, text: r.text, images: r.images.slice(0, 6), replay: r.replay, frames: r.frames }
    }
  },
  record: {
    about: 'Records many episodes of a game for models that learn worlds: varied players in varied worlds, with pictures, actions, exact labels and a recipe that makes each episode again. Needs game, check or again. Every option: bones record --help. The files: docs/WORLD_DATA.md',
    args: {
      game: { ...GAME, required: false }, check: { type: 'string', about: 'folder of a data set: looks for faults instead of recording' }, again: { type: 'string', about: 'folder of a data set: the same episodes once more, compared state by state, with other size or layers' },
      hours: { type: 'number', about: 'how much play, default 0.1' }, episodes: { type: 'number', about: 'how many episodes, instead of hours' }, length: { type: 'number', about: 'seconds of an episode, default 60' }, size: { type: 'string', about: 'WIDTHxHEIGHT of the pictures, default 256x256' },
      layers: { type: 'string', about: 'of rgb,depth,ids,classes,normals,flow,hud,sound, or none; default rgb' }, fps: { type: 'number', about: '60, 30, 20, 15, 12 or 10; default 20' }, players: { type: 'string', about: 'random, explore, goals, mix, with shares: explore=2,goals=1' },
      branches: { type: 'number', about: 'continuations of each moment, with other actions' }, seed: { type: 'number', about: 'another number gives another data set' }, jobs: { type: 'number', about: 'games at once' }, out: { type: 'string', about: 'folder to write, default data/GAME; the same command goes on where a stopped one ended' }
    },
    run: async (ctx, a) => {
      if ([a.game, a.check, a.again].filter(x => x !== undefined).length !== 1) throw new Refusal('record needs one of game, check and again'); if (a.game !== undefined) game(a.game)
      const words = a.game !== undefined ? [a.game] : a.check !== undefined ? ['--check', inside(a.check, ROOT, 'check')] : ['--again', inside(a.again, ROOT, 'again')]
      for (const k of ['hours', 'episodes', 'length', 'size', 'layers', 'fps', 'players', 'branches', 'seed', 'jobs']) if (a[k] !== undefined) words.push('--' + k, String(a[k])); if (a.out !== undefined) words.push('--out', inside(a.out, ROOT, 'out'))
      const b = await exec('tools/blood', ['build', 'recorder.main', '-o', 'build/record', '--release'], { signal: ctx.signal }); if (b.code) throw new Refusal(`the recorder does not build\n${b.all.slice(-2000)}`)
      const r = await exec('build/record', words, { signal: ctx.signal, timeout: 86400000 }); return { ok: r.code === 0, text: r.all.trim().split('\n').slice(-40).join('\n') }
    }
  },
  players: {
    about: 'Lets 1 to 5 scripted players (newcomer, explorer, hurried, rule_breaker) play a game with verbs, share a board, and report what is wrong: crashes, broken numbers, broken promises, falls out of the world, a figure that is stuck. A finding counts only when its inputs show it again in a fresh game; a goal nobody got to is a suspicion with a replay. What the players were not told stands at the end. Every option, also for your own programs as players: bones players --help.',
    args: {
      game: GAME, team: { type: 'string', about: 'roles with commas between, default all four' }, level: { type: 'string', choices: ['near', 'handbook', 'all'], about: 'what players are told; near (default): only what the figure sees, hears and remembers' }, minutes: { type: 'number', about: 'of play for each player, default 5' },
      round: { type: 'number', about: 'seconds of one round at most, default 300' }, seed: { type: 'number', about: 'other dice, other rounds; default 1' }, variant: { type: 'number', about: 'of the world, default 0' }, verbs: { type: 'string', about: '"go star; take star | explore": plays this and shows what the player is told after each |' },
      replay: { type: 'string', about: 'file of a finding, to see it again' }, out: { type: 'string', about: 'folder to write, default data/players/GAME' }
    },
    run: async (ctx, a) => {
      game(a.game); if (a.verbs !== undefined && a.replay !== undefined) throw new Refusal('give verbs or replay, not both')
      const words = [a.game]; for (const k of ['team', 'level', 'minutes', 'round', 'seed', 'variant', 'verbs']) if (a[k] !== undefined) words.push('--' + k, String(a[k])); for (const k of ['replay', 'out']) if (a[k] !== undefined) words.push('--' + k, inside(a[k], ROOT, k))
      const b = await exec('tools/blood', ['build', 'players.main', '-o', 'build/players', '--release'], { signal: ctx.signal }); if (b.code) throw new Refusal(`the players do not build\n${b.all.slice(-2000)}`)
      const r = await exec('build/players', words, { signal: ctx.signal, timeout: 86400000 }); return { ok: r.code === 0, text: r.all.trim().split('\n').slice(-60).join('\n') }
    }
  },
  ...MAKE, ...CHARACTER, ...LIBRARY, ...ORGAN, ...GRAFT, ...UI, ...FEATURE, ...TEAM, ...PUPPET, ...VIDEO, ...FONT, ...WORDS, ...PHONE, ...PACK,
  ...preflight({ session, target, complaints, shotFile }),
  guide
}
if (PAGES) for (const o of Object.values(OPS)) if (o.args.web && o !== OPS.build) { const run = o.run; o.run = (ctx, a) => run(ctx, a.window ? a : { ...a, web: true }) }

/// Checks arguments against the table. `loose` turns command line texts into numbers and booleans.
export function checked(name, args, loose) {
  const op = OPS[name], out = {}; if (args === null || typeof args !== 'object' || Array.isArray(args)) throw new Refusal(`${name} needs an object of arguments`)
  const usage = `${name} takes: ${Object.entries(op.args).map(([k, s]) => `${k}${s.required ? ' (required)' : ''}: ${s.type}`).join(', ') || 'nothing'}`
  for (const [k, v] of Object.entries(args)) {
    if (!Object.hasOwn(op.args, k)) { const near = nearest(k, Object.keys(op.args)); throw new Refusal(`${name} has no argument "${k}"${near.length ? '; near it: ' + near.join(', ') : ''}`, usage) } const s = op.args[k]; let x = v; if (x === undefined || x === null) continue
    if (loose && s.type === 'number' && typeof x === 'string' && x.trim() !== '' && Number.isFinite(Number(x))) x = Number(x)
    if (typeof x !== s.type || s.type === 'number' && !Number.isFinite(x) || Array.isArray(x)) throw new Refusal(`"${k}" of ${name} must be a ${s.type}, not ${JSON.stringify(v)?.slice(0, 60)}`, usage)
    if (s.type === 'string' && (x.length > 20000 || x.includes('\0'))) throw new Refusal(`"${k}" is too long or holds a zero byte`)
    if (s.choices && !s.choices.includes(x)) throw new Refusal(`"${k}" of ${name} must be one of ${s.choices.join(', ')}, not "${x}"${nearest(String(x), s.choices).length ? '; near it: ' + nearest(String(x), s.choices)[0] : ''}`, x === 'guide' && hasGuide(name) ? `the guide is the tool guide with the topic "${name}": bones guide ${name}` : undefined)
    out[k] = x
  }
  for (const [k, s] of Object.entries(op.args)) if (s.required && out[k] === undefined) throw new Refusal(`${name} needs "${k}": ${s.about.split('\n')[0]}`, usage)
  return out
}
export const pictureFor = file => { const im = load(file); if (im.w <= 1280) return readFileSync(file); const f = join(file + '.small.png'); save(f, shrink(im, 1280)); return readFileSync(f) }
