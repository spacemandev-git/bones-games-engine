// node tools/test/webgl.mjs GAME [FRAMES] [QUERY] [--out=DIR] [--most=N] [--script=FILE]: the same frame of a web build through WebGPU and through WebGL2, side by side.
// Says how far the two pictures are apart, in steps of 255, and fails above N (3) in more than one pixel of a thousand, or on any GPU error. Build first: tools/build-web.sh GAME
import { createServer } from 'node:http'; import { readFileSync, mkdirSync } from 'node:fs'; import { join, extname } from 'node:path'
import { launch, shoot, ISOLATED } from '../browser.mjs'
const plain = process.argv.slice(2).filter(a => !a.startsWith('--')), flag = Object.fromEntries(process.argv.slice(2).filter(a => a.startsWith('--')).map(a => a.slice(2).split('=')))
const [game, frames = '60', more = ''] = plain, root = join('build/web', game), most = +(flag.most ?? 3), mime = { '.html': 'text/html', '.js': 'text/javascript', '.wasm': 'application/wasm' }
// Waves and clouds count from the first frame, but a world is built when its files are there: scene, then parts, then models, each asked for in a frame of its own.
// So that both ways show the same moment, the first ten frames are 0.7 seconds apart, and the game stops after the same number of its frames, not of pictures.
const still = s => { for (const [a, b] of [['const loop = t0 => { if (quit) return;', `const loop = t0 => { if (quit) return; if ((window.steps ??= 0) >= ${+frames + 3} || window.steps < 10 && performance.now() < (window.go ??= performance.now() + 700)) return requestAnimationFrame(loop);`], ['X.bones_frame(game)', '{ window.steps++; X.bones_frame(game); window.go = performance.now() + 700 }']]) { if (s.split(a).length !== 2) throw Error('host.js has changed: this test does not find ' + a); s = s.replace(a, () => b) } return s }
const srv = createServer((q, r) => { try { const p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.includes('..')) throw 0; const b = p === '/host.js' ? still(readFileSync(join(root, p), 'utf8')) : readFileSync(p === '/keys.txt' ? flag.script : join(root, p === '/' ? 'index.html' : p)); for (const k in ISOLATED) r.setHeader(k, ISOLATED[k]); r.setHeader('content-type', p === '/' ? 'text/html' : mime[extname(p)] || 'application/octet-stream'); r.end(b) } catch { r.statusCode = 404; r.end() } }).listen(0, '127.0.0.1')
await new Promise(r => srv.once('listening', r)); const said = []
const run = async old => { const b = await launch(old), name = old ? 'WebGL2' : 'WebGPU'
  try { const p = await b.newPage({ viewport: { width: 1280, height: 720 } }), logs = []; p.on('console', m => { if (process.env.LOG) console.log(name, m.text().slice(0, 1500)); if (m.type() === 'error' && !m.text().includes('404')) logs.push(m.text().slice(0, 600)) }); p.on('pageerror', e => logs.push(e.message))
    await p.goto(`http://127.0.0.1:${srv.address().port}/?BONES_HEADLESS=1&BONES_SIZE=1280x720&BONES_FRAMES=${frames}${flag.script ? '&BONES_SCRIPT=keys.txt' : ''}${more && '&' + more}${old ? '&gpu=webgl2' : ''}`)
    await p.waitForFunction(n => window.bones && window.steps >= n && !bones.busy() || document.getElementById('m')?.style.display === 'grid', +frames + 3, { timeout: 60000 })
    const stop = await p.evaluate(() => document.getElementById('m')?.style.display === 'grid' && document.getElementById('m').textContent); if (stop) logs.push('the page says: ' + stop)
    if (flag.out) { mkdirSync(flag.out, { recursive: true }); await shoot(p, join(flag.out, `${game}${flag.name ?? ''}_${name}.png`)) }
    const s = stop ? '' : await p.evaluate(async () => { const { rgba } = await bones.picture(); let s = ''; for (let i = 0; i < rgba.length; i += 32768) s += String.fromCharCode(...rgba.subarray(i, i + 32768)); return btoa(s) })
    return { name, logs, errors: await p.evaluate(() => bones?.errors?.() ?? 0).catch(() => 0), px: Buffer.from(s, 'base64') } } catch (e) { return { name, logs: [e.message], errors: 1, px: Buffer.alloc(0) } } finally { await b.close() } }
const [a, b] = await Promise.all([run(false), run(true)]); srv.close(); let bad = false
for (const r of [a, b]) for (const l of r.logs) { bad = true; console.error(`${r.name}: ${l}`) } if (a.errors || b.errors || !a.px.length || a.px.length !== b.px.length) bad = true
let sum = 0, top = 0, off = 0; for (let i = 0; i < a.px.length && i < b.px.length; i += 4) { let d = 0; for (let k = 0; k < 3; k++) { const e = Math.abs(a.px[i + k] - b.px[i + k]); sum += e; if (e > d) d = e } if (d > top) top = d; if (d > most) off++ }
const n = a.px.length / 4; if (off > n / 1000) bad = true
console.log(`${bad ? 'FAIL' : 'ok'}: ${game}${flag.name ?? ''} frame ${frames}: mean ${(sum / n / 3).toFixed(4)}, most ${top}, ${off} of ${n} pixels off by more than ${most}`); process.exit(bad ? 1 : 0)
