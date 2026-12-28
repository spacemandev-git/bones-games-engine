// node tools/profile-cpu.mjs GAME [QUERY] [THREADS=1] [SLOW=1] [SECONDS=4] [TOP=10] [SIZE=1280x720] [SETTLE=4] [JSON=1]
// What the wasm of a game does in Chromium: own time by function while the world is built and in the frames after it, and how often a
// frame asks for memory. SLOW=4 slows the processor four times, as a weak laptop would be. The build must keep its names:
//   BONES_KEEP_NAMES=1 tools/build-web.sh GAME build/names/GAME && node tools/profile-cpu.mjs GAME
// It runs on the page (BONES_WORKER=0), where the profiler sees it. The game sees no input. Compare only runs from one machine, taken in turns, and see docs/PERFORMANCE.md.
import { createServer } from 'node:http'; import { readFileSync, existsSync } from 'node:fs'; import { join, extname } from 'node:path'; import { launch, ISOLATED } from './browser.mjs'
const args = process.argv.slice(2), game = args.shift(), set = { THREADS: 1, SLOW: 1, SECONDS: 4, TOP: 10, SIZE: '1280x720', SETTLE: 4 }; let query = ''
for (const a of args) { const m = /^(THREADS|SLOW|SECONDS|TOP|SIZE|SETTLE|JSON|CALLERS|DIR)=(.*)$/.exec(a); if (m) set[m[1]] = m[2]; else query = a }
const root = set.DIR ?? join(import.meta.dirname, '../build/names', game ?? '')
if (!game || !existsSync(join(root, 'game.wasm'))) { console.error('usage: BONES_KEEP_NAMES=1 tools/build-web.sh GAME build/names/GAME, then node tools/profile-cpu.mjs GAME [QUERY] [THREADS=1] [SLOW=1] [SECONDS=4] [TOP=10]'); process.exit(2) }

