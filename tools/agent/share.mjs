// `bones share GAME`: a game for friends on one port of this machine: its page, its files and its rooms, so that one link brings everybody together.
// How friends reach that port is not its business: any tunnel, proxy or forwarded port will do. The work is done by tools/relay with --serve.
import { spawn, spawnSync, execFileSync } from 'node:child_process'; import { createServer } from 'node:net'; import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { networkInterfaces } from 'node:os'; import { randomInt } from 'node:crypto'; import { join } from 'node:path'
import { ROOT, Refusal, Session, game } from './core.mjs'

const FIRST = 47800, LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
export const USAGE = `bones share GAME [--port N] [--at ADDRESS] [--lan] [--fresh] [--built]
Puts a game with everything its rooms need on one port of this machine: builds it for browsers, serves it, and carries what its players send. Lead
people to that port with whatever you like: a tunnel (Cloudflare, ngrok, Tailscale), a proxy, a forwarded port. One link then brings all of them into
the same room, and whoever opens it first is the host. It goes on until Ctrl-C.
  --port N      the port, ${FIRST} unless that is taken; a game keeps the one it had, so that a tunnel stays right
  --at ADDRESS  where friends come in, such as https://play.example.org, when you know it: links are then whole
  --lan         listen in every network, not on this machine only: for a forwarded port, a tunnel on another machine, or friends in the house
  --fresh       a new room code: links given out before lead nowhere
  --built       serve build/web/GAME and build/relay as they are, without building`
