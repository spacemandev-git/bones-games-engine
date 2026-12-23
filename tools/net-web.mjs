// node tools/net-web.mjs GAME [ticks] [lag] [out.png]: a native process and a browser play GAME through the relay; fails unless their
// hashes agree. Needs build/GAME, build/web/GAME and build/relay (tools/blood build relay.main -o build/relay).
import { createServer } from 'node:http'; import { spawn } from 'node:child_process'; import { readFileSync, readdirSync, existsSync } from 'node:fs'; import { join, extname } from 'node:path'; import { homedir } from 'node:os'
import { chromium } from 'playwright-core'
const [game, ticks = '900', lag = '0', out = ''] = process.argv.slice(2), root = join('build/web', game), port = 20000 + process.pid % 20000
const code = Array.from({ length: 6 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.random() * 32 | 0]).join('')
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.wasm': 'application/wasm' }
const srv = createServer((q, r) => { try { const p = new URL(q.url, 'http://x').pathname; if (p.includes('..')) throw 0; const f = join(root, p === '/' ? 'index.html' : p); const b = readFileSync(f); r.setHeader('content-type', mime[extname(f)] || 'application/octet-stream'); r.end(b) } catch { r.statusCode = 404; r.end() } }).listen(0, '127.0.0.1')
await new Promise(r => srv.once('listening', r))
const cache = process.env.PLAYWRIGHT_BROWSERS_PATH || join(homedir(), 'Library/Caches/ms-playwright')
const exe = process.env.CHROME || readdirSync(cache).filter(d => /^chromium-\d+$/.test(d)).sort().reverse().flatMap(d => ['chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing', 'chrome-mac/Chromium.app/Contents/MacOS/Chromium', 'chrome-linux/chrome', 'chrome-linux64/chrome'].map(p => join(cache, d, p))).find(existsSync)
const found = {}, note = (who, s) => { for (const l of s.split('\n')) if (l) { console.log(`${who}: ${l}`); const m = l.match(/net: result (\{.*\})/); if (m) found[who] = JSON.parse(m[1]) } }
// Nothing stays behind, however this script ends.
const procs = []; process.on('exit', () => { for (const p of procs) p.kill() }); for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => process.exit(130))
const relay = spawn('build/relay', [String(port)], { stdio: ['ignore', 'ignore', 'pipe'] }); procs.push(relay); relay.stderr.on('data', d => note('relay', String(d)))
const set = { BONES_AUTO: '1', BONES_TICKS: ticks, BONES_PLAYERS: '2', BONES_ROOM: code, BONES_RELAY: `ws://127.0.0.1:${port}`, BONES_LAG: lag }
await new Promise(r => setTimeout(r, 400))
const native = spawn(join('build', game), [], { env: { ...process.env, ...set, BONES_NET: 'host', BONES_NAME: 'native', BONES_HEADLESS: '1', BONES_SIZE: '640x360' }, stdio: ['ignore', 'ignore', 'pipe'] }); procs.push(native); native.stderr.on('data', d => note('native', String(d)))
const b = await chromium.launch({ executablePath: exe, args: ['--headless=new', '--enable-unsafe-webgpu', '--enable-gpu', '--use-angle=metal', '--enable-features=Vulkan'] })
let bad = 0
try {
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); p.on('console', m => { if (m.type() !== 'error') note('browser', m.text()); else if (!m.text().includes('404')) { bad++; console.error('[page]', m.text()) } }); p.on('pageerror', e => { bad++; console.error('[page]', e.message) })
  await p.goto(`http://127.0.0.1:${srv.address().port}/?${new URLSearchParams({ ...set, BONES_NET: 'join', BONES_NAME: 'browser' })}`)
  for (let i = 0; i < 1200 && !(found.native && found.browser); i++) { await new Promise(r => setTimeout(r, 100)); if (i === 80 && out) await p.screenshot({ path: out }) }
  const gpu = await p.evaluate(() => bones.errors()), same = found.native && found.browser && found.native.hash === found.browser.hash
  console.log(JSON.stringify({ same: !!same, tick: +ticks, hash: found.native?.hash, gpuErrors: gpu })); if (!same || gpu) bad++
} catch (e) { bad++; console.error(String(e.message)) } finally { await b.close() }
process.exit(bad ? 1 : 0)