/** The same module, which counts the calls of the functions that hand out memory in globals of its own. */
function counting(b) {
  let p = 8; const num = () => { let r = 0, s = 0, x; do { x = b[p++]; r += (x & 127) * 2 ** s; s += 7 } while (x & 128); return r }, str = () => { const l = num(); p += l; return b.toString('latin1', p - l, p) }
  const leb = n => { const o = []; do { o.push(n % 128 | (n > 127 ? 128 : 0)); n = Math.floor(n / 128) } while (n); return o }, parts = []
  while (p < b.length) { const id = b[p++], n = num(); parts.push({ id, at: p, end: p + n }); p += n }
  const funcs = {}; let imports = 0, globals = 0
  for (const s of parts) { p = s.at
    if (s.id === 2) for (let n = num(); n--;) { str(); str(); const k = b[p++]; if (k === 0) { num(); imports++ } else if (k === 2) { const f = num(); num(); if (f & 1) num() } else if (k === 3) { p += 2; globals++ } else { p++; const f = num(); num(); if (f & 1) num() } }
    if (s.id === 6) globals += num()
    if (s.id === 0 && str() === 'name') while (p < s.end) { const k = b[p++], n = num(), end = p + n; if (k === 1) for (let c = num(); c--;) { const i = num(), n = str(); if (/^(malloc|calloc|realloc|posix_memalign)$/.test(n)) funcs[i - imports] = n }; p = end } }
  const list = Object.keys(funcs), out = [b.subarray(0, 8)], put = (id, ...bodies) => { const c = Buffer.concat(bodies); out.push(Buffer.from([id, ...leb(c.length)]), c) }
  for (const s of parts) { p = s.at
    if (s.id === 6) { const n = num(); put(6, Buffer.from(leb(n + list.length)), b.subarray(p, s.end), Buffer.from(list.flatMap(() => [0x7f, 1, 0x41, 0, 0x0b]))) }
    else if (s.id === 7) { const n = num(); put(7, Buffer.from(leb(n + list.length)), b.subarray(p, s.end), ...list.map((f, i) => { const name = 'count_' + funcs[f]; return Buffer.from([name.length, ...Buffer.from(name), 3, ...leb(globals + i)]) })) }
    else if (s.id === 10) { const n = num(), all = [Buffer.from(leb(n))]; for (let i = 0; i < n; i++) { const from = p, len = num(), body = p; p += len; const at = list.indexOf(String(i)); if (at < 0) { all.push(b.subarray(from, p)); continue }
      p = body; for (let g = num(); g--;) { num(); p++ } const head = b.subarray(body, p), g = leb(globals + at), add = Buffer.from([0x23, ...g, 0x41, 1, 0x6a, 0x24, ...g]), c = Buffer.concat([head, add, b.subarray(p, body + len)]); p = body + len; all.push(Buffer.from(leb(c.length)), c) } put(10, ...all) }
    else put(s.id, b.subarray(s.at, s.end)) }
  return Buffer.concat(out)
}
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.wasm': 'application/wasm' }, kept = new Map()
const srv = createServer((q, r) => { try { const p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.includes('..')) throw 0; const f = join(root, p === '/' ? 'index.html' : p); if (!kept.has(f)) { const b = readFileSync(f); kept.set(f, p === '/game.wasm' && +set.THREADS === 1 ? counting(b) : b) } for (const k in ISOLATED) r.setHeader(k, ISOLATED[k]); r.setHeader('content-type', mime[extname(f)] || 'application/octet-stream'); r.end(kept.get(f)) } catch { r.statusCode = 404; r.end() } }).listen(0, '127.0.0.1')
await new Promise(r => srv.once('listening', r))
const b = await launch(), [width, height] = set.SIZE.split('x').map(Number), page = await b.newPage({ viewport: { width, height } }), cdp = await page.context().newCDPSession(page)
const trouble = []; page.on('pageerror', e => trouble.push(e.message))
// Wraps what the game exports: how long each frame takes, and the part of it that is spent in the host.
await page.addInitScript(() => {
  const own = WebAssembly.instantiate, cpu = window.cpu = { frames: [], start: 0 }
  WebAssembly.instantiate = async (m, i) => { const x = await own.call(WebAssembly, m, i); if (!x.exports?.bones_frame) return x
    const e = { ...x.exports }, counts = Object.keys(e).filter(k => k.startsWith('count_')), asked = () => counts.reduce((a, k) => a + e[k].value, 0)
    e.bones_start = (...a) => { const t = performance.now(), n = asked(), r = x.exports.bones_start(...a); cpu.start = performance.now() - t; cpu.startAllocs = asked() - n; return r }
    e.bones_frame = (...a) => { const t = performance.now(), n = asked(); try { return x.exports.bones_frame(...a) } finally { cpu.frames.push([performance.now() - t, asked() - n]) } }
    return { exports: e } } })
