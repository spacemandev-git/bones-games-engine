// node tools/bench-loading.mjs [--dir=build/web] [--net=50] [--cpu=4] [--rounds=3] [--query=…] [--cold] [--warm] [--json=FILE] GAME…
// What a visitor waits for, from the click to a game that runs smoothly. Every round has a new profile and an empty shader cache: one cold visit,
// then warm ones of a browser started anew. Files are served as GitHub Pages does: gzip, ten minutes of cache. Prints the middle of the rounds.
// The game runs in a worker, or on the page with --query=BONES_WORKER=0, and is watched in either. --cpu=N: a page and a game that many times slower. Chromium slows no worker, so the game
// then runs on the page; its helper threads and the browser's own compilers stay as fast as they are. --net: Mbit/s, --detail: every pipeline and long frame of the last visit.
// Files whose names end in .gzip go out as they are. --page=NAME: another page than index.html. --stay=S: how long a visit lasts (10 s).
import { createServer } from 'node:http'; import { readFileSync, mkdtempSync, rmSync, writeFileSync, existsSync } from 'node:fs'; import { join, extname, resolve } from 'node:path'; import { tmpdir } from 'node:os'
import { gzipSync } from 'node:zlib'; import { createHash } from 'node:crypto'
import { home, launch, ISOLATED } from './browser.mjs'
const opt = {}, games = []; for (const a of process.argv.slice(2)) { const m = /^--([a-z]+)(?:=(.*))?$/.exec(a); if (m) opt[m[1]] = m[2] ?? '1'; else games.push(a) }
if (opt.cpu && !/BONES_WORKER=/.test(opt.query ?? '')) opt.query = [opt.query, 'BONES_WORKER=0'].filter(Boolean).join('&')
const dir = resolve(opt.dir ?? 'build/web'), rounds = +(opt.rounds ?? 3), stay = +(opt.stay ?? 10) * 1000, kinds = opt.cold ? ['cold'] : opt.warm ? ['prime', 'warm'] : ['cold', 'warm']
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.css': 'text/css', '.json': 'application/json' }, kept = new Map()
const srv = createServer((q, r) => { const p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.includes('..')) { r.statusCode = 404; return r.end() }
  const f = join(dir, p.endsWith('/') ? p + (opt.page ?? 'index.html') : p); let k = kept.get(f); if (!k) { if (!existsSync(f)) { r.statusCode = 404; return r.end() } let b = readFileSync(f); if (f.endsWith('host.js')) b = Buffer.from(`if (typeof document === 'undefined') (${spy})()\n${b}`); const z = /\.(gzip|br|mp4|webp|png|jpg)$/.test(f) ? null : gzipSync(b); kept.set(f, k = { b: z ?? b, z: !!z, tag: '"' + createHash('sha1').update(b).digest('hex') + '"' }) }
  if (!opt.alone) for (const h in ISOLATED) r.setHeader(h, ISOLATED[h])
  r.setHeader('cache-control', 'max-age=600'); r.setHeader('etag', k.tag); if (q.headers['if-none-match'] === k.tag) { r.statusCode = 304; return r.end() }
  r.setHeader('content-type', mime[extname(f)] ?? 'application/octet-stream'); if (k.z) r.setHeader('content-encoding', 'gzip'); r.setHeader('content-length', k.b.length); r.end(k.b) }).listen(0, '127.0.0.1')
