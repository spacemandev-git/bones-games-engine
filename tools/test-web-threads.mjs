// node tools/test-web-threads.mjs [PART OF A NAME]: games in a worker and on several threads in browsers, and every way in which either can be refused.
// Needs `tools/build-web.sh same` and `tools/build-web.sh phys_demo`. The hashes are also taken in Firefox and WebKit, where Playwright has them.
import { createServer } from 'node:http'; import { readFileSync } from 'node:fs'; import { join, extname } from 'node:path'; import { firefox, webkit } from 'playwright-core'
import { launch, ISOLATED } from './browser.mjs'
const only = process.argv[2] ?? '', mime = { '.html': 'text/html', '.js': 'text/javascript', '.wasm': 'application/wasm' }, asked = []
// What is put before host.js, by the first part of the address: a worker that lacks something.
const LACKS = { nogpu: "Object.defineProperty(navigator, 'gpu', { value: undefined })", nocanvas: 'OffscreenCanvas.prototype.getContext = () => null', noframes: 'globalThis.requestAnimationFrame = () => 0', noshare: '{ const M = WebAssembly.Memory; WebAssembly.Memory = function (d) { if (d.shared) throw RangeError(); return new M(d) } }', nocard: 'navigator.gpu.requestAdapter = async () => null' }
// The address says how it is served: /plain without headers, /same too but another game, /shut with a rule against workers, /own with a service worker of the page's own.
const serve = () => new Promise(done => { const s = createServer((q, r) => { const [, how, ...rest] = decodeURIComponent(new URL(q.url, 'http://x').pathname).split('/'), f = rest.join('/') || 'index.html'; asked.push(q.url)
  try { if (f.includes('..')) throw 0; r.setHeader('content-type', mime[extname(f)] || 'application/octet-stream'); if (!['plain', 'own', 'same'].includes(how)) for (const k in ISOLATED) r.setHeader(k, ISOLATED[k]); if (how === 'shut') r.setHeader('content-security-policy', "worker-src 'none'")
    if (f === 'own.js') return r.end('// nothing'); if (f === 'frame.html') return r.end('<!doctype html><iframe src="index.html" width="640" height="360"></iframe>'); if (f === 'empty.html') return r.end('<!doctype html>'); if (how === 'gone' && f.includes('threads')) throw 0
    let b = readFileSync(join('build/web', how === 'same' ? 'same' : 'phys_demo', f)); const m = /^bytes=(\d+)-(\d+)$/.exec(q.headers.range || ''); if (m) { r.statusCode = 206; r.setHeader('content-range', `bytes ${m[1]}-${m[2]}/${b.length}`); b = b.subarray(+m[1], +m[2] + 1) } if (f === 'host.js' && how === 'stumble') b = b.toString().replace('try{X.bones_help()}', "throw Error('stumbled');try{X.bones_help()}"); if (f === 'host.js' && LACKS[how]) b = `if (typeof document === 'undefined') { ${LACKS[how]} }\n` + b; r.end(b) } catch { r.statusCode = 404; r.end() } }).listen(0, '127.0.0.1', () => done(s)) })
