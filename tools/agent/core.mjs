// Shared ground: the workspace, refusals, sessions, locks, child processes.
import { spawn, spawnSync, execFileSync } from 'node:child_process'
import { mkdirSync, lstatSync, readdirSync, readFileSync, existsSync, realpathSync, writeFileSync, openSync, closeSync, rmSync, statSync, renameSync, linkSync } from 'node:fs'
import { join, resolve, dirname, relative, isAbsolute, normalize, sep } from 'node:path'
import { createHash } from 'node:crypto'; import { fileURLToPath } from 'node:url'
import { loadavg, availableParallelism } from 'node:os'; import { alive, quiet } from '../quiet.mjs'; import { files } from '../files.mjs'
export { alive }

/** The folder of the engine these tools belong to. */
export const ENGINE = realpathSync(join(dirname(fileURLToPath(import.meta.url)), '../..'))
/** Where everything lies as it does in the engine: its own folder, or for a game elsewhere the workspace that place.mjs made for it. */
export const ROOT = process.env.BONES_PLACE || ENGINE
/** The folder of such a game, or of the workspace it is in; '' for games of the engine. */
export const HOME = process.env.BONES_PLACE ? readFileSync(join(ROOT, 'place'), 'utf8') : ''
const under = (f, d) => f === d || f.startsWith(d + sep), build = join(HOME || ROOT, 'build')
/// Folders that such a workspace only links to, and what they are called in it; the longest first.
let known; export const relink = () => { known = undefined }
const links = () => known ??= [[build, 'build'], ...readdirSync(join(ROOT, 'games')).map(n => [real(join(ROOT, 'games', n)), `games/${n}`]).filter(([d]) => under(d, HOME) && !under(d, ENGINE)).sort((a, b) => b[0].length - a[0].length), [ENGINE, '']]
/** The version of the engine this copy holds. */
export const VERSION = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).version
export const sleep = ms => new Promise(r => setTimeout(r, ms))

/// An answer that is "no": what is wrong and what to do about it. Never a stack trace.
export class Refusal extends Error { constructor(why, todo) { super(todo ? `${why}\nDo: ${todo}` : why); this.refusal = true } }

/// The names nearest to a word: a slip of the finger, a shared part, or the same beginning. At most three.
export function nearest(word, list) {
  const w = String(word).toLowerCase(), ends = s => s.replace(/^.*\//, '').replace(/\.\w+$/, ''), bits = s => ends(s.toLowerCase()).split(/[^a-z0-9]+/).filter(x => x.length > 2), mine = bits(w)
  const far = (a, b) => { let o = [], p = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { const q = [i]; for (let j = 1; j <= b.length; j++) { q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) q[j] = Math.min(q[j], o[j - 2] + 1) } o = p; p = q } return p[b.length] }
  const score = n => { const a = ends(w), z = ends(n.toLowerCase()), d = far(a, z), slip = d <= Math.max(1, Math.floor(Math.max(a.length, z.length) / 3)) ? 3 - d / 4 : 0; return Math.max(slip, bits(n).filter(x => mine.some(y => x === y || far(x, y) <= 1 && x.length > 4 || x.length > 3 && y.startsWith(x) || y.length > 3 && x.startsWith(y))).length * 1.5) }
  return [...new Set(list)].map(n => [n, score(n)]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1] || a[0].length - b[0].length).slice(0, 3).map(x => x[0])
}

