// node tools/film-web.mjs SHOT: films games/trailer/shots/SHOT.shot in headless Chromium, from build/web/GAME, into build/trailer/shots/SHOT.web.mkv or OUT, at SIZE (1920x1080).
// The page's clock is taken over: a frame of the game runs only when its picture is wanted, so nothing is skipped or repeated.
import { createServer } from 'node:http'; import { readFileSync, readdirSync, existsSync, renameSync } from 'node:fs'; import { join, extname } from 'node:path'; import { homedir } from 'node:os'; import { spawn } from 'node:child_process'
import { chromium } from 'playwright-core'
const shot = process.argv[2], lines = readFileSync(`games/trailer/shots/${shot}.shot`, 'utf8').split('\n'), all = k => lines.filter(l => l.startsWith(k + ' ')).map(l => l.slice(k.length + 1))
const one = (k, other) => +(all(k)[0] ?? other), game = all('game')[0], root = join('build/web', game), size = process.env.SIZE || '1920x1080', [w, h] = size.split('x').map(Number)
const sub = one('sub', 8), warm = Math.round(one('from', 1) * 60), frames = Math.round(one('seconds', 2) * one('fps', 30))
const query = new URLSearchParams({ BONES_SIZE: size, FILM: lines.filter(l => l && !/^(game|env|#)/.test(l)).join('\n') + '\n' }); for (const e of all('env')) query.set(e.slice(0, e.indexOf('=')), e.slice(e.indexOf('=') + 1))
const lut = f => ['r', 'g', 'b'].map(c => `${c}='maxval*${f('(val/maxval)')}'`).join(':')
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.wasm': 'application/wasm' }
const srv = createServer((q, r) => { try { const p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.includes('..')) throw 0; const f = join(root, p === '/' ? 'index.html' : p); const b = readFileSync(f); r.setHeader('content-type', mime[extname(f)] || 'application/octet-stream'); r.end(b) } catch { r.statusCode = 404; r.end() } }).listen(0, '127.0.0.1')
await new Promise(r => srv.once('listening', r))
const cache = process.env.PLAYWRIGHT_BROWSERS_PATH || join(homedir(), 'Library/Caches/ms-playwright')
const exe = process.env.CHROME || readdirSync(cache).filter(d => /^chromium-\d+$/.test(d)).sort().reverse().flatMap(d => ['chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing', 'chrome-mac/Chromium.app/Contents/MacOS/Chromium', 'chrome-linux/chrome', 'chrome-linux64/chrome'].map(p => join(cache, d, p))).find(existsSync)
const b = await chromium.launch({ executablePath: exe, args: ['--headless=new', '--enable-unsafe-webgpu', '--enable-gpu', '--use-angle=metal', '--enable-features=Vulkan'] })
const part = `build/trailer/${shot}.part.mkv`; let bad = 0
try {
  const p = await b.newPage({ viewport: { width: w, height: h } })
  p.on('console', m => { if (m.type() === 'error' && !m.text().includes('404')) { bad++; console.error('[page]', m.text()) } }); p.on('pageerror', e => { bad++; console.error('[page]', e.message) })
  await p.addInitScript(() => { window.requestAnimationFrame = f => { window.turn = f; return 1 } })
  await p.goto(`http://127.0.0.1:${srv.address().port}/?${query}`); await p.waitForFunction(() => window.turn && window.bones, null, { timeout: 60000, polling: 200 })
  await p.evaluate(async n => { for (let i = 0; i < n; i++) { window.turn(0); if (i % 4 == 3) await new Promise(r => setTimeout(r, 8)) } }, warm)
  // The pictures of one open shutter are averaged in linear light, as natively.
  const enc = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'png', '-framerate', String(one('fps', 30) * sub), '-i', '-', '-vf', `format=gbrp16le,lutrgb=${lut(l => `if(lte(${l},0.04045),${l}/12.92,pow((${l}+0.055)/1.055,2.4))`)},tmix=frames=${sub},select='eq(mod(n\\,${sub})\\,${sub - 1})',setpts=N/${one('fps', 30)}/TB,lutrgb=${lut(l => `if(lte(${l},0.0031308),${l}*12.92,1.055*pow(${l},1/2.4)-0.055)`)},scale=out_color_matrix=bt709:out_range=tv,format=yuv420p`,
    '-r', String(one('fps', 30)), '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '7', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', part], { stdio: ['pipe', 'inherit', 'inherit'] })
  for (let i = 0; i < frames * sub; i++) {
    const url = await p.evaluate(() => { window.turn(0); return document.getElementById('c').toDataURL('image/png') })
    if (!enc.stdin.write(Buffer.from(url.slice(url.indexOf(',') + 1), 'base64'))) await new Promise(r => enc.stdin.once('drain', r))
  }
  enc.stdin.end(); bad += await new Promise(r => enc.once('close', r)); if (!bad) renameSync(part, process.env.OUT || `build/trailer/shots/${shot}.web.mkv`)
  const errors = await p.evaluate(() => bones.errors()); bad += errors
  console.log(`${bad ? 'FAIL' : 'ok  '} ${shot} in the browser: ${frames} frames, ${errors} gpu errors`)
} catch (e) { bad++; console.error(String(e.message)) } finally { await b.close(); srv.close() }
process.exit(bad ? 1 : 0)
