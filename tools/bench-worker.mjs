// node tools/bench-worker.mjs GAME "QUERY" [ROUNDS=3] [MEASURE=4] [WAYS=page,worker] [LOADS=0,30]: a browser game on the page's thread and in a worker, in turns.
// For each way, alone and with the page's thread held up for LOADS ms in every 50: gaps between pictures, input to picture, the game's code and the part of it that is
// the host's work for the graphics card, and the start with the longest time in which the page stood still. PLAIN=1 sends the page without the headers for shared memory.
// Build the game first with tools/build-web.sh.   node tools/bench-worker.mjs phys_demo "SCENE=heap&N=3000"
import { createServer } from 'node:http'; import { readFileSync, existsSync } from 'node:fs'; import { join, extname } from 'node:path'; import { launch, ISOLATED } from './browser.mjs'
const [game, query = '', rounds = 3, measure = 4, ways = 'page,worker', loads = '0,30'] = process.argv.slice(2), root = join(import.meta.dirname, '../build/web')
if (!game || game !== '--marks' && !existsSync(join(root, game, 'game.wasm'))) { console.error('usage: node tools/bench-worker.mjs GAME "QUERY" [ROUNDS] [MEASURE] [WAYS] [LOADS], after tools/build-web.sh GAME'); process.exit(2) }
// Marks in host.js: when an input happened, which frame took it, what a frame and the host's calls in it cost, and when its picture was handed over.
const marks = [['U(y), 0, performance.now() >>> 0]', 'U(y), 0, (globalThis.event?.timeStamp ?? performance.now()) >>> 0]'], ['events.splice(0, k); return k }', 'if (k && events[0][0] === 3) B.took ??= events[0][5]; events.splice(0, k); return k }'],
  ['const frame = () => X.bones_frame(game)', 'const frame = () => { const t = performance.now(); B.host = 0; X.bones_frame(game); B.code.push(performance.now() - t); B.gpu.push(B.host) }'],
  ["env['bones_gpu_' + k] = safe(f, ", "env['bones_gpu_' + k] = safe((...a) => { const t = performance.now(); try { return f(...a) } finally { B.host += performance.now() - t } }, "],
  ['post(E) } send(); fly() }', 'post(E) } send(); fly(); const t = performance.now(); B.shown.push(t); if (B.took !== null) { B.input.push(t - B.took); B.took = null } }']]
