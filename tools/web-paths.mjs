// node tools/web-paths.mjs GAME… [--paths=webgpu,webgl2,software] [--seconds=6] [--size=1280x720] [--query=…] [--free] [--table] [--from=build/web]: how fast web builds (tools/build-web.sh GAME) play on the three ways a
// browser can draw: WebGPU, WebGL2 on the graphics card, and WebGL2 drawn by the processor alone. The game settles for so many seconds, then counts for as many. One after the other: leave the machine alone.
// --free lets the browser draw faster than the screen shows, so that two ways above 60 pictures a second can be told apart; fix the quality with it: --query=BONES_QUALITY=2. --table ends with a table for a page.
import { createServer } from 'node:http'; import { readFileSync, existsSync } from 'node:fs'; import { join, extname } from 'node:path'
import { launch, ISOLATED } from './browser.mjs'
const args = process.argv.slice(2), games = args.filter(a => !a.startsWith('--')), opt = (k, d) => args.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d
const paths = opt('paths', 'webgpu,webgl2,software').split(','), seconds = +opt('seconds', 6), [width, height] = opt('size', '1280x720').split('x').map(Number), query = opt('query', ''), from = opt('from', 'build/web')
if (!games.length || paths.some(p => !['webgpu', 'webgl2', 'software'].includes(p))) { console.error(readFileSync(import.meta.filename, 'utf8').split('\n').slice(0, 2).join('\n')); process.exit(2) }
const more = args.includes('--free') ? ['--disable-frame-rate-limit', '--disable-gpu-vsync'] : [], cells = {}
for (const g of games) if (!existsSync(`${from}/${g}/game.wasm`)) { console.error(`${from}/${g} is not there. Do: tools/build-web.sh ${g}`); process.exit(2) }
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.wasm': 'application/wasm' }
const srv = createServer((q, r) => { try { const p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.includes('..')) throw 0; const f = join(from, p.endsWith('/') ? p + 'index.html' : p), b = readFileSync(f)
  for (const k in ISOLATED) r.setHeader(k, ISOLATED[k]); r.setHeader('content-type', mime[extname(f)] ?? 'application/octet-stream'); r.end(b) } catch { r.statusCode = 404; r.end() } }).listen(0, '127.0.0.1')
await new Promise(r => srv.once('listening', r)); const rest = ms => new Promise(r => setTimeout(r, ms)), mid = v => v.sort((a, b) => a - b)[v.length >> 1]
const LIMIT = 60 // seconds until the first picture
let bad = 0; console.log(`${'game'.padEnd(16)}${'path'.padEnd(10)}first picture  pictures/s  slowest tenth  quality`)
for (const g of games) for (const path of paths) { const b = await launch(path === 'webgpu' ? false : path === 'software' ? 'software' : true, more); (cells[g] ??= {})[path] = 'does not play'
  const late = setTimeout(() => b.close(), (LIMIT + 2 * seconds + 10) * 1000) // A page that hangs holds no other game up.
  try { const p = await b.newPage({ viewport: { width, height } }), wrong = [], now = {}; let start = Date.now()
    p.on('pageerror', e => wrong.push(e.message)); p.on('console', m => { const t = m.text(), q = /quality now: (\d) ([\d.]+)/.exec(t); if (q) [now.tier, now.scale] = [+q[1], +q[2]]; else if (m.type() === 'error' && !t.includes('404')) wrong.push(t) })
    await p.goto(`http://127.0.0.1:${srv.address().port}/${g}/?BONES_PROFILE=1&${path === 'webgpu' ? '' : 'gpu=webgl2&'}${query}`)
    await p.waitForFunction(() => window.bones?.frames >= 2 || document.getElementById('m')?.style.display === 'grid', null, { timeout: LIMIT * 1000 }); const first = (Date.now() - start) / 1000
    const stopped = await p.evaluate(() => { const m = document.getElementById('m'); return m?.style.display === 'grid' ? m.textContent : '' }); if (stopped) throw Error(stopped)
    await rest(500); await p.keyboard.press('Enter'); await rest(seconds * 1000)
    // Pictures as the game makes them, read from its own count while the page draws.
    const gaps = await p.evaluate(s => new Promise(r => { const all = []; let f = bones.frames, last = performance.now(); const end = last + s * 1000, go = t => { const n = bones.frames; if (n !== f) { all.push((t - last) / (n - f)); f = n; last = t } if (t < end) requestAnimationFrame(go); else r(all) }; requestAnimationFrame(go) }), seconds)
    const sum = gaps.reduce((a, x) => a + x, 0), fps = gaps.length ? 1000 * gaps.length / sum : 0, slow = 1000 / (gaps.sort((a, b) => a - b)[Math.floor(gaps.length * 0.9)] ?? Infinity)
    console.log(`${g.padEnd(16)}${path.padEnd(10)}${first.toFixed(1).padStart(11)} s${fps.toFixed(1).padStart(12)}${slow.toFixed(1).padStart(15)}  ${['low', 'medium', 'high', 'ultra'][now.tier] ?? '?'}, ${now.scale ?? '?'} of the width${wrong.length ? ' | ' + wrong[0].slice(0, 300) : ''}`); if (wrong.length || !fps) bad++
    if (!wrong.length && fps) cells[g][path] = `${fps < 10 ? fps.toFixed(1) : Math.round(fps)} (${first.toFixed(1)} s)`
    if (process.env.SHOTS) await p.screenshot({ path: join(process.env.SHOTS, `${g}.${path}.png`) })
  } catch (e) { bad++; console.log(`${g.padEnd(16)}${path.padEnd(10)}${e.message.slice(0, 300)}`) } finally { clearTimeout(late); await b.close() } }
if (args.includes('--table')) console.log(`\nPictures a second (seconds to the first picture), ${width}x${height}:\n\n| Game | ${paths.map(p => ({ webgpu: 'WebGPU', webgl2: 'WebGL2 on the card', software: 'Processor alone' })[p]).join(' | ')} |\n|${' --- |'.repeat(paths.length + 1)}\n${games.map(g => `| \`${g}\` | ${paths.map(p => cells[g][p]).join(' | ')} |`).join('\n')}`)
srv.close(); process.exit(bad ? 1 : 0)