/// The session of a command that names none: the one that this assistant has used in this checkout within two hours, else `main`, for a variable set in one shell is gone in the next. Whoever has used
/// several (its helpers have theirs) gets `main` too, and is told; so is whoever shares a session with another assistant. Assistants are told apart by what their shells know of the conversation.
/// Beside the builds of a session lies who used it, when, and when that one was last told of it (by.json): a note comes once in half an hour, not with every command.
export function here(env = process.env, base = join(build, 'agent'), say = console.error, now = Date.now()) {
  const id = env.CLAUDE_CODE_SESSION_ID || env.CODEX_THREAD_ID || '', who = id ? createHash('sha256').update(id).digest('hex').slice(0, 12) : 'somebody', file = n => join(base, n, 'by.json')
  const by = n => { try { return JSON.parse(readFileSync(file(n), 'utf8')) } catch { return {} } }, lately = t => now - t < 7200000, notes = []
  let name = env.BONES_SESSION; if (name && !SESSION.test(name)) return name
  if (!name) {
    const mine = (existsSync(base) ? readdirSync(base) : []).filter(n => n !== 'main' && lately(by(n)[who]?.at)).sort(); name = mine.length === 1 ? mine[0] : 'main'
    if (mine.length > 1) notes.push(`note: BONES_SESSION is not set, and you have used ${mine.slice(0, 4).join(', ')}${mine.length > 4 ? ` and ${mine.length - 4} more` : ''} here: this is session main, with builds, runs and pictures of its own`)
  }
  const users = by(name), other = Math.max(0, ...Object.entries(users).filter(([w]) => w !== who).map(x => x[1].at)); if (now - other < 1800000) notes.push(`note: another assistant works in session ${name} of this checkout too (${Math.max(1, Math.round((now - other) / 60000))} min ago): you share builds, runs and pictures. BONES_SESSION=NAME gives you your own`)
  let told = users[who]?.told ?? 0; if (notes.length && now - told >= 1800000) { told = now; notes.forEach(n => say(n)) }
  const next = Object.fromEntries(Object.entries({ ...users, [who]: { at: now, told } }).filter(x => lately(x[1].at))), f = file(name); mkdirSync(dirname(f), { recursive: true }); writeFileSync(`${f}.${process.pid}`, JSON.stringify(next))
  // Windows refuses this while another command does the same (EPERM). Then that one's note stands: no command fails for a note.
  try { renameSync(`${f}.${process.pid}`, f) } catch { rmSync(`${f}.${process.pid}`, { force: true }) }
  return name
}

const SESSION = /^[A-Za-z0-9_-]{1,40}$/
/// Files of one assistant. `BONES_SESSION` names it; every name gets its own builds, runs, scripts and pictures.
export class Session {
  constructor(name = here()) {
    if (!SESSION.test(name)) throw new Refusal(`"${name}" is not a session name`, 'use letters, digits, - and _ in BONES_SESSION')
    this.name = name; this.dir = join(build, 'agent', name)
  }
  path(...p) { const f = join(this.dir, ...p); mkdirSync(dirname(f), { recursive: true }); return f }
}
/** A path as it is written in messages and compared with patterns: from the workspace, with slashes on Windows too. */
export const rel = p => { const [d, as] = HOME && links().find(x => under(p, x[0])) || [ROOT, '']; return [as, relative(d, p)].filter(Boolean).join('/').replaceAll(sep, '/') }
/** An argument for a program of ours, which takes the name of a file from behind the last slash: paths of the workspace have slashes on Windows too. */
export const slashed = a => sep === '\\' && a.includes(ROOT) ? a.replaceAll(sep, '/') : a
/** What such a program said, with paths from the workspace. */
export const bare = text => [[ROOT, ''], ...HOME ? links() : []].reduce((t, [d, as]) => [d + sep, d.replaceAll(sep, '/') + '/'].reduce((t, x) => t.replaceAll(x, as && as + '/'), t), text)
/** The game whose folder this is; undefined for the engine and for a folder with several. */
export const theOne = () => HOME ? links().find(x => x[0] === HOME)?.[1].slice(6) : undefined
/** The games in that folder. */
export const theirs = () => links().filter(x => x[1].startsWith('games/')).map(x => x[1].slice(6))
/** An answer for somebody who stands in the folder of the game: its files by their names there, and a way to its page that works there. */
// Not where it ends the full path of that folder, as in "/home/me/my games/fox/".
export const said = text => HOME ? links().filter(x => x[1].startsWith('games/')).reduce((t, [d, as]) => t.replace(new RegExp(`(?<![\\w./-])${as}/`, 'g'), (m, i, all) => all.slice(Math.max(0, i + as.length - d.length), i + as.length) === d.replaceAll(sep, '/') ? m : under(d, HOME) && d !== HOME ? relative(HOME, d).replaceAll(sep, '/') + '/' : ''), text.replaceAll('tools/build-web.sh ', 'tools/bones pack ')) : text

