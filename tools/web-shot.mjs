// node tools/web-shot.mjs GAME OUT.png [frames] [query]: runs a web build in headless Chromium, fails on any GPU error. LOG=1 also prints what the page logs.
import { createServer } from 'node:http'; import { readFileSync } from 'node:fs'; import { join, extname } from 'node:path'
import { launch, shoot, ISOLATED } from './browser.mjs'
const [game, out, frames = '30', query = ''] = process.argv.slice(2), root = join('build/web', game)
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.wasm': 'application/wasm' }
const srv = createServer((q, r) => { try { const p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.includes('..')) throw 0; const f = join(root, p === '/' ? 'index.html' : p); const b = readFileSync(f); for (const k in ISOLATED) r.setHeader(k, ISOLATED[k]); r.setHeader('content-type', mime[extname(f)] || 'application/octet-stream'); r.end(b) } catch { r.statusCode = 404; r.end() } }).listen(0, '127.0.0.1')
await new Promise(r => srv.once('listening', r))
const b = await launch(query.includes('gpu=webgl2'))
let bad = 0
try { const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); p.on('console', m => { if (m.type() === 'error' && !m.text().includes('404')) { bad++; console.error('[page]', m.text()) } else if (process.env.LOG) console.log('[page]', m.text()) }); p.on('pageerror', e => { bad++; console.error('[page]', e.message) })
  await p.goto(`http://127.0.0.1:${srv.address().port}/?BONES_WHOLE=1&${query}`); // The page says so itself when the game cannot start or go on: no use in waiting then.
  // On a crowded machine a browser may wait half a minute for its graphics card. That is not the game's time, which begins when the card is there.
  const wait = (n, seconds, what) => p.waitForFunction(n => window.bones && window.bones.frames >= n || document.getElementById('m')?.style.display === 'grid', n, { timeout: seconds * 1000 }).catch(async () => { throw Error(`${what} after ${seconds} s, ${await p.evaluate(() => window.bones?.frames ?? 'no')} frames`) })
  await wait(0, 120, 'no graphics card'); await wait(+frames, 45, 'the picture is not there')
  if (!await p.evaluate(n => window.bones?.frames >= n, +frames)) throw Error('stopped: ' + await p.evaluate(() => document.getElementById('m').textContent))
  if (!await shoot(p, out)) { bad++; console.error('the picture is one flat colour') } console.log(JSON.stringify({ frames: await p.evaluate(() => bones.frames), gpuErrors: await p.evaluate(() => bones.errors()), threads: await p.evaluate(() => bones.threads()) })) } catch (e) { bad++; console.error(String(e.message)) } finally { await b.close(); srv.close() }
process.exit(bad ? 1 : 0)
