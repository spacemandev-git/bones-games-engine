// node tools/web-paths.mjs GAME… [--paths=webgpu,webgl2,software] [--seconds=6] [--size=1280x720] [--query=…] [--free] [--table] [--from=build/web]: how fast web builds (tools/build-web.sh GAME) play on the three ways a
// browser can draw: WebGPU, WebGL2 on the graphics card, and WebGL2 drawn by the processor alone. The game settles for so many seconds, then counts for as many. One after the other: leave the machine alone.
// --browser=safari, on a Mac: the same in Safari itself, in one tab that goes from game to game while the page counts by itself and tells this program. Keep the screen on and the tab in front. WebGPU and WebGL2 only.
// --free lets the browser draw faster than the screen shows, so that two ways above 60 pictures a second can be told apart; fix the quality with it: --query=BONES_QUALITY=2. --table ends with a table for a page.
import { createServer } from 'node:http'; import { readFileSync, existsSync } from 'node:fs'; import { join, extname } from 'node:path'
import { spawnSync } from 'node:child_process'; import { launch, ISOLATED } from './browser.mjs'; import { quiet } from './quiet.mjs'
const args = process.argv.slice(2), games = args.filter(a => !a.startsWith('--')), opt = (k, d) => args.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d
const safari = opt('browser', 'chromium') === 'safari', paths = opt('paths', safari ? 'webgpu,webgl2' : 'webgpu,webgl2,software').split(','), seconds = +opt('seconds', 6), [width, height] = opt('size', '1280x720').split('x').map(Number), query = opt('query', process.env.BONES_QUALITY ? `BONES_QUALITY=${process.env.BONES_QUALITY}` : ''), from = opt('from', 'build/web')
if (!games.length || paths.some(p => !['webgpu', 'webgl2', 'software'].includes(p)) || !['chromium', 'safari'].includes(opt('browser', 'chromium')) || safari && paths.includes('software')) { console.error(readFileSync(import.meta.filename, 'utf8').split('\n').slice(0, 5).join('\n')); process.exit(2) }
if (safari && process.platform !== 'darwin') { console.error('Safari runs on a Mac only'); process.exit(2) }
const LIMIT = 60 // seconds until the first picture
/// In the page: how long each picture stood, as the game makes them, read from its own count while the page draws.
const count = s => new Promise(r => { const all = []; let f = bones.frames, last = performance.now(); const end = last + s * 1000, go = t => { const n = bones.frames; if (n !== f) { all.push((t - last) / (n - f)); f = n; last = t } if (t < end) requestAnimationFrame(go); else r(all) }; requestAnimationFrame(go) })
/// In Safari's page, which nobody drives: it waits for the first picture, begins the game, counts, and goes where the answer sends it.
const tells = async (count, seconds, limit) => {
  const rest = ms => new Promise(r => setTimeout(r, ms)), wrong = [], now = {}, m = document.getElementById('m'), stopped = () => m?.style.display === 'grid' ? m.textContent : ''
  addEventListener('error', e => wrong.push(e.message)); for (const n of ['log', 'info', 'error']) { const f = console[n]; console[n] = (...a) => { const t = a.join(' '), q = /quality now: (\d) ([\d.]+)/.exec(t); if (q) [now.tier, now.scale] = [+q[1], +q[2]]; else if (n === 'error' && !t.includes('404')) wrong.push(t); f.apply(console, a) } }
  const tell = async o => { location.replace(await (await fetch('/told', { method: 'POST', body: JSON.stringify({ at: location.pathname + location.search, wrong, now, ...o }) })).text()) }
  while (!(window.bones?.frames >= 2) && !stopped() && performance.now() < limit * 1000) await rest(20)
  const first = performance.now() / 1000; if (stopped() || !window.bones?.frames) return tell({ why: stopped() || `no picture after ${limit} s` })
  await rest(500); for (const n of ['keydown', 'keyup']) { dispatchEvent(new KeyboardEvent(n, { key: 'Enter', code: 'Enter', bubbles: true })); await rest(50) }
  await rest(seconds * 1000); tell({ first, gaps: await count(seconds), size: `${innerWidth}x${innerHeight}` })
}
const more = args.includes('--free') ? ['--disable-frame-rate-limit', '--disable-gpu-vsync'] : [], cells = {}
for (const g of games) if (!existsSync(`${from}/${g}/game.wasm`)) { console.error(`${from}/${g} is not there. Do: tools/build-web.sh ${g}`); process.exit(2) }
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.wasm': 'application/wasm' }
let heard = () => {}, next = ''
const srv = createServer((q, r) => { if (q.url === '/told') { let t = ''; q.on('data', d => { t += d }).on('end', () => { r.end(next || '/done'); try { heard(JSON.parse(t)) } catch {} }); return } if (q.url === '/done') return r.end('Measured. This tab may be closed.'); try { const p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.includes('..')) throw 0; const f = join(from, p.endsWith('/') ? p + 'index.html' : p), file = readFileSync(f), b = safari && f.endsWith('index.html') ? Buffer.concat([file, Buffer.from(`<script>(${tells})(${count}, ${seconds}, ${LIMIT})</script>`)]) : file
  for (const k in ISOLATED) r.setHeader(k, ISOLATED[k]); r.setHeader('content-type', mime[extname(f)] ?? 'application/octet-stream'); r.end(b) } catch { r.statusCode = 404; r.end() } }).listen(0, '127.0.0.1')
