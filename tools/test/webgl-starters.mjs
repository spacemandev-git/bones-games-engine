// node tools/test/webgl-starters.mjs [GAME …] [--built] [--ways=card,software,unasked]: every starter and every show game in a browser without WebGPU, through WebGL2: once on the graphics card, once
// drawn by the processor alone. Each must build its world and draw on, without an error and without an empty picture. A new one is held to that by itself. `--built` takes what lies in build/web.
// The way `unasked` is another one, for one game: a browser that has WebGPU but finds no card for it, opened with no setting. All others say gpu=webgl2, and host.js then never thinks of WebGPU at all.
import { createServer } from 'node:http'; import { readFileSync, readdirSync, existsSync } from 'node:fs'; import { join, extname } from 'node:path'
import { execFile } from 'node:child_process'; import { promisify } from 'node:util'
import { launch, ISOLATED, MACHINE } from '../browser.mjs'; import { decode, suspicious } from '../agent/png.mjs'
const args = process.argv.slice(2), built = args.includes('--built'), some = args.filter(a => !a.startsWith('--')), ways = (args.find(a => a.startsWith('--ways='))?.slice(7) ?? 'card,software').split(',')
if (ways.some(w => !['card', 'software', 'unasked'].includes(w))) { console.error('--ways: card, software, unasked, or several with commas'); process.exit(2) }
const all = readdirSync('games').filter(g => /^(start_|show_|starter$|dogfight$)/.test(g) && existsSync(`games/${g}/${g}.blood`) && /"bones_frame"/.test(readFileSync(`games/${g}/package.blood`, 'utf8'))), games = some.length ? some : all
for (const g of games) if (!all.includes(g)) { console.error(`${g} is neither a starter nor a show game. There are: ${all.join(', ')}`); process.exit(2) }
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.wasm': 'application/wasm' }, dir = g => built ? `build/web/${g}` : `build/test/webgl/${g}`
// `quiet`: how many frames in a row have made nothing on the graphics card. A world that has just been built makes a lot.
const watch = s => { const a = 'else X.bones_frame(game) }', b = 'else { X.bones_frame(game); globalThis.quiet = made ? 0 : (globalThis.quiet ?? 0) + 1; globalThis.ran = (globalThis.ran ?? 0) + 1 } }'; if (s.split(a).length !== 2) throw Error(`host.js has changed: this test does not find ${a}`); return s.replace(a, () => b) }
const srv = createServer((q, r) => { try { const p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.includes('..')) throw 0; const [, g, ...rest] = p.split('/'), f = rest.join('/') || 'index.html', b = readFileSync(join(dir(g), f))
  for (const k in ISOLATED) r.setHeader(k, ISOLATED[k]); r.setHeader('content-type', mime[extname(f)] || 'application/octet-stream'); r.end(f === 'host.js' ? watch(b.toString()) : b) } catch (e) { if (/^host\.js has changed/.test(e?.message)) { console.error(e.message); process.exit(1) } r.statusCode = 404; r.end() } }).listen(0, '127.0.0.1')
await new Promise(r => srv.once('listening', r)); let bad = 0; const run = promisify(execFile), table = readFileSync('engine/rhi/README.md', 'utf8').split('\n').filter(l => l.startsWith('| '))
const play = async g => { const wrong = [], b = await launch(true)
  try { const p = await b.newPage({ viewport: { width: 640, height: 360 } }); p.on('console', m => m.type() === 'error' && !m.text().includes('404') && !MACHINE.test(m.text()) && wrong.push(m.text().slice(0, 400))); p.on('pageerror', e => wrong.push(e.message))
    await p.goto(`http://127.0.0.1:${srv.address().port}/${g}/?gpu=webgl2&BONES_HEADLESS=1&BONES_SIZE=640x360`)
    await p.waitForFunction(() => document.getElementById('m')?.style.display === 'grid' || window.ran > 60 && window.quiet > 60 && !bones.busy(), null, { timeout: 90000 }).catch(() => wrong.push('no world after 90 seconds'))
    const s = await p.evaluate(() => { const m = document.getElementById('m'); return { says: m?.style.display === 'grid' ? m.textContent : '', frames: window.bones?.frames ?? 0, gl: !!window.bones?.device.webgl, errors: window.bones?.errors() ?? 0 } })
    return !wrong.length && !s.says && s.gl && !s.errors && s.frames > 0 || [s.says && `the page says "${s.says}"`, !s.gl && 'it was not drawn with WebGL2', ...wrong].filter(Boolean).join(' | ') || 'no picture'
  } finally { await b.close() } }
// A phone that is turned, a window that is pulled: the page must still show the game. `bones.picture` does not tell, for it reads what the game drew and not what reached the canvas.
const turn = async g => { const b = await launch(true)
  try { const p = await b.newPage({ viewport: { width: 640, height: 360 } }); await p.goto(`http://127.0.0.1:${srv.address().port}/${g}/?gpu=webgl2`)
    await p.waitForFunction(() => window.bones?.frames > 10 && !document.getElementById('w') && !bones.busy(), null, { timeout: 90000 }); const see = async () => suspicious(decode(await p.screenshot())), before = await see(); if (before) return 'before any change of size ' + before
    await p.setViewportSize({ width: 360, height: 640 }); const n = await p.evaluate(() => bones.frames); await p.waitForFunction(n => bones.frames > n + 20, n, { timeout: 30000 }); const after = await see(); return !after || `after a change of size ${after}`
  } finally { await b.close() } }
