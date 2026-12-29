// node tools/test/webgl-starters.mjs [GAME …] [--built] [--ways=card,page,software,unasked] [--lanes=N]: every starter and every show game in a browser without WebGPU, through WebGL2: once on the graphics card, once
// drawn by the processor alone. Each must build its world and draw on, without an error and without an empty picture. A new one is held to that by itself. `--built` takes what lies in build/web.
// The game runs in a worker, as players have it, and each must on the card. `page` is the same on the page's own thread (BONES_WORKER=0), which two of them play without being told: one in 3D, one flat.
// `--lanes`: so many games side by side, without it one for four cores and 3 GB, and three at most. On the card they play one at a time.
// The way `unasked` is another one, for one game: a browser that has WebGPU but finds no card for it, opened with no setting. All others say gpu=webgl2, and host.js then never thinks of WebGPU at all.
import { createServer } from 'node:http'; import { readFileSync, readdirSync, existsSync } from 'node:fs'; import { join, extname } from 'node:path'
import { execFile } from 'node:child_process'; import { promisify } from 'node:util'; import { availableParallelism, freemem, totalmem } from 'node:os'
import { launch, home, ISOLATED, MACHINE } from '../browser.mjs'; import { decode, suspicious } from '../agent/png.mjs'
const args = process.argv.slice(2), built = args.includes('--built'), some = args.filter(a => !a.startsWith('--')), flag = k => args.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3), ways = (flag('ways') ?? 'card,software').split(','), BOTH = ['start_third', 'start_tiles']
if (ways.some(w => !['card', 'page', 'software', 'unasked'].includes(w))) { console.error('--ways: card, page, software, unasked, or several with commas'); process.exit(2) }
const memory = process.platform === 'darwin' ? totalmem() / 2 : freemem(), lanes = +(flag('lanes') ?? Math.max(1, Math.min(3, Math.floor(availableParallelism() / 4), Math.floor(memory / (3 * 2 ** 30))))); if (!(lanes >= 1)) { console.error('--lanes needs a number from 1'); process.exit(2) }
const all = readdirSync('games').filter(g => /^(start_|show_|starter$|dogfight$)/.test(g) && existsSync(`games/${g}/${g}.blood`) && /"bones_frame"/.test(readFileSync(`games/${g}/package.blood`, 'utf8'))), games = some.length ? some : all
for (const g of games) if (!all.includes(g)) { console.error(`${g} is neither a starter nor a show game. There are: ${all.join(', ')}`); process.exit(2) }
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.wasm': 'application/wasm' }, dir = g => built ? `build/web/${g}` : `build/test/webgl/${g}`
// `quiet`: how many frames in a row have made nothing on the graphics card. A world that has just been built makes a lot.
const watch = s => { const a = 'else X.bones_frame(game) }', b = 'else { X.bones_frame(game); globalThis.quiet = made ? 0 : (globalThis.quiet ?? 0) + 1; globalThis.ran = (globalThis.ran ?? 0) + 1 } }'; if (s.split(a).length !== 2) throw Error(`host.js has changed: this test does not find ${a}`); return s.replace(a, () => b) }
const srv = createServer((q, r) => { try { const p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.includes('..')) throw 0; const [, g, ...rest] = p.split('/'), f = rest.join('/') || 'index.html', b = readFileSync(join(dir(g), f))
  for (const k in ISOLATED) r.setHeader(k, ISOLATED[k]); r.setHeader('content-type', mime[extname(f)] || 'application/octet-stream'); r.end(f === 'host.js' ? watch(b.toString()) : b) } catch (e) { if (/^host\.js has changed/.test(e?.message)) { console.error(e.message); process.exit(1) } r.statusCode = 404; r.end() } }).listen(0, '127.0.0.1')
