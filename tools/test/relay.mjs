// node tools/test/relay.mjs [RELAY]: rough handling for the relay (tools/blood build relay.main -o build/relay), all on this machine:
// clients that never finish, never read, flood, or are too many, while two good ones keep talking; limits per address; viewers.
import { spawn, execFileSync } from 'node:child_process'
import { connect } from 'node:net'; import { readFileSync } from 'node:fs'
import { randomBytes, createHash } from 'node:crypto'
import { createSocket } from 'node:dgram'

const exe = process.argv[2] || 'build/relay', sleep = ms => new Promise(r => setTimeout(r, ms)), socks = new Set(), kids = new Set(); let bad = 0, slow = 0
/// Waits until `done()` holds; false when it does not within `ms`. Generous, for machines that do other work too: who passes never waits that long.
const until = async (done, ms = 60000) => { for (const t = performance.now(); !done();) { if (performance.now() - t > ms) return false; await sleep(5) } return true }
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) bad++ }
/// What is only a matter of time: on a machine that others use too it says nothing about the relay. With nothing worse the exit code is 75, and tools/test.mjs tries once more, alone.
const prompt = (ok, what) => { console.log(`${ok ? 'ok  ' : 'SLOW'} ${what}`); if (!ok) slow++ }
const usage = p => { if (process.platform === 'win32') { const [mb, cpu] = execFileSync('powershell', ['-NoProfile', '-Command', `$p = Get-Process -Id ${p.pid}; $p.WorkingSet64 / 1MB; $p.TotalProcessorTime.TotalSeconds`], { encoding: 'utf8' }).trim().split(/\s+/).map(s => +s.replace(',', '.')); return { mb, cpu } }
  // `ps` counts whole seconds on Linux.
  if (process.platform === 'linux') { const f = readFileSync(`/proc/${p.pid}/stat`, 'latin1').split(') ').pop().split(' '); return { mb: +/VmRSS:\s+(\d+)/.exec(readFileSync(`/proc/${p.pid}/status`, 'latin1'))[1] / 1024, cpu: (+f[11] + +f[12]) / 100 } }
  const [rss, time] = execFileSync('ps', ['-o', 'rss=,time=', '-p', String(p.pid)], { encoding: 'utf8' }).trim().split(/\s+/), t = time.split(':').map(Number); return { mb: rss / 1024, cpu: t.reduce((a, b) => a * 60 + b, 0) } }
