// node tools/net-share.mjs [PLAYERS=16] [DIR]: a full room by one link. `bones share start_party` behind an HTTPS proxy, which stands for any tunnel; a
// browser comes first and hosts, another browser and native games without a window follow, one of them in the middle of the match. For three seconds the
// host's page is hidden. All have to see the same meadow at the end; then the host closes the page, and the match must go on with everybody else.
// Tells what hosting costs. Pictures go into DIR. Needs build/web/start_party, build/start_party and build/relay. BONES_DIRECT=0: all over the relay. BONES_WORKER=0: games on their pages.
import { createServer } from 'node:https'; import { request } from 'node:http'; import { connect } from 'node:net'; import { spawn, execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path'; import { launch, shoot, everywhere, home } from './browser.mjs'
const T0 = Date.now(), times = [], players = +(process.argv[2] ?? 16), dir = process.argv[3], sleep = ms => new Promise(r => setTimeout(r, ms)), kids = [], log = [], why = [], results = {}, port = 21000 + process.pid % 20000, away = port + 1
process.on('exit', () => { for (const k of kids) k.kill(); rmSync(`build/agent/share-${process.pid}`, { recursive: true, force: true }) }); for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => process.exit(130))
const hear = (who, text) => { for (const l of String(text).split('\n')) if (l) { log.push(`${who}: ${l}`); times.push(((Date.now() - T0) / 1000).toFixed(1)); const r = /net: result (\{.*\})/.exec(l); if (r) (results[who] ??= []).push(JSON.parse(r[1])); if (/trap|failure|DESYNC|gpu\]/.test(l)) why.push(`${who}: ${l}`) } }
const until = async (f, s, what) => { for (const t = Date.now(); Date.now() - t < s * 1000 && !why.length;) { const x = await f(); if (x) return x; await sleep(50) } throw Error(why[0] ?? `too slow: waited in vain for ${typeof what === 'function' ? what() : what}`) }
const tmp = mkdtempSync(join(tmpdir(), 'share-')); execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '2', '-subj', '/CN=play.test', '-keyout', join(tmp, 'k'), '-out', join(tmp, 'c')], { stdio: 'ignore' })
const tls = { key: readFileSync(join(tmp, 'k')), cert: readFileSync(join(tmp, 'c')) }; rmSync(tmp, { recursive: true }); let carried = 0, closing = false
const proxy = createServer(tls, (q, r) => { const u = request({ port, host: '127.0.0.1', path: q.url, method: q.method, headers: { ...q.headers, 'x-forwarded-for': '203.0.113.7' } }, a => { r.writeHead(a.statusCode, a.headers); a.pipe(r) }); u.on('error', () => r.destroy()); q.pipe(u) })
proxy.on('upgrade', (q, s, head) => { const u = connect(port, '127.0.0.1', () => { u.write(`GET ${q.url} HTTP/1.1\r\n${Object.entries({ ...q.headers, 'x-forwarded-for': '203.0.113.7' }).map(([k, v]) => `${k}: ${v}\r\n`).join('')}\r\n`); u.write(head); s.pipe(u); u.pipe(s) }); for (const x of [u, s]) x.on('data', d => { carried += d.length }); u.on('error', () => s.destroy()); s.on('error', () => u.destroy()); u.on('close', () => s.destroy()); s.on('close', () => u.destroy()) })
await new Promise(r => proxy.listen(away, '127.0.0.1', r))
const share = spawn('node', ['tools/bones', 'share', 'start_party', '--built', '--port', String(port), '--at', `https://play.test:${away}`], { env: { ...process.env, BONES_SESSION: `share-${process.pid}` } }); kids.push(share); let said = ''; for (const s of [share.stdout, share.stderr]) s.on('data', d => { said += d })
const set = { BONES_AUTO: '1', BONES_LONG: '1500', BONES_SEED: '5', ...(process.env.BONES_WORKER && { BONES_WORKER: process.env.BONES_WORKER }), ...(process.env.BONES_DIRECT && { BONES_DIRECT: process.env.BONES_DIRECT }) }, b = await launch(false, ['--ignore-certificate-errors', '--host-resolver-rules=MAP play.test 127.0.0.1', '--disable-features=WebRtcHideLocalIpsWithMdns'])
/// Asks the page, and the worker in which its game runs, if it has one: that comes last.
const both = async (p, f, ...a) => { const g = await home(p); return Promise.all((g === p ? [p] : [p, g]).map(x => x.evaluate(f, ...a))) }
/// Counts what a page sends and how long its frames take, and can hide it: then the browser draws nothing and slows timers down, as with a tab in the background.
const gauge = () => {
  const g = globalThis.gauge = { sent: 0, packets: 0, frames: [], hidden: false }, held = []; for (const [C, over] of [[WebSocket, 0], [globalThis.RTCDataChannel, 0]]) if (C) { const f = C.prototype.send; C.prototype.send = function (d) { g.sent += d.byteLength ?? d.length + over; g.packets++; return f.call(this, d) } }
  let last = 0; const bones_drew = () => { const n = globalThis.bones?.frames ?? 0, yes = n !== last; last = n; return yes }
  const raf = requestAnimationFrame.bind(globalThis); globalThis.requestAnimationFrame = f => raf(t => { if (g.hidden) { held.push(f); return } const a = performance.now(); f(t); const ms = performance.now() - a; if (bones_drew()) g.frames.push(ms) })
  if (globalThis.document) for (const [k, v] of [['hidden', () => g.hidden], ['visibilityState', () => g.hidden ? 'hidden' : 'visible']]) Object.defineProperty(document, k, { get: v })
  g.hide = on => { g.hidden = on; globalThis.document?.dispatchEvent(new Event('visibilitychange')); if (!on) for (const f of held.splice(0)) globalThis.requestAnimationFrame(f) }
}
const browser = async (name, url, more) => { const p = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage(); p.on('console', m => hear(name, m.text())); p.on('pageerror', e => why.push(`${name}: ${e.message}`)); await everywhere(p, gauge, readFileSync('build/web/start_party/host.js', 'utf8')); await p.goto(url.replace('/#', `/?${new URLSearchParams({ ...set, BONES_NAME: name, ...more })}#`)); return p }
const native = (name, code, more) => { const p = spawn('build/start_party', [], { env: { ...process.env, ...set, BONES_NET: 'meet', BONES_ROOM: code, BONES_RELAY: `ws://127.0.0.1:${port}`, BONES_NAME: name, BONES_HEADLESS: '1', BONES_DRAW: '0', ...more }, stdio: ['ignore', 'ignore', 'pipe'] }); kids.push(p); p.stderr.on('data', d => hear(name, d)); p.on('exit', (code, sig) => { if (!closing) why.push(`${name} ended by itself: ${sig ?? code}`) }); return p }
const there = who => log.filter(l => l.startsWith(`${who}: net: `) && / joined$/.test(l)).length
try {
  const [, url, code] = await until(() => /for your friends: +(\S+\/#(\S+))/.exec(said), 10, 'bones share'), t0 = Date.now()
  const host = await browser('host', url, { BONES_PLAYERS: String(players - 1) }); await until(() => log.some(l => l === 'host: net: hosting now') || log.some(l => /^host: net: looking/.test(l)), 40, 'the host'); await sleep(1500)
  const names = Array.from({ length: players - 2 }, (_, i) => `p${i + 1}`), late = names.pop(); const guest = await browser('guest', url)
  for (const n of names) { native(n, code); await sleep(60) }
  await until(() => there('host') >= players - 2, 60, `${players - 2} guests in the room`); const full = Date.now() - t0
  await until(() => both(host, () => { gauge.frames.length = 0; gauge.sent = 0; gauge.packets = 0 }), 5, 'the host'); const c0 = carried; await sleep(4000)
  const parts = await both(host, () => gauge), f = parts.at(-1).frames.sort((a, b) => a - b); if (!f.length) throw Error('too slow: the host drew no picture in four seconds')
  const sum = k => parts.reduce((n, g) => n + g[k], 0), cost = { ms: +f[f.length >> 1].toFixed(2), worst: +f.at(-1).toFixed(1), frames: f.length / 4, kbit: Math.round(sum('sent') * 8 / 4000), packets: sum('packets') / 4 }, relayed = Math.round((carried - c0) * 8 / 4000)
  if (dir) { await shoot(host, join(dir, 'share-host.png')); await shoot(guest, join(dir, 'share-guest.png')) }
  native(late, code); await both(host, () => { gauge.hide(true); gauge.packets = 0 }); await sleep(3000); const quiet = Math.round((await both(host, () => { gauge.hide(false); return gauge.packets / 3 })).reduce((a, b) => a + b))
  if (quiet < 10 * (players - 1)) why.push(`too slow: the hidden host sent only ${quiet} packets a second to ${players - 1} others`)
  const all = ['host', 'guest', ...names, late]; await until(() => all.every(n => results[n]?.length), 40, () => `the end of the match from everybody; missing: ${all.filter(n => !results[n])}`)
  const same = new Set(all.map(n => JSON.stringify(results[n][0]))); if (same.size !== 1) why.push(`different ends: ${all.map(n => `${n} ${JSON.stringify(results[n][0])}`).join(', ')}`)
  if (results.host[0].seats !== players) why.push(`${results.host[0].seats} people at the end instead of ${players}`)
  const gpu = await host.evaluate(() => bones.errors()) + await guest.evaluate(() => bones.errors()); if (gpu) why.push(`${gpu} GPU errors`)
  // The board shows for eight seconds, then the next match begins by itself. In it the host goes away.
  const rest = all.slice(1), before = Object.fromEntries(rest.map(n => [n, results[n].length])); await sleep(11000); if (dir) await shoot(guest, join(dir, 'share-second.png')); await host.goto('about:blank'); const gone = Date.now(); await until(() => log.some(l => /^(?!host).*: net: hosting now$/.test(l)), 30, 'another host'); const heir = Date.now() - gone; if (heir > 4000) why.push(`the others waited ${heir} ms for a new host although the old one closed the page`)
  await until(() => rest.every(n => results[n].length > before[n]), 50, 'the end of the second match'); const second = new Set(rest.map(n => JSON.stringify(results[n].at(-1)))); if (second.size !== 1) why.push(`different ends after the host left: ${[...second].join(' ')}`)
  if (dir) await shoot(guest, join(dir, 'share-left.png'))
  console.log(JSON.stringify({ players, sameEnd: same.size === 1, sameWithoutHost: second.size === 1, gpuErrors: gpu, secondsUntilAllWereIn: +(full / 1000).toFixed(1), host: { ...cost, hiddenPackets: quiet }, relayKbit: relayed, newHostAfterMs: heir, lines: log.filter(l => /direct line/.test(l)).slice(-1)[0] }))
} catch (e) { why.unshift(e.message); } finally { closing = true; await b.close(); proxy.close() }
if (why.length) { console.error([...new Set(why)].slice(0, 6).join('\n'), '\n' + said + log.map((l, i) => `${times[i]} ${l}`).slice(-(process.env.LINES ?? 60)).join('\n')) } process.exit(!why.length ? 0 : why.every(w => w.startsWith('too slow')) ? 75 : 1) // 75: tools/test.mjs tries once more, alone
