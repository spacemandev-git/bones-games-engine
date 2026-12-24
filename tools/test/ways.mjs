// node tools/test/ways.mjs [GAME …]: plays web builds the way a player does, on the page and in a worker (docs/WEB_THREADS.md): real keys, a drag, a press that wakes the sound.
// Each must start, draw on, hear what is pressed, make sound if it makes any on the page, and end without a GPU error. Without a GAME: those demos of site/demos.txt that lie in build/web.
// That both ways draw the same picture is for tools/test/webgl.mjs GAME 120 --ways.
import { createServer } from 'node:http'; import { readFileSync, existsSync, mkdirSync } from 'node:fs'; import { join, extname } from 'node:path'
import { launch, shoot, everywhere, home, ISOLATED } from '../browser.mjs'
const some = process.argv.slice(2), all = readFileSync('site/demos.txt', 'utf8').split('\n').filter(l => l && l[0] !== '#').map(l => l.split('|')[0].trim().split('/').pop()), games = some.length ? some : all.filter(g => existsSync(`build/web/${g}/game.wasm`))
for (const g of games) if (!existsSync(`build/web/${g}/game.wasm`)) { console.error(`build it first: tools/build-web.sh ${g}`); process.exit(2) }
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.wasm': 'application/wasm' }, out = 'build/ways'; mkdirSync(out, { recursive: true })
const srv = createServer((q, r) => { try { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.includes('..')) throw 0; if (p.endsWith('/')) p += 'index.html'; const b = readFileSync(join('build/web', p)); for (const k in ISOLATED) r.setHeader(k, ISOLATED[k]); r.setHeader('content-type', mime[extname(p)] || 'application/octet-stream'); r.end(b) } catch { r.statusCode = 404; r.end() } }).listen(0, '127.0.0.1')
await new Promise(r => srv.once('listening', r)); let bad = 0
/// What the sound card gets: the loudest sample of all, taken from the node that plays, and the holes in it.
const listen = () => { if (typeof AudioContext === 'undefined') return; const own = AudioNode.prototype.connect; window.ears = []; AudioNode.prototype.connect = function (to, ...a) { if (to === this.context.destination) { const e = this.context.createAnalyser(); e.fftSize = 2048; own.call(this, e); ears.push(e) } return own.call(this, to, ...a) } }
const loud = p => p.evaluate(() => { let top = 0; for (const e of window.ears ?? []) { const b = new Float32Array(e.fftSize); e.getFloatTimeDomainData(b); for (const x of b) top = Math.max(top, Math.abs(x)) } return top })
const play = async (game, way) => {
  const b = await launch(), wrong = []; try {
    const p = await b.newPage({ viewport: { width: 960, height: 540 } }); p.on('console', m => { if (m.type() === 'error' && !m.text().includes('404')) wrong.push(m.text().slice(0, 300)) }); p.on('pageerror', e => wrong.push(e.message)); await everywhere(p, listen)
    await p.goto(`http://127.0.0.1:${srv.address().port}/${game}/?${way === 'page' ? 'BONES_WORKER=0' : ''}`); await p.waitForFunction(() => window.bones?.frames > 30 && !bones.busy() || document.getElementById('m')?.style.display === 'grid', null, { timeout: 60000, polling: 100 })
    const says = await p.evaluate(() => document.getElementById('m')?.style.display === 'grid' && document.getElementById('m').textContent); if (says) throw Error(says); if ((await home(p) !== p) !== (way === 'worker')) wrong.push('it runs elsewhere')
    const n = await p.evaluate(() => bones.frames), t = Date.now(); let top = 0; await p.mouse.move(480, 270); await p.mouse.down(); await p.mouse.move(560, 280, { steps: 5 }); await p.mouse.up()
    for (const k of ['Enter', 'KeyD', 'Space', 'KeyW', 'KeyE', 'KeyF', 'KeyW', 'KeyD']) { await p.keyboard.down(k); await p.waitForTimeout(500); await p.keyboard.up(k); top = Math.max(top, await loud(p)) }
    for (let i = 0; i < 10; i++) { await p.waitForTimeout(100); top = Math.max(top, await loud(p)) }
    const r = await p.evaluate(() => ({ frames: bones.frames, gpuErrors: bones.errors(), text: bones.text() })), fps = (r.frames - n) * 1000 / (Date.now() - t); if (!await shoot(p, `${out}/${game}-played-${way}.png`)) wrong.push('the picture is one flat colour')
    if (r.gpuErrors) wrong.push(`${r.gpuErrors} GPU errors: ${r.text.slice(0, 200)}`); if (fps < 5) wrong.push(`${fps.toFixed(1)} frames a second`); return { fps, top, wrong }
  } catch (e) { return { fps: 0, top: 0, wrong: [...wrong, e.message.split('\n')[0]] } } finally { await b.close() } }
const todo = [...games]; await Promise.all([1, 2].map(async () => { for (let g; g = todo.shift();) { const p = await play(g, 'page'), w = await play(g, 'worker'); if (p.top > 0.001 !== w.top > 0.001) w.wrong.push(`sound: ${p.top.toFixed(3)} on the page, ${w.top.toFixed(3)} in the worker`)
  const no = [...p.wrong.map(x => 'page: ' + x), ...w.wrong.map(x => 'worker: ' + x)]; if (no.length) bad++; console.log(`${no.length ? 'FAIL' : 'ok  '} ${g.padEnd(14)} frames a second ${p.fps.toFixed(0)} on the page, ${w.fps.toFixed(0)} in a worker; loudest ${p.top.toFixed(3)} and ${w.top.toFixed(3)}, "gpuErrors":${no.length ? '?' : 0}${no.length ? '\n     ' + no.join('\n     ') : ''}`) } }))
srv.close(); process.exit(bad ? 1 : 0)