export function parse(words) {
  const o = {}; for (let i = 0; i < words.length; i++) {
    const w = words[i], [, k, eq] = /^--([a-z]+)(?:=(.*))?$/.exec(w) ?? []
    if (!k) { if (w.startsWith('-') || o.game) throw new Refusal(`"${w}" is one word too many`, USAGE); o.game = w; continue }
    if (['fresh', 'lan', 'built'].includes(k) && eq === undefined) { o[k] = true; continue }
    const v = ['port', 'at'].includes(k) ? eq ?? words[++i] : undefined; if (!v) throw new Refusal(`share does not understand ${w}`, USAGE); o[k] = v
  }
  if (!o.game) throw new Refusal('which game?', USAGE)
  if (o.port !== undefined) { if (!(/^\d+$/.test(o.port) && +o.port >= 1024 && +o.port <= 65535)) throw new Refusal(`"${o.port}" is not a port`, 'pick a number from 1024 to 65535'); o.port = +o.port }
  if (o.at !== undefined) o.at = address(o.at); return o
}
/// An address as a page is opened by it, without a slash at the end.
function address(s) {
  let u; try { u = new URL(/^https?:\/\//.test(s) ? s : 'https://' + s) } catch { throw new Refusal(`"${s}" is not an address`, 'write it like https://play.example.org') }
  if (u.search || u.hash || u.username) throw new Refusal(`"${s}" says more than where`, `leave everything after ${u.origin} away`); return u.origin + u.pathname.replace(/\/+$/, '')
}
const free = (port, lan) => new Promise(done => { const s = createServer(); s.once('error', () => done(false)); s.listen(port, lan ? '0.0.0.0' : '127.0.0.1', () => s.close(() => done(true))) })
const WIN = process.platform === 'win32', RELAY = WIN ? 'build/relay.exe' : 'build/relay'
const command = pid => { try { if (WIN) return execFileSync('powershell', ['-NoProfile', '-Command', `(Get-CimInstance Win32_Process -Filter ProcessId=${pid}).CommandLine`], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).replaceAll('\\', '/')
  return execFileSync('ps', ['-o', 'command=', '-p', String(pid)], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }) } catch { return '' } }
/// Whether players of this game can meet at all: it uses the lobby, or rooms.
const together = g => /name: "(lobby|net)"/.test(readFileSync(join(ROOT, 'games', g, 'package.blood'), 'utf8'))

export async function main(words) {
  const o = parse(words), g = game(o.game), rooms = together(g), file = new Session().path('share', g + '.json')
  // Remembered between two evenings: the room and the port, so that links and tunnels stay right, and what ran, in case nobody was left to end it.
  let m = {}; try { m = JSON.parse(readFileSync(file, 'utf8')) } catch { }
  if (m.pid > 0 && command(m.pid).includes('share')) throw new Refusal(`${g} is being shared already, by process ${m.pid}, on port ${m.port}`, 'end that one first')
  if (m.relay > 0 && command(m.relay).includes('build/relay')) { process.kill(m.relay); for (let i = 0; i < 50 && command(m.relay); i++) await new Promise(r => setTimeout(r, 40)) }
  const run = (cmd, args) => { const r = spawnSync(cmd, args, { cwd: ROOT, encoding: 'utf8' }); if (r.status !== 0) throw new Refusal(`${cmd} ${args.join(' ')} failed:\n${((r.stdout ?? '') + (r.stderr ?? r.error)).trim().split('\n').slice(-30).join('\n')}`, 'bones check') }
  if (o.built) { for (const f of [`build/web/${g}/index.html`, RELAY]) if (!existsSync(join(ROOT, f))) throw new Refusal(`${f} does not exist yet`, 'leave --built away') }
  else { console.log(`building ${g} for browsers`); run('tools/build-web.sh', [g]); run('tools/blood', ['build', 'relay.main', '-o', 'build/relay']) }
  let port = o.port ?? m.port ?? FIRST
  if (!await free(port, o.lan)) {
    if (o.port) throw new Refusal(`port ${port} is taken`, 'pick another one, or stop who has it'); const had = port
    for (port = FIRST; port < FIRST + 50 && !await free(port, o.lan);) port++; if (m.port) console.log(`port ${had} is taken, so it is ${port} from now on: a tunnel to ${had} has to be changed`)
  }
  const code = !o.fresh && /^[A-Z2-9]{16}$/.test(m.code) ? m.code : Array.from({ length: 16 }, () => LETTERS[randomInt(32)]).join('')
  // Everybody in a household or a school comes from one address, so it may have more connections than the relay would give it by itself.
  const p = spawn(join(ROOT, RELAY), [String(port), '--serve', join(ROOT, 'build/web', g), '--per-address', '256', '--proxy', 'X-Forwarded-For', ...(o.lan ? ['--lan'] : []), ...(o.at ? ['--at', o.at] : [])], { cwd: ROOT, stdio: ['ignore', 'ignore', 'pipe'] })
  writeFileSync(file, JSON.stringify({ code, port, pid: process.pid, relay: p.pid }) + '\n', { mode: 0o600 })
  let over = false; for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { over = true; p.kill() }); process.on('exit', () => p.kill())
  const hash = rooms ? '#' + code : '', ended = new Promise(done => { p.on('error', e => { console.error(e.message); done(1) }); p.on('close', c => { if (!over) console.error(`the server stopped (${c})`); done(over ? 0 : 1) }) })
  p.stderr.on('data', d => { for (const l of String(d).split('\n')) if (/the game is at/.test(l)) tell(); else if (l && !/^relay on ws/.test(l)) console.error(l) })
  const tell = () => {
    const lan = o.lan ? Object.values(networkInterfaces()).flat().filter(l => l?.family === 'IPv4' && !l.internal).map(l => l.address) : []
    console.log(`\n${g} is on port ${port}: page, files and rooms.\n\n  on this machine:   http://localhost:${port}/${hash}${lan.map(a => `\n  in this network:   http://${a}:${port}/${hash}`).join('')}\n  for your friends:  ${o.at ?? 'https://YOUR-ADDRESS'}/${hash}\n`)
    if (!o.at) console.log(`YOUR-ADDRESS is what your tunnel or proxy to http://localhost:${port} is called. It has to bring HTTPS, or browsers draw with WebGL2 and on one thread,\nand to let WebSockets pass, as the usual ones do.`)
    console.log(rooms ? `Everyone who opens the link is in the same room. Whoever is first is the host: open ${o.at ? 'it' : 'the link for your friends'} yourself before you send it, and keep that\npage open, because the match runs in it. Ctrl-C ends it for everyone.` : 'The game has no rooms, so everybody plays alone. Ctrl-C ends it.')
  }
  return ended
}