/// Starts a relay; on another port when the first is taken.
async function relay(limit, ...set) { for (let i = 0; ; i++) try { return await start(limit, set) } catch (e) { if (i === 20 || !/cannot listen/.test(e.message)) throw e } }
async function start(limit, set) {
  // Windows has no `exec`: a shell would stay beside the relay, and it alone would be measured and stopped.
  const port = 20000 + Math.floor(Math.random() * 12000), how = { stdio: ['ignore', 'ignore', 'pipe'], windowsHide: true }, p = process.platform === 'win32' ? spawn(exe, [String(port), ...set], how) : spawn('/bin/sh', ['-c', `${limit ? `ulimit -n ${limit}; ` : ''}exec "$0" "$@"`, exe, String(port), ...set], how); kids.add(p); p.port = port
  await new Promise((ok, no) => { p.stderr.on('data', d => { p.said = (p.said || '') + d; if (/relay on/.test(d)) ok() }); p.on('exit', c => { p.over = true; no(new Error(`the relay ended (${c}): ${p.said}`)) }) }); return p
}
const dial = (port, from) => new Promise(ok => { const s = connect({ port, host: '127.0.0.1', localAddress: from }); s.setMaxListeners(0); s.got = 0; s.open = true; socks.add(s); s.on('error', () => {}); s.on('close', () => { s.open = false }); s.once('connect', () => ok(s)); s.once('error', () => ok(s)) })
const frame = (d, op = 2) => { const m = randomBytes(4), b = Buffer.from(d); for (let i = 0; i < b.length; i++) b[i] ^= m[i & 3]; return Buffer.concat([d.length < 126 ? Buffer.from([0x80 | op, 0x80 | d.length]) : Buffer.from([0x80 | op, 0xfe, d.length >> 8, d.length & 255]), m, b]) }
const GREET = 'GET / HTTP/1.1\r\nHost: x\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Version: 13\r\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\n\r\n', hello = (room, watch) => { const b = Buffer.alloc(12); b.write('BNR1'); b.writeUInt32LE(room, 4); if (watch) { b.write('BNW1'); createHash('sha256').update(b.subarray(4)).digest().copy(b, 4, 0, 8) } return b }
/// Joins a room and waits until it is in, which gives it an `id`, or hung up on. Who is in gets a greeting of 129 bytes and a message with the id: ten bytes for viewers, 14 for players, who also hear at which port they may ask for their own address, how many are there and that the relay has direct lines; a refusal has a longer one. Counts what comes.
async function join(port, room, { watch, from, header = '', ms } = {}) { const s = await dial(port, from); s.on('data', d => { s.got += d.length; s.last = d; if (s.got < 1000) s.text = (s.text || '') + d.toString('latin1') }); s.write(GREET.replace('Host', header + 'Host')); s.write(frame(hello(room, watch))); const in_ = () => s.got >= 139 && /^\x82[\x08\x0a-\x0c]/.test(s.text.slice(129)) && s.got >= 131 + s.text.charCodeAt(130); await until(() => !s.open || in_(), ms); if (in_()) s.id = Buffer.from(s.text.slice(135, 139), 'latin1').readUInt32LE(); return s }
/// `n` of them, all there in the end, but let in by hundreds: macOS lets 128 wait for a server that is busy, whatever that asks for, and hangs up on the others itself.
async function many(n, f) { const l = []; while (l.length < n) l.push(...await Promise.all(Array.from({ length: Math.min(100, n - l.length) }, (_, i) => f(l.length + i)))); return l }
/// How long a packet takes between two members, in ms; Infinity when it does not come within a minute.
async function trip(a, b) { const was = b.got, t = performance.now(); a.write(frame(Buffer.concat([Buffer.alloc(4), Buffer.alloc(100)]))); while (b.got === was) { if (performance.now() - t > 60000 || !b.open) return Infinity; await sleep(1) } return performance.now() - t }
/// Whether two members talk. One slow packet may be this machine's fault, ten in a row are the relay's, or those of a very busy machine.
async function talk(a, b) { let ms; for (let i = 0; i < 10; i++) { ms = await trip(a, b); if (ms < 500) return true; if (ms === Infinity) return false } prompt(false, `ten packets in a row took over 500 ms, the last ${ms.toFixed(0)}`); return true }
/// Writes as fast as the other side takes it, until `ms` are over or it hangs up. A side that takes everything at once must not keep the other tests from their turn.
async function pour(s, data, ms) { const t = Date.now(); let n = 0, went = t; while (Date.now() - t < ms && s.open) { n += data.length; if (!s.write(data)) await Promise.race([new Promise(r => s.once('drain', r)), new Promise(r => s.once('close', r)), sleep(50)]) ; else if (Date.now() - went > 5) { await sleep(0); went = Date.now() } } return n }

