// node tools/test/webgl.mjs GAME [FRAMES] [QUERY] [--out=DIR] [--most=N] [--script=FILE] [--dither=X,Y,X,Y] [--played] [--ways[=page,worker]]: the same frame of a web build through WebGPU and through WebGL2, side by side.
// Says how far the two pictures are apart, in steps of 255, and fails above N (3) in more than one pixel of a thousand, or on any GPU error. Build first: tools/build-web.sh GAME
// The shadow of smoke is a pattern of 4 by 4 dots, and which dots of it are dark turns with the last bit of a depth. Inside `--dither` (left, top, right, bottom) the means of such squares are compared instead
// of single dots, by the same limit: a shadow that is missing, elsewhere or of another strength still fails.
// Three things that are no fault of either way are taken out of both, or they would hide the faults. How sharp a texture is that is seen aslant: NVIDIA's drivers go from one mip to the
// next over other shares of the way in OpenGL than in Vulkan. The steps of `app.Quality`, which the clock decides. And how the four samples of a pixel are joined, which without compute
// shaders is by their plain mean. `--played` leaves all three as players have them, to see what they see: then a scene with grass and bright windows is a tenth of its pixels apart.
// With `--ways` both draw with WebGPU, one on the page and one in a worker, and every pixel must be the same; `--ways=page,page` tells whether a game shows the same twice at all.
import { createServer } from 'node:http'; import { readFileSync, mkdirSync } from 'node:fs'; import { join, extname } from 'node:path'
import { launch, shoot, home, ISOLATED } from '../browser.mjs'
const plain = process.argv.slice(2).filter(a => !a.startsWith('--')), flag = Object.fromEntries(process.argv.slice(2).filter(a => a.startsWith('--')).map(a => a.slice(2).split('=')))
// Pixels that may be off where a thousandth is too few, each for a reason of its own. Whoever changes these effects measures them anew.
//   smoke_column: 4590, nearly all of them dots in the shadow of the smoke, which turn with the last bit of a depth (see `--dither`), over a third of the picture.
//   leaves: 5543, all of them on the outlines of some 200 leaves, for each has gone a little another way after 90 ticks of swirling air.
//   waterfall: 982, dots in the shadow of its mist as with the smoke, and one thread of water.
// On a busy machine the picture of WebGPU, not that of WebGL2, now and then begins otherwise, and then 42790, 35447 and 7593 are off: repeat it alone.
const OWN = { 'vfx_demo VFX=smoke_column': 6000, 'vfx_demo VFX=leaves': 7000, 'vfx_demo VFX=waterfall': 1500 }
const [game, frames = '60', more = ''] = plain, root = join('build/web', game), ways = 'ways' in flag && (flag.ways ?? 'page,worker').split(','), most = +(flag.most ?? (ways ? 0 : 3)), mime = { '.html': 'text/html', '.js': 'text/javascript', '.wasm': 'application/wasm' }
// Waves and clouds count from the first frame, but a world is built when its files are there: scene, then parts, then models, each asked for in a frame of its own.
// So that both ways show the same moment, the first ten frames are 0.7 seconds apart, and the game stops after the same number of its frames, not of pictures.
const still = s => { for (const [a, b] of [['loop = t0 => { if (quit) return;', `loop = t0 => { if (quit) return; if ((globalThis.stood ??= 0) >= ${+frames + 3} || globalThis.stood < 10 && performance.now() < (globalThis.goes ??= performance.now() + 700)) return requestAnimationFrame(loop);`], ['if (reel) replay(reel); else X.bones_frame(game) }', 'globalThis.stood = (globalThis.stood ?? 0) + 1; if (reel) replay(reel); else X.bones_frame(game); globalThis.goes = performance.now() + 700 }']]) { if (s.split(a).length !== 2) throw Error('host.js has changed: this test does not find ' + a); s = s.replace(a, () => b) } return s }
const fair = !ways && !('played' in flag), alike = () => {
  const even = d => d?.maxAnisotropy > 1 ? { ...d, maxAnisotropy: 1 } : d, plain = c => c.replace(/(fn bones_weigh\(c: vec3f\) -> vec4f \{)[^\n]*\}/, '$1 return vec4f(c, 1.0); }')
  if (globalThis.GPUDevice) for (const [f, to] of [['createSampler', even], ['createShaderModule', d => ({ ...d, code: plain(d.code) })]]) { const real = GPUDevice.prototype[f]; GPUDevice.prototype[f] = function (d) { return real.call(this, to(d)) } }
  const real = WebGL2RenderingContext.prototype.getExtension; WebGL2RenderingContext.prototype.getExtension = function (n) { return /anisotropic/.test(n) ? null : real.call(this, n) } }