const srv = await serve(), home = `http://127.0.0.1:${srv.address().port}/`, b = await launch(); let bad = 0; const say = (ok, name, more = '') => { bad += !ok; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${more ? ': ' + more : ''}`) }
{ const p = await b.newPage(); await p.goto(home + 'x/empty.html'); await p.evaluate(async () => { for (let i = 0; i < 20 && !await navigator.gpu?.requestAdapter(); i++) await new Promise(r => setTimeout(r, 200)) }); await p.close() } // the card may be found only when asked again
const WORKS = new Set(['one thread asked for', 'no shared memory in a worker', 'no file for threads']) // one thread, and yet a worker of its own
const page = n => s => s.threads === n && !s.worker, worker = n => s => s.threads === n && s.worker
const visit = async (how, at, broken, run, query = 'BONES_THREADS=4') => { const c = await b.newContext({ viewport: { width: 640, height: 360 } }), p = await c.newPage(), wrong = []; p.heard = []; p.wrong = wrong; p.on('console', m => p.heard.push(m.text())); p.on('pageerror', e => wrong.push(e.message)); if (broken) await p.addInitScript(broken)
  const go = async () => { await p.goto(`${home}${at}?${query}`); await p.waitForFunction(() => window.bones?.frames > 5, null, { timeout: 300000 }); return p.evaluate(() => ({ threads: bones.threads(), worker: !!bones.worker, errors: bones.errors(), isolated: crossOriginIsolated })) }
  try { const s = await go(); const r = run ? await run(s, p, go) : s.threads === 1 && s.worker === WORKS.has(how); return [r === true && !s.errors && !wrong.length, r === true ? wrong.join() : JSON.stringify([r, s, wrong])] } catch (e) { return [false, String(e.message).split('\n')[0] + wrong] } finally { await c.close() } }
const cases = {
  'a helper that stops says why': ['stumble/', null, async (s, p) => s.threads === 1 && s.worker && p.heard.filter(t => /a helper stopped: .*stumbled/.test(t)).length === 3 && p.wrong.splice(0).every(t => t === 'stumbled') || p.heard.join()],
  'headers: a worker, and four threads': ['a/', null, worker(4)],
  'on the page as asked, and four threads': ['a/', null, page(4), 'BONES_THREADS=4&BONES_WORKER=0'],
  'a canvas that cannot be given away': ['a/', () => { delete HTMLCanvasElement.prototype.transferControlToOffscreen }, page(4)],
  'a browser without workers that are modules': ['a/', () => { const W = window.Worker; window.Worker = function (u, o) { if (o?.type === 'module') throw TypeError('no modules'); return new W(u) } }, page(4)],
  'a worker without WebGPU': ['nogpu/', null, page(4)],
  'a worker without a graphics card': ['nocard/', null, page(4)],
  'a worker whose canvas has no WebGPU': ['nocanvas/', null, page(4)],
  'a worker that gets no frames': ['noframes/', null, page(4)],
  'one thread asked for': ['a/', null, null, 'BONES_THREADS=1'],
  'a worker cannot be made': ['a/', () => { window.Worker = function () { throw Error('no') } }],
  'a rule of the page forbids workers': ['shut/'],
  'a worker that never answers': ['a/', () => { window.Worker = class { postMessage() {} terminate() {} } }],
  'a worker that answers and does nothing': ['a/', () => { window.Worker = class { constructor() { setTimeout(() => this.onmessage({})) } postMessage() {} terminate() {} } }],
  'no shared memory': ['a/', () => { const M = WebAssembly.Memory; WebAssembly.Memory = function (d) { if (d.shared) throw RangeError('no'); return new M(d) } }, page(1), 'BONES_THREADS=4&BONES_WORKER=0'],
  'no shared memory in a worker': ['noshare/'],
  'little shared memory': ['a/', () => { const M = WebAssembly.Memory; WebAssembly.Memory = function (d) { if (d.maximum > 16384) throw RangeError('no'); return new M(d) } }, page(4), 'BONES_THREADS=4&BONES_WORKER=0'],
  'no file for threads': ['gone/'],
  'the GPU takes no shared memory': ['a/', () => { for (const k of ['writeBuffer', 'writeTexture']) { const f = GPUQueue.prototype[k]; GPUQueue.prototype[k] = function (...a) { if (a.some(x => x?.buffer instanceof SharedArrayBuffer)) throw TypeError('shared'); return f.apply(this, a) } } }, page(4), 'BONES_THREADS=4&BONES_WORKER=0'],
  'no headers: one thread, and from the second visit on four': ['plain/', null, async (s, p, go) => { if (s.threads !== 1 || !s.worker) return 'threads at once, or no worker?'; await p.evaluate(() => navigator.serviceWorker.ready); let loads = 0; p.on('framenavigated', () => loads++); await p.waitForTimeout(1500); if (loads) return 'the page loaded itself again'
    const t = await go(), part = await p.evaluate(async () => { const r = await fetch('game.wasm', { headers: { range: 'bytes=4-7' } }); return [r.status, (await r.arrayBuffer()).byteLength].join() }); return t.isolated && t.worker && t.threads === 4 && !t.errors && part === '206,4' || [t, part] }],
  "a page's own service worker stays": ['own/', () => { navigator.serviceWorker?.register('own.js') }, async (s, p) => p.evaluate(async () => { await new Promise(r => setTimeout(r, 800)); const l = await navigator.serviceWorker.getRegistrations(), w = l[0].active || l[0].waiting || l[0].installing; return l.length === 1 && w.scriptURL.endsWith('own.js') || w.scriptURL })] }
const jobs = Object.entries(cases).map(([n, a]) => [n, () => visit(n, ...a)])
jobs.push(['in a frame of an isolated page', async () => { const p = await b.newPage(); try { await p.goto(home + 'a/frame.html'); const f = p.frames()[1]; await f.waitForFunction(() => window.bones?.frames > 5, null, { timeout: 300000 }); const n = await f.evaluate(() => bones.threads()); return [n > 1, n + ' threads'] } finally { await p.close() } }])
// The same work in the page itself, on one thread and on 2 and 8, through host.js's own way of starting helpers, without headers from the server.
for (const [name, engine] of [['Chromium', { launch: () => b }], ['Firefox', firefox], ['WebKit', webkit]]) jobs.push([`${name}: hashes on 1, 2 and 8 threads`, async () => {
  let w; try { w = await engine.launch() } catch (e) { return [null, String(e.message).split('\n').find(l => /exist|missing|librar/i.test(l)) ?? 'does not start'] }
  const p = await w.newPage(); try { await p.goto(home + 'same/empty.html'); await p.evaluate(async () => { await navigator.serviceWorker.register('./isolate.js'); await navigator.serviceWorker.ready }); await p.reload(); if (!await p.evaluate(() => crossOriginIsolated)) return [false, 'isolate.js does not isolate the page']; const got = await p.evaluate(async () => {
    const { threaded } = await import('./host.js'), one = async X => { const out = []; for (const [id, ticks] of [[0n, 60n], [1n, 60n], [2n, 60n], [3n, 60n], [4n, 60n], [6n, 60n], [10n, 5n]]) { const h = X.same_run(id, 0n, ticks, 5n); for (let i = 0n; i <= ticks / 5n; i++) out.push(X.same_at(h, i)); X.same_drop(h) } return out.join() }
    const s = (await WebAssembly.instantiateStreaming(fetch('game.wasm'), { env: {} })).instance.exports, want = await one(s), all = []
    for (const n of [2, 8]) { history.replaceState(0, '', '?BONES_THREADS=' + n); const t = await threaded('game.threads.wasm', {}); if (!t) { all.push(`${n}: no threads`); continue } for (let i = 0; i < 500 && t.X.bones_helpers() < n - 1; i++) await new Promise(r => setTimeout(r, 10)); const a = performance.now(), ok = await one(t.X) === want; all.push(`${1 + t.X.bones_helpers()} threads ${ok ? 'same' : 'DIFFERENT'} ${Math.round(performance.now() - a)} ms`); t.end() }
    return all.join(', ') }); return [(got.match(/threads same/g) ?? []).length === 2 && /^2 .* 8 /.test(got), got] } catch (e) { return [false, String(e.message).split('\n')[0]] } finally { await p.close(); if (w !== b) await w.close() } }])
const left = jobs.filter(([n]) => n.includes(only)); await Promise.all(Array.from({ length: 3 }, async () => { for (let j; (j = left.shift());) { const [ok, more] = await j[1]().catch(e => [false, String(e.message).split('\n')[0]]); if (ok === null) console.log(`      ${j[0]}: not tried, ${more.trim()}`); else say(ok, j[0], more) } }))
await b.close(); srv.close(); process.exit(bad ? 1 : 0)