await new Promise(r => srv.once('listening', r))
// Runs before their own scripts in the page and in the game's worker, where `host.js` brings it along. Both write times of one clock, in ms since 1970; `visit` puts them together.
function spy() {
  if (globalThis.__load) return; const now = () => performance.timeOrigin + performance.now(), L = globalThis.__load = { compile: 0, compiled: 0, start: 0, startAt: 0, modules: 0, wgsl: 0, moduleMs: 0, pipes: [], frames: [], shown: [], beats: [], wrote: 0, wroteMs: 0, long: [], device: 0 }
  const at = L.beats; let prev = 0, count = 0; const beat = () => { const t = now(); if (prev && t - prev > 33) at.push([prev, t - prev]); prev = t; const n = window.bones?.frames ?? 0; if (n !== count) { count = n; L.shown.push(t) } requestAnimationFrame(beat) }; if (globalThis.document) requestAnimationFrame(beat)
  try { new PerformanceObserver(l => { for (const e of l.getEntries()) L.long.push([performance.timeOrigin + e.startTime, e.duration]) }).observe({ type: 'longtask', buffered: true }) } catch {}
  const cs = WebAssembly.compileStreaming; WebAssembly.compileStreaming = async (...a) => { const t = now(), m = await cs.apply(WebAssembly, a); L.compile = now() - t; L.compiled = now(); return m }
  const ins = WebAssembly.instantiate; WebAssembly.instantiate = async (...a) => { const i = await ins.apply(WebAssembly, a), e = (i.instance ?? i).exports; if (!e.bones_start) return i
    const x = { ...e, bones_start: () => { const t = L.startAt = now(), g = e.bones_start(); L.start = now() - t; return g }, bones_frame: g => { const t = now(); try { return e.bones_frame(g) } finally { L.frames.push([t, now() - t]) } } }; return i.instance ? { module: i.module, instance: { exports: x } } : { exports: x } }
  if (globalThis.GPUDevice) { const P = GPUDevice.prototype, name = d => d.compute ? 'c ' + d.compute.entryPoint : `r ${d.vertex.entryPoint} ${d.fragment?.entryPoint ?? ''}`, sizes = new WeakMap()
    const sm = P.createShaderModule; P.createShaderModule = function (d) { const t = now(), m = sm.call(this, d); L.modules++; L.wgsl += d.code.length; L.moduleMs += now() - t; sizes.set(m, [L.modules, d.code.length]); return m }
    for (const k of ['createRenderPipeline', 'createComputePipeline']) { const s = P[k], a = P[k + 'Async']
      P[k] = function (d) { const t = now(), p = s.call(this, d); L.pipes.push([t, now() - t, name(d) + ' SYNC', ...(sizes.get((d.compute ?? d.vertex).module) ?? [])]); return p }
      P[k + 'Async'] = async function (d) { const t = now(), p = await a.call(this, d); L.pipes.push([t, now() - t, name(d), ...(sizes.get((d.compute ?? d.vertex).module) ?? [])]); return p } }
    const rd = GPUAdapter.prototype.requestDevice; GPUAdapter.prototype.requestDevice = async function (...a) { const d = await rd.apply(this, a); L.device ||= now(); return d }
    for (const k of ['writeBuffer', 'writeTexture']) { const f = GPUQueue.prototype[k]; GPUQueue.prototype[k] = function (...a) { const t = now(); f.apply(this, a); L.wroteMs += now() - t; L.wrote += (k === 'writeBuffer' ? a[4] ?? a[2].byteLength : a[1].byteLength) } } }
}
const profile = () => mkdtempSync(join(process.env.TMPDIR || tmpdir(), 'bones-load-'))
const visit = async (game, kept) => {
  const c = await launch((opt.query ?? '').includes('gpu=webgl2'), [], false, kept), p = await c.newPage(); let logs = []
  try {
    p.on('console', m => { if (m.type() === 'error' || opt.log) logs.push(m.text()) }); p.on('pageerror', e => logs.push(e.message)); await p.addInitScript(spy)
    const cdp = await c.newCDPSession(p); let bytes = 0; await cdp.send('Network.enable'); cdp.on('Network.loadingFinished', e => { bytes += e.encodedDataLength })
    if (opt.net) await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 20, downloadThroughput: opt.net * 125000, uploadThroughput: opt.net * 125000 })
    if (opt.cpu) await cdp.send('Emulation.setCPUThrottlingRate', { rate: +opt.cpu })
    await p.goto(`http://127.0.0.1:${srv.address().port}/${game}/?${opt.query ?? ''}`, { waitUntil: 'commit' })
    await p.waitForFunction(() => window.__load?.shown.length, null, { timeout: 90000, polling: 100 }).catch(() => logs.push('no picture'))
    const left = stay - await p.evaluate(() => performance.now()); if (left > 0) await p.waitForTimeout(left)
    const L = await p.evaluate(() => ({ ...window.__load, from: performance.timeOrigin, errors: window.bones?.errors(), threads: window.bones?.threads?.() })), g = await home(p); if (g && g !== p) { const w = await g.evaluate(() => globalThis.__load); for (const k in w) if (Array.isArray(w[k])) L[k].push(...w[k]); else L[k] ||= w[k] }
    for (const k of ['compiled', 'startAt', 'device']) if (L[k]) L[k] -= L.from; for (const k of ['pipes', 'frames', 'beats', 'long']) for (const x of L[k]) x[0] -= L.from; L.shown = L.shown.map(t => t - L.from); return { L, bytes, logs }
  } finally { await c.close() }
}
const sum = l => l.reduce((a, b) => a + b, 0), mid = l => [...l].sort((a, b) => a - b)[l.length >> 1]
const tell = ({ L, bytes, logs }) => { const S = L.shown, first = S[0] ?? NaN, gaps = S.slice(1).map((t, i) => [S[i], t - S[i]]).filter(g => g[0] < stay)
  // Smooth: the picture from which half a second passes without a pause over 33 ms.
  let smooth = NaN; for (let i = 0, from = 0; i < gaps.length; i++) { if (gaps[i][1] > 34) from = i + 1; else if (gaps[i][0] - gaps[from][0] > 500) { smooth = gaps[from][0]; break } }
  const bad = gaps.filter(g => g[1] > 34), P = L.pipes, ends = P.map(p => p[0] + p[1])
  return { kb: bytes / 1024, device: L.device, file: L.compiled, start: L.start, world: sum(L.frames.filter(f => f[0] < 10000 && f[1] > 16).map(f => f[1])), longest: Math.max(0, ...L.frames.map(f => f[1])), modules: L.modules, wgslKB: L.wgsl / 1024, pipes: P.length, pipesEnd: Math.max(0, ...ends), slowest: Math.max(0, ...P.map(p => p[1])), wroteMB: L.wrote / 1048576, first, smooth, pauses: bad.length, worst: Math.max(0, ...bad.map(g => g[1])), paused: sum(bad.map(g => g[1])), errors: (L.errors ?? 1) + logs.length, threads: L.threads } }
