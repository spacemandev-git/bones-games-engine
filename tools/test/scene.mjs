// node tools/test/scene.mjs GAME[,GAME…] [--phone] [--query=TEXT] [--out=DIR]: is a game fit to be a playable scene of the web site?
// Runs build/web/GAME (tools/build-web.sh GAME), each in a new browser with an empty profile and BONES_GPU=low, and prints the size
// gzipped, the seconds until the first picture and until 30 frames, frames a second, the script's milliseconds a frame (half of
// them take less) and GPU errors. 960x540, or with --phone upright, light and with fingers. Pictures after 1, 5 and 12 seconds go
// to build/scene. On a shared machine name a scene that is on the page already as well, and compare the two.
import { createServer } from 'node:http'; import { mkdirSync, readFileSync, readdirSync, statSync } from 'node:fs'; import { join, extname } from 'node:path'; import { gzipSync } from 'node:zlib'
import { launch, shoot, everywhere, home } from '../browser.mjs'
const args = process.argv.slice(2), opt = n => args.find(a => a === '--' + n || a.startsWith(`--${n}=`))?.replace(/^[^=]*=?/, ''), games = args.find(a => !a.startsWith('--'))?.split(','), phone = opt('phone') !== undefined, dir = opt('out') || 'build/scene'
if (!games) { console.error('usage: node tools/test/scene.mjs GAME[,GAME…] [--phone] [--query=TEXT] [--out=DIR]'); process.exit(2) }
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.wasm': 'application/wasm' }; mkdirSync(dir, { recursive: true })
const srv = createServer((q, r) => { try { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.includes('..')) throw 0; if (p.endsWith('/')) p += 'index.html'; const b = readFileSync(join('build/web', p)); r.setHeader('content-type', mime[extname(p)] || 'application/octet-stream'); r.end(b) } catch { r.statusCode = 404; r.end() } }).listen(0, '127.0.0.1')
await new Promise(r => srv.once('listening', r)); let bad = 0
const how = phone ? { viewport: { width: 390, height: 664 }, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true } : { viewport: { width: 960, height: 540 } }
for (const game of games) {
  const root = join('build/web', game), files = readdirSync(root, { recursive: true }).map(f => join(root, f)).filter(f => statSync(f).isFile() && !f.endsWith('.threads.wasm')), gzip = files.reduce((n, f) => n + gzipSync(readFileSync(f)).length, 0)
  const b = await launch(), p = await (await b.newContext(how)).newPage(), said = []; p.on('console', m => { if (m.type() === 'error' && !m.text().includes('404')) said.push(m.text().slice(0, 200)) }); p.on('pageerror', e => said.push(e.message))
  await everywhere(p, () => { globalThis.took = []; const own = WebAssembly.instantiate; WebAssembly.instantiate = async (...a) => { const i = await own(...a), x = (i.instance ?? i).exports, e = { ...x, bones_frame: g => { const t = performance.now(), r = x.bones_frame(g); took.push(performance.now() - t); return r } }; return i.instance ? { module: i.module, instance: { exports: e } } : { exports: e } } })
  const t0 = Date.now(), at = async n => { await p.waitForFunction(n => window.bones?.frames >= n || document.getElementById('m')?.style.display === 'grid', n, { timeout: 60000, polling: 50 }); return +((Date.now() - t0) / 1000).toFixed(1) }
  try {
    await p.goto(`http://127.0.0.1:${srv.address().port}/${game}/?BONES_GPU=low${phone ? '&BONES_LIGHT=1&TOUCH=1' : ''}&${opt('query') || ''}`); const first = await at(1), thirty = await at(30), t1 = Date.now(), fps = []
    for (const s of [1, 5, 12]) {
      await p.waitForTimeout(Math.max(0, t1 + s * 1000 - Date.now())); await shoot(p, `${dir}/${game}-${phone ? 'phone' : 'desk'}-${s}s.png`)
      await (await home(p)).evaluate(() => { took.length = 0 }); const n = await p.evaluate(() => bones.frames), t = Date.now(); await p.waitForTimeout(2500); fps.push(Math.round((await p.evaluate(() => bones.frames) - n) * 1000 / (Date.now() - t)))
    }
    const r = { gpuErrors: await p.evaluate(() => bones.errors()), script: await (await home(p)).evaluate(() => +took.sort((a, b) => a - b)[took.length >> 1]?.toFixed(1)), pixels: await p.evaluate(async () => { const { w, h } = await bones.picture(); return `${w}x${h}` }) }; if (r.gpuErrors) bad++
    console.log(JSON.stringify({ game, gzipMB: +(gzip / 1e6).toFixed(2), firstPicture: first, frame30: thirty, fps, ...r, said: said.slice(0, 3) }))
  } catch (e) { bad++; console.log(JSON.stringify({ game, failed: e.message.split('\n')[0], said: said.slice(0, 3) })) } finally { await b.close() }
}
srv.close(); process.exit(bad ? 1 : 0)