// Without a graphics card a picture takes tenths of a second: a few of them must do. `software` in the capabilities tells that the engine has measured it.
const soft = async g => { const wrong = [], b = await launch('software')
  try { const p = await b.newPage({ viewport: { width: 640, height: 360 } }); p.on('console', m => m.type() === 'error' && !m.text().includes('404') && !MACHINE.test(m.text()) && wrong.push(m.text().slice(0, 400))); p.on('pageerror', e => wrong.push(e.message))
    await p.goto(`http://127.0.0.1:${srv.address().port}/${g}/?gpu=webgl2`)
    await p.waitForFunction(() => document.getElementById('m')?.style.display === 'grid' || window.ran > 12 && !document.getElementById('w') && !bones.busy(), null, { timeout: 120000 }).catch(() => wrong.push('no world after 120 seconds'))
    const s = await p.evaluate(() => { const m = document.getElementById('m'); return { says: m?.style.display === 'grid' ? m.textContent : '', slow: !!window.bones?.device.software, errors: window.bones?.errors() ?? 0 } }), empty = wrong.length || s.says ? '' : suspicious(decode(await p.screenshot({ timeout: 60000 })))
    return [s.says && `the page says "${s.says}"`, !s.slow && 'the engine takes this for a graphics card', s.errors && `${s.errors} graphics errors`, empty, ...wrong].filter(Boolean).join(' | ') || true
  } finally { await b.close() } }
// It stood for 5 seconds before it failed: what a pass is worth is known only when it has come again and again. So the pictures are taken late, and the later one must show that the game goes on.
const unasked = async g => { const wrong = [], b = await launch('software')
  try { const p = await b.newPage({ viewport: { width: 320, height: 180 } }); p.on('console', m => m.type() === 'error' && !m.text().includes('404') && !MACHINE.test(m.text()) && wrong.push(m.text().slice(0, 400))); p.on('pageerror', e => wrong.push(e.message))
    await p.goto(`http://127.0.0.1:${srv.address().port}/${g}/`); const has = await p.evaluate(async () => !navigator.gpu ? 'no WebGPU' : await navigator.gpu.requestAdapter() ? 'WebGPU and a card for it' : ''); if (has) return `this browser has ${has}, so nothing was tried`
    const from = await p.waitForFunction(() => document.getElementById('m')?.style.display === 'grid' ? -1 : window.bones?.frames > 12 && !document.getElementById('w') && !bones.busy() && bones.frames, null, { timeout: 120000 }).then(h => h.jsonValue()).catch(() => wrong.push('no world after 120 seconds') && -1)
    if (from > 0) await p.waitForFunction(n => bones.frames > n + 60, from, { timeout: 60000 }).catch(() => wrong.push('not 60 pictures more in 60 seconds'))
    const shot = async () => decode(await p.screenshot({ timeout: 60000 })), one = await shot(), n = await p.evaluate(() => bones.frames); await p.waitForFunction(n => bones.frames > n + 20, n, { timeout: 30000 }).catch(() => wrong.push('it stopped')); await new Promise(r => setTimeout(r, 1500)); const two = await shot()
    const s = await p.evaluate(() => { const m = document.getElementById('m'); return { says: m?.style.display === 'grid' ? m.textContent : '', gl: !!window.bones?.device.webgl, errors: window.bones?.errors() ?? 0 } })
    return [s.says && `the page says "${s.says}"`, !s.gl && 'it was not drawn with WebGL2', s.errors && `${s.errors} graphics errors`, suspicious(two), Buffer.compare(one.px, two.px) === 0 && 'the picture stands still', ...new Set(wrong)].filter(Boolean).join(' | ') || true
  } finally { await b.close() } }
const HOW = { card: ['plays through WebGL2 on the card', play], software: ['plays drawn by the processor', soft], unasked: ['plays on where WebGPU finds no card', unasked] }
for (const g of games) { let why = ''; const say = (way, r) => { if (r !== true) bad++; console.log(`${r === true ? 'ok  ' : 'FAIL'} ${g} ${way}${r === true ? '' : ': ' + r}`) }
  try { if (!built) await run('tools/build-web.sh', [g, dir(g)], { env: { ...process.env, BONES_THREADS: '0' }, maxBuffer: 1 << 26 }) } catch (e) { why = (e.stderr || e.message).slice(-600) }
  if (why) { say('does not build', why); continue }
  for (const w of ways) { let r; try { r = await HOW[w][1](g); if (r === true && w === 'card') r = await turn(g) } catch (e) { r = e.message.slice(-600) }
    say(HOW[w][0], r) }
  if (!table.some(l => l.includes('`' + g + '`'))) say('is told of', 'it is missing in the table of engine/rhi/README.md, "Browsers without WebGPU"') }
srv.close(); process.exit(bad ? 1 : 0)
