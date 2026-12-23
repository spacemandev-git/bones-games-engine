// node tools/web-shot.mjs GAME OUT.png [frames] [query]: runs a web build in headless Chromium, fails on any GPU error. LOG=1 also prints what the page logs.
import { createServer } from 'node:http'; import { readFileSync, readdirSync, existsSync } from 'node:fs'; import { join, extname } from 'node:path'; import { homedir } from 'node:os'
import { chromium } from 'playwright-core'
const [game, out, frames = '30', query = ''] = process.argv.slice(2), root = join('build/web', game)
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.wasm': 'application/wasm' }
const srv = createServer((q, r) => { try { const p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.includes('..')) throw 0; const f = join(root, p === '/' ? 'index.html' : p); const b = readFileSync(f); r.setHeader('content-type', mime[extname(f)] || 'application/octet-stream'); r.end(b) } catch { r.statusCode = 404; r.end() } }).listen(0, '127.0.0.1')
await new Promise(r => srv.once('listening', r))
const cache = process.env.PLAYWRIGHT_BROWSERS_PATH || join(homedir(), 'Library/Caches/ms-playwright')
const exe = process.env.CHROME || readdirSync(cache).filter(d => /^chromium-\d+$/.test(d)).sort().reverse().flatMap(d => ['chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing', 'chrome-mac/Chromium.app/Contents/MacOS/Chromium', 'chrome-linux/chrome', 'chrome-linux64/chrome'].map(p => join(cache, d, p))).find(existsSync)
const b = await chromium.launch({ executablePath: exe, args: ['--headless=new', '--enable-unsafe-webgpu', '--enable-gpu', '--use-angle=metal', '--enable-features=Vulkan'] })
let bad = 0
try { const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); p.on('console', m => { if (m.type() === 'error' && !m.text().includes('404')) { bad++; console.error('[page]', m.text()) } else if (process.env.LOG) console.log('[page]', m.text()) }); p.on('pageerror', e => { bad++; console.error('[page]', e.message) })
  await p.goto(`http://127.0.0.1:${srv.address().port}/?${query}`); await p.waitForFunction(n => window.bones?.frames >= n, +frames, { timeout: 45000 })
  await p.screenshot({ path: out }); console.log(JSON.stringify({ frames: await p.evaluate(() => bones.frames), gpuErrors: await p.evaluate(() => bones.errors()) })) } catch (e) { bad++; console.error(String(e.message)) } finally { await b.close(); srv.close() }
process.exit(bad ? 1 : 0)