/// Where a path leads, through all links, also when the end of it is not there yet.
export function real(p) { const f = resolve(p); try { return realpathSync(f) } catch { return dirname(f) === f ? f : join(real(dirname(f)), relative(dirname(f), f)) } }
/// What somebody means who stands in the folder of a game elsewhere: a file there, else one of the engine or of build/, else one that is to be made there.
function meant(p) { if (!HOME || existsSync(resolve(HOME, p))) return resolve(HOME || ROOT, p); const top = normalize(p).split(sep)[0]; return top !== '..' && existsSync(join(ROOT, top)) ? resolve(ROOT, p) : resolve(HOME, p) }
/// Refuses a file or folder of the engine to those who want to write there for a game elsewhere.
export function ours(f, p = rel(f)) { if (HOME && under(real(f), ENGINE)) throw new Refusal(`"${p}" belongs to the engine, which is only read from here`, `write into ${HOME}, for instance under assets/ or build/`); return f }
/// Resolves a path from an argument and refuses anything outside `base`, also through symbolic links. For a game elsewhere the workspace is its folder, and the engine to read from.
export function inside(p, base = ROOT, what = 'path') {
  if (typeof p !== 'string' || !p || p.includes('\0')) throw new Refusal(`${what} is empty or malformed`, 'give a path inside the workspace')
  const full = meant(p), there = f => { try { lstatSync(f); return true } catch { return false } }; let top = full; const tail = [], out = () => { throw new Refusal(`${what} "${p}" is outside ${rel(base) || 'the workspace'}`, `use a path under ${rel(base) || HOME || ROOT}`) }
  // On Windows a path may begin with a drive that is not there: nothing is above it.
  while (!there(top)) { if (dirname(top) === top) out(); tail.unshift(top.slice(dirname(top).length).replace(/^[/\\]/, '')); top = dirname(top) }
  // A link to something that does not exist yet would be followed by whoever writes it.
  if (!existsSync(top)) throw new Refusal(`${what} "${p}" goes through a link that leads nowhere`, `remove ${rel(top)}`)
  const at = join(realpathSync(top), ...tail); if (![real(base), ...HOME && base === ROOT ? [HOME, ENGINE] : []].some(b => under(at, b))) out()
  return at
}
/// Where a tool may write a file an assistant names: under build/, with the right ending.
export function output(p, ext) {
  const f = inside(p, join(ROOT, 'build'), 'output file')
  if (!f.endsWith(ext)) throw new Refusal(`output file "${p}" must end in ${ext}`)
  mkdirSync(dirname(f), { recursive: true }); return f
}