async function rough() {
  const p = await relay(), a = await join(p.port, 1), b = await join(p.port, 1); check(a.id && b.id && a.id !== b.id, 'two members meet'); check(await talk(a, b), 'and talk')
  // Does not read, asks to be hung up on, and keeps sending.
  const deaf = await join(p.port, 2), loud = await join(p.port, 2); deaf.pause(); const big = frame(Buffer.concat([Buffer.alloc(4), Buffer.alloc(1200)])); await pour(loud, big, 1500)
  const before = usage(p).mb; deaf.write(frame(Buffer.alloc(0), 8)); const junk = Buffer.alloc(1 << 20), sent = await pour(deaf, junk, 3000), after = usage(p).mb
  check(after - before < 40, `a client that is being hung up on cannot fill the memory (${before.toFixed(0)} to ${after.toFixed(0)} MB after ${(sent / 1048576).toFixed(0)} MB sent)`); check(await talk(a, b), 'others still talk'); deaf.destroy(); loud.destroy()
  // Tiny packets, each of which costs the relay as much work as a big one.
  const fly = await join(p.port, 3), eye = await join(p.port, 3), tiny = Buffer.concat(Array.from({ length: 5000 }, () => frame(Buffer.from([0, 0, 0, 0, 1])))), had = eye.got, from = performance.now(); await pour(fly, tiny, 1500); const through = (eye.got - had) / 7 / (performance.now() - from) * 1000; check(through < 40000, `a flood of tiny packets is held back (${Math.round(through)} passed in a second)`); check(await talk(a, b), 'others still talk'); fly.destroy(); eye.destroy()
  // Headers without an end, a key of the wrong size, a second request in the frames, binary noise.
  for (const h of ['GET / HTTP/1.1\r\n' + 'X: y\r\n'.repeat(4000), 'GET / HTTP/1.1\r\nSec-WebSocket-Key: x\r\n\r\n', GREET + 'GET / HTTP/1.1\r\n\r\n', randomBytes(20000), '\r\n\r\n', ':\r\n:\r\n\r\n', 'GET / HTTP/1.1\r\nSec-WebSocket-Key: \xff\xfe\r\n\r\n']) { const s = await dial(p.port); s.resume(); s.write(h); await until(() => !s.open); check(!s.open, `hung up on ${JSON.stringify(String(h).slice(0, 30))}`) }
  check(!p.over && await talk(a, b), 'the relay lives and the first two still talk'); p.kill()
}
async function crowded() {
  const p = await relay(0, '--clients', '512', '--per-address', '5000'), a = await join(p.port, 1), b = await join(p.port, 1), slow = await many(540, () => dial(p.port))
  // They send one byte now and then, and never finish the greeting.
  // Every try has longer than the one before: on a busy machine half a second is not enough to be let in where there is a place.
  const drip = setInterval(() => { for (const s of slow) if (s.open) s.write('G') }, 1000), t = Date.now(); let in_ = false; for (let ms = 500; !in_ && Date.now() - t < 60000; ms *= 1.3) { const c = await join(p.port, 1, { ms }); in_ = !!c.id && c.open; c.destroy(); await Promise.all([trip(a, b), sleep(in_ ? 0 : 300)]) } clearInterval(drip)
  check(in_, `places held by clients that never greet are given back (${((Date.now() - t) / 1000).toFixed(1)} s)`); p.kill()
}
async function starved() {
  if (process.platform === 'win32') return console.log('--   out of file handles: not tried, for Windows cannot be told to give a program few of them')
  const p = await relay(40, '--per-address', '5000'), a = await join(p.port, 1), b = await join(p.port, 1); await Promise.all(Array.from({ length: 60 }, () => dial(p.port))); await sleep(200); const u = usage(p).cpu, from = performance.now(); await sleep(1000); const used = (usage(p).cpu - u) / (performance.now() - from) * 1000
  check(used < 0.3, `out of file handles it does not spin (${(used * 100).toFixed(0)} % of a core)`); check(await talk(a, b), 'and members still talk'); p.kill()
}
async function rooms() {
  const p = await relay(0, '--per-address', '5000'), l = await many(320, i => join(p.port, 100 + (i >> 1))); check(l.every(s => s.id), '160 rooms at once'); const t = await Promise.all(Array.from({ length: 160 }, (_, i) => trip(l[2 * i], l[2 * i + 1]))); check(Math.max(...t) < Infinity, 'all of them talk'); prompt(Math.max(...t) < 5000, `the slowest within ${Math.max(...t).toFixed(0)} ms`)
  const full = await Promise.all(Array.from({ length: 17 }, () => join(p.port, 9))); await until(() => full.filter(s => !s.open).length); check(full.filter(s => s.open).length === 16, 'a room takes 16 players'); check(full.filter(s => !s.open && s.text.includes('takes 16 players')).length === 1, 'and says so to the next'); p.kill()
}
async function addresses() {
  const p = await relay(0, '--per-address', '5'), mine = []; for (let i = 0; i < 8; i++) mine.push(await join(p.port, 1, { header: `X-Forwarded-For: 9.9.9.${i}\r\n` })); check(mine.filter(s => s.open).length === 5, 'one address gets 5 places, whatever it writes in a header')
  if (process.platform === 'linux') { const o = await join(p.port, 1, { from: '127.0.0.2' }); check(o.id && o.open, 'another address still gets in') } mine[0].destroy(); let next; for (const t = Date.now(); !next?.id && Date.now() - t < 60000; await sleep(20)) next = await join(p.port, 1); check(next.id, 'a place given back is taken again'); p.kill()
  const q = await relay(0, '--per-address', '2', '--proxy', 'X-Forwarded-For'), via = (list, room = 1) => join(q.port, room, { header: `X-Forwarded-For: ${list}\r\n` }), l = [await via('1.1.1.1, 5.5.5.5'), await via('2.2.2.2, 5.5.5.5'), await via('3.3.3.3, 5.5.5.5'), await via('5.5.5.5, 6.6.6.6'), await via('2001:db8::1'), await join(q.port, 1)]
  check(l.map(s => s.open ? 1 : 0).join('') === '110110', 'behind a proxy its last address counts'); check(/ 429 /.test(l[2].text) && / 400 /.test(l[5].text), 'and who is refused is told why'); q.kill()
}
/// A room with viewers: a deaf one, a loud one, and one who tries to come in as a player with what viewers know.
async function show() {
  // Besides the show whoever is silent gets a ping of two bytes every 10 s. The show waits for its readers, because the relay skips packets for who falls behind.
  const p = await relay(0, '--per-address', '5000', '--viewers', '200'), a = await join(p.port, 1), b = await join(p.port, 1), all = await many(200, () => join(p.port, 1, { watch: true })), more = await join(p.port, 1, { watch: true }); check(all.every(s => s.id && s.open), '200 viewers get in'); check(!more.open && /No more viewers/.test(more.text), 'and the next is told that no more fit')
  all[0].pause(); for (const s of all) s.got = 0; const was = b.got, mb = usage(p).mb, cast = frame(Buffer.concat([Buffer.from([255, 255, 255, 255]), Buffer.alloc(1200)])), worst = []; let n = 0; for (let on = true; on && n < 2000; n += 5) { for (let i = 0; i < 5; i++) a.write(cast); if (n % 100 === 0) worst.push(await trip(a, b)); await sleep(5); on = await until(() => all.slice(1).every(s => s.got > (n - 20) * 1208)) }
  await until(() => all.slice(1).every(s => s.got >= n * 1208)); await sleep(100); check(all.slice(1).every(s => s.got >= n * 1208 && s.got < n * 1208 + 20), `every viewer who reads gets all ${n} packets of the show, though one does not read`); const other = b.got - was - worst.length * 106; check(other >= 0 && other < 20, 'players get none of it'); worst.sort((x, y) => x - y); const good = worst[worst.length >> 1], last = worst.at(-1); check(last < Infinity, 'and still talk'); prompt(good < 200 && last < 5000, `without delay (half of ${worst.length} packets within ${good.toFixed(0)} ms, the last in ${last.toFixed(0)})`); const after = usage(p).mb; check(after - mb < 10, `memory stays (${mb.toFixed(0)} to ${after.toFixed(0)} MB)`)
  const loud = all[1], had = b.got; for (let i = 0; i < 2000 && loud.open; i++) { loud.write(frame(Buffer.from([0, 0, 0, 0, 1]))); if (i % 100 === 0) await sleep(5) } await until(() => !loud.open); check(!loud.open && (b.got - had) / 7 < 100, `a viewer who talks too much is dropped (${(b.got - had) / 7} messages passed)`)
  const spy = await dial(p.port), h = hello(1, true); h.write('BNR1'); spy.on('data', d => { spy.got += d.length }); spy.write(GREET); spy.write(frame(h)); await until(() => !spy.open || spy.got >= 139); await sleep(100); const before = spy.got; await trip(a, b); check(spy.got === before, 'what viewers know does not let them in as players'); p.kill()
}
/// Asked over UDP how it sees who asks (STUN, RFC 8489), the relay says so. It answers no junk.
async function mirror() {
  const p = await relay(0), s = createSocket('udp4'), q = Buffer.alloc(20); q.writeUInt16BE(1, 0); q.writeUInt32BE(0x2112A442, 4); randomBytes(12).copy(q, 8); const got = []; s.on('message', m => got.push(m))
  for (const junk of [Buffer.alloc(1), randomBytes(20), randomBytes(1200), q.subarray(0, 19)]) s.send(junk, p.port, '127.0.0.1'); s.send(q, p.port, '127.0.0.1'); await until(() => got.length); await sleep(50)
  const a = got[0], at = a?.indexOf(Buffer.from([0, 0x20, 0, 8])); check(got.length === 1 && a.subarray(8, 20).equals(q.subarray(8)) && (a.readUInt16BE(at + 6) ^ 0x2112) === s.address().port && (a.readUInt32BE(at + 8) ^ 0x2112A442) === 0x7f000001, 'who asks learns the own address, junk gets nothing')
  const x = await join(p.port, 9), y = await join(p.port, 9); check(await talk(x, y), 'the room goes on beside it'); s.close(); p.kill()
}
for (const s of ['exit', 'SIGINT', 'SIGTERM']) process.on(s, () => { for (const p of kids) p.kill('SIGKILL'); if (s !== 'exit') process.exit(1) })
const r = await Promise.allSettled([rough(), crowded(), starved(), rooms(), addresses(), show(), mirror()]); for (const x of r) if (x.status === 'rejected') { bad++; console.log('FAIL', x.reason.message) }
for (const p of kids) p.kill(); await until(() => [...kids].every(p => p.over)); let left = 0; for (const p of kids) { const s = await dial(p.port); if (s.open && !s.connecting && !s.destroyed) left++; s.destroy() } check(!left, `no relay is left running${left ? ` (${left} are)` : ''}`)
process.exit(bad ? 1 : slow ? 75 : 0)
