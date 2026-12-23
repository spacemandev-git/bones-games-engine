// node tools/relay-load.mjs [viewers=1024] [players=16] [seconds=60] [slow=16] [relay=build/relay] [apart]: what a room full of viewers costs the
// relay and its players. Two relays, on this machine only, one without viewers and one with them, at the same time, so that whatever else the
// machine does hits both; `apart` runs one after the other. Every player sends every other 100 bytes 60 times a second, and one shows 1000
// bytes 30 times a second. `slow` more viewers never read. Prints a table and one line of JSON. Linux only: it reads /proc.
import { fork, spawn } from 'node:child_process'; import { connect } from 'node:net'; import { readFileSync, readdirSync, readlinkSync } from 'node:fs'; import { loadavg } from 'node:os'; import { fileURLToPath } from 'node:url'; import { createHash } from 'node:crypto'
const now = () => Number(process.hrtime.bigint()) / 1e6, sleep = ms => new Promise(r => setTimeout(r, ms)) // One clock for all processes.
const TAG = Buffer.from('loadtest'), RATE = 60, SHOWS = 30, PACKET = 100, SHOW = 1000, ALL = 0xffffffff
const PLACE = createHash('sha256').update(TAG).digest().subarray(0, 8) // Where viewers find the room.
const frame = (op, d) => { const n = d.length, h = Buffer.alloc(n < 126 ? 6 : 8); h[0] = 0x80 | op; if (n < 126) h[1] = 0x80 | n; else { h[1] = 0xfe; h.writeUInt16BE(n, 2) } return Buffer.concat([h, d]) } // The mask is 0.
/// Joins; `on(op, body)` gets every message after the answer.
function join(port, hello, tag, on) {
  return new Promise((ok, no) => {
    const s = connect(port, '127.0.0.1'); s.setNoDelay(true); s.bytes = 0; let buf = Buffer.alloc(0), greeted = false; s.on('error', () => {}); s.on('close', () => { s.gone = true; no(new Error('the relay hung up')) })
    s.write('GET / HTTP/1.1\r\nHost: x\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Version: 13\r\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\n\r\n'); s.write(frame(2, Buffer.concat([Buffer.from(hello), tag])))
    s.on('data', d => {
      s.bytes += d.length; buf = buf.length ? Buffer.concat([buf, d]) : d
      if (!greeted) { const e = buf.indexOf('\r\n\r\n'); if (e < 0) return; buf = buf.subarray(e + 4); greeted = true }
      let at = 0
      while (buf.length - at >= 2) { let n = buf[at + 1], h = 2; if (n === 126) { if (buf.length - at < 4) break; n = buf.readUInt16BE(at + 2); h = 4 } if (buf.length - at < h + n) break
        const op = buf[at] & 15, b = buf.subarray(at + h, at + h + n); at += h + n
        if (op === 9) s.write(frame(10, b)); else if (op === 2) { if (b.readUInt32LE(0) === 0) { s.id = b.readUInt32LE(4); if (s.id) ok(s); else no(new Error(b.subarray(8).toString())) } else on(b) } }
      buf = buf.subarray(at)
    })
  })
}
const rank = (l, q) => l.length ? l[Math.min(l.length - 1, Math.floor(l.length * q))] : NaN
async function worker() {
  const { kind, port, count, slow, first } = JSON.parse(process.env.LOAD), delays = [], socks = [], deaf = [] // Kept, or they would be closed.
  let counting = false, missed = 0, got = 0, stop = false
  const time = (b, at) => { if (counting) { delays.push(now() - b.readDoubleLE(at)); got++ } }
  for (let i = 0; i < count; i += 32) socks.push(...await Promise.all(Array.from({ length: Math.min(32, count - i) }, () => {
    let last = -1; return join(port, kind === 'viewers' ? 'BNW1' : 'BNR1', kind === 'viewers' ? PLACE : TAG, b => { time(b, 4); if (kind === 'viewers') { const n = b.readUInt32LE(12); if (counting && last >= 0) missed += n - last - 1; last = n } }) })))
  for (let i = 0; i < slow; i++) { const s = await join(port, 'BNW1', PLACE, () => {}); s.pause(); deaf.push(s) }
  process.send({ ids: socks.map(s => s.id) }); const { ids } = await new Promise(r => process.once('message', r))
  const beat = (hz, f) => { const from = now() + Math.random() * 1000 / hz; let n = 0; const go = () => { if (stop) return; while (now() >= from + n * 1000 / hz) f(n++); setTimeout(go, Math.max(0, from + n * 1000 / hz - now())) }; go() }
  if (kind === 'players') for (const s of socks) {
    const all = ids.filter(id => id !== s.id).map(id => { const b = Buffer.alloc(4 + PACKET); b.writeUInt32LE(id); return b }); beat(RATE, () => { const t = now(); s.write(Buffer.concat(all.map(b => { b.writeDoubleLE(t, 4); return frame(2, b) }))) })
    if (first && s === socks[0]) { const b = Buffer.alloc(4 + SHOW); b.writeUInt32LE(ALL); beat(SHOWS, n => { b.writeDoubleLE(now(), 4); b.writeUInt32LE(n, 12); s.write(frame(2, b)) }) }
  }
  process.on('message', m => { if (m === 'go') { counting = true; for (const s of socks) s.from = s.bytes } else { stop = true; counting = false; process.send({ delays: Float64Array.from(delays), got, missed, bytes: socks.reduce((a, s) => a + s.bytes - s.from, 0), lost: socks.filter(s => s.gone).length }, () => process.exit(0)) } })
}
const kids = new Set(); for (const s of ['exit', 'SIGINT', 'SIGTERM']) process.on(s, () => { for (const p of kids) p.kill('SIGKILL'); if (s !== 'exit') process.exit(1) })
function used(pid) { const f = readFileSync(`/proc/${pid}/stat`, 'utf8').replace(/.*\) /, '').split(' '), m = readFileSync(`/proc/${pid}/status`, 'utf8'); return { cpu: (+f[11] + +f[12]) / 100, mb: +m.match(/VmRSS:\s+(\d+)/)[1] / 1024 } }
const links = pid => readdirSync(`/proc/${pid}/fd`).filter(f => { try { return readlinkSync(`/proc/${pid}/fd/${f}`).startsWith('socket:') } catch { return false } }).length
async function run(exe, viewers, players, seconds, slow) {
  const port = 20000 + Math.floor(Math.random() * 30000), relay = spawn(exe, [String(port), '--viewers', '8000', '--clients', '8192', '--per-address', '8192'], { stdio: ['ignore', 'ignore', 'pipe'] }); kids.add(relay)
  await new Promise((ok, no) => { relay.stderr.on('data', d => /relay on/.test(d) ? ok() : console.error(String(d).trim())); relay.on('exit', c => no(new Error(`the relay ended (${c})`))) })
  const work = [], self = fileURLToPath(import.meta.url), split = (n, k) => Array.from({ length: k }, (_, i) => Math.floor(n * (i + 1) / k) - Math.floor(n * i / k)).filter(x => x), empty = used(relay.pid).mb, own = links(relay.pid)
  const start = (kind, count, slow, first) => { const p = fork(self, [], { env: { ...process.env, LOAD: JSON.stringify({ kind, port, count, slow, first }) }, serialization: 'advanced' }); kids.add(p); p.kind = kind; work.push(p); return new Promise((ok, no) => { p.once('message', ok); p.once('exit', () => no(new Error(`a ${kind} process ended early`))) }) }
  const ready = await Promise.all([...split(players, 4).map((n, i) => start('players', n, 0, i === 0)), ...(viewers ? split(viewers, 4).map((n, i) => start('viewers', n, i === 0 ? slow : 0, false)) : [])])
  const ids = ready.slice(0, split(players, 4).length).flatMap(r => r.ids); for (const p of work) p.send({ ids })
  await sleep(2000); const a = used(relay.pid), t = now(), load = loadavg()[0]; for (const p of work) p.send('go'); let mb = 0; for (let i = 0; i < seconds; i++) { await sleep(t + (i + 1) * 1000 - now()); mb = Math.max(mb, used(relay.pid).mb) }
  const b = used(relay.pid), took = (now() - t) / 1000, slowLeft = links(relay.pid) - own - viewers - players, out = await Promise.all(work.map(p => new Promise(r => { p.removeAllListeners('exit'); p.once('message', m => r({ kind: p.kind, ...m })); p.send('stop') }))); relay.removeAllListeners('exit'); relay.kill()
  const sum = kind => { const l = out.filter(o => o.kind === kind), d = Float64Array.from(l.flatMap(o => Array.from(o.delays))).sort(); return { p50: +rank(d, 0.5).toFixed(2), p99: +rank(d, 0.99).toFixed(2), worst: +rank(d, 1).toFixed(1), messages: d.length, missed: l.reduce((a, o) => a + o.missed, 0), lost: l.reduce((a, o) => a + o.lost, 0), mbps: +(l.reduce((a, o) => a + o.bytes, 0) / took / 1e6).toFixed(2) } }
  return { viewers, players, seconds: +took.toFixed(1), cpu: +((b.cpu - a.cpu) / took * 100).toFixed(1), mb: +mb.toFixed(1), emptyMb: +empty.toFixed(1), load: +load.toFixed(1), player: sum('players'), viewer: viewers ? sum('viewers') : null, slowLeft }
}
if (process.env.LOAD) await worker(); else {
  const [viewers = 1024, players = 16, seconds = 60, slow = 16] = process.argv.slice(2, 6).map(Number), exe = process.argv[6] || 'build/relay', none = () => run(exe, 0, players, seconds, 0), many = () => run(exe, viewers, players, seconds, slow), rows = process.argv[7] === 'apart' ? [await none(), await many()] : await Promise.all([none(), many()])
  const line = (name, f) => console.log(name.padEnd(34) + rows.map(r => String(f(r)).padStart(16)).join(''))
  line('viewers', r => r.viewers); line('relay CPU, % of a core', r => r.cpu); line('relay memory, MB (empty)', r => `${r.mb} (${r.emptyMb})`); line('out to players, MB/s', r => r.player.mbps); line('out to viewers, MB/s', r => r.viewer?.mbps ?? '-')
  line('player delay, ms: median', r => r.player.p50); line('  99 %', r => r.player.p99); line('  worst', r => r.player.worst); line('viewer delay, ms: median, 99 %', r => r.viewer ? `${r.viewer.p50}, ${r.viewer.p99}` : '-'); line('shows viewers missed', r => r.viewer?.missed ?? '-'); line('viewers dropped', r => r.viewer?.lost ?? '-'); line('slow viewers still connected', r => r.viewers ? `${r.slowLeft} of ${slow}` : '-'); line('load average of the machine', r => r.load)
  console.log(JSON.stringify(rows)); process.exit(rows.some(r => r.player.lost || r.viewer?.lost || !r.player.messages || r.viewer && !r.viewer.messages) ? 1 : 0)
}