const heads = { kb: 'KB', device: 'device', file: 'file', start: 'start', world: 'code', longest: 'longest', modules: 'mods', wgslKB: 'wgslKB', pipes: 'pipes', pipesEnd: 'pipes@', slowest: 'slowest', wroteMB: 'upMB', first: 'first@', smooth: 'smooth@', pauses: 'pauses', worst: 'worst', paused: 'paused', errors: 'errs', threads: 'thr' }, table = {}
console.log('visit'.padEnd(20) + Object.values(heads).map(h => h.padStart(8)).join(''))
for (const g of games) { const got = {}; for (let r = 0; r < rounds; r++) { const kept = profile(); try { for (const k of kinds) { const v = await visit(g, kept); (got[k] ??= []).push(tell(v)); if (v.logs.length) console.error(g, k, v.logs.slice(0, 3)); if (opt.detail && r === rounds - 1 && k !== 'prime') { const L = v.L; console.log(`-- ${g} ${k}\n long frames ` + L.frames.filter(f => f[1] > 25).map(f => `${f[0] | 0}+${f[1] | 0}`).join(' ') + '\n still picture ' + L.shown.slice(1).map((t, i) => [L.shown[i], t - L.shown[i]]).filter(g => g[1] > 34).map(f => `${f[0] | 0}+${f[1] | 0}`).join(' ') + '\n page held ' + L.long.map(f => `${f[0] | 0}+${f[1] | 0}`).join(' ') + '\n' + L.pipes.sort((a, b) => a[0] - b[0]).map(p => `  ${p[0] | 0} +${p[1] | 0} ${p[2]} #${p[3]} ${p[4]}`).join('\n')) } } } finally { rmSync(kept, { recursive: true, force: true }) } }
  for (const k of kinds) if (k !== 'prime') { const o = table[`${g} ${k}`] = Object.fromEntries(Object.keys(heads).map(h => [h, Math.round(mid(got[k].map(v => v[h])))])); console.log(`${g} ${k}`.padEnd(20) + Object.keys(heads).map(h => String(o[h]).padStart(8)).join('')) } }
if (opt.json) writeFileSync(opt.json, JSON.stringify(table)); srv.close(); process.exit(0)
