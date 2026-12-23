// node tools/test/relay.mjs [RELAY]: rough handling for the relay (tools/blood build relay.main -o build/relay), all on this machine:
// clients that never finish, never read, flood, or are too many, while two good ones keep talking.
import { spawn, execFileSync } from 'node:child_process'
import { connect } from 'node:net'
import { randomBytes } from 'node:crypto'

const exe = process.argv[2] || 'build/relay', sleep = ms => new Promise(r => setTimeout(r, ms)), socks = new Set(), kids = new Set(); let bad = 0
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) bad++ }
const usage = p => { const [rss, time] = execFileSync('ps', ['-o', 'rss=,time=', '-p', String(p.pid)], { encoding: 'utf8' }).trim().split(/\s+/), t = time.split(':').map(Number); return { mb: rss / 1024, cpu: t.reduce((a, b) => a * 60 + b, 0) } }
async function relay(limit) {
  const port = 20000 + Math.floor(Math.random() * 30000), p = spawn('/bin/sh', ['-c', `${limit ? `ulimit -n ${limit}; ` : ''}exec "$0" ${port}`, exe], { stdio: ['ignore', 'ignore', 'pipe'] }); kids.add(p); p.port = port
  await new Promise((ok, no) => { p.stderr.on('data', d => { p.said = (p.said || '') + d; if (/relay on/.test(d)) ok() }); p.on('exit', c => { p.over = true; no(new Error(`the relay ended (${c}): ${p.said}`)) }) }); return p
}
const dial = port => new Promise(ok => { const s = connect(port, '127.0.0.1'); s.setMaxListeners(0); s.got = 0; s.open = true; socks.add(s); s.on('error', () => {}); s.on('close', () => { s.open = false }); s.once('connect', () => ok(s)); s.once('error', () => ok(s)) })
const frame = (d, op = 2) => { const m = randomBytes(4), b = Buffer.from(d); for (let i = 0; i < b.length; i++) b[i] ^= m[i & 3]; return Buffer.concat([d.length < 126 ? Buffer.from([0x80 | op, 0x80 | d.length]) : Buffer.from([0x80 | op, 0xfe, d.length >> 8, d.length & 255]), m, b]) }
const GREET = 'GET / HTTP/1.1\r\nHost: x\r\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\n\r\n', hello = room => { const b = Buffer.alloc(12); b.write('BNR1'); b.writeUInt32LE(room, 4); return b }
/// Joins a room; `id` once the relay has answered (a refusal may come as two bytes). Counts what comes.
async function join(port, room) { const s = await dial(port); s.on('data', d => { s.got += d.length; s.last = d }); s.write(GREET); s.write(frame(hello(room))); for (let i = 0; i < 100 && s.open && !(s.got > 140); i++) await sleep(5); if (s.last?.length >= 4) s.id = s.last.readUInt32LE(s.last.length - 4); return s }
/// How long a packet takes between two members, in ms; Infinity when it does not come within 2 s.
async function trip(a, b) { const was = b.got, t = performance.now(); a.write(frame(Buffer.concat([Buffer.alloc(4), Buffer.alloc(100)]))); while (b.got === was) { if (performance.now() - t > 2000) return Infinity; await sleep(1) } return performance.now() - t }
/// Writes as fast as the other side takes it, until `ms` are over or it hangs up.
async function pour(s, data, ms) { const t = Date.now(); let n = 0; while (Date.now() - t < ms && s.open) { n += data.length; if (!s.write(data)) await Promise.race([new Promise(r => s.once('drain', r)), new Promise(r => s.once('close', r)), sleep(50)]) ; else if (n % (1 << 22) === 0) await sleep(0) } return n }

