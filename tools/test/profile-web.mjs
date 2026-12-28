// node tools/test/profile-web.mjs [PART OF A NAME] [page]: the profiler for browsers against loads that are known: a game slowed on purpose on the page thread, on the GPU,
// by what it sends and by one long pause. Needs build/web/render_demo, a game on one thread. It runs in its worker; with `page` on the page.
import { readFileSync } from 'node:fs'
import { sum } from '../../engine/rhi/web/perf-overlay.js'
import { busy, gpuBusy } from '../agent/core.mjs'
import { start } from '../../engine/rhi/web/perf.js'
import { measure, digest, verdict, report, compare, keep, trace, told } from '../agent/profile-web.mjs'
const dir = 'build/web/render_demo', only = process.argv[2] ?? '', query = process.argv[3] === 'page' ? 'BONES_WORKER=0' : '', near = (x, a, b) => x >= a && x <= b
const burn = 'const burn = ms => { const t = performance.now(); while (performance.now() - t < ms); };'
// Scripts for the page before the host is there. perf.js hooks itself in later, so it measures what they do as the browser's or the game's own.
const game = how => `${burn} { const real = WebAssembly.instantiate; WebAssembly.instantiate = async (m, i) => { const r = await real(m, i), X = r.exports ?? r.instance.exports, e = { ...X, bones_frame: g => { ${how}; return X.bones_frame(g) } }; return { exports: e } } }`
// A screen of so many Hz, made up, for this machine has only its own: callbacks come at whole beats and get the beat's time, and whoever is late waits for the next one, as in Chrome.
const RATES = [60, 120, 144, 165], beating = hz => `{ const T = 1000 / ${hz}; let q = [], n = 0, armed = false; const arm = () => { if (!armed) { armed = true; setTimeout(turn, Math.max(0, (n + 1) * T - performance.now())) } }
  const turn = () => { armed = false; if (performance.now() < (n + 1) * T) return arm(); n++; const l = q; q = []; for (const f of l) f(n * T); n = Math.max(n, Math.floor(performance.now() / T)) }; globalThis.requestAnimationFrame = f => { q.push(f); n = Math.max(n, Math.floor(performance.now() / T)); arm(); return 0 } }`