const dirs = d => existsSync(join(ROOT, d)) ? readdirSync(join(ROOT, d)).filter(n => existsSync(join(ROOT, d, n, 'package.blood'))).sort() : []
/// Games are the packages that have an entry point. One that goes away while we look, as those of tests do, is none.
export const games = () => dirs('games').filter(n => { try { return /entry:/.test(readFileSync(join(ROOT, 'games', n, 'package.blood'), 'utf8')) } catch (e) { if (e.code === 'ENOENT') return false; throw e } })
export const packages = () => [...dirs('engine').map(n => 'engine/' + n), ...dirs('organs').map(n => 'organs/' + n), ...dirs('games').map(n => 'games/' + n)]
/// What a package is, from its manifest or, failing that, the first comment of its main file.
export function summary(p) {
  const first = f => { try { return readFileSync(join(ROOT, p, f), 'utf8').match(/^\/\/\/ (.*)$/m)?.[1] } catch { return '' } }
  return (first('package.blood') || first(p.split('/')[1] + '.blood') || '').replace(/^`[^`]*`: /, '')
}
export function game(name) {
  if (typeof name !== 'string' || !/^[a-z][a-z0-9_]{0,40}$/.test(name) || !games().includes(name)) { const near = nearest(String(name), games()); throw new Refusal(`there is no game "${name}"${near.length ? '; near it: ' + near.join(', ') : ''}`, near.length ? `write ${near[0]}; all games: bones list` : `all ${games().length} games: bones list; a new one: bones new ${typeof name === 'string' && /^[a-z][a-z0-9_]{0,40}$/.test(name) ? name : 'NAME'} --kind third --empty`) }
  return name
}
export function pkg(name) {
  const all = packages(), p = all.find(x => x === name || x.split('/')[1] === name)
  if (!p) throw new Refusal(`there is no package "${name}"`, `pick one of: ${all.join(', ')}`)
  return p
}
/// Observable: it opens engine/agent itself, or engine/kit, which does; a package of `games` that it builds on may do it. To list one in package.blood is not
/// enough: nobody would answer, and a tool would wait for minutes.
export const hasAgent = g => mute(g) === null
/// Why a game says nothing to tools and what to do about it, as [why, todo]; null when it speaks.
export function mute(g, seen = new Set()) {
  seen.add(g); const d = join(ROOT, 'games', g), deps = readFileSync(join(d, 'package.blood'), 'utf8'), lists = /name:\s*"kit"/.test(deps) ? 'kit' : /name:\s*"agent"/.test(deps) ? 'agent' : ''
  const opens = () => readdirSync(d).some(f => f.endsWith('.blood') && /^(?!\s*\/\/).*\b(Agent|Kit)\.open\(/m.test(readFileSync(join(d, f), 'utf8')))
  if (lists && opens()) return null
  for (const [, n] of deps.matchAll(/name:\s*"(\w+)"/g)) if (!seen.has(n) && existsSync(join(ROOT, 'games', n, 'package.blood')) && mute(n, seen) === null) return null
  return lists ? [`it lists ${lists} in package.blood, but never calls ${lists === 'kit' ? 'kit.Kit.open' : 'agent.Agent.open'}`, lists === 'kit' ? 'begin with `let k = kit.Kit.open(kit.KitDesc { title: "…" })` in init; tools/bones new shows a whole game' : 'call Agent.open in init and agent.begin after app.begin: docs/AGENTS_GUIDE.md, "Make it observable"']
    : ['it uses neither engine/kit nor engine/agent', 'open the kit in init (tools/bones new shows how), or add engine/agent: docs/AGENTS_GUIDE.md, "Make it observable"']
}

/// The file names a value may hold: all of it, and its parts, since a game may split a list where it likes ("a.vfx,b.vfx").
const names = s => [s, ...s.replaceAll(ROOT + sep, '').replaceAll(ROOT + '/', '').split(/[\s,;|=]+|:(?!\/\/)/).filter(p => p && !/^[/\\]+$/.test(p))]
/// Does a file of the game itself ask for this setting?
export const reads = (g, name) => files(join(ROOT, 'games', g)).some(f => f.endsWith('.blood') && readFileSync(f, 'utf8').includes(`env("${name}")`))
/// Does it ask for the action of this name, as `actions.pressed("use")`?
export const asks = (g, name) => files(join(ROOT, 'games', g)).some(f => f.endsWith('.blood') && [...readFileSync(f, 'utf8').matchAll(/\.(?:pressed|held|released|buffered|value)\("([^"]+)"/g)].some(m => m[1] === name))
/// Settings a caller may pass to a game: only names some source file asks for, so a typo is caught and nothing else gets through.
const OURS = /^(BONES_LINK|BONES_LINK_TOKEN|BONES_LINK_IDLE|BONES_PAUSED|BONES_SHOT|BONES_SCRIPT|BONES_FRAMES|BONES_HEADLESS|BONES_SAVE|BONES_ASSETS|BONES_LAZY|BONES_DRAW|BONES_TELL)$/
export function settings(g, env = {}) {
  if (typeof env !== 'object' || env === null || Array.isArray(env)) throw new Refusal('env must be an object of names and texts')
  const known = new Set(['BONES_SIZE', 'BONES_GPU'])
  const scan = d => { for (const f of files(d)) if (f.endsWith('.blood')) for (const m of readFileSync(f, 'utf8').matchAll(/\benv\("([A-Z][A-Z0-9_]*)"/g)) known.add(m[1]) }
  scan(join(ROOT, 'games', g)); if (Object.keys(env).length) for (const p of packages()) if (!p.startsWith('games/')) scan(join(ROOT, p))
  const out = {}
  for (const [k, v] of Object.entries(env)) {
    if (OURS.test(k)) throw new Refusal(`${k} is set by the tools`, 'use the option of the command instead (frame, size, play, draw, tell, out)')
    if (!known.has(k)) throw new Refusal(`${g} reads no setting named ${k}`, `it reads: ${[...known].filter(x => !OURS.test(x)).join(', ')}`)
    const s = String(v); if (s.length > 1000 || s.includes('\0')) throw new Refusal(`the value of ${k} is too long`)
    // Many settings name a file to read or write, such as BONES_RECORD; which ones, only the game knows.
    if (s) for (const p of names(s)) { const f = inside(p, ROOT, `the value of ${k}`); if (!existsSync(f)) ours(f, p) }
    out[k] = HOME && s && existsSync(resolve(HOME, s)) ? resolve(HOME, s) : s
  }
  return out
}

/// A warning when other work makes timings useless, else ''.
export const busy = () => { const l = loadavg()[0], n = availableParallelism(); return l > n ? `the machine is busy (load ${l.toFixed(0)} on ${n} cores): times are too high` : '' }
/// The same for the graphics chip, asked before our own game starts. macOS tells, and Linux with an NVIDIA card.
export function gpuBusy() {
  const ask = (cmd, args) => execFileSync(cmd, args, { encoding: 'utf8', timeout: 3000, stdio: ['ignore', 'pipe', 'ignore'] })
  try { const n = process.platform === 'darwin' ? Number(/"Device Utilization %"=(\d+)/.exec(ask('ioreg', ['-r', '-d1', '-c', 'IOAccelerator']))?.[1]) : Math.max(...ask('nvidia-smi', ['--query-gpu=utilization.gpu', '--format=csv,noheader,nounits']).trim().split('\n').map(Number)); return n > 40 ? `other programs already use ${n}% of the GPU: GPU times are too high and were not compared` : '' } catch { return '' }
}
export function killGroup(pid, sig = 'SIGTERM') {
  // Windows has no groups and no signals: the program ends with all that it started.
  if (process.platform === 'win32') { spawnSync('taskkill', ['/T', '/F', '/PID', String(pid)], { stdio: 'ignore' }); return }
  try { process.kill(-pid, sig) } catch { try { process.kill(pid, sig) } catch {} } }

/// Runs a program without a shell. Resolves with its exit code and at most `limit` characters of output (the end is kept).
export async function exec(cmd, args, { env = {}, timeout = 600000, limit = 400000, signal, cwd = ROOT, heard } = {}) {
  // There Node starts the compiler itself (tools/windows.mjs), so nobody else asks whether somebody measures. As in tools/blood: tests wait to the end, all others for 5 minutes.
  if (process.platform === 'win32' && /[\\/]blood$/.test(cmd)) await quiet({ signal, say: heard, most: args.includes('test') ? Infinity : 300000 })
  return new Promise((ok, no) => {
    if (signal?.aborted) return no(new Refusal('cancelled'))
    const p = spawn(cmd, args, { cwd, env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'], detached: true }); let out = '', err = '', late = false
    const stop = why => { late = why; killGroup(p.pid, 'SIGKILL') }, timer = setTimeout(() => stop(`${cmd.split('/').pop()} took longer than ${timeout / 1000} s and was stopped`), timeout), cancel = () => stop('cancelled')
    signal?.addEventListener('abort', cancel, { once: true })
    p.stdout.setEncoding('utf8').on('data', d => { out = (out + d).slice(-limit) }); p.stderr.setEncoding('utf8').on('data', d => { err = (err + d).slice(-limit); heard?.(d) })
    p.on('error', e => { clearTimeout(timer); no(new Refusal(`cannot run ${cmd}: ${e.message}`)) })
    p.on('close', (code, sig) => { clearTimeout(timer); signal?.removeEventListener('abort', cancel); late ? no(new Refusal(late)) : ok({ code: code ?? 128, sig, out, err, all: out + err }) })
  })
}

/// Holds build/agent/locks/NAME, or a file of that whole path, while `f` runs. Waits for another live holder, until `signal` cancels; takes over from a dead one.
export async function lock(name, f, { wait = 600000, signal } = {}) {
  const file = isAbsolute(name) ? name : join(build, 'agent/locks', name.replace(/[^A-Za-z0-9_.-]/g, '_')); mkdirSync(dirname(file), { recursive: true })
  for (const t0 = Date.now(); ;) {
    if (signal?.aborted) throw new Refusal('cancelled')
    try { const fd = openSync(file, 'wx'); writeFileSync(fd, String(process.pid)); closeSync(fd); break } catch (e) { if (!/^(EEXIST|EPERM|EBUSY)$/.test(e.code)) throw e }
    let pid = 0, age = 0; try { pid = +readFileSync(file, 'utf8'); age = Date.now() - statSync(file).mtimeMs } catch {}
    // An empty file is a holder that has not written its number yet, unless it is old.
    if (pid ? !alive(pid) : age > 2000) {
      // One waiter at a time clears a dead holder's lock, and looks again first: it may be another's by now. Its own mark is old when that one died too.
      const mark = file + '.dead'; try { closeSync(openSync(mark, 'wx')); try { if ((+readFileSync(file, 'utf8') || 0) === pid) rmSync(file, { force: true }) } finally { rmSync(mark, { force: true }) } } catch { try { if (Date.now() - statSync(mark).mtimeMs > 5000) rmSync(mark, { force: true }) } catch {} await sleep(20) } continue
    }
    if (Date.now() - t0 > wait) throw new Refusal(`process ${pid} has held the lock "${name}" for ${Math.round(wait / 1000)} s`, 'wait for it, or stop it')
    await sleep(60)
  }
  try { return await f() } finally { rmSync(file, { force: true }) }
}