await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 100 }); if (+set.SLOW > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: +set.SLOW })
const short = t => t.split(' = ').map(s => s.replace(/^wasm-function\[(\d+)\]$/, 'f$1').replace(/^blood\$[a-z0-9_]+?_(?=[a-z0-9]+\.)/, '').replace(/\$[0-9a-f]*$/, '')).join(' = ') // functions that were the same are one (tools/wasm/fold.mjs)
/** Own time by function in ms, from a profile of the page's thread. */
function own(profile) {
  const node = new Map(profile.nodes.map(n => [n.id, n])), up = new Map(); for (const n of profile.nodes) for (const c of n.children ?? []) up.set(c, n)
  const by = {}, sort = { wasm: 0, host: 0, browser: 0, garbage: 0 }, callers = {}
  profile.samples.forEach((id, i) => { const n = node.get(id), f = n.callFrame, ms = Math.max(profile.timeDeltas[i + 1] ?? 0, 0) / 1000; if (f.functionName === '(idle)' || f.functionName === '(root)') return
    const wasm = /^wasm:|\.wasm(\?|$)/.test(f.url), kind = wasm ? 'wasm' : f.functionName === '(garbage collector)' ? 'garbage' : f.url ? 'host' : 'browser'; sort[kind] += ms; if (!wasm) return
    const name = short(f.functionName); by[name] = (by[name] ?? 0) + ms
    if (set.CALLERS && name.includes(set.CALLERS)) { let s = '', q = up.get(id); for (let k = 0; k < 4 && q; k++, q = up.get(q.id)) s += ' < ' + short(q.callFrame.functionName); callers[s] = (callers[s] ?? 0) + ms } })
  return { by: Object.entries(by).sort((a, b) => b[1] - a[1]), sort, callers: Object.entries(callers).sort((a, b) => b[1] - a[1]) }
}
const med = (a, q = .5) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor((s.length - 1) * q)] ?? 0 }, f2 = x => x.toFixed(x < 10 ? 2 : 1)
let out
try {
  await cdp.send('Profiler.start'); await page.goto(`http://127.0.0.1:${srv.address().port}/?${query}&BONES_WORKER=0&BONES_THREADS=${set.THREADS}`)
  await page.waitForFunction(() => window.bones?.frames > 3 && !bones.busy() || document.getElementById('m')?.style.display === 'grid', null, { timeout: 180000, polling: 200 })
  if (!await page.evaluate(() => window.bones?.frames > 3)) throw Error('stopped: ' + await page.evaluate(() => document.getElementById('m').textContent))
  await page.waitForTimeout(+set.SETTLE * 1000); const load = own((await cdp.send('Profiler.stop')).profile), first = await page.evaluate(() => ({ start: cpu.start, allocs: cpu.startAllocs, frames: cpu.frames.length, worst: Math.max(...cpu.frames.map(f => f[0])) }))
  // First without the profiler, which costs time itself.
  const rest = await page.evaluate(async ms => { cpu.frames.length = 0; const f = bones.frames, t = performance.now(); await new Promise(r => setTimeout(r, ms)); return { fps: (bones.frames - f) * 1000 / (performance.now() - t), frames: cpu.frames } }, +set.SECONDS * 1000)
  await cdp.send('Profiler.start'); const n = await page.evaluate(async ms => { cpu.frames.length = 0; await new Promise(r => setTimeout(r, ms)); return cpu.frames.length }, +set.SECONDS * 1000), live = own((await cdp.send('Profiler.stop')).profile)
  out = { game, query, threads: await page.evaluate(() => bones.threads()), slow: +set.SLOW, errors: await page.evaluate(() => bones.errors()), start: first, fps: rest.fps, frame: med(rest.frames.map(f => f[0])), frame95: med(rest.frames.map(f => f[0]), .95), allocs: med(rest.frames.map(f => f[1])),
    wasm: live.sort.wasm / n, host: live.sort.host / n, browser: live.sort.browser / n, garbage: live.sort.garbage / n, top: live.by.slice(0, +set.TOP).map(([k, v]) => [k, v / n]), callers: live.callers.slice(0, 12).map(([k, v]) => [k, v / n]), load: { wasm: load.sort.wasm, host: load.sort.host, top: load.by.slice(0, +set.TOP), callers: load.callers.slice(0, 12) } }
} catch (e) { console.error(`${game}: ${e.message} ${trouble.join(' ')}`); process.exitCode = 1 } finally { await b.close(); srv.close() }
if (out && set.JSON) console.log(JSON.stringify(out))
else if (out) {
  console.log(`${game} ${query}: ${out.threads} thread${out.threads > 1 ? 's' : ''}, ${out.slow > 1 ? out.slow + ' times slower, ' : ''}${width}x${height}, ${out.errors} GPU errors`)
  console.log(`a frame: ${f2(out.frame)} ms in the game (95 %: ${f2(out.frame95)}), of that about ${f2(out.wasm)} wasm and ${f2(out.host)} host; ${out.fps.toFixed(0)} fps${out.threads > 1 ? '' : `, asks for memory ${out.allocs} times`}`)
  for (const [k, v] of out.top) console.log(`  ${f2(v).padStart(7)} ms  ${k}`); for (const [k, v] of out.callers) console.log(`  ${f2(v).padStart(7)} ms     ${k}`)
  console.log(`building the world: ${f2(out.load.wasm)} ms wasm, ${f2(out.load.host)} ms host; bones_start ${f2(out.start.start)} ms${out.threads > 1 ? '' : `, ${out.start.allocs} times memory`}; longest frame ${f2(out.start.worst)} ms`)
  for (const [k, v] of out.load.top) console.log(`  ${f2(v).padStart(7)} ms  ${k}`); for (const [k, v] of out.load.callers) console.log(`  ${f2(v).padStart(7)} ms     ${k}`)
}
