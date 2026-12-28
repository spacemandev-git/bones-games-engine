// node tools/net-direct.mjs [GAME] [ticks] [--cut] [--lag "120 20 5"] [--native host|join|both]: two browsers play GAME (start_coop) over a direct line that the relay only helped to make.
// Fails unless their hashes agree and most packets took that line (what the host shows to viewers always takes the relay). --cut ends the relay in the middle of the match, which has to go on without it.
// --relay: instead they look for no line to each other, and each gets one to the relay beside its WebSocket.
// --native: one of them, or both, is build/GAME instead of a browser. Needs build/web/GAME and build/relay.
import { createServer } from 'node:http'; import { spawn } from 'node:child_process'; import { readFileSync } from 'node:fs'; import { join, extname } from 'node:path'; import { parseArgs } from 'node:util'; import { createInterface } from 'node:readline'
import { launch, everywhere, home, ISOLATED } from './browser.mjs'
const { values: v, positionals: [game = 'start_coop', ticks = '900'] } = parseArgs({ allowPositionals: true, options: { cut: { type: 'boolean' }, relay: { type: 'boolean' }, native: { type: 'string', default: '' }, lag: { type: 'string', default: '0' } } })
const root = join('build/web', game), port = 20000 + process.pid * 7 % 20000, mime = { '.html': 'text/html', '.js': 'text/javascript', '.wasm': 'application/wasm' }
const code = Array.from({ length: 16 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.random() * 32 | 0]).join('')
const srv = createServer((q, r) => { try { const p = new URL(q.url, 'http://x').pathname; if (p.includes('..')) throw 0; const f = join(root, p === '/' ? 'index.html' : p), b = readFileSync(f); for (const k in ISOLATED) r.setHeader(k, ISOLATED[k]); r.setHeader('content-type', mime[extname(f)] || 'application/octet-stream'); r.end(b) } catch { r.statusCode = 404; r.end() } }).listen(0, '127.0.0.1')
await new Promise(r => srv.once('listening', r))
const relay = spawn('build/relay', [String(port)], { stdio: 'inherit' }); process.on('exit', () => relay.kill()); for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => process.exit(130))
await new Promise(r => setTimeout(r, 400))
// Chromium without a window cannot look up the names behind which it hides its own address, so it does not hide it.
const b = v.native === 'both' ? null : await launch(false, ['--disable-features=WebRtcHideLocalIpsWithMdns', ...(v.relay ? ['--allow-loopback-in-peer-connection'] : [])]), found = {}, why = [], open = new Set, set = { BONES_AUTO: '1', BONES_TICKS: ticks, BONES_PLAYERS: '2', BONES_ROOM: code, BONES_RELAY: `ws://127.0.0.1:${port}`, BONES_LAG: v.lag, BONES_DIRECT: v.relay ? '0' : '1', BONES_PATIENCE: '60', BONES_SIZE: '640x360' }
const pages = {}
const heard = (name, l) => { console.log(`${name}: ${l}`); if (/ 1 of 1 others on a direct line/.test(l)) open.add(name); const r = /net: result (\{.*\})/.exec(l); if (r) found[name] = JSON.parse(r[1]); if (/DESYNC|gave up/.test(l)) why.push(`${name}: ${l}`) }
const play = async (name, net) => {
  if (v.native === net || v.native === 'both') {
    const k = spawn(join('build', game), { env: { ...process.env, ...set, BONES_HEADLESS: '1', BONES_NET: net, BONES_NAME: name }, stdio: ['ignore', 'pipe', 'pipe'] }); process.on('exit', () => k.kill())
    for (const o of [k.stdout, k.stderr]) createInterface({ input: o }).on('line', l => heard(name, l)); k.on('exit', c => { if (!found[name]) why.push(`${name} ended with ${c}`) }); return
  }
  const p = pages[name] = await (await b.newContext({ viewport: { width: 640, height: 360 } })).newPage()
  p.on('pageerror', e => why.push(`${name}: ${e.message}`)); p.on('console', m => heard(name, m.text()))
  await everywhere(p, () => { globalThis.sent = { relay: 0, line: 0 }; const w = WebSocket.prototype.send, d = globalThis.RTCDataChannel?.prototype.send; WebSocket.prototype.send = function (x) { if (x[0] + x[1] + x[2] + x[3] < 1020) sent.relay++; return w.call(this, x) }; if (d) RTCDataChannel.prototype.send = function (x) { if (x.byteLength > 1) sent.line++; return d.call(this, x) } })
  await p.goto(`http://127.0.0.1:${srv.address().port}/?${new URLSearchParams({ ...set, BONES_NET: net, BONES_NAME: name })}`)
}
try {
  await Promise.all([play('one', 'host'), play('two', 'join')])
  let cut = false
  for (let i = 0; i < 900 && !why.length && !(found.one && found.two); i++) { await new Promise(r => setTimeout(r, 100)); if (v.cut && !cut && open.size === 2) { cut = true; await new Promise(r => setTimeout(r, 2000)); relay.kill(); console.log('the relay is gone') } }
  const sent = {}; for (const k in pages) { const p = pages[k], g = await home(p), a = await p.evaluate(() => sent), w = g === p ? { relay: 0, line: 0 } : await g.evaluate(() => sent); sent[k] = { relay: a.relay + w.relay, line: a.line + w.line } }
  if (!found.one || found.one.hash !== found.two?.hash) why.push('no common end'); if (open.size < 2 && !v.relay) why.push('no direct line'); if (open.size && v.relay) why.push('a line to each other, which nobody asked for'); for (const k in sent) if (sent[k].line < 4 * sent[k].relay) why.push(`${k} sent ${sent[k].relay} packets through the relay and ${sent[k].line} directly`)
  console.log(JSON.stringify({ same: !why.length, tick: +ticks, hash: found.one?.hash, sent, cut }))
} catch (e) { why.push(String(e.message)) } finally { await b?.close() }
for (const w of why) console.error(w); process.exit(why.length ? 1 : 0)
