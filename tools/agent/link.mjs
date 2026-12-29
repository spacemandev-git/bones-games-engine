// Starts games and talks to them. A native game listens on a private Unix socket itself; a web game is held by
// web-host.mjs, which listens on the same kind of socket and passes the lines to the page.
import { PATIENCE } from './web-start.mjs'
import { spawn, spawnSync, execFileSync } from 'node:child_process'
import { connect as dial } from 'node:net'
import { randomBytes } from 'node:crypto'
import { tmpdir } from 'node:os'
import { join, basename, dirname } from 'node:path'
import { existsSync, mkdirSync, mkdtempSync, openSync, closeSync, readFileSync, statSync, writeFileSync, rmSync, readdirSync, lstatSync, realpathSync } from 'node:fs'
import { ROOT, Refusal, sleep, alive, killGroup, hasAgent, mute, rel } from './core.mjs'
import { chunks, shown } from './script.mjs'

// On Linux `ps` counts the start back from the clock on the wall, and says another second when that clock is set. The kernel's own count since the start of the machine stays.
const ticks = pid => { const s = readFileSync(`/proc/${pid}/stat`, 'utf8'); return `${readFileSync('/proc/sys/kernel/random/boot_id', 'utf8').trim()} ${s.slice(s.lastIndexOf(')') + 2).split(' ')[19]}` }
const WIN = process.platform === 'win32', began = pid => execFileSync('powershell', ['-NoProfile', '-Command', `(Get-Process -Id ${+pid}).StartTime.ToFileTimeUtc()`], { encoding: 'utf8' }).trim()
const born = pid => { try { return process.platform === 'linux' ? ticks(pid) : WIN ? began(pid) : execFileSync('ps', ['-o', 'lstart=', '-p', String(pid)], { encoding: 'utf8' }).trim() } catch { return '' } }
/// Without what a driver of Mesa for another graphics card says while all drivers are asked: it does not fit here, and nothing is wrong.
export const quiet = log => log.replace(/^TU: error: .*VK_ERROR_INCOMPATIBLE_DRIVER.*\n?/gm, '')
/// The whole of a log, from the first line: what goes wrong first is the cause. Of one that is too long, the first 6 MB and the last lines.
export const wholeLog = r => { try { const b = readFileSync(r.log), n = 6 << 20; return quiet(b.length <= n ? b.toString('utf8') : `${b.toString('utf8', 0, n)}\n${b.toString('utf8', b.length - 200000)}`) } catch { return '' } }
/// Lines that the engine writes at every start, not the game.
const OWN = /^\[bones|^bones: |^level: \d|^theme \w+: picked|^\s*$/
/// What a game wrote while it was played, by `app.log` and `g.k.app.log`: [[tick, text]], the tick being the one by which the line stood in the log.
/// What stands there when the link opens is from before the play.
export class Heard {
  constructor(r) { this.r = r; this.n = 0; this.lines = []; this.take(0, true) }
  take(tick, skip = false) { let all; try { all = readFileSync(this.r.log, 'utf8').split('\n') } catch { return this.lines } all.pop(); for (const l of all.slice(this.n)) if (!skip && !OWN.test(l)) this.lines.push([tick, l]); this.n = all.length; return this.lines }
}
/// The last lines of them for an answer, and where all of them are: the log is copied to `keep`, for that of a run goes with the run. '' when the game wrote nothing.
export function logged(lines, r, keep, n = 6) {
  if (!lines.length) return ''; let file = ''; if (keep) try { writeFileSync(keep, wholeLog(r)); file = keep } catch {}
  const t = k => `${(k / 60).toFixed(1)} s`.padStart(7), cut = l => l.length > 160 ? l.slice(0, 157) + '…' : l
  return `\nlogged by the game${lines.length > n ? `, the last ${n} of ${lines.length} lines` : ""}, with the time of the game:\n${lines.slice(-n).map(([k, l]) => `${t(k)}  ${cut(l)}`).join('\n')}${file ? `\nthe whole log: ${rel(file)}` : keep === null ? `\nall of it: bones log ${r.game}` : ''}`
}
/// The same from the console of a page, whose lines are "+812ms log text".
export function loggedOnPage(text, file, n = 6) {
  const lines = text.split('\n').map(l => /^\+(\d+)ms log (.*)$/.exec(l)).filter(m => m && !OWN.test(m[2])); if (!lines.length) return ''
  return `logged by the game${lines.length > n ? `, the last ${n} of ${lines.length} lines` : ''} (by the time since the page was opened):\n${lines.slice(-n).map(m => `${(m[1] / 1000).toFixed(1).padStart(5)} s  ${m[2].length > 160 ? m[2].slice(0, 157) + '…' : m[2]}`).join('\n')}`
}
export const readLog = (r, n = 12) => { try { return quiet(readFileSync(r.log, 'utf8')).trimEnd().split('\n').slice(-n).join('\n') } catch { return '' } }

/// Traps whose own words do not say what to change in the game: how they read, and what to do. One line more for each that somebody met.
const TRAPS = [[/^blood trap: bounds_check in ui:ui\.\S+ at \S+: index \d+ out of bounds for len 0/m, 'the interface was called in a picture that is not drawn. In `frame` put all that calls `k.ui` (hud, captions, buttons) behind `if !g.k.drawing() { return }`. A page over the round: `g.k.lay_aside(true)`, then draw it while `g.k.aside`'],
  // A browser says no more than this word, not even where.
  [/(^|error:? |stopped: )(RuntimeError: )?unreachable$/m, 'the game trapped, for instance at an index past the end or a number too large, and a browser does not say where. Play the same natively, which names the file and the line: `tools/bones screenshot GAME --play "..."`. If only the browser stops: its files come later there, so what they fill is still empty in the first pictures. Read and draw it, the score and the map too, only `if g.level.ready`']]
/// What to do about the trap in a log, or ''.
export const remedy = log => TRAPS.find(([re]) => re.test(log))?.[1] ?? ''
/// The lines of a log that explain why a game ended, else its last ones, and what to do about a trap that is known.
export const reason = r => { const l = wholeLog(r).trimEnd().split('\n'), hit = l.filter(x => /^\[bones|^bones: |^blood (trap|failure)|page error|no Chromium/.test(x)); const cure = remedy(l.join('\n')); return (hit.length ? [...new Set(hit)].slice(0, 5) : l.slice(-8)).join('\n') + (cure && `\nThat is: ${cure}`) || '(it is empty)' }

/// Where a run listens. Node has no Unix sockets on Windows: there it is a named pipe, called like the folder of the run. Native games open no link on Windows.
const sockOf = dir => WIN ? `\\\\.\\pipe\\${basename(dir)}` : join(dir, 's')

// Games of this process that nobody asked to keep: they end with it.
const mine = new Set(); process.on('exit', () => { for (const r of mine) forget(r) })

/// Starts a built game. Options: exe or web (folder), size, env, headless, paused, script, frames, shot, idle, assets (another folder than the game's), blind (natively without a graphics card), child (cmd, args and env of a program that starts the game elsewhere, see ios.mjs), given (a folder that a page finds as given/), plain (nobody listens: the game has its title and its closing screens, as for a player).
/// The record it returns is plain data: any process that can read it can connect.
/// Where a native run leaves its shaders when it is started with `shaders`.
export const shaderFile = r => join(r.dir, 'shaders')
/// `first`: something is pressed in the first tick, so one that has played it already is of no use.
export function start(session, game, o, first) {
  const early = shelf.get(wordsOf(session, game, o))?.shift(), good = early && early.code === undefined && !(first && early.up); if (early && !good) forget(early.r); return good ? early : begin(session, game, o)
}
// Runs that were begun before anybody wanted them.
const shelf = new Map(), wordsOf = (session, game, o) => JSON.stringify([session.dir, game, o])
/// Begins a run that will be wanted soon and takes its time to load: `start` with the same words hands it out. End with `unwanted`, which ends what nobody took.
/// As many as `n` stand ready then, however often it is asked for. With `load` it also plays the first tick, in which a game loads: `loaded` then says from which tick on it is to be played.
export function ahead(session, game, o, load, n = 1) {
  const k = wordsOf(session, game, o); if (!shelf.has(k)) shelf.set(k, [])
  while (shelf.get(k).length < n) { const p = begin(session, game, o); shelf.get(k).push(p); if (load) firstTick(p) }
}
function firstTick(p) {
  p.up = Link.open(p.r, { dead: () => p.code !== undefined }).then(async l => { try { await l.ask('step 1 none'); return 1 } finally { l.close() } }); p.up.catch(() => {})
}
export const loaded = p => p.up ?? 0
export function unwanted(session) { for (const [k, l] of shelf) if (JSON.parse(k)[0] === session.dir) { shelf.delete(k); for (const p of l) forget(p.r) } }
/// The quality that was set for all games, as `tools/bones measure` does.
export const tier = () => process.env.BONES_QUALITY ? { BONES_QUALITY: process.env.BONES_QUALITY } : {}
function begin(session, game, o) {
  const id = `${game}-${randomBytes(3).toString('hex')}`, dir = mkdtempSync(join(tmpdir(), 'bones-')), token = randomBytes(24).toString('hex'), sock = sockOf(dir), log = session.path('logs', id + '.log'), save = session.path('save', id, 'x').slice(0, -2)
  mkdirSync(save, { recursive: true }); const assets = o.assets ?? join(ROOT, 'games', game, 'assets')
  const set = { ...tier(), ...o.env, ...(o.size ? { BONES_SIZE: o.size } : {}), ...(o.headless !== false ? { BONES_HEADLESS: '1' } : {}), ...(o.paused ? { BONES_PAUSED: '1' } : {}), ...(o.lazy ? { BONES_LAZY: '1' } : {}), ...(o.blind ? { BONES_DRAW: '0' } : {}), ...(o.frames ? { BONES_FRAMES: String(o.frames) } : {}) }
  const env = { ...process.env }; for (const k of Object.keys(env)) if (/^(BONES|REALM)_/.test(k) && k !== 'BONES_GPU') delete env[k]
  env.BONES_MEASURING = '1'  // whoever starts it has waited
  if (o.web || !o.plain) Object.assign(env, { BONES_LINK: sock, BONES_LINK_TOKEN: token })
  let cmd = o.exe, args = o.args ?? []
  if (o.web) { cmd = process.execPath; args = [join(ROOT, 'tools/agent/web-host.mjs')]; env.BONES_WEB = JSON.stringify({ dir: o.web, set: { ...set, ...(hasAgent(game) && !o.plain ? { BONES_LINK: '1', BONES_LINK_IDLE: '0' } : {}) }, size: o.size || '1280x720', script: o.script, assets, save, given: o.given, library: realpathSync(join(ROOT, 'library')) }) }
  else { Object.assign(env, set, { BONES_SAVE: save, BONES_LINK_IDLE: String(o.idle ?? 900) }); if (existsSync(assets)) env.BONES_ASSETS = assets; if (o.shaders) env.BONES_SHADERS = shaderFile({ dir }); if (o.script) env.BONES_SCRIPT = o.script; if (o.shot) env.BONES_SHOT = o.shot }
  // In a simulator the game is no child of ours: its own files, saves and size stay, and settings reach it under the name that simctl hands on.
  if (o.child) { cmd = o.child.cmd; args = o.child.args; for (const k of ['BONES_ASSETS', 'BONES_SAVE']) delete env[k]; for (const k of Object.keys(env)) if (/^BONES_/.test(k)) env['SIMCTL_CHILD_' + k] = env[k]; Object.assign(env, o.child.env) }
  const fd = openSync(log, 'w', 0o600), p = spawn(cmd, args, { cwd: ROOT, env, stdio: ['ignore', fd, fd], detached: true, outlives: !!o.web || o.part === 'browser' }); closeSync(fd)
  const r = { id, game, pid: p.pid, sock, token, log, dir, save, web: !!o.web, blind: !!o.blind && !o.web, window: o.headless === false && !o.web, part: o.part, linked: !o.part && (!!o.web || hasAgent(game) && !o.plain), started: Date.now(), env: o.env || {} }
  const state = { r, code: undefined, sig: null, exited: null }; mine.add(r)
  state.exited = new Promise(ok => { p.on('error', e => { state.code = 127; state.sig = e.message; ok(state) }); p.on('exit', (code, sig) => { state.code = code; state.sig = sig; ok(state) }) })
  return state
}
/// Native games turn SIGTERM into a quit event they may never read, so they are killed; the web host closes its browser first,
/// and the server of a world saves it.
export function discard(r) { mine.delete(r); if (r.pid > 1) killGroup(r.pid, r.web || r.part ? 'SIGTERM' : 'SIGKILL'); rmSync(r.dir, { recursive: true, force: true }); rmSync(r.save, { recursive: true, force: true }) }
/// Removes the logs of finished one-off runs.
export const forget = r => { discard(r); rmSync(r.log, { force: true }) }

// A saved record can outlive its process or be copied from another session. Only clean up
// a private directory that still holds our original record of this run.
const owner = (s, r) => JSON.stringify([s.dir, r.id, r.pid, r.born, r.token])
function owns(s, r, file) {
  if (!Number.isSafeInteger(r.pid) || r.pid <= 1 || !/^[a-zA-Z0-9_-]+-[0-9a-f]{6}$/.test(r.id) ||
      file !== r.id + '.json' || !/^[0-9a-f]{48}$/.test(r.token)) return false
  if (r.save !== join(s.dir, 'save', r.id) || r.log !== join(s.dir, 'logs', r.id + '.log') ||
      r.sock !== sockOf(r.dir) || !/^bones-[a-zA-Z0-9]{6}$/.test(basename(r.dir))) return false
  const marker = join(r.dir, '.owner')
  return realpathSync(dirname(r.dir)) === realpathSync(tmpdir()) && lstatSync(r.dir).isDirectory() &&
    lstatSync(marker).isFile() && readFileSync(marker, 'utf8') === owner(s, r) &&
    [join(s.dir, 'run'), dirname(r.save), dirname(r.log)].every(d => realpathSync(d) === d)
}

/// Records of running games, so that later commands and other processes find them.
export const Runs = {
  file: (s, id) => s.path('run', id + '.json'),
  keep(s, r) {
    r.born = born(r.pid)
    writeFileSync(join(r.dir, '.owner'), owner(s, r), { flag: 'wx', mode: 0o600 })
    writeFileSync(this.file(s, r.id), JSON.stringify(r), { flag: 'wx', mode: 0o600 })
    mine.delete(r)
  },
  list(s) {
    const d = join(s.dir, 'run'); if (!existsSync(d)) return []
    const runs = []
    for (const f of readdirSync(d).filter(f => f.endsWith('.json'))) {
      const file = join(d, f)
      try {
        const r = JSON.parse(readFileSync(file, 'utf8'))
        if (!owns(s, r, f)) throw new Error('run ownership does not match')
        if (alive(r.pid)) {
          if (!r.born || born(r.pid) !== r.born) throw new Error('process start time does not match')
          runs.push(r)
        } else {
          rmSync(r.dir, { recursive: true, force: true })
          rmSync(r.save, { recursive: true, force: true })
          rmSync(file, { force: true })
        }
      } catch (e) { console.warn(`bones: leaving ${file} alone (${e.message})`) }
    }
    return runs.sort((a, b) => a.started - b.started)
  },
  /// The servers or crowds of a shared world, see world.mjs.
  parts(s, g, part) { return this.list(s).filter(r => r.game === g && r.part === part) },
  /// The live run a command means: by game or id; the only one when nothing is named.
  find(s, name) { const all = this.list(s).filter(r => !r.part), hit = name ? all.filter(r => r.id === name || r.game === name) : all; return hit.at(-1) },
  need(s, name) { const r = this.find(s, name); if (!r) throw new Refusal(`${name || 'no game'} is ${name ? 'not ' : ''}running in session "${s.name}"`, `start it with: bones run ${name || 'GAME'}`); return r },
  stop(s, r) {
    if (!mine.has(r)) {
      if (!owns(s, r, r.id + '.json')) throw new Refusal('run ownership does not match')
      if (alive(r.pid) && (!r.born || born(r.pid) !== r.born)) throw new Refusal('process start time does not match')
    }
    discard(r); rmSync(this.file(s, r.id), { force: true })
  }
}

/// How long a start may stand still before it counts as hung. One shader can take macOS minutes on a busy machine.
const STALL = 600000
/// How far a native game has come: pipelines compiled, whether it has drawn a frame, and ms since the last of either.
export function progress(r) { try { const f = r.sock + '.start', [n, d] = readFileSync(f, 'utf8').split(' ').map(Number); return { n, drawn: d === 1, age: Date.now() - statSync(f).mtimeMs } } catch { return { n: 0, drawn: false, age: Date.now() - r.started } } }
/// True while a game that has not drawn yet may still be compiling.
export const starting = r => { const s = progress(r); return !r.web && !s.drawn && s.age < STALL }
export const waitingFor = r => `${r.game}: ${Math.round((Date.now() - r.started) / 1000)} s, waiting for ${r.web ? 'the browser to load it' : r.blind ? 'it to load' : `the system to compile its shaders (${progress(r).n} pipelines ready); later starts are faster`}`
/// Shows such a line: to an MCP client or a terminal through `ctx`, else as plain text.
export const teller = ctx => t => { ctx.progress?.(t); if (!process.stderr.isTTY) process.stderr.write(t + '\n') }

/// Speaks to one game. Requests may be sent without waiting; replies come back in order.
export class Link {
  /// Waits as long as the game lives and its start makes progress; `say` hears every 10 s what it waits for. Gives up on a
  /// browser after `timeout`, a little later than web-host.mjs, which knows more, and on a game that has drawn frames for 10 s without opening its link.
  static async open(r, { timeout = PATIENCE + 60000, dead, say = teller({}) } = {}) {
    if (!r.linked) { const m = mute(r.game); throw new Refusal(`${r.game} has no link, so it can only be started, filmed and stopped${m ? `: ${m[0]}` : ''}`, m?.[1]) }
    for (let t0 = Date.now(), told = t0; ;) {
      if (dead?.() || !alive(r.pid)) throw new Refusal(`${r.game} stopped before it could be reached`, `read its log:\n${reason(r)}`)
      const s = await new Promise(ok => { if (!WIN && !existsSync(r.sock)) return ok(null); const c = dial(r.sock); c.once('connect', () => ok(c)); c.once('error', () => ok(null)) })
      if (s) { const l = new Link(r, s, say); s.write(r.token + '\n'); return l }
      const now = Date.now(), at = progress(r)
      if (at.drawn && at.age > 10000) throw new Refusal(`${r.game} draws frames but did not open its link`, `check that it calls Agent.open and agent.begin. Log:\n${readLog(r)}`)
      if (r.web ? now - t0 > timeout : !at.drawn && !starting(r)) throw new Refusal(`${r.game} did not open its link: nothing has happened for ${Math.round((r.web ? now - t0 : at.age) / 1000)} s`, `it compiled ${at.n} shader pipelines and drew no frame. Log:\n${readLog(r)}`)
      if (now - told > 10000) { told = now; say(waitingFor(r)) }
      await sleep(4)
    }
  }
  constructor(r, s, say) {
    this.ticker = setInterval(() => { if (this.wait.size && starting(r)) say(waitingFor(r)) }, 10000).unref()
    this.r = r; this.s = s; this.n = 0; this.wait = new Map(); this.closed = false; this.heard = new Heard(r); let buf = []
    s.on('data', d => { let i, from = 0; while ((i = d.indexOf(10, from)) >= 0) { buf.push(d.subarray(from, i)); const line = Buffer.concat(buf).toString('utf8'); buf = []; from = i + 1; this.take(line) } if (from < d.length) buf.push(d.subarray(from)) })
    s.on('error', () => {}); s.on('close', () => { this.closed = true; clearInterval(this.ticker); for (const w of this.wait.values()) { clearTimeout(w.timer); w.no(this.gone()) } this.wait.clear() })
  }
  gone() { const e = new Refusal(`${this.r.game} stopped while it was being used`, `read its log:\n${reason(this.r)}`); e.gone = true; return e }
  take(line) { let m; try { m = JSON.parse(line) } catch { return } const w = this.wait.get(m.id); if (!w) return; this.wait.delete(m.id); clearTimeout(w.timer); m.ok ? w.ok(m) : w.no(new Refusal(m.error)) }
  ask(request, { timeout = 120000 } = {}) {
    const p = this.r.phone, to = p?.at && typeof p === 'object' && /^shot (.+)$/.exec(request)?.[1]
    if (to && to !== p.at) return this.ask('shot ' + p.at, { timeout }).then(m => { if (p.udid) { if (spawnSync('/usr/bin/xcrun', ['devicectl', '--quiet', 'device', 'copy', 'from', '--device', p.udid, '--domain-type', 'appDataContainer', '--domain-identifier', p.id, '--source', `tmp/${p.at}`, '--destination', to], { env: { ...process.env, ...p.env } }).status) throw new Refusal('the picture did not come from the phone'); return m }
      const g = spawnSync(p.adb, ['-s', p.serial, 'exec-out', 'run-as', p.id, 'cat', p.at], { maxBuffer: 1 << 28 }); if (!g.stdout?.length) throw new Refusal('the picture did not come from the phone'); writeFileSync(to, g.stdout); return m })
    if (this.closed) return Promise.reject(this.gone())
    if (/[\r\n]/.test(request)) return Promise.reject(new Refusal('a request may not contain line breaks'))
    const id = ++this.n
    return new Promise((ok, no) => {
      // A game may open its link first and compile afterwards: then the clock starts when it has drawn.
      const w = { ok, no }, late = () => { if (starting(this.r)) { w.timer = setTimeout(late, 5000); return } this.wait.delete(id); no(new Refusal(`${this.r.game} did not answer "${request.slice(0, 40)}" within ${timeout / 1000} s`, 'it may hang in a loop or be busy for another command; look at the log, then: bones stop')) }
      w.timer = setTimeout(late, timeout); this.wait.set(id, w); this.s.write(`${id} ${request}\n`)
    })
  }
  /// Plays events for `frames` ticks and returns the last state. draw: none, last, all, or settle, which draws the last 24 so that a picture looks as it does to a player.
  async play(events, frames, { from = 0, draw = 'settle', each } = {}) {
    const lit = draw === 'all' ? [] : shown(events); if (draw === 'settle') lit.push([Math.max(from, frames - 24), frames])   // a page plays ticks that nobody sees at once, but drawn ones at the pace of the screen: so these go by themselves
    let last, t = from; const list = chunks(events, frames, from, lit.flat()), all = list.map(([n, e], i) => { const how = lit.some(([a, b]) => t >= a && t < b) ? 'all' : (draw === 'last' || draw === 'settle') && i < list.length - 1 ? 'none' : draw; t += n; const p = this.ask(`step ${n} ${how} ${e}`, { timeout: 600000 }); p.catch(() => {}); return p })
    for (const p of all) { last = await p; this.heard?.take(last?.tick ?? 0); each?.(last) } return last
  }
  close() { this.s.destroy() }
}
/// Connects, runs `f`, disconnects.
export async function using(r, f) { const l = await Link.open(r); try { return await f(l) } finally { l.close() } }