await new Promise(r => srv.once('listening', r)); let bad = 0; const run = promisify(execFile), table = readFileSync('engine/rhi/README.md', 'utf8').split('\n').filter(l => l.startsWith('| '))
const sleep = ms => new Promise(r => setTimeout(r, ms)), ask = (at, f, a) => Promise.race([at.evaluate(f, a).catch(() => undefined), sleep(60000)]) // a page that stands still answers nothing
/** Opens a page and writes down what goes wrong on it. */
const open = async (b, wrong, width, height, address) => { const p = await b.newPage({ viewport: { width, height } }); p.on('console', m => m.type() === 'error' && !m.text().includes('404') && !MACHINE.test(m.text()) && wrong.push(m.text().slice(0, 400))); p.on('pageerror', e => wrong.push(e.message))
  await p.goto(`http://127.0.0.1:${srv.address().port}/${address}`); return p }
/** Waits until the page says something or the world is there: `ran` pictures, and the last `quiet` of them made nothing. Both count where the game is, which it answers with: `window.bones` of the page knows of a game in a worker only what it is told. */
const world = async (p, wrong, sec, ran, quiet) => { let g = p
  for (const end = Date.now() + sec * 1000; Date.now() < end; await sleep(100)) {
    const s = await ask(p, () => document.getElementById('m')?.style.display === 'grid' ? 'says' : !window.bones ? '' : bones.busy() || document.getElementById('w') ? 'busy' : 'ready'); if (s === 'says') return g; if (!s) continue
    g = await home(p) ?? p; if (s === 'ready' && await ask(g, ([a, b]) => globalThis.ran > a && globalThis.quiet >= b, [ran, quiet])) return g }
  wrong.push(`no world after ${sec} seconds`); return g }
/** What page and game say in the end. */
const told = async (p, g) => ({ ...await p.evaluate(() => { const m = document.getElementById('m'); return { says: m?.style.display === 'grid' ? m.textContent : '', frames: window.bones?.frames ?? 0, errors: window.bones?.errors() ?? 0 } }), ...await g.evaluate(() => { const d = globalThis.bones?.device; return { gl: !!d?.webgl, slow: !!d?.software } }) })
/** Waits for `n` pictures more. How long they take is a matter of the machine and of who else works on it: without a card `start_top` draws 4.3 a second on four cores and 1.2 on one. So a fault is only that none comes any more. */
const more = async (p, n) => { const from = await p.evaluate(() => bones.frames); let last = from
  for (let at = Date.now(); last < from + n; await sleep(50)) { const f = await ask(p, () => bones.frames); if (f > last) { last = f; at = Date.now() } else if (Date.now() - at > 90000) return `no new picture for 90 seconds, after ${last - from} of ${n}` } return '' }
const play = async (g, page = '') => { const wrong = [], b = await launch(true)
  try { const p = await open(b, wrong, 640, 360, `${g}/?gpu=webgl2&BONES_HEADLESS=1&BONES_SIZE=640x360${page}`), game = await world(p, wrong, 240, 60, 61), s = await told(p, game)
    return [s.says && `the page says "${s.says}"`, !s.gl && 'it was not drawn with WebGL2', s.gl && (game === p) !== !!page && `it ran ${game === p ? "on the page's own thread" : 'in a worker'}`, s.errors && `${s.errors} graphics errors`, !s.frames && 'no picture', ...wrong].filter(Boolean).join(' | ') || await turn(g, page)
  } finally { await b.close() } }
// A phone that is turned, a window that is pulled: the page must still show the game. `bones.picture` does not tell, for it reads what the game drew and not what reached the canvas.
const turn = async (g, page) => { const b = await launch(true)
  try { const p = await b.newPage({ viewport: { width: 640, height: 360 } }); await p.goto(`http://127.0.0.1:${srv.address().port}/${g}/?gpu=webgl2${page}`)
    await p.waitForFunction(() => window.bones?.frames > 10 && !document.getElementById('w') && !bones.busy(), null, { timeout: 240000 }); const see = async () => suspicious(decode(await p.screenshot())), before = await see(); if (before) return 'before any change of size ' + before
    await p.setViewportSize({ width: 360, height: 640 }); const stands = await more(p, 21); if (stands) return 'after a change of size ' + stands; const after = await see(); return !after || `after a change of size ${after}`
  } finally { await b.close() } }