async function rough() {
  const p = await relay(), a = await join(p.port, 1), b = await join(p.port, 1); check(a.id && b.id && a.id !== b.id, 'two members meet'); check(await trip(a, b) < 500, 'and talk')
  // Does not read, asks to be hung up on, and keeps sending.
  const deaf = await join(p.port, 2), loud = await join(p.port, 2); deaf.pause(); const big = frame(Buffer.concat([Buffer.alloc(4), Buffer.alloc(1200)])); await pour(loud, big, 1500)
  const before = usage(p).mb; deaf.write(frame(Buffer.alloc(0), 8)); const junk = Buffer.alloc(1 << 20), sent = await pour(deaf, junk, 3000), after = usage(p).mb
  check(after - before < 40, `a client that is being hung up on cannot fill the memory (${before.toFixed(0)} to ${after.toFixed(0)} MB after ${(sent / 1048576).toFixed(0)} MB sent)`); check(await trip(a, b) < 500, 'others still talk'); deaf.destroy(); loud.destroy()
  // Tiny packets, each of which costs the relay as much work as a big one.
  const fly = await join(p.port, 3), eye = await join(p.port, 3), tiny = Buffer.concat(Array.from({ length: 5000 }, () => frame(Buffer.from([0, 0, 0, 0, 1])))), had = eye.got; await pour(fly, tiny, 1500); const through = (eye.got - had) / 7; check(through < 60000, `a flood of tiny packets is held back (${Math.round(through)} passed in 1.5 s)`); check(await trip(a, b) < 500, 'others still talk'); fly.destroy(); eye.destroy()
  // Headers without an end, a key of the wrong size, a second request in the frames, binary noise.
  for (const h of ['GET / HTTP/1.1\r\n' + 'X: y\r\n'.repeat(4000), 'GET / HTTP/1.1\r\nSec-WebSocket-Key: x\r\n\r\n', GREET + 'GET / HTTP/1.1\r\n\r\n', randomBytes(20000), '\r\n\r\n', ':\r\n:\r\n\r\n', 'GET / HTTP/1.1\r\nSec-WebSocket-Key: \xff\xfe\r\n\r\n']) { const s = await dial(p.port); s.resume(); s.write(h); for (let i = 0; i < 100 && s.open; i++) await sleep(10); check(!s.open, `hung up on ${JSON.stringify(String(h).slice(0, 30))}`) }
  check(!p.over && await trip(a, b) < 500, 'the relay lives and the first two still talk'); p.kill()
}
async function crowded() {
  const p = await relay(), a = await join(p.port, 1), b = await join(p.port, 1), slow = await Promise.all(Array.from({ length: 540 }, () => dial(p.port)))
  // They send one byte now and then, and never finish the greeting.
  const drip = setInterval(() => { for (const s of slow) if (s.open) s.write('G') }, 1000), t = Date.now(); let in_ = false; while (!in_ && Date.now() - t < 12000) { const c = await join(p.port, 1); in_ = !!c.id && c.open; c.destroy(); await Promise.all([trip(a, b), sleep(300)]) } clearInterval(drip)
  check(in_, `places held by clients that never greet are given back (${((Date.now() - t) / 1000).toFixed(1)} s)`); p.kill()
}
async function starved() {
  const p = await relay(40), a = await join(p.port, 1), b = await join(p.port, 1); await Promise.all(Array.from({ length: 60 }, () => dial(p.port))); await sleep(200); const u = usage(p).cpu; await sleep(3000); const used = (usage(p).cpu - u) / 3
  check(used < 0.3, `out of file handles it does not spin (${(used * 100).toFixed(0)} % of a core)`); check(await trip(a, b) < 500, 'and members still talk'); p.kill()
}
async function rooms() {
  const p = await relay(), all = []; for (let i = 0; i < 160; i++) all.push(join(p.port, 100 + i), join(p.port, 100 + i)); const l = await Promise.all(all); check(l.every(s => s.id), '160 rooms at once'); const t = await Promise.all(Array.from({ length: 160 }, (_, i) => trip(l[2 * i], l[2 * i + 1]))); check(Math.max(...t) < 1000, `all of them talk (worst ${Math.max(...t).toFixed(0)} ms)`)
  const full = await Promise.all(Array.from({ length: 17 }, () => join(p.port, 9))); await sleep(200); check(full.filter(s => s.open).length === 16, 'a room takes 16'); p.kill()
}
for (const s of ['exit', 'SIGINT', 'SIGTERM']) process.on(s, () => { for (const p of kids) p.kill('SIGKILL'); if (s !== 'exit') process.exit(1) })
const r = await Promise.allSettled([rough(), crowded(), starved(), rooms()]); for (const x of r) if (x.status === 'rejected') { bad++; console.log('FAIL', x.reason.message) }
process.exit(bad ? 1 : 0)
