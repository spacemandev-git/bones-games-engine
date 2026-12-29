// node tools/test/indirect.mjs [GAME …] [--built=DIR]: no pass of a game with plants repeats indirect draws of a pipeline with a vertex layout. Safari before 27.3 can hang the graphics card of
// an iPhone by them (WebKit bug 321876): it checks each such draw against the vertex buffers, with draws and barriers of its own. Without a vertex layout it hands them through.
// It counts in the page while 60 whole pictures are drawn. DIR holds a folder for each game that is built already.
import { execFileSync } from 'node:child_process'; import { existsSync } from 'node:fs'; import { join } from 'node:path'
import { createServer } from 'node:http'; import { readFileSync } from 'node:fs'; import { launch, ISOLATED, MACHINE } from '../browser.mjs'
const args = process.argv.slice(2), built = args.find(a => a.startsWith('--built='))?.slice(8), some = args.filter(a => !a.startsWith('--')), games = some.length ? some : ['starter', 'start_race'], dir = g => built ? join(built, g) : `build/try/${g}`
const TYPES = { html: 'text/html', js: 'text/javascript', wasm: 'application/wasm' }
// Counted by pass and by bundle, and added up when a submit sends it: what the host begins while pipelines are still being made, it throws away.
const spy = () => { if (!window.GPUDevice) return; const laid = new WeakMap(), of = new WeakMap(), D = GPUDevice.prototype, C = GPUCommandEncoder.prototype, seen = window.seen = { indirect: 0, worst: 0, passes: 0 }
  const tally = o => { let t = of.get(o); if (!t) of.set(o, t = { all: 0, by: new Map(), passes: [] }); return t }, add = (t, b, n) => t.by.set(b, (t.by.get(b) ?? 0) + n)
  const hook = (P, k, f) => { const own = P[k]; P[k] = function (...a) { const r = own.apply(this, a); f(this, r, ...a); return r } }, know = (p, d) => { laid.set(p, (d.vertex.buffers ?? []).some(b => b?.attributes?.length)) }
  hook(D, 'createRenderPipeline', (_, p, d) => know(p, d)); hook(D, 'createRenderPipelineAsync', (_, p, d) => p.then(p => know(p, d), () => {}))
  for (const P of [GPURenderPassEncoder.prototype, GPURenderBundleEncoder.prototype]) { hook(P, 'setPipeline', (e, _, p) => { tally(e).laid = laid.get(p) })
    for (const k of ['drawIndirect', 'drawIndexedIndirect']) hook(P, k, (e, _, b) => { const t = tally(e); t.all++; if (t.laid) add(t, b, 1) }) }
  hook(GPURenderBundleEncoder.prototype, 'finish', (e, b) => of.set(b, tally(e)))
  hook(GPURenderPassEncoder.prototype, 'executeBundles', (e, _, l) => { const t = tally(e); for (const x of l) { const u = tally(x); t.all += u.all; for (const [b, n] of u.by) add(t, b, n) } })
  hook(C, 'beginRenderPass', (c, p) => tally(c).passes.push(p)); hook(C, 'finish', (c, b) => of.set(b, tally(c)))
  hook(GPUQueue.prototype, 'submit', (_, r, l) => { for (const c of l) for (const p of tally(c).passes) { const t = tally(p), n = Math.max(0, ...t.by.values()); seen.indirect += t.all; seen.worst = Math.max(seen.worst, n); if (n > 1) seen.passes++ } }) }
let bad = 0
for (const g of games) {
  if (!built) execFileSync('sh', ['tools/build-web.sh', g, '--quick'], { stdio: ['ignore', 'ignore', 'inherit'] }); if (!existsSync(join(dir(g), 'index.html'))) { console.log(`FAIL ${g}: no page in ${dir(g)}`); bad++; continue }
  const srv = createServer((q, r) => { try { const p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.includes('..')) throw 0; const b = readFileSync(join(dir(g), p === '/' ? 'index.html' : p)); r.writeHead(200, { ...ISOLATED, 'content-type': TYPES[p === '/' ? 'html' : p.split('.').pop()] ?? 'application/octet-stream' }); r.end(b) } catch { r.statusCode = 404; r.end() } }); await new Promise(ok => srv.listen(0, '127.0.0.1', ok))
  const b = await launch(), wrong = []
  try { const p = await b.newPage({ viewport: { width: 640, height: 360 } }); p.on('pageerror', e => MACHINE.test(e.message) || wrong.push(e.message)); await p.addInitScript(spy)
    await p.goto(`http://127.0.0.1:${srv.address().port}/?BONES_WORKER=0&BONES_HEADLESS=1&BONES_WHOLE=1&BONES_SIZE=640x360&KIT_MENU=play`)
    // Trees come a few pictures after the ground, so it counts until some indirect draws were there and 60 pictures more.
    await p.waitForFunction(() => { if (!window.bones || bones.busy() || !seen.indirect) return false; window.since ??= bones.frames; return bones.frames >= since + 60 }, null, { timeout: 120000, polling: 100 }).catch(async () => wrong.push(`no pictures with indirect draws: ${JSON.stringify(await p.evaluate(() => [window.bones?.frames, window.seen]))}`))
    const s = await p.evaluate(() => seen); if (await p.evaluate(() => bones.errors())) wrong.push('graphics errors'); if (s.worst > 1) wrong.push(`${s.passes} passes repeat indirect draws with a vertex layout, one of them ${s.worst} times`)
    console.log(`${wrong.length ? 'FAIL' : 'ok  '} ${g}: ${wrong.join(' | ') || `${s.indirect} indirect draws, none repeated with a vertex layout`}`) } catch (e) { wrong.push(e.message); console.log(`FAIL ${g}: ${e.message}`) } finally { await b.close(); srv.closeAllConnections(); srv.close() }
  if (wrong.length) bad++
}
process.exit(bad ? 1 : 0)
