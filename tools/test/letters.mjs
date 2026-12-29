// The built-in letters that a build leaves out (held.serif, held.heavy) come as files when they are drawn, and only then; so does the display face of a theme, and no other. Needs a build of ui_demo without them:
//   BONES_THREADS=0 BONES_WITHOUT='serif heavy' tools/build-web.sh ui_demo build/test/letters && node tools/test/letters.mjs
import { createServer } from 'node:http'; import { readFileSync } from 'node:fs'; import { join, extname } from 'node:path'
import { launch, ISOLATED } from '../browser.mjs'
const root = 'build/test/letters', mime = { '.html': 'text/html', '.js': 'text/javascript', '.wasm': 'application/wasm' }, bad = []
const srv = createServer((q, r) => { try { const p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.includes('..')) throw 0; const b = readFileSync(join(root, p === '/' ? 'index.html' : p)); r.writeHead(200, { ...ISOLATED, 'content-type': mime[extname(p)] ?? (p === '/' ? 'text/html' : 'application/octet-stream') }); r.end(b) } catch { r.writeHead(404); r.end() } }).listen(0, '127.0.0.1')
await new Promise(r => srv.once('listening', r)); const b = await launch()
await Promise.all([['Midnight', 0, 'starry.ttf'], ['Parchment', 1, 'bones-serif.ttf,carved.ttf'], ['Redline', 2, 'bones-heavy.ttf,racing.ttf']].map(async ([theme, n, want]) => {
  const p = await b.newPage({ viewport: { width: 640, height: 360 } }), got = []
  p.on('request', q => { const f = /\/fonts\/(.+)/.exec(q.url()); if (f) got.push(f[1]) }); p.on('pageerror', e => bad.push(`${theme}: ${e}`))
  await p.goto(`http://127.0.0.1:${srv.address().port}/?BONES_THEME=${n}`)
  const drawn = n => p.waitForFunction(n => window.bones?.frames >= n, n, { timeout: 240000 }); await drawn(10); if (want) for (const t = Date.now(); got.length < want.split(',').length && Date.now() - t < 60000;) await new Promise(r => setTimeout(r, 20)); await drawn(30)
  const errors = await p.evaluate(() => bones.errors()); if (got.sort().join() !== want || errors) bad.push(`${theme} fetched "${got.join()}", not "${want}"; ${errors} errors`) })).catch(e => bad.push(String(e)))
await b.close(); srv.close(); console.log(bad.length ? 'letters: ' + bad.join('\n') : 'letters: ok'); process.exit(bad.length ? 1 : 0)
