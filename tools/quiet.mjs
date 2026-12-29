// tools/quiet.mjs: who measures on this machine, and the waiting for it. `tools/bones measure` measures; `tools/blood`, tools/test.mjs, tools/shot.sh and all browsers ask here first.
// Whoever measures holds a folder, ~/.cache/bones/measuring, with one file NAME.PID in it: which process, when it began (so that a number used again fools nobody), what it does and until when.
// It counts no more when that process has ended or that time is over. BONES_CARD_LOCK=FOLDER names a second folder that counts beside it, for people who measure by hand: `mkdir FOLDER`, an empty
// file NAME.PID in it, both removed afterwards. Without such a file a folder counts for 20 minutes. What the measuring process starts has its turn; BONES_MEASURING=1 in front of a command does not ask at all.
// node tools/quiet.mjs [SECONDS]: waits until nobody measures. With SECONDS it ends with 0 when all is quiet, 75 when it was not after so many, and 76 when the turn is the caller's own.
import { execFileSync, spawnSync } from 'node:child_process'; import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, rmdirSync, statSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'; import { join } from 'node:path'

const WIN = process.platform === 'win32', nap = ms => new Promise(r => setTimeout(r, ms))
const ask = (cmd, args) => { try { return execFileSync(cmd, args, { encoding: 'utf8', timeout: 10000, windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'], env: { ...process.env, LC_ALL: 'C', TZ: 'UTC' } }).trim() } catch { return '' } }
const shell = line => ask('powershell', ['-NoProfile', '-Command', line])
export const alive = pid => { try { process.kill(pid, 0); return true } catch (e) { return e.code === 'EPERM' } }
/// When a process began, as its system tells it; '' when it has ended, also when nobody has collected it yet.
export function born(pid) {
  if (!alive(pid)) return ''
  if (WIN) return shell(`(Get-Process -Id ${pid}).StartTime.ToFileTimeUtc()`)
  if (process.platform === 'linux') try { const f = readFileSync(`/proc/${pid}/stat`, 'latin1').replace(/^.*\) /s, '').split(' '); return f[0] === 'Z' ? '' : f[19] } catch { return '' }
  const l = ask('ps', ['-o', 'stat=,lstart=', '-p', `${pid}`]); return l.startsWith('Z') ? '' : l.replace(/^\S+\s+/, '')
}
/// PowerShell takes a third of a second, so there a process that was the right one is asked again only after a minute.
const seen = new Map(), same = (pid, start) => { const k = `${pid} ${start}`; if (WIN && seen.get(k) > Date.now() - 60000) return alive(pid); const ok = born(pid) === start; if (ok) seen.set(k, Date.now()); return ok }
let line; /// This process and those that it comes from. Windows tells only the nearest.
const mine = pid => { if (!line) { line = new Set([process.pid]); for (let p = process.ppid; p > 1 && !line.has(p); p = WIN ? 0 : +ask('ps', ['-o', 'ppid=', '-p', `${p}`])) line.add(p) } return line.has(pid) }

const places = () => process.env.BONES_MEASURING ? [] : [join(homedir(), '.cache/bones/measuring'), process.env.BONES_CARD_LOCK].filter(Boolean)
/// Who measures by this folder: { pid, name, mine, what, until }, or null. What a dead one left is taken away.
function held(place) {
  let files, old; try { files = readdirSync(place); old = Date.now() - statSync(place).mtimeMs > 1200000 } catch { return null }
  let named = false
  for (const f of files) {
    const [, name, n] = /^(.*)\.(\d+)$/.exec(f) ?? [], pid = +n; if (!pid) continue; named = true
    let is = {}; try { is = JSON.parse(readFileSync(join(place, f), 'utf8')) } catch {}  // by hand it is empty
    // The numbers that a shell on Windows knows are its own: there a file by hand counts like a folder without one.
    if (is.start ? same(pid, is.start) && Date.now() < is.until + 10000 : born(pid) || WIN && !old) return { ...is, pid, name, mine: mine(pid), place }
    rmSync(join(place, f), { force: true })
  }
  if (!named && !old) return { name: 'somebody without a name', place }
  try { rmdirSync(place) } catch {}  // only when it is empty
  return null
}
/** A time in words. */
export const minutes = ms => ms < 90000 ? `${Math.max(1, Math.round(ms / 1000))} s` : `${Math.round(ms / 60000)} min`
const about = h => `${h.name} measures${h.what ? ` ${h.what}, for ${minutes(h.until - Date.now())} more at most` : ` (${h.place}) and has not said for how long`}`
const cancelled = () => Object.assign(Error('cancelled'), { refusal: true })
/** Waits until nobody else measures, `most` ms at most, and says once who does. 'free', 'mine' when the turn is that of this process, 'late' when it was not over in time. */
export async function quiet({ most = Infinity, say = t => console.error(t), signal } = {}) {
  for (let told = '', t0 = Date.now(); ;) {
    const all = places(), who = all.map(held), h = who.find(x => x && !x.mine); if (!h) return all.some(existsSync) ? 'mine' : 'free'
    if (signal?.aborted) throw cancelled(); if (Date.now() - t0 >= most) return 'late'
    if (told !== `${h.name}${h.pid}`) { told = `${h.name}${h.pid}`; say(`waiting: ${about(h)}. BONES_MEASURING=1 in front of the command goes ahead all the same`) }
    await nap(Math.min(500, most))
  }
}
/// The folder comes into being with its file in it, so nobody sees it without. False when another was quicker.
function claim(place, name, text) {
  const own = `${place}.${process.pid}`; mkdirSync(own, { recursive: true }); writeFileSync(join(own, name), text)
  try { renameSync(own, place); return true } catch (e) { rmSync(own, { recursive: true, force: true }); if (WIN || /^(EEXIST|ENOTEMPTY)$/.test(e.code)) return false; throw e }
}
/** Takes the turn when it is free, for `ms` from now, and says what it is for. The answer: { until(ms), free() } to set another end and to give it back. */
export async function take(name, what, ms, { say, signal } = {}) {
  const start = born(process.pid), file = `${name}.${process.pid}`, text = ms => JSON.stringify({ start, what, until: Date.now() + ms }), got = []
  const free = () => { for (const p of got.splice(0)) { rmSync(join(p, file), { force: true }); try { rmdirSync(p) } catch {} } }
  for (let n = 0; ; n++) {
    await quiet({ say, signal }); const open = places().filter(p => !held(p)?.mine)
    if (open.every(p => claim(p, file, text(ms)) && got.push(p))) return { until: ms => { for (const p of got) writeFileSync(join(p, file), text(ms)) }, free }
    free(); await nap(100)
    const p = n > 50 && open.find(p => existsSync(p) && !held(p)); if (p) throw Object.assign(Error(`${p} holds files that name no process, so nobody can take the turn\nDo: look at them and remove the folder`), { refusal: true })
  }
}
/** The compilers that run now and have their share of the machine: [{ pid, what, s }]. tools/blood writes them down; those that it lets go on with two cores while somebody measures are not among them. */
export function running() {
  if (WIN) return shell(`Get-CimInstance Win32_Process -Filter "Name='blood.exe'" | ForEach-Object { "$($_.ProcessId) $($_.CommandLine)" }`).split('\n').map(l => /^(\d+) (?:"[^"]*"|\S+) *(.*)/.exec(l.trim())).filter(m => m && !/^(daemon|lsp)\b/.test(m[2])).map(m => ({ pid: +m[1], what: `blood ${m[2].slice(0, 60)}`, s: 0 }))
  const d = `${process.env.TMPDIR || '/tmp'}/bones-slots-${process.getuid()}`; let files = []; try { files = readdirSync(d).filter(f => /^\d+$/.test(f)) } catch {}
  // The number of an ended one stays in its file and may be used again: only the lock tells.
  const locked = f => { for (const [cmd, ...a] of [['flock', '-n', '-o', '-E', '75'], ['lockf', '-k', '-s', '-t', '0']]) { const r = spawnSync(cmd, [...a, f, 'true']); if (!r.error) return r.status === 75 } return true }
  return files.flatMap(f => { let m; try { m = /^(\d+) (\d+) (.*)/.exec(readFileSync(join(d, f), 'utf8')) } catch {} return m && alive(+m[1]) && !m[3].endsWith(', on two cores') && locked(join(d, f)) ? [{ pid: +m[1], what: m[3], s: Math.round(Date.now() / 1000 - m[2]) }] : [] })
}

if (process.argv[1]?.endsWith('quiet.mjs')) { const s = process.argv[2], r = await quiet(s ? { most: +s * 1000 } : {}); process.exitCode = s ? { free: 0, late: 75, mine: 76 }[r] : 0 }