const LOADS = {
  calm: undefined,
  game: game('burn(25)'),
  pause: game('if (globalThis.playing && !globalThis.paused) { globalThis.paused = true; burn(150) }'),
  // Work inside a pass that the game times itself: as many rounds as take this machine's GPU 60 ms, found before the game begins.
  // Only some frames are timed, so the pass is known in the others by its number among the compute passes since the last submit.
  // 54 is where `bloom` begins (slot 28 of perf.js): one that is there in every picture. Lamps that stand still are not sorted again, so `light cells` is not.
  // Between two timed frames may lie 1.3 seconds: the case plays for four, or it could see none.
  // No submit does more rounds than one that was measured, and that one took under 60 ms with half as many. What the card does beside it at the start makes the load too small, never too large.
  // Should the first picture with it take over 200 ms all the same, or any under 30, it is measured again, three times at most. Later ones wait for each other, so their 200 ms say nothing.
  gpu: `{ const D = GPUDevice.prototype, E = GPUCommandEncoder.prototype, begin = E.beginComputePass, make = D.createBuffer, send = GPUQueue.prototype.submit, done = GPUQueue.prototype.onSubmittedWorkDone; let heavy, group, n = 0, at = -1, nth = 0, loaded = false, fit, tries = 0, first = false
    const start = async d => { const m = d.createShaderModule({ code: '@group(0) @binding(0) var<storage, read_write> o: array<u32>; @compute @workgroup_size(64) fn a(@builtin(global_invocation_id) g: vec3u) { var x = g.x + o[g.x % 64u]; for (var k = 0u; k < 20000u; k++) { x ^= x << 13u; x ^= x >> 17u; x ^= x << 5u; } o[g.x % 64u] = x; }' }), p = d.createComputePipeline({ layout: 'auto', compute: { module: m } }), g = d.createBindGroup({ layout: p.getBindGroupLayout(0), entries: [{ binding: 0, resource: { buffer: make.call(d, { size: 256, usage: 128 }) } }] })
      const once = k => { const c = d.createCommandEncoder(), P = begin.call(c); P.setPipeline(p); P.setBindGroup(0, g); for (let i = 0; i < k; i++) P.dispatchWorkgroups(1000); P.end(); send.call(d.queue, [c.finish()]); return d.queue.onSubmittedWorkDone() }
      await once(1); const time = async k => { let t = 1e9; for (let i = 0; i < 3; i++) { const from = performance.now(); await once(k); t = Math.min(t, performance.now() - from) } return t }; heavy = p; group = g
      fit = async () => { n = 0; tries++; let k = 1, t; while ((t = await time(k)) <= 60 && k < 4096) k *= 2; first = true; n = Math.min(k, Math.ceil(k * 60 / t)) }; await fit() }
    let begun; GPUQueue.prototype.submit = function (l) { nth = 0; const from = performance.now(), r = send.call(this, l); if (loaded) { const one = first; first = false; done.call(this).then(() => { const took = performance.now() - from; if (n && tries < 4 && (took < 30 || one && took > 200)) return fit() }).catch(() => {}) } loaded = false; return r }; D.createBuffer = function (d) { begun ??= start(this); return make.call(this, d) }
    E.beginComputePass = function (d) { const P = begin.call(this, d), k = nth++; if (d?.timestampWrites?.beginningOfPassWriteIndex === 54) at = k; if (n && k === at) { loaded = true; P.setPipeline(heavy); P.setBindGroup(0, group); for (let i = 0; i < n; i++) P.dispatchWorkgroups(1000) } return P } }`,
  upload: `{ const D = GPUDevice.prototype, make = D.createBuffer, Q = GPUQueue.prototype, send = Q.submit, bytes = new Uint8Array(48 << 20); let b; Q.submit = function (l) { if (globalThis.device9 && !(globalThis.k9 = ((globalThis.k9 ?? 0) + 1) % 3)) { b ??= make.call(globalThis.device9, { size: bytes.length, usage: 8 }); this.writeBuffer(b, 0, bytes) } return send.call(this, l) }; D.createBuffer = function (d) { globalThis.device9 = this; return make.call(this, d) } }`
}
let bad = 0, late = 0; const say = (name, ok, why, time) => { if (!ok) time ? late++ : bad++; console.log(`${ok ? 'ok  ' : time ? 'SLOW' : 'FAIL'} ${name}${ok ? '' : ': ' + why}`) }
let broken = false
// perf.js alone, with a clock, a screen and a card that are made up. It gives what perf.js says of a game that works `page` ms on the page and `gpu` ms on the card for each picture.
// `load`: so many beats before the game begins. `catches`: a callback that is late comes at once, with the time of the last beat, else at the next beat. `told`: the card tells its times. `whole`: the browser rounds to ms.
const made = async (load, rounds, { catches = false, told = true, whole = false } = {}) => {
  const G = globalThis, was = {}, put = (k, v) => { was[k] = Object.getOwnPropertyDescriptor(G, k); Object.defineProperty(G, k, { value: v, configurable: true, writable: true }) }, clock = performance.now; let t = 1000, q = [], end = 0, span = 0, last = 0; performance.now = () => t
  class Encoder { beginRenderPass() { } finish() { } resolveQuerySet() { } copyBufferToBuffer() { } } class Queue { submit() { } } class Canvas { getCurrentTexture() { } }
  class Device { queue = new Queue; createCommandEncoder() { return new Encoder } createBuffer() { return { mapAsync: async () => { }, getMappedRange: () => BigUint64Array.of(BigInt(Math.round((end - span) * 1e6)), BigInt(Math.round(end * 1e6))).buffer, unmap() { } } } }
  put('GPUCommandEncoder', Encoder); put('GPUQueue', Queue); put('GPUDevice', Device); put('GPUCanvasContext', Canvas); put('requestAnimationFrame', f => { q.push(f) })
  try {
    const p = start(), canvas = new Canvas, perf = p.join({ device: new Device, late: () => 0, loading: () => false, memory: () => 0, errors: () => 0, threads: () => 1, size: () => [1, 1] }); let page = 0, gpu = 0, out
    const g = p.game({ bones_frame: () => { t += page; end = Math.max(end, t) + gpu; span = gpu; if (told) new Encoder().beginRenderPass({ timestampWrites: { querySet: { count: 2 }, beginningOfPassWriteIndex: 0 } }); canvas.getCurrentTexture() } }), loop = () => { g.bones_frame(0); G.requestAnimationFrame(loop) }
    const play = async (hz, n) => { const T = 1000 / hz; for (let i = 0; i < n; i++) { const free = Math.max(t, end), k = Math.floor(free / T + 1e-6), late = catches && end <= t && k * T > last + T / 2; last = (late ? k : k + 1) * T; t = Math.max(t, last); const l = q; q = []; for (const f of l) f(whole ? Math.round(last) : last); for (let j = 0; j < 4; j++) await null } }
    if (load) await play(rounds[0][0], load); G.requestAnimationFrame(loop)
    for (const [hz, a, b] of rounds) { page = a; gpu = b; await play(hz, 20); perf(); await play(hz, 300); out = perf() }
    return digest({ ...out, frames: out.frames.slice(20) })
  } finally { performance.now = clock; for (const k in was) if (was[k]) Object.defineProperty(G, k, was[k]); else delete G[k] }
}
const run = async (slow, o = {}) => { const m = await measure(dir, { seconds: 2, cold: true, slow, query, ...o }), d = digest(m); broken ||= !!(m.gpuErrors || m.errors.length); return { m, d, v: verdict(d), says: report(d, 'render_demo') } }
// On a crowded machine the page waits for a processor inside the browser's count and outside ours, and the card works for others: then only what always holds is asked.
const crowded = () => { const why = busy() || gpuBusy(); if (why) console.log('note: ' + why); return !!why }
// Only seven or eight pictures of these two seconds are timed on the card, eleven or twelve passes each: 80 to 96 in eight runs. (Up to 0.7 they were 103 to 148: all four lamps' shadows were drawn anew in every picture, now only those that would differ.) Five such pictures are enough to see that a trace holds them.
const calmly = async () => {
  const { m, d, v, says } = await run(LOADS.calm, { traced: true }), t = told(m), sum = m.frames.every(f => Math.abs(['game', 'encode', 'upload', 'submit', 'present', 'host'].reduce((s, k) => s + f[k], 0) - f.page) < 0.02), l = JSON.parse(trace(m, 'x')).traceEvents, gpu = l.filter(e => e.pid === 1 && e.tid === 4 && e.ph === 'X').length
  calm = d; return sum && !m.gpuErrors && !m.errors.length && (Math.abs(t - d.page.avg) < Math.max(0.4, d.page.avg * 0.35) || crowded() && t > d.page.avg) && gpu > 50 && l.some(e => e.name === 'FireAnimationFrame') && d.fps > 20 && d.page.p50 < 8 && says.split('\n').length < 45 && ['nothing', 'pacing', 'loading'].includes(v.by) || `${sum} ${t} ${gpu}\n${says}`
}
// The next picture comes at the first beat after the work, or at the one behind it, however long a beat is: on average, for a browser that catches up gives beats of one and of two by turns.
// Chrome without a window has no screen and beats by a timer, on Windows every 17 or 18 ms: 56 to 60 Hz.
const slowed = (d, v, hz) => v.by === 'the page thread' && near(d.hz / hz, .9, 1.1) && near(d.parts.game.p50, 25, 32) && near(1000 / d.asked, 25, d.page.p50 + 2000 / hz)
const cases = {
  'the names of the timers are those of engine/agent': async () => { const text = readFileSync('engine/agent/profile.blood', 'utf8'), perf = readFileSync('engine/rhi/web/perf.js', 'utf8'), ours = Object.fromEntries([...text.matchAll(/\((\d+)u64, "([^"]+)"\)/g)].map(m => [m[1], m[2]])), theirs = Object.fromEntries([...perf.slice(0, perf.indexOf('for (let i')).matchAll(/(\d+): '([^']+)'/g)].map(m => [m[1], m[2]])); return Object.keys(ours).length > 30 && JSON.stringify(ours) === JSON.stringify(theirs) || JSON.stringify([ours, theirs]) },
  'the panel says when a browser rounds GPU times, and only then': async () => { const say = step => sum(Array.from({ length: 30 }, (_, i) => { const v = .3 + i * .0137, p = step ? Math.round(Math.round(v / step) * step * 1000) / 1000 : Math.round(v * 1000) / 1000; return { gap: 16.7, game: 1, page: 2, gpu: p, passes: { 1: p }, calls: { draws: 1, bytes: 1, submits: 1 } } }), 60).rough; return say(.1) && say(.065536) && !say(0) || `${say(.1)} ${say(.065536)} ${say(0)}` },
  'a slow game is not taken for a slower screen, nor a slower screen for a slow game, at any rate': async () => { const bad = [], see = async (what, load, rounds, o, ok) => { const d = await made(load, rounds, o), v = verdict(d).by; if (!ok(d, v)) bad.push(`${what} ${JSON.stringify(o)}: ${d.hz} Hz, ${v}, a picture every ${d.gap.p50.toFixed(1)} ms`) }
    for (const hz of [30, 50, 60, 75, 90, 120, 144, 165, 240]) { const T = 1000 / hz
      for (const o of [{}, { catches: true }, { told: false }, { whole: true }]) {
        for (const load of [12, 0]) await see(`light at ${hz}, ${load} beats before`, load, [[hz, T * .1, T * .1]], o, (d, v) => d.hz === hz && v === 'nothing')
        for (const page of [T * .7, 25, 40]) await see(`${page.toFixed(1)} ms of the page at ${hz}`, 12, [[hz, page, 1]], o, (d, v) => d.hz === hz && v === (page < T ? 'nothing' : 'the page thread'))
        // Measured from the middle of the game on, nobody can know the rate: two beats of 120 Hz are one of 60. That the game is slow is seen all the same.
        if (hz > 50) await see(`40 ms of the page at ${hz}, from the middle`, 0, [[hz, 40, 1]], o, (d, v) => d.hz >= 50 && v === 'the page thread') }
      for (const o of [{}, { told: false }]) await see(`40 ms of the card at ${hz}`, 12, [[hz, 1, 40]], o, (d, v) => d.hz === hz && (!d.gpu || v === 'the GPU')) }
    // As Chrome did here without a window, when a game was slow from its first picture on: beats of 18 and of 36 ms by turns, now more of these and now of those.
    for (const page of [19, 22, 26, 28, 32]) await see(`${page} ms of the page at 56, from the middle`, 0, [[56, page, 1]], { catches: true }, (d, v) => d.hz === 56 && v === 'the page thread')
    // The window goes to another screen.
    for (const [a, b] of [[144, 60], [60, 144], [120, 60], [165, 75]]) for (const page of [1, 40]) await see(`from ${a} to ${b} with ${page} ms`, 12, [[a, 1, 1], [b, 1, 1], [b, page, 1]], {}, (d, v) => d.hz === b && v === (page > 1 ? 'the page thread' : 'nothing'))
    return bad.join('\n') || true },
  'a calm game is held up by nothing, its parts are its whole, and the browser counts the same': calmly,
  'a slow game is the page thread, by as much as it was slowed': async () => { const { d, v, says } = await run(LOADS.game); return slowed(d, v, calm?.hz ?? d.hz) || says },
  'and so it is on screens of 60, 120, 144 and 165 Hz, which are made up here': async () => { const bad = []; for (const l of [RATES.slice(0, 2), RATES.slice(2)]) await Promise.all(l.map(async hz => { const { d, v, says } = await run(beating(hz) + LOADS.game); if (!slowed(d, v, hz)) bad.push(`${hz} Hz: ${says}`) })); return bad.join('\n') || true },
  'a slow pass is the GPU, with the name of the pass': async () => { const { d, v, says } = await run(LOADS.gpu, { seconds: 4 }); return v.by === 'the GPU' && /bloom/.test(v.text) && d.parts.game.p50 < 8 && (d.busy > .9 || crowded()) || says },
  'a page that waits in submit for a full GPU is not to blame': async () => { if (!calm) return 'there was no calm run'; const d = structuredClone(calm); d.late = 1; d.fps = 7; d.busy = 1; d.gpu.p50 = 94; d.passes.bloom.p50 = d.own.bloom.p50 = 88; d.parts.submit.p50 = 134; d.page.p50 = 136; const full = verdict(d); d.busy = .4; d.gpu.p50 = 5; return full.by === 'the GPU' && /bloom/.test(full.text) && verdict(d).by === 'the page thread' || JSON.stringify([full, verdict(d)]) },
  'much sent is named with its bytes': async () => { const { d, says } = await run(LOADS.upload); return d.calls.bytes.max > 48 << 20 && Object.keys(d.parts).toSorted((a, b) => d.parts[b].p95 - d.parts[a].p95)[0] === 'upload' || says },
  'one pause is found, with what ran in it': async () => { const { d, says } = await run(LOADS.pause), p = d.long.find(l => l.ms > 120); return p && /^the game 1\d\d ms/.test(p.what) || says },
  'what grew is a regression, and the same run is none': async () => { if (!calm) return 'there was no calm run'; const old = keep(calm), worse = structuredClone(calm); worse.parts.encode.p50 += 3; worse.calls.draws.p50 = worse.calls.draws.p50 * 2 + 20; const drift = structuredClone(calm); drift.parts.game.p50 += .9; const r = compare(old, worse), little = compare(old, drift); return !little.bad && compare(old, worse, true, false).bad === 1 && /less than 1.5 ms.*the game/.test(little.text) && !compare(old, calm).bad && r.bad === 2 && /writing commands/.test(r.text) && /draws/.test(r.text) || r.text },
  // Measured on an Apple M5: `post` and `final` begin with `bloom` on the card's clock and end after it, for they wait for its picture.
  'a pass that only waited for another is not the dearest': async () => { if (!calm) return 'there was no calm run'
    const calls = Object.fromEntries(Object.keys(calm.calls).map(k => [k, 1])), spans = { 1: [0, 1.2], 2: [1, 59.3], 3: [1, 60.7], 4: [1.1, 60.8] }, frames = Array.from({ length: 20 }, (_, i) => ({ n: i, at: i * 65, gap: 65, page: 1, game: 1, encode: 0, upload: 0, submit: 0, present: 0, host: 0, gpu: 61.9, late: false, calls, passes: Object.fromEntries(Object.entries(spans).map(([k, s]) => [k, s[1]])), spans: Object.fromEntries(Object.entries(spans).map(([k, [a, l]]) => [k, [a + i * 65, l]])) }))
    const d = digest({ info: { hz: 60 }, slots: { 1: 'opaque', 2: 'bloom', 3: 'post', 4: 'final' }, frames, load: [], long: [] }), v = verdict(d); return v.by === 'the GPU' && /dearest is "bloom" with 59\.\d ms/.test(v.text) && near(d.own.final.p50, 0, 2) && d.passes.final.p50 > 60 || JSON.stringify([v, d.own]) },
}
let calm
// A load that was measured as another is the machine's fault until it is alone: exit code 75 when nothing else is wrong. An error is one at once.
const check = async n => { let threw = false; const r = await cases[n]().catch(e => { threw = true; return e.stack }); say(n, r === true, r, !threw && !broken && n !== rates && ([still, slow, fed, gpu, sent, pause].includes(n) || !calm)) }, [names, rounded, rates, still, slow, fed, gpu, waits, sent, pause, grew, waited] = Object.keys(cases), one = async (...l) => { await Promise.all(l.filter(n => n.includes(only)).map(check)) }
// Those that load only the page thread run beside each other; a load on the GPU would be felt by all. Windows took the card away from every program, three times, around a run of that case.
const spare = process.platform === 'win32' && process.env.BONES_OVERLOAD !== '1'
await one(rates); await one(names, rounded, still); await one(slow, pause); await one(fed); await one(sent); if (!spare) await one(gpu); else if (gpu.includes(only)) console.log(`left out: ${gpu}: on Windows only with BONES_OVERLOAD=1, see docs/WINDOWS.md`); await one(waits, grew, waited)
process.exit(bad ? 1 : late ? 75 : 0)
