// node tools/film-start.mjs [--dir=build/web] [--out=build/film-start] [--ways=worker,second,slow,webgl2] [--size=1280x720] GAME…
// What a visitor sees in the first second after the page's evening sky has gone, so that nobody is shown a world that is half there.
// One sheet of small pictures for each game, OUT/GAME.png, a block for each way: `worker` a first visit, `second` the same browser started again,
// `slow` a first visit without the worker and with a processor four times slower (the browser cannot slow a worker), `webgl2` a first visit without WebGPU.
// Over each picture stand the milliseconds from the click. The third is the first after the sky began to go. Printed: when that was, and the errors of the game.
// A Mac keeps compiled shaders outside of the profile, so a new profile alone gives no first visit there. VERSUS=FOLDER, a checkout of the comparison with three.js,
// lends its browser, whose shaders can be forgotten, and its lock, so that nobody's measurement is disturbed. GAME may also be a folder with a slash in its name.
import { createServer } from 'node:http'; import { readFileSync, mkdirSync, mkdtempSync, rmSync, existsSync } from 'node:fs'; import { join, extname, resolve, basename } from 'node:path'; import { tmpdir } from 'node:os'; import { pathToFileURL } from 'node:url'
import { launch, ISOLATED } from './browser.mjs'
const opt = {}, games = []; for (const a of process.argv.slice(2)) { const m = /^--([a-z]+)(?:=(.*))?$/.exec(a); if (m) opt[m[1]] = m[2] ?? '1'; else games.push(a) }
const V = process.env.VERSUS && await import(pathToFileURL(resolve(process.env.VERSUS, 'tools/web.mjs'))), out = opt.out ?? 'build/film-start', size = opt.size ?? '1280x720', [w, h] = size.split('x').map(Number)
const WAYS = { worker: '', second: '', slow: 'BONES_WORKER=0', webgl2: 'gpu=webgl2' }, ways = (opt.ways ?? Object.keys(WAYS).join()).split(','), sleep = ms => new Promise(r => setTimeout(r, ms))
if (!games.length || ways.some(x => !(x in WAYS))) { console.error('node tools/film-start.mjs [--ways=' + Object.keys(WAYS) + '] GAME…'); process.exit(1) }
if (!V && process.platform === 'darwin') console.error('Without VERSUS=FOLDER the shaders of earlier visits are still there: these are no first visits.')
mkdirSync(out, { recursive: true })
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.css': 'text/css', '.json': 'application/json' }
let root; const srv = createServer((q, r) => { const p = decodeURIComponent(new URL(q.url, 'http://x').pathname), f = join(root, p.endsWith('/') ? p + 'index.html' : p)
  for (const k in ISOLATED) r.setHeader(k, ISOLATED[k]); if (p === '/blank') { r.setHeader('content-type', 'text/html'); return r.end('<!doctype html>') }
  if (p.includes('..') || !existsSync(f)) { r.statusCode = 404; return r.end() } r.setHeader('cache-control', 'max-age=600'); r.setHeader('content-type', mime[extname(f)] ?? 'application/octet-stream'); r.end(readFileSync(f)) }).listen(0, '127.0.0.1')
await new Promise(r => srv.once('listening', r)); const url = 'http://localhost:' + srv.address().port
const open = async home => { if (V) return V.browser({ size, dir: home }); const c = await launch(false, [], !!opt.window, home), page = c.pages()[0] ?? await c.newPage(); await page.setViewportSize({ width: w, height: h }); return { context: c, page, close: () => c.close() } }
// Notes when the sky begins to go: from then on the game is seen.
const watch = () => { if (top !== self) return; const t = setInterval(() => { const s = document.getElementById('w'); if (window.bones && (!s || s.style.opacity === '0')) { window.skyWent = performance.timeOrigin + performance.now(); clearInterval(t) } }, 4) }
async function visit(way, home) {
  const b = await open(home), shots = []
  try {
    const { page } = b; await page.goto(url + '/blank'); const cdp = await b.context.newCDPSession(page); if (way === 'slow') await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
    await page.addInitScript(watch); cdp.on('Page.screencastFrame', e => { shots.push([Date.now(), e.data]); cdp.send('Page.screencastFrameAck', { sessionId: e.sessionId }).catch(() => {}) })
    await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 75, maxWidth: 480, maxHeight: 270, everyNthFrame: 1 })
    await page.goto(url + '/?' + WAYS[way], { waitUntil: 'commit' }); const click = await page.evaluate('performance.timeOrigin'); let sky = 0
    for (const end = Date.now() + 60000; !sky && Date.now() < end; await sleep(50)) sky = await page.evaluate('window.skyWent || 0').catch(() => 0)
    if (!sky) throw Error('the sky never went'); await sleep(4000)
    const state = await page.evaluate(() => ({ frames: bones.frames, errors: bones.errors(), worker: !!bones.worker })), at = s => [Math.round(s[0] - click), s[1]]
    return { sky: Math.round(sky - click), state, pictures: [...[-60, 30, 120, 250, 400, 600, 800, 1000, 1500, 2500].map(t => at(shots.filter(s => s[0] <= sky + t).at(-1) ?? shots[0])), at(shots.at(-1))] }
  } finally { await b.close() }
}
let bad = 0
for (const g of games) { root = resolve(g.includes('/') ? g : join(opt.dir ?? 'build/web', g)); const name = basename(root), rows = []; if (!existsSync(join(root, 'index.html'))) { bad++; console.log(`${name}: no index.html in ${root}`); continue }
  for (const way of ways) { await V?.lock(); const home = mkdtempSync(join(tmpdir(), 'film-start-'))
    try { V?.forget(); if (way === 'second') await visit(way, home); const v = await visit(way, home); rows.push([way, v.pictures]); if (v.state.errors) bad++; console.log(`${name} ${way}: the sky goes after ${v.sky} ms, ${JSON.stringify(v.state)}`) }
    catch (e) { bad++; console.log(`${name} ${way}: FAILED, ${e.message.split('\n')[0]}`) } finally { V?.unlock(); rmSync(home, { recursive: true, force: true, maxRetries: 5 }) } }
  if (rows.length) { const home = mkdtempSync(join(tmpdir(), 'film-start-')), c = await launch(false, [], false, home), page = await c.newPage(); await page.setViewportSize({ width: 1500, height: 340 * rows.length })
    await page.setContent('<body style="margin:0;background:#222;color:#fff;font:12px sans-serif">' + rows.map(([way, p]) => `<div style="display:flex;flex-wrap:wrap;width:1500px">${p.map(([t, i]) => `<div style="width:250px">${way} ${t} ms<br><img width=246 src="data:image/jpeg;base64,${i}"></div>`).join('')}</div>`).join('<hr>'))
    await page.screenshot({ path: join(out, name + '.png'), fullPage: true }); await c.close(); rmSync(home, { recursive: true, force: true, maxRetries: 5 }); console.log(`  ${join(out, name + '.png')}`) } }
srv.close(); process.exit(bad ? 1 : 0)
