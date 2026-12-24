// node tools/film-web.mjs [2k|4k] SHOT: films games/trailer/shots/SHOT.shot in headless Chromium, from build/web/GAME, into build/trailer/shots/SHOT.web.mkv.
// 2k and 4k are what `tools/film.sh` makes of them: the same size of the picture, the scene and the shadows, 10 bits, into build/trailer/2k or 4k.
// SIZE and OUT set another size and file. FILM_SUB, FILM_SHUTTER, FILM_SCALE and FILM_SHADOW work as in tools/film.sh.
// FILM_STILL=2 films only the picture at 2 s, and leaves it as build/trailer/look/SHOT.web.png.
// The page's clock is taken over: a frame of the game runs only when its picture is wanted, so nothing is skipped or repeated.
// It moves on by a 60th of a second a frame: a game that waits for its first tick would wait for ever if it stood still.
// After a frame with new shaders the page holds the next one back until that is on the screen: `step` waits for it.
// Between two of them the browser gets a turn of its own to put the canvas on its page: without that Chromium on Linux loses the graphics card.
import { createServer } from 'node:http'; import { readFileSync, renameSync, mkdirSync } from 'node:fs'; import { join, extname, dirname } from 'node:path'; import { spawn, spawnSync } from 'node:child_process'
import { launch } from './browser.mjs'
const E = process.env, args = process.argv.slice(2), big = /^[24]k$/.test(args[0]) && args.shift(), shot = args[0]
const lines = readFileSync(`games/trailer/shots/${shot}.shot`, 'utf8').split('\n'), all = k => lines.filter(l => l.startsWith(k + ' ')).map(l => l.slice(k.length + 1)), one = (k, other) => +(all(k)[0] ?? other)
const game = all('game')[0], root = join('build/web', game), size = E.SIZE || (big === '4k' ? '3840x2160' : big ? '2560x1440' : '1920x1080'), [w, h] = size.split('x').map(Number), fps = one('fps', 60), still = E.FILM_STILL
const set = { FILM_SUB: E.FILM_SUB || '', FILM_SHUTTER: E.FILM_SHUTTER || '', FILM_SCALE: E.FILM_SCALE || (big ? '1.5' : ''), FILM_SHADOW: E.FILM_SHADOW || (big ? '8192' : ''), FILM_STILL: still || '' }
const sub = Math.max(1, +set.FILM_SUB || one('sub', 8)), frames = still ? 1 : Math.ceil(one('seconds', 2) * fps - 0.001), skip = still ? Math.ceil(Math.fround(+still) * fps) : 0
const query = new URLSearchParams({ BONES_SIZE: size, FILM: lines.filter(l => l && !/^(game|env|#)/.test(l)).join('\n') + '\n' })
for (const e of all('env')) query.set(e.slice(0, e.indexOf('=')), e.slice(e.indexOf('=') + 1)); for (const k in set) if (set[k]) query.set(k, set[k])
const out = still ? `build/trailer/look/${shot}.web.png` : E.OUT || `build/trailer/${big || 'shots'}/${shot}.web.mkv`, part = out.replace(/(\.\w+)$/, '.part$1'); mkdirSync(dirname(out), { recursive: true })
const nvenc = big && spawnSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'color=s=256x256:d=0.1', '-c:v', 'hevc_nvenc', '-f', 'null', '-']).status === 0
const as = nvenc ? ['-c:v', 'hevc_nvenc', '-preset', 'p5', '-profile:v', 'main10', '-rc', 'constqp', '-qp', '9'] : ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '7'], tags = ['-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709']
let bad = 0, enc
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.wasm': 'application/wasm' }
const srv = createServer((q, r) => {
  // A finished picture comes from the page as 16-bit RGBA and goes straight to the encoder.
  if (q.method === 'POST') { q.on('data', d => { if (!enc.stdin.write(d)) { q.pause(); enc.stdin.once('drain', () => q.resume()) } }); q.on('end', () => r.end()); return }
  try { const p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.includes('..')) throw 0; const f = join(root, p === '/' ? 'index.html' : p); const b = readFileSync(f); r.setHeader('content-type', mime[extname(f)] || 'application/octet-stream'); r.end(b) } catch { r.statusCode = 404; r.end() }
}).listen(0, '127.0.0.1')
await new Promise(r => srv.once('listening', r))
const b = await launch()
try {
  const p = await b.newPage({ viewport: { width: w, height: h } })
  p.on('console', m => { if (m.type() === 'error' && !m.text().includes('404')) { bad++; console.error('[page]', m.text().slice(0, 600)) } }); p.on('pageerror', e => { bad++; console.error('[page]', e.message) })
  await p.addInitScript(() => { const real = window.requestAnimationFrame.bind(window); window.shown = () => new Promise(real); let next = []; window.turn = t => { const now = next; next = []; for (const f of now) f(t) }; window.requestAnimationFrame = f => next.push(f); let at = 0; window.step = async () => { window.turn(at += 1000 / 60); while (window.bones.busy()) { await shown(); window.turn(at) } }; const say = console.log; console.log = (...a) => { if (a[0] === 'film: rolling') window.rolling = true; say(...a) } })
  await p.goto(`http://127.0.0.1:${srv.address().port}/?BONES_WORKER=0&${query}`); await p.waitForFunction(() => window.bones, null, { timeout: 60000, polling: 200 })
  // A game may build its world for some frames before the film's own warm-up starts: the film says when it rolls.
  await p.evaluate(async () => { for (let i = 0; !window.rolling; i++) { if (i > 20000) throw Error('the film never started'); await step(); await shown() } })
  enc = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pixel_format', 'rgba64le', '-video_size', size, '-framerate', String(fps), '-i', '-', ...(still ? ['-frames:v', '1', '-pix_fmt', 'rgb48be'] : ['-vf', `scale=out_color_matrix=bt709:out_range=tv,format=${big ? 'yuv420p10le' : 'yuv420p'}`, ...as, ...tags]), part], { stdio: ['pipe', 'inherit', 'inherit'] })
  // The pictures of one open shutter are averaged in linear light and written with 16 bits and a little noise against banding, as natively.
  await p.evaluate(async ({ frames, sub, skip }) => {
    for (let i = 0; i < skip; i++) { await step(); await shown() }
    const lin = Float32Array.from({ length: 256 }, (_, i) => { const v = i / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }), fine = 1 << 16
    const dis = Float32Array.from({ length: fine + 1 }, (_, i) => { const v = i / fine; return 65535 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055) }), noise = Float32Array.from({ length: 65521 }, () => (Math.random() + Math.random() - 1) * 0.6 / 1023 * 65535)
    let sum, px
    for (let f = 0; f < frames; f++) {
      for (let k = 0; k < sub; k++) { await step(); const { rgba } = await bones.picture(); sum ??= new Float32Array(rgba.length); if (k === 0) sum.fill(0); for (let i = 0; i < rgba.length; i += 4) { sum[i] += lin[rgba[i]]; sum[i + 1] += lin[rgba[i + 1]]; sum[i + 2] += lin[rgba[i + 2]] } await shown() }
      px ??= new Uint16Array(sum.length); let n = Math.random() * 65521 | 0
      for (let i = 0; i < px.length; i++) { if ((i & 3) === 3) { px[i] = 65535; continue } if (++n === 65521) n = 0; const x = Math.min(sum[i] / sub, 1) * fine, j = Math.min(x | 0, fine - 1), v = dis[j] + (dis[j + 1] - dis[j]) * (x - j) + noise[n]; px[i] = v < 0 ? 0 : v > 65535 ? 65535 : v + 0.5 }
      const r = await fetch('/', { method: 'POST', body: px }); if (!r.ok) throw Error('the picture was not taken')
    }
  }, { frames, sub, skip })
  enc.stdin.end(); bad += await new Promise(r => enc.once('close', r)); const errors = await p.evaluate(() => bones.errors()); bad += errors; if (!bad) renameSync(part, out)
  console.log(`${bad ? 'FAIL' : 'ok  '} ${shot} in the browser: ${still ? `still at ${still} s` : `${frames} frames`}, ${size}, ${sub} subframes, ${errors} gpu errors`)
} catch (e) { bad++; console.error(String(e.message)) } finally { await b.close(); srv.close() }
process.exit(bad ? 1 : 0)