// Without a graphics card a picture takes tenths of a second: a few of them must do. `software` in the capabilities tells that the engine has measured it.
const soft = async g => { const wrong = [], b = await launch('software')
  try { const p = await open(b, wrong, 640, 360, `${g}/?gpu=webgl2`), s = await told(p, await world(p, wrong, 300, 12, 0)), empty = wrong.length || s.says ? '' : suspicious(decode(await p.screenshot({ timeout: 240000 })))
    return [s.says && `the page says "${s.says}"`, !s.slow && 'the engine takes this for a graphics card', s.errors && `${s.errors} graphics errors`, empty, ...wrong].filter(Boolean).join(' | ') || true
  } finally { await b.close() } }
// It stood for 5 seconds before it failed: what a pass is worth is known only when it has come again and again. So the pictures are taken late, and the later one must show that the game goes on.
const unasked = async g => { const wrong = [], b = await launch('software')
  try { const p = await open(b, wrong, 320, 180, `${g}/`), has = await p.evaluate(async () => !navigator.gpu ? 'no WebGPU' : await navigator.gpu.requestAdapter() ? 'WebGPU and a card for it' : ''); if (has) return `this browser has ${has}, so nothing was tried`
    const game = await world(p, wrong, 300, 12, 0), on = async n => { const no = !wrong.length && !(await told(p, game)).says && await more(p, n); if (no) wrong.push(no) }; await on(60)
    const shot = async () => decode(await p.screenshot({ timeout: 240000 })), one = await shot(); await on(21); await sleep(1500); const two = await shot(), s = await told(p, game)
    return [s.says && `the page says "${s.says}"`, !s.gl && 'it was not drawn with WebGL2', s.errors && `${s.errors} graphics errors`, suspicious(two), Buffer.compare(one.px, two.px) === 0 && 'the picture stands still', ...new Set(wrong)].filter(Boolean).join(' | ') || true
  } finally { await b.close() } }
const HOW = { card: ['plays through WebGL2 on the card', g => play(g)], page: ["plays through WebGL2 on the card, on the page's own thread", g => play(g, '&BONES_WORKER=0')], software: ['plays drawn by the processor', soft], unasked: ['plays on where WebGPU finds no card', unasked] }
let card = Promise.resolve(); const alone = f => card = card.then(f, f)
const one = async (g, env) => { let why = ''; const say = (way, r) => { if (r !== true) bad++; console.log(`${r === true ? 'ok  ' : 'FAIL'} ${g} ${way}${r === true ? '' : ': ' + r}`) }
  try { if (!built) await run('tools/build-web.sh', [g, dir(g)], { env: { ...process.env, BONES_THREADS: '0', ...env }, maxBuffer: 1 << 26 }) } catch (e) { why = (e.stderr || e.message).slice(-600) }
  if (why) return say('does not build', why)
  for (const w of flag('ways') || !BOTH.includes(g) ? ways : [...ways, 'page']) { let r; const go = () => HOW[w][1](g); try { r = await (/card|page/.test(w) ? alone(go) : go()) } catch (e) { r = e.message.slice(-600) }
    say(HOW[w][0], r) }
  if (!table.some(l => l.includes('`' + g + '`'))) say('is told of', 'it is missing in the table of engine/rhi/README.md, "Browsers without WebGPU"') }
// What all builds share is made first, or each lane would make it. Every lane has a store of its own, for two builds in one store cancel each other.
if (!built && lanes > 1) await run('tools/wgsl-wasm.sh').catch(() => {}) // the build of a game says why
const left = [...games]; await Promise.all(Array.from({ length: Math.min(lanes, left.length) }, async (_, i) => { const env = i ? { BLOOD_DB: undefined, BONES_STORE: `${process.env.BONES_STORE ?? 'webgl'}-${i + 1}` } : {}; for (let g; g = left.shift();) await one(g, env) }))
srv.close(); process.exit(bad ? 1 : 0)