await new Promise(r => srv.once('listening', r)); const rest = ms => new Promise(r => setTimeout(r, ms))
let bad = 0; console.log(`${'game'.padEnd(16)}${'path'.padEnd(10)}first picture  pictures/s  slowest tenth  quality`)
const address = (g, path) => `/${g}/?BONES_PROFILE=1&${path === 'webgpu' ? '' : 'gpu=webgl2&'}${query}`
/// One game one way: { first, gaps, now, wrong }, or an error that says why it does not play.
async function chromium(g, path) {
  const b = await launch(path === 'webgpu' ? false : path === 'software' ? 'software' : true, more), late = setTimeout(() => b.close(), (LIMIT + 2 * seconds + 10) * 1000) // A page that hangs holds no other game up.
  try { const p = await b.newPage({ viewport: { width, height } }), wrong = [], now = {}, start = Date.now()
    p.on('pageerror', e => wrong.push(e.message)); p.on('console', m => { const t = m.text(), q = /quality now: (\d) ([\d.]+)/.exec(t); if (q) [now.tier, now.scale] = [+q[1], +q[2]]; else if (m.type() === 'error' && !t.includes('404')) wrong.push(t) })
    await p.goto(`http://127.0.0.1:${srv.address().port}${address(g, path)}`)
    await p.waitForFunction(() => window.bones?.frames >= 2 || document.getElementById('m')?.style.display === 'grid', null, { timeout: LIMIT * 1000 }); const first = (Date.now() - start) / 1000
    const stopped = await p.evaluate(() => { const m = document.getElementById('m'); return m?.style.display === 'grid' ? m.textContent : '' }); if (stopped) throw Error(stopped)
    await rest(500); await p.keyboard.press('Enter'); await rest(seconds * 1000); const gaps = await p.evaluate(count, seconds)
    if (process.env.SHOTS) await p.screenshot({ path: join(process.env.SHOTS, `${g}.${path}.png`) }); return { first, gaps, now, wrong }
  } finally { clearTimeout(late); await b.close() }
}
const todo = games.flatMap(g => paths.map(path => [g, path])); let open = false, shown = ''
async function inSafari(g, path) {
  const at = address(g, path), i = todo.findIndex(t => t[0] === g && t[1] === path); next = todo[i + 1] ? address(...todo[i + 1]) : ''
  const told = new Promise((ok, no) => { const late = setTimeout(() => { open = false; no(Error('Safari said nothing; is its tab in front, and the screen on?')) }, (LIMIT + 2 * seconds + 20) * 1000); heard = o => { if (o.at !== at) return; clearTimeout(late); o.why ? no(Error(o.why)) : ok(o) } })
  if (!open) { await quiet(); open = true; const r = spawnSync('open', ['-a', 'Safari', `http://127.0.0.1:${srv.address().port}${at}`], { encoding: 'utf8' }); if (r.status) { console.error(`Safari does not open: ${r.stderr}`); process.exit(1) } } return told
}
for (const [g, path] of todo) { (cells[g] ??= {})[path] = 'does not play'
  try { const { first, gaps, now, wrong, size = `${width}x${height}` } = await (safari ? inSafari : chromium)(g, path)
    shown = size; const sum = gaps.reduce((a, x) => a + x, 0), fps = gaps.length ? 1000 * gaps.length / sum : 0, slow = 1000 / (gaps.sort((a, b) => a - b)[Math.floor(gaps.length * 0.9)] ?? Infinity)
    console.log(`${g.padEnd(16)}${path.padEnd(10)}${first.toFixed(1).padStart(11)} s${fps.toFixed(1).padStart(12)}${slow.toFixed(1).padStart(15)}  ${['low', 'medium', 'high', 'ultra'][now.tier] ?? '?'}, ${now.scale ?? '?'} of the width${wrong.length ? ' | ' + wrong[0].slice(0, 300) : ''}`); if (wrong.length || !fps) bad++
    if (!wrong.length && fps) cells[g][path] = `${fps < 10 ? fps.toFixed(1) : Math.round(fps)} (${first.toFixed(1)} s)`
  } catch (e) { bad++; console.log(`${g.padEnd(16)}${path.padEnd(10)}${e.message.slice(0, 300)}`) } }
if (args.includes('--table')) console.log(`\nPictures a second (seconds to the first picture), ${safari ? 'Safari, ' : ''}${shown}:\n\n| Game | ${paths.map(p => ({ webgpu: 'WebGPU', webgl2: 'WebGL2 on the card', software: 'Processor alone' })[p]).join(' | ')} |\n|${' --- |'.repeat(paths.length + 1)}\n${games.map(g => `| \`${g}\` | ${paths.map(p => cells[g][p]).join(' | ')} |`).join('\n')}`)
srv.close(); process.exit(bad ? 1 : 0)
