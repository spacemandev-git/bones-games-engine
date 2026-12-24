// node tools/net-web.mjs GAME [ticks] [lag] [out.png]: a native process and a browser play GAME through the relay; fails unless their
// hashes agree. BONES_SLOW=10 makes the browser that many times slower. Needs build/GAME, build/web/GAME and build/relay (tools/blood build relay.main -o build/relay).
import { createServer } from 'node:http'; import { spawn } from 'node:child_process'; import { readFileSync } from 'node:fs'; import { join, extname } from 'node:path'
import { launch, shoot, everywhere, ISOLATED } from './browser.mjs'
const [game, ticks = '900', lag = '0', out = ''] = process.argv.slice(2), root = join('build/web', game), port = 20000 + process.pid % 20000
const code = Array.from({ length: 16 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.random() * 32 | 0]).join('')
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.wasm': 'application/wasm' }
const srv = createServer((q, r) => { try { const p = new URL(q.url, 'http://x').pathname; if (p.includes('..')) throw 0; const f = join(root, p === '/' ? 'index.html' : p); const b = readFileSync(f); for (const k in ISOLATED) r.setHeader(k, ISOLATED[k]); r.setHeader('content-type', mime[extname(f)] || 'application/octet-stream'); r.end(b) } catch { r.statusCode = 404; r.end() } }).listen(0, '127.0.0.1')
await new Promise(r => srv.once('listening', r))
// A guest who builds the level after the greeting says nothing for as long as that takes, and on a slow machine the host lets them go.
let inside = false, early = '', lost = ''; const order = l => { if (l.startsWith('level: ') && inside) early = 'the browser entered the room before its level stood'; if (/^net: (looking for|closed)/.test(l)) inside = l.startsWith('net: looking') }
const found = {}, note = (who, s) => { for (const l of s.split('\n')) if (l) { console.log(`${who}: ${l}`); if (/^net: \S+ left, a bot takes over/.test(l) && !Object.keys(found).length) lost = `${who} let the other one go in the middle of the match`; if (who === 'browser' && game === 'start_coop') order(l); const m = l.match(/net: result (\{.*\})/); if (m) found[who] = JSON.parse(m[1]) } }
// Nothing stays behind, however this script ends.
const procs = []; process.on('exit', () => { for (const p of procs) p.kill() }); for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => process.exit(130))
const relay = spawn('build/relay', [String(port)], { stdio: ['ignore', 'ignore', 'pipe'] }); procs.push(relay); relay.stderr.on('data', d => note('relay', String(d)))
const set = { BONES_AUTO: '1', BONES_TICKS: ticks, BONES_PLAYERS: '2', BONES_ROOM: code, BONES_RELAY: `ws://127.0.0.1:${port}`, BONES_LAG: lag, BONES_PATIENCE: process.env.BONES_PATIENCE ?? '120' }
await new Promise(r => setTimeout(r, 400))
const native = spawn(join('build', game), [], { env: { ...process.env, ...set, BONES_NET: 'host', BONES_NAME: 'native', BONES_HEADLESS: '1', BONES_SIZE: '640x360' }, stdio: ['ignore', 'ignore', 'pipe'] }); procs.push(native); native.stderr.on('data', d => note('native', String(d)))
// The game asks its player before it takes anything from the host. No setting answers for them in a browser: move to the first button, press it.
// A busy machine shows few frames in a second, so this counts frames: a key that goes down and up between two of them was never pressed.
const drawn = async (p, n) => { const t = await p.evaluate(() => bones.frames); await p.waitForFunction(t => bones.frames >= t, t + n, { timeout: 0, polling: 50 }) }
const agree = async p => { await drawn(p, 20); for (const k of ['ArrowDown', 'Enter']) { await p.keyboard.down(k); await drawn(p, 4); await p.keyboard.up(k); await drawn(p, 20) } }
const b = await launch()
let bad = 0
try {
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); p.on('console', m => { if (m.text().includes("net: asks for the host's mods")) agree(p).then(() => note('browser', 'said yes'), e => note('browser', String(e.message))); if (m.type() !== 'error') note('browser', m.text()); else if (!m.text().includes('404')) { bad++; console.error('[page]', m.text()) } }); p.on('pageerror', e => { bad++; console.error('[page]', e.message) })
  // What the others hear: gaps between two packets of the browser. BONES_PATIENCE above keeps a room from letting go of it: a browser that
  // draws without a graphics card, on a busy machine, was silent for 21 s. What a room does without it, engine/net tests itself.
  await everywhere(p, () => { let last = 0; const send = WebSocket.prototype.send; WebSocket.prototype.send = function (d) { const now = performance.now(); if (last && now - last > 1000) console.log(`silent for ${((now - last) / 1000).toFixed(1)} s, busy ${globalThis.bones?.busy?.()}`); last = now; return send.call(this, d) } })
  if (process.env.BONES_SLOW) await (await p.context().newCDPSession(p)).send('Emulation.setCPUThrottlingRate', { rate: +process.env.BONES_SLOW })
  await p.goto(`http://127.0.0.1:${srv.address().port}/?${new URLSearchParams({ ...set, BONES_NET: 'join', BONES_NAME: 'browser' })}`)
  for (let i = 0; i < 4800 && !bad && !(found.native && found.browser); i++) { await new Promise(r => setTimeout(r, 100)); if (i === 80 && out) await shoot(p, out) }
  const gpu = await p.evaluate(() => bones.errors()), same = found.native && found.browser && found.native.hash === found.browser.hash
  console.log(JSON.stringify({ same: !!same, tick: +ticks, hash: found.native?.hash, gpuErrors: gpu })); if (!same || gpu) bad++; for (const why of [early, lost]) if (why) { bad++; console.error(why) }
} catch (e) { bad++; console.error(String(e.message)) } finally { await b.close() }
process.exit(bad ? 1 : 0)