const srv = createServer((q, r) => { try { const p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.includes('..')) throw 0; const b = p === '/host.js' ? still(readFileSync(join(root, p), 'utf8')) : readFileSync(p === '/keys.txt' ? flag.script : join(root, p === '/' ? 'index.html' : p)); for (const k in ISOLATED) r.setHeader(k, ISOLATED[k]); r.setHeader('content-type', p === '/' ? 'text/html' : mime[extname(p)] || 'application/octet-stream'); r.end(b) } catch (e) { if (/^host\.js has changed/.test(e?.message)) { console.error(e.message); process.exit(1) } r.statusCode = 404; r.end() } }).listen(0, '127.0.0.1')
await new Promise(r => srv.once('listening', r)); const said = []
const run = async second => { const old = second && !ways, b = await launch(old), name = ways ? ways[+second] : old ? 'WebGL2' : 'WebGPU'
  try { const p = await b.newPage({ viewport: { width: 1280, height: 720 } }), logs = []; p.on('console', m => { if (process.env.LOG) console.log(name, m.text().slice(0, 1500)); if (m.type() === 'error' && !m.text().includes('404')) logs.push(m.text().slice(0, 600)) }); p.on('pageerror', e => logs.push(e.message))
    if (fair) await p.addInitScript(alike)
    await p.goto(`http://127.0.0.1:${srv.address().port}/?BONES_HEADLESS=1${fair && !more.includes('BONES_QUALITY') ? '&BONES_QUALITY=2' : ''}&BONES_SIZE=1280x720&BONES_FRAMES=${frames}${flag.script ? '&BONES_SCRIPT=keys.txt' : ''}${more && '&' + more}${old ? '&gpu=webgl2' : ''}${fair || name === 'page' ? '&BONES_WORKER=0' : ''}`)
    await p.waitForFunction(() => window.bones || document.getElementById('m')?.style.display === 'grid', null, { timeout: 60000 }); const g = await home(p); if (name === 'worker' && g === p) logs.push('the game did not start in a worker')
    for (const t = Date.now(); !(await g.evaluate(n => globalThis.stood >= n, +frames + 3) && !await p.evaluate(() => bones.busy())) && !await p.evaluate(() => document.getElementById('m')?.style.display === 'grid'); await p.waitForTimeout(100)) if (Date.now() - t > 60000) throw Error(`only ${await g.evaluate(() => globalThis.stood)} frames in a minute`)
    const stop = await p.evaluate(() => document.getElementById('m')?.style.display === 'grid' && document.getElementById('m').textContent); if (stop) logs.push('the page says: ' + stop)
    if (flag.out) { mkdirSync(flag.out, { recursive: true }); await shoot(p, join(flag.out, `${game}${flag.name ?? ''}_${name}.png`)) }
    const s = stop ? '' : await p.evaluate(async () => { const { rgba } = await bones.picture(); let s = ''; for (let i = 0; i < rgba.length; i += 32768) s += String.fromCharCode(...rgba.subarray(i, i + 32768)); return btoa(s) })
    return { name, logs, errors: await p.evaluate(() => bones?.errors?.() ?? 0).catch(() => 0), px: Buffer.from(s, 'base64') } } catch (e) { return { name, logs: [e.message], errors: 1, px: Buffer.alloc(0) } } finally { await b.close() } }
const [a, b] = await Promise.all([run(false), run(true)]); srv.close(); let bad = false
for (const r of [a, b]) for (const l of r.logs) { bad = true; console.error(`${r.name}: ${l}`) } if (a.errors || b.errors || !a.px.length || a.px.length !== b.px.length) bad = true
if (flag.dither && a.px.length === b.px.length) { const [x0, y0, x1, y1] = flag.dither.split(',').map(v => v >> 2); for (const { px } of [a, b]) for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) for (let k = 0; k < 3; k++) {
  const all = Array.from({ length: 16 }, (_, i) => ((y * 4 + (i >> 2)) * 1280 + x * 4 + (i & 3)) * 4 + k), mean = all.reduce((t, i) => t + px[i], 0) / 16; for (const i of all) px[i] = Math.round(mean) } }
let sum = 0, top = 0, off = 0; for (let i = 0; i < a.px.length && i < b.px.length; i += 4) { let d = 0; for (let k = 0; k < 3; k++) { const e = Math.abs(a.px[i + k] - b.px[i + k]); sum += e; if (e > d) d = e } if (d > top) top = d; if (d > most) off++ }
const n = a.px.length / 4; if (off > (ways ? 0 : OWN[`${game} ${more}`] ?? n / 1000)) bad = true
console.log(`${bad ? 'FAIL' : 'ok'}: ${game}${flag.name ?? ''} frame ${frames}: mean ${(sum / n / 3).toFixed(4)}, most ${top}, ${off} of ${n} pixels off by more than ${most}`); process.exit(bad ? 1 : 0)