const marked = s => { for (const [a, b] of marks) { if (s.split(a).length !== 2) throw Error('host.js has changed: this bench does not find ' + a); s = s.replace(a, () => b) } return 'const B = globalThis.B = { shown: [], input: [], code: [], gpu: [], host: 0, took: null }\n' + s }
if (game === '--marks') { marked(readFileSync(join(import.meta.dirname, '../engine/rhi/web/host.js'), 'utf8')); process.exit() } // for the tests: are they all still there?
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.wasm': 'application/wasm' }
const srv = createServer((q, r) => { try { const p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.includes('..')) throw 0; const f = p.endsWith('/') ? p + 'index.html' : p, b = readFileSync(join(root, f)); r.setHeader('content-type', mime[extname(f)] || 'application/octet-stream'); if (!process.env.PLAIN) for (const k in ISOLATED) r.setHeader(k, ISOLATED[k]); r.end(f.endsWith('/host.js') ? marked(b.toString()) : b) } catch (e) { if (e.message?.includes('bench')) console.error(e.message); r.statusCode = 404; r.end() } }).listen(0, '127.0.0.1')
await new Promise(r => srv.once('listening', r)); const at = (a, q) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(s.length * q))] ?? NaN }, out = {}
const b = await launch(); { const p = await b.newPage(); await p.goto(`http://127.0.0.1:${srv.address().port}/${game}/webgl.js`); await p.evaluate(async () => { for (let i = 0; i < 20 && !await navigator.gpu?.requestAdapter(); i++) await new Promise(r => setTimeout(r, 200)) }); await p.close() }
for (let k = 0; k <= +rounds; k++) for (const way of k % 2 ? ways.split(',').reverse() : ways.split(',')) {   // round 0 fills the caches and counts for nothing
  const c = await b.newContext({ viewport: { width: 960, height: 540 } }), p = await c.newPage(); p.on('pageerror', e => console.error('[page]', e.message))
  await p.addInitScript(() => { window.still = 0; let t = performance.now(); const beat = new MessageChannel(); beat.port1.onmessage = () => { const n = performance.now(); if (!window.up) still = Math.max(still, n - t); t = n; if (!window.up) setTimeout(() => beat.port2.postMessage(0), 1) }; beat.port2.postMessage(0) })
  await p.goto(`http://127.0.0.1:${srv.address().port}/${game}/?${query}&BONES_WORKER=${way === 'worker' ? 1 : 0}`); await p.waitForFunction(() => window.bones?.frames > 0 && (window.first ??= performance.now()), null, { timeout: 60000 })
  const start = await p.evaluate(() => { up = true; return [first, still] }); await p.waitForFunction(() => bones.frames > 60 && !bones.busy(), null, { timeout: 60000 }); await p.waitForTimeout(1500)
  if ((await p.evaluate(() => !!bones.worker)) !== (way === 'worker')) { console.error(`the ${way} way was asked for and not taken`); process.exit(1) }
  const run = way === 'worker' ? p.workers()[0] : p   // the first is the game's; the helpers it starts never listen
  for (const load of loads.split(',').map(Number)) {
    await p.evaluate(ms => { clearInterval(window.hold); if (ms) window.hold = setInterval(() => { for (const t = performance.now(); performance.now() - t < ms;) { } }, 50) }, load); await p.waitForTimeout(300)
    await run.evaluate(() => { B.shown.length = B.input.length = B.code.length = B.gpu.length = 0; B.took = null }); const end = Date.now() + measure * 1000, cdp = await c.newCDPSession(p)
    for (let i = 0; Date.now() < end; i++) { await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 300 + i % 200, y: 200 }); await new Promise(r => setTimeout(r, 37 + i * 7 % 23)) }
    const r = await run.evaluate(() => ({ gaps: B.shown.slice(1).map((t, i) => t - B.shown[i]), input: [...B.input], code: [...B.code], gpu: [...B.gpu] })); await cdp.detach()
    if (k) { const o = (out[way] ??= { start: [], loads: {} }), l = (o.loads[load] ??= { gaps: [], input: [], code: [], gpu: [] }); for (const n in r) l[n].push(...r[n]) }
  }
  if (k) { out[way].start.push(start); out[way].threads = await p.evaluate(() => bones.threads()); out[way].errors = (out[way].errors ?? 0) + await p.evaluate(() => bones.errors()) } await c.close()
}
console.log(`${game} ${query}${process.env.PLAIN ? ', no shared memory' : ''}: ms, ${rounds} rounds of ${measure} s`); const f = x => x.toFixed(1).padStart(6)
for (const way in out) { const o = out[way]; console.log(`${way.padEnd(6)} ${o.threads} threads, start ${at(o.start.map(s => s[0]), .5).toFixed(0)}, the page stood still for ${at(o.start.map(s => s[1]), .5).toFixed(0)}, ${o.errors} GPU errors`)
  for (const n in o.loads) { const l = o.loads[n]; console.log(`   page held ${String(n).padStart(2)}/50: gaps p50 ${f(at(l.gaps, .5))} p95 ${f(at(l.gaps, .95))} worst ${f(Math.max(...l.gaps))} | input to picture p50 ${f(at(l.input, .5))} p95 ${f(at(l.input, .95))} | code p50 ${f(at(l.code, .5))} p95 ${f(at(l.code, .95))} | of it for the GPU p50 ${f(at(l.gpu, .5))} p95 ${f(at(l.gpu, .95))}`) } }
await b.close(); srv.close()
