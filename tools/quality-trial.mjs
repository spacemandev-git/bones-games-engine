// node tools/quality-trial.mjs GAME [WxH] [plan] [query]: how `app.Quality` gets on in Chromium. Plays build/web/GAME (tools/build-web.sh GAME) while other pages keep
// the graphics card busy and the page's processor is slowed, and prints tier, scale and pictures a second over time. Nothing else may use the card meanwhile.
// plan: parts of `what:seconds`, one after the other: free, gpuN (N other programs that never let the card rest), cpuN (a processor N times as slow). The default takes 68 s.
import { createServer } from 'node:http'; import { readFileSync } from 'node:fs'; import { join, extname } from 'node:path'
import { cpus } from 'node:os'; import { launch, ISOLATED } from './browser.mjs'
const [game, size = '3840x2160', plan = 'free:12,gpu3:16,free:18,cpu6:10,free:12', query = ''] = process.argv.slice(2), root = join('build/web', game), [width, height] = size.split('x').map(Number)
if (!game) { console.error(readFileSync(import.meta.filename, 'utf8').split('\n').slice(0, 3).join('\n')); process.exit(2) }
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.wasm': 'application/wasm' }
const srv = createServer((q, r) => { try { const p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.includes('..')) throw 0; if (p === '/burn') { r.setHeader('content-type', 'text/html'); return r.end('<title>burn</title>') }
  const b = readFileSync(join(root, p === '/' ? 'index.html' : p)); for (const k in ISOLATED) r.setHeader(k, ISOLATED[k]); r.setHeader('content-type', mime[extname(p === '/' ? 'index.html' : p)] ?? 'application/octet-stream'); r.end(b) } catch { r.statusCode = 404; r.end() } }).listen(0, '127.0.0.1')
await new Promise(r => srv.once('listening', r)); const at = `http://127.0.0.1:${srv.address().port}`
/// Compute work, 8 ms at a time, one after the other as long as `on`: another program on the same card.
async function burn() {
  let a; for (let i = 0; i < 20 && !(a = await navigator.gpu?.requestAdapter()); i++) await new Promise(r => setTimeout(r, 250))   // while the browser starts there is none
  const d = await a.requestDevice(), b = d.createBuffer({ size: 1 << 20, usage: GPUBufferUsage.STORAGE })
  const pipeline = d.createComputePipeline({ layout: 'auto', compute: { module: d.createShaderModule({ code: `@group(0) @binding(0) var<storage, read_write> b: array<f32>; @compute @workgroup_size(64) fn main(@builtin(global_invocation_id) i: vec3u) {
    var x = f32(i.x); for (var k = 0; k < 2000; k++) { x = fract(sin(x) * 43758.5) + 1.0; } b[i.x % 262144] = x; }` }) } })
  const g = d.createBindGroup({ layout: pipeline.getBindGroupLayout(0), entries: [{ binding: 0, resource: { buffer: b } }] })
  const once = async n => { const e = d.createCommandEncoder(), p = e.beginComputePass(); p.setPipeline(pipeline); p.setBindGroup(0, g); p.dispatchWorkgroups(n); p.end(); const t = performance.now(); d.queue.submit([e.finish()]); await d.queue.onSubmittedWorkDone(); return performance.now() - t }
  // How much takes how long, once, while nothing else runs.
  let n = 256, t = 0; for (let i = 0; i < 12; i++) { t = await once(n); if (t > 20 || n > 30000) break; n *= 2 }
  n = Math.min(65535, Math.max(1, Math.round(n / t * 8))); window.on = false; window.spent = 0
  ;(async () => { for (; ;) { if (window.on) { window.spent += await once(n) } else await new Promise(r => setTimeout(r, 20)) } })()
}
/// The share of all processors that is busy since the last call, with whatever runs beside this.
let was = [0, 0]; const busy = () => { const t = cpus().reduce((a, c) => [a[0] + c.times.idle, a[1] + Object.values(c.times).reduce((x, y) => x + y)], [0, 0]), d = [t[0] - was[0], t[1] - was[1]]; was = t; return 100 * (1 - d[0] / Math.max(d[1], 1)) }
const b = await launch()
try {
  const context = await b.newContext({ viewport: { width, height } }), others = []
  for (let i = Math.max(0, ...[...plan.matchAll(/gpu(\d+)/g)].map(m => +m[1])); i > 0; i--) { const o = await context.newPage(); await o.goto(at + '/burn'); await o.evaluate(burn); others.push(o) }
  const p = await context.newPage(), now = { tier: '?', scale: '?', why: '', gpu: '', page: '' }, bad = []
  p.on('console', m => { const t = m.text(), q = /quality now: (\d) ([\d.]+) .*graphics ([\d.]+) ms and page ([\d.]+) ms of ([\d.]+): (.*)/.exec(t); if (q) Object.assign(now, { tier: +q[1], scale: +q[2], gpu: q[3], page: q[4], why: `${q[6]} (aims for ${q[5]} ms)` }); else if (m.type() === 'error' && !t.includes('404')) bad.push(t) })
  const cdp = await context.newCDPSession(p), t0 = Date.now()
  await p.goto(`${at}/?BONES_PROFILE=1&BONES_BOT=1&BOT=1&${query}`); await p.waitForFunction(() => window.bones?.frames >= 2, null, { timeout: 60000 })
  await p.evaluate(() => { window.seen = []; let last = performance.now(), f = bones.frames; const go = t => { if (bones.frames !== f) { f = bones.frames; seen.push(t - last); last = t } requestAnimationFrame(go) }; requestAnimationFrame(go) })
  console.log(`${game} ${size}, first picture after ${((Date.now() - t0) / 1000).toFixed(1)} s\n   s  load   tier   scale  fps  longest  graphics  page ms  machine`); const names = ['low', 'medium', 'high', 'ultra'], start = Date.now(); busy(); let sum = {}, s = 0
  for (const part of plan.split(',')) {
    const [what, seconds] = part.split(':'), n = +what.replace(/\D/g, '')
    await Promise.all(others.map((o, i) => o.evaluate(on => { window.on = on }, what.startsWith('gpu') && i < n))); await cdp.send('Emulation.setCPUThrottlingRate', { rate: what.startsWith('cpu') ? n : 1 })
    for (let i = 0; i < +seconds; i++) {
      s++; await new Promise(r => setTimeout(r, Math.max(0, start + s * 1000 - Date.now())))
      const g = await p.evaluate(() => window.seen.splice(0)), all = g.reduce((a, b) => a + b, 0)
      console.log(`${String(s).padStart(4)}  ${what.padEnd(6)} ${(names[now.tier] ?? '?').padEnd(6)} ${String(now.scale).padEnd(5)} ${(g.length / Math.max(all, 1) * 1000).toFixed(0).padStart(4)}  ${Math.max(0, ...g).toFixed(0).padStart(7)}  ${now.gpu.padStart(8)}  ${now.page.padStart(7)}  ${busy().toFixed(0).padStart(5)} %${now.why !== sum.why ? `      ${sum.why = now.why}` : ''}`)
    }
  }
  // Jobs of 8 ms take longer when they wait for the game and for each other: the sum is what the others had to wait and work.
  for (const [i, o] of others.entries()) console.log(`program ${i + 1} beside it: ${((await o.evaluate(() => window.spent)) / 1000).toFixed(1)} s of work and waiting`)
  console.log(JSON.stringify({ gpuErrors: await p.evaluate(() => bones.errors()), pageErrors: bad.slice(0, 3) }))
} finally { await b.close(); srv.close() }
process.exit(0)
