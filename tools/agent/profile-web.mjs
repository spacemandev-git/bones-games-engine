// Plays a web build in Chrome and says where the time went: tools/profile-web.mjs, `bones profile GAME --web` and the tests.
// The numbers come from `window.bones.perf()` (engine/rhi/web/perf.js, docs/PERFORMANCE.md), and for a trace from the browser's own tracing.
import { createServer } from 'node:http'
import { readFileSync, realpathSync } from 'node:fs'
import { join, extname, sep } from 'node:path'
import { launch, everywhere, home, ISOLATED } from '../browser.mjs'
import { Refusal, sleep } from './core.mjs'
import { compile, fromFile, isFile, EV } from './script.mjs'
import { stats } from './profile.mjs'

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.wasm': 'application/wasm' }, PARTS = ['game', 'encode', 'upload', 'submit', 'present', 'host']
/// What is played when nobody says: past a title, then a walk with turns, and something for the hands.
const WALK = 'press Enter, wait 0.3s, down W, look right 40 1.5s, press Space, look left 80 2s, hold D 0.7s, look right 40 1.5s, hold Shift 1.5s, click, hold A 0.7s, look left 30 1s, up W, hold S 1s'

/// A web server for one folder, with the headers that let a game use several threads.
export async function serve(dir) {
  const root = realpathSync(dir), srv = createServer((q, r) => {
    try {
      const p = decodeURIComponent(new URL(q.url, 'http://x').pathname), f = realpathSync(join(root, p === '/' ? 'index.html' : p)); if (!f.startsWith(root + sep)) throw 0
      const b = readFileSync(f); for (const k in ISOLATED) r.setHeader(k, ISOLATED[k]); r.setHeader('content-type', MIME[extname(f)] || 'application/octet-stream'); r.setHeader('cache-control', 'max-age=3600'); r.end(b)
    } catch { r.statusCode = 404; r.end() }
  }).listen(0, '127.0.0.1'); await new Promise(r => srv.once('listening', r)); return { home: `http://127.0.0.1:${srv.address().port}/`, close: () => srv.close() }
}

/// In the page: plays events of tools/agent/script.mjs as a keyboard and a mouse would send them, 60 ticks a second, again and again until `stop`.
const PLAYER = ([events, length, [W, H]]) => {
  const NAMED = { 40: 'Enter', 41: 'Escape', 42: 'Backspace', 43: 'Tab', 44: 'Space', 45: 'Minus', 46: 'Equal', 54: 'Comma', 55: 'Period', 56: 'Slash', 79: 'ArrowRight', 80: 'ArrowLeft', 81: 'ArrowDown', 82: 'ArrowUp', 224: 'ControlLeft', 225: 'ShiftLeft', 226: 'AltLeft', 229: 'ShiftRight' }
  const code = k => NAMED[k] ?? (k < 30 ? 'Key' + String.fromCharCode(61 + k) : k < 40 ? 'Digit' + (k - 29) % 10 : 'F' + (k - 57)), c = document.getElementById('c'), r = c.getBoundingClientRect(), t0 = performance.now(), at = { x: r.width / 2, y: r.height / 2 }; let i = 0, round = 0, held = 0
  const mouse = (type, x, y) => c.dispatchEvent(new PointerEvent(type, { pointerId: 1, pointerType: 'mouse', bubbles: true, buttons: held, clientX: r.left + at.x, clientY: r.top + at.y, movementX: x, movementY: y }))
  const send = e => { switch (e.kind) {
    case 1: case 2: dispatchEvent(new KeyboardEvent(e.kind === 1 ? 'keydown' : 'keyup', { code: code(e.code), key: code(e.code).replace(/^Key|^Digit/, '').toLowerCase() })); break
    case 3: at.x = e.x * r.width / W; at.y = e.y * r.height / H; mouse('pointermove', 0, 0); break
    case 4: mouse('pointermove', e.x, e.y); break
    case 5: held = [0, 1, 4, 2][e.code] ?? 1; mouse('pointerdown', 0, 0); break
    case 6: held = 0; mouse('pointerup', 0, 0); break
    case 7: c.dispatchEvent(new WheelEvent('wheel', { deltaX: -e.x * 100, deltaY: -e.y * 100, cancelable: true })); break } }
  const go = () => { if (!events.length) return; const t = (performance.now() - t0) * .06; while (events[i].t + round * length <= t) { send(events[i++]); if (i === events.length) { i = 0; round++ } } }
  const timer = setInterval(go, 8); window.stopPlaying = () => { clearInterval(timer); for (const e of events) if (e.kind === 1) send({ ...e, kind: 2 }) }
  return t0
}

/// Plays `dir` and gives { info, load, slots, frames, long, first, errors, gpuErrors, … }: `frames` those that were played after the start, `start` those before.
/// `slow` is a script that runs before anything else, on the page and in the game's worker, which the tests use to make a game slow on purpose.
export async function measure(dir, { seconds = 10, size = '1280x720', dpr = 1, query = '', cold = false, traced = false, headed = false, play, wait = 60, slow, signal } = {}) {
  const [width, height] = size.split('x').map(Number), input = play === undefined ? compile(WALK) : isFile(play) ? fromFile(play) : compile(play), kept = input.events.filter(e => e.kind <= EV.wheel)
  // The driver keeps shaders of its own on the disk. On a first visit it has none.
  const was = process.env.__GL_SHADER_DISK_CACHE; if (cold) process.env.__GL_SHADER_DISK_CACHE = '0'
  const old = /gpu=webgl2/.test(query), srv = await serve(dir), b = await launch(old, ['--enable-webgpu-developer-features', '--enable-precise-memory-info', '--disable-background-timer-throttling'], headed); if (cold) { if (was === undefined) delete process.env.__GL_SHADER_DISK_CACHE; else process.env.__GL_SHADER_DISK_CACHE = was }
  const stop = () => b.close().catch(() => {}); signal?.addEventListener('abort', stop)
  try {
    const context = await b.newContext({ viewport: { width, height }, deviceScaleFactor: dpr }), errors = [], address = `${srv.home}?${new URLSearchParams([...new URLSearchParams(query), ['BONES_PROFILE', '1'], ['BONES_OVERLAY', '0']])}`
    const visit = async () => {
      const p = await context.newPage(); p.on('pageerror', e => errors.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/404/.test(m.text())) errors.push(m.text()) }); if (slow) await everywhere(p, slow)
      const t = Date.now(); await p.goto(address)
      for (;;) { const s = await p.evaluate(() => { const m = document.getElementById('m'); return { up: !!window.bones?.perf, frames: window.bones?.frames ?? 0, says: m?.style.display === 'grid' ? m.textContent : '' } }); if (s.says) throw new Refusal(`the game stopped: ${s.says}`); if (s.up && s.frames > 5) break; if (Date.now() - t > wait * 1000) throw new Refusal(`no picture after ${wait} s`, errors[0] ?? 'look at the page: tools/profile-web.mjs GAME --headed'); await sleep(100) }
      return p }
    // A game packs what it made for the next visit after its first half second, one result a picture, and the page writes it a second later. Whoever leaves before finds nothing kept.
    if (!cold) { const p = await visit(); await sleep(4000); await p.close() }
    const page = await visit(), take = () => page.evaluate(() => bones.perf()), all = { frames: [], long: [] }, add = r => { all.frames.push(...r.frames); all.long.push(...r.long); all.info = r.info; all.load = r.load; all.slots = r.slots }
    // The start is over when the host says so, and nothing new came for a while.
    for (let i = 0; i < wait * 2; i++) { await sleep(500); add(await take()); if (all.frames.length > 30 && all.frames.slice(-30).every(f => !f.loading && !f.late)) break }
    const game = await home(page), cdp = traced ? await b.newBrowserCDPSession() : null
    if (cdp) { await cdp.send('Tracing.start', { transferMode: 'ReturnAsStream', traceConfig: { includedCategories: ['devtools.timeline', 'blink.user_timing', 'v8', 'loading', 'latencyInfo'], excludedCategories: ['*'] } }); await page.evaluate(() => { performance.mark('bones') }); await game.evaluate(() => { performance.mark('bones game') }) }
    const from = await page.evaluate(PLAYER, [kept, Math.max(input.frames, 60), [all.info.width, all.info.height]]), end = from + seconds * 1000; await game.evaluate(() => { globalThis.playing = true })
    for (let left = seconds; left > 0; left -= 1) { await sleep(Math.min(left, 1) * 1000); add(await take()) }
    await page.evaluate(() => stopPlaying()); await game.evaluate(() => { globalThis.playing = false }); let events = null
    if (cdp) { const done = new Promise(r => cdp.once('Tracing.tracingComplete', r)); await cdp.send('Tracing.end'); const { stream } = await done; let s = ''; for (;;) { const c = await cdp.send('IO.read', { handle: stream, size: 1 << 20 }); s += c.base64Encoded ? Buffer.from(c.data, 'base64').toString() : c.data; if (c.eof) break } await cdp.send('IO.close', { handle: stream }); events = JSON.parse(s).traceEvents ?? JSON.parse(s) }
    // The GPU's times of the last frames are still on their way, and behind a slow GPU many wait. So the game stands still first.
    await game.evaluate(() => { globalThis.requestAnimationFrame = () => 0 }); const last = await page.evaluate(() => performance.now())
    for (let i = 0; i < 200 && (all.frames.at(-1)?.at ?? 0) < Math.min(end, last) - 100; i++) { await sleep(100); add(await take()) }
    const played = all.frames.filter(f => f.at >= from && f.at < end); if (played.length < 2) throw new Refusal('the game showed no frames while it was played', errors[0])
    return { ...all, start: all.frames.filter(f => f.at < from), frames: played, long: all.long.filter(l => l.at <= end), from, errors: [...new Set(errors)], gpuErrors: await page.evaluate(() => bones.errors()), browser: b.version(), cold, events }
  } catch (e) { if (signal?.aborted) throw new Refusal('cancelled'); throw e } finally { signal?.removeEventListener('abort', stop); await stop(); srv.close() }
}

/// The numbers of a run: { hz, budget, fps, gap, page, gpu, parts, passes, own, zones, calls, made, load, … }, times as statistics in ms.
export function digest(m) {
  const f = m.frames, seen = f.filter(x => x.gap > 0), timed = f.filter(x => x.gpu !== null), of = k => stats(f.map(x => x[k])), hz = m.info.hz || 60, passes = {}, zones = {}, calls = {}
  for (const k of new Set(timed.flatMap(x => Object.keys(x.passes)))) passes[m.slots[k] ?? `slot ${k}`] = stats(timed.map(x => x.passes[k] ?? 0))
  for (const n of new Set(f.flatMap(x => (x.zones ?? []).map(z => z[0])))) zones[n] = stats(f.map(x => (x.zones ?? []).reduce((s, z) => s + (z[0] === n ? z[2] : 0), 0)))
  for (const k of Object.keys(f[0].calls)) calls[k] = stats(f.map(x => x.calls[k]))
  const span = f.at(-1).at - f[0].at, made = Object.fromEntries(['buffers', 'textures', 'groupsMade', 'viewsMade', 'shadersMade', 'pipelinesMade'].map(k => [k.replace('Made', ''), f.reduce((s, x) => s + x.calls[k], 0)])), first = m.load.find(s => s.name === 'first picture'), start = m.start ?? []
  // Memory that JavaScript let go of: it grew before, and somebody had to clear it.
  let cleared = 0; f.forEach((x, i) => { const was = i && f[i - 1].heap; if (was - x.heap > 1 << 20) cleared++ })
  // A browser may ask for frames faster than the GPU finishes them, and then the pictures come later and later. What counts is how many get done.
  const done = timed.filter(x => x.spans).map(x => Math.max(...Object.values(x.spans).map(s => s[0] + s[1]))), asked = seen.length > 1 ? (seen.length - 1) * 1000 / span : 0, finished = done.length > 10 ? (done.length - 1) * 1000 / (done.at(-1) - done[0]) * f.length / timed.length : asked
  // The share of the time in which the GPU works. Frames may overlap on it, so a frame's own time can be more than its part of this.
  let worked = 0, till = -Infinity; for (const x of timed) for (const [a, l] of Object.values(x.spans ?? {}).toSorted((p, q) => p[0] - q[0])) if (a + l > till) { worked += a + l - Math.max(a, till); till = a + l }
  // On Apple's cards the clock of a pass runs already while it waits for the one before it: behind a slow `bloom`, `final` seems to take as long. A pass's own time is what no pass that ended before it explains.
  const mine = timed.map(() => ({})), own = {}; let ended = -Infinity; timed.forEach((x, i) => { for (const [k, [a, l]] of Object.entries(x.spans ?? {}).toSorted((p, q) => p[1][0] + p[1][1] - q[1][0] - q[1][1])) { mine[i][k] = Math.max(0, a + l - Math.max(a, ended)); ended = Math.max(ended, a + l) } })
  for (const k of new Set(mine.flatMap(Object.keys))) own[m.slots[k] ?? `slot ${k}`] = stats(mine.map(x => x[k] ?? 0))
  return { info: m.info, busy: done.length > 1 ? Math.min(1, worked / (done.at(-1) - done[0]) * f.length / timed.length) : null, hz, budget: 1000 / hz, seconds: span / 1000, frames: f.length, fps: Math.min(asked, finished), asked, gap: stats(seen.map(x => x.gap)), page: of('page'), parts: Object.fromEntries(PARTS.map(k => [k, of(k)])), gpu: timed.length ? stats(timed.map(x => x.gpu)) : null, passes, own, zones, calls, made, cleared,
    behind: done.length ? stats(timed.filter(x => x.spans).map((x, i) => done[i] - x.at)) : null, late: seen.filter(x => x.gap > 1500 / hz).length / (seen.length || 1), memory: f.at(-1).wasm, heap: f.at(-1).heap, quality: f.at(-1).quality,
    load: { first: first ? first.at + first.ms : start.find(x => x.pictures)?.at ?? 0, steps: m.load, pauses: m.long.filter(l => l.loading).length }, long: m.long.filter(l => l.at >= (m.from ?? 0)), settling: m.long.filter(l => l.at < (m.from ?? 0)), errors: m.errors ?? [], gpuErrors: m.gpuErrors ?? 0, cold: !!m.cold }
}

const TRY = {
  opaque: 'draw fewer pixels: app.Quality, or a lower Post.scale; then look at large surfaces that lie over each other', late: 'fewer or smaller particles, less glass and water on the screen', post: 'a lower Post.scale, fewer effects in frame.post', 'ambient occlusion': 'turn it off on low tiers (Post.ao)', bloom: 'a lower Post.scale', grass: 'a shorter grass distance on low tiers', forest: 'fewer trees far away, a shorter distance', water: 'a lower Post.scale on low tiers',
  shadow: 'smaller or fewer shadow maps on low tiers, fewer things that cast', bounce: 'gi off on low tiers', sky: 'cheaper clouds on low tiers', mesh: 'a coarser cut (vgeo) on low tiers', effect: 'fewer particles', ui: 'less that changes in the interface', sprite: 'fewer lights and layers' }
const advice = n => TRY[n] ?? Object.entries(TRY).find(([k]) => n.includes(k))?.[1] ?? 'draw less of it on low tiers (app.Quality)'
const dearest = o => Object.entries(o).toSorted((a, b) => b[1].p50 - a[1].p50)[0]
const COST = { game: d => { const z = dearest(d.zones); return z && z[1].p50 > d.parts.game.p50 / 3 ? `the zone "${z[0]}" takes ${z[1].p50.toFixed(1)} ms: do less in it, or spread it over frames` : 'time parts of the frame with agent.zone_start and zone_end to see which; a long loop may go to par.chunks' },
  encode: d => `${d.calls.draws.p50} draws and ${d.calls.groups.p50} groups a frame: draw equal things as instances (gfx.Batch), and leave out what the camera does not see`, upload: d => `${(d.calls.bytes.p50 / 1024).toFixed(0)} KB in ${d.calls.writes.p50} writes a frame: send only what changed`, submit: d => `${d.calls.submits.p50} submits a frame: put them into one`, present: () => 'look with --trace what the browser does then', host: () => 'files, sound or objects made during play: look at the pauses, and at --trace' }
/// { by: 'nothing' | 'the GPU' | 'the page thread' | 'loading' | 'pacing', text }: what held the game up, and the first thing to try.
export function verdict(d) {
  // A card with too much to do makes the page wait in `submit` and `present`: that time is the card's.
  const { budget } = d, share = x => `${Math.round(100 * x / budget)}% of the ${budget.toFixed(1)} ms of a frame`, pass = dearest(Object.keys(d.own ?? {}).length ? d.own : d.passes), part = dearest(d.parts), slow = d.late >= 0.05 || d.fps < d.asked * 0.95 || d.busy > 0.9 && d.behind.p50 > budget * 4, smooth = !slow && d.gap.max < 50, gpu = d.gpu?.p50 ?? 0, page = d.page.p50 - (d.busy > 0.9 && gpu > budget ? d.parts.submit.p50 + d.parts.present.p50 : 0)
  const slowest = d.long.toSorted((a, b) => b.ms - a.ms)[0], step = d.load.steps.filter(s => !/^(first|last) picture|graphics card done/.test(s.name)).toSorted((a, b) => b.ms - a.ms)[0], limit = d.cold ? 10000 : 4000
  if (slow && Math.max(gpu, page) > budget * 0.75) return gpu >= page ? { by: 'the GPU', text: `${gpu.toFixed(1)} ms, ${share(gpu)}, busy ${Math.round(d.busy * 100)}% of the time, pictures done ${d.behind.p50.toFixed(0)} ms after their frame began; dearest is "${pass[0]}" with ${pass[1].p50.toFixed(1)} ms. Try first: ${advice(pass[0])}` } : { by: 'the page thread', text: `${page.toFixed(1)} ms, ${share(page)}; dearest is ${NAMES[part[0]]} with ${part[1].p50.toFixed(1)} ms. Try first: ${COST[part[0]](d)}` }
  if (!smooth) return { by: 'pacing', text: `the usual frame has time to spare (page ${page.toFixed(1)} ms, GPU ${d.gpu ? gpu.toFixed(1) + ' ms' : 'not known'}), but ${(d.late * 100).toFixed(0)}% came late${d.fps < d.asked * 0.95 ? ', the GPU got behind' : ''} and the worst pause was ${d.gap.max.toFixed(0)} ms${slowest ? `, in it: ${slowest.what}` : ''}. Try first: ${!slowest ? 'measure again on a quiet machine; then --trace' : /pipeline|shader/.test(slowest.what) ? 'make those pipelines while the game loads' : /^the game/.test(slowest.what) ? 'spread that work over several frames, or do it while the game loads' : /MB sent|uploads|textures|buffers/.test(slowest.what) ? 'load or make these before they are needed, a few a frame' : /^the GPU/.test(slowest.what) ? 'find with --trace which pass grew in that frame' : 'measure again on a quiet machine; then --trace shows what the browser did' }` }
  if (d.load.first > limit) return { by: 'loading', text: `the first picture came after ${(d.load.first / 1000).toFixed(1)} s, then it was smooth. Longest step: ${step.name}, ${(step.ms / 1000).toFixed(1)} s. Try first: ${/pipeline/.test(step.name) ? 'fewer different materials and shaders before the first picture' : /fetch/.test(step.name) ? 'smaller files, or load them after the first picture' : /game started|first frame/.test(step.name) ? 'show a first picture, then build the world a piece a frame' : 'this belongs to the browser and its driver; measure again on a quiet machine'}` }
  return { by: 'nothing', text: `smooth; the page thread takes ${share(page)}, the GPU ${d.gpu ? share(gpu) : 'an unknown part'}` }
}
const NAMES = { game: 'the game', encode: 'writing commands', upload: 'uploads', submit: 'submitting', present: 'showing', host: 'the rest of the host' }

const ms = x => (x < 10 ? x.toFixed(2) : x.toFixed(1)).padStart(8), row = (n, s) => `  ${n.slice(0, 26).padEnd(26)}${ms(s.p50)}${ms(s.p95)}${ms(s.p99)}${ms(s.max)}`, big = n => n >= 1e6 ? (n / 1e6).toFixed(1) + ' M' : n >= 1e4 ? (n / 1e3).toFixed(0) + ' k' : String(Math.round(n))
/// One screen.
export function report(d, title) {
  const i = d.info, top = (o, n, least) => Object.entries(o).filter(([, s]) => s.p50 >= least || s.max >= 1).toSorted((a, b) => b[1].p50 - a[1].p50).slice(0, n).map(([k, s]) => row('  ' + k, s)), v = verdict(d), c = k => big(d.calls[k].p50), steps = d.load.steps.filter(s => s.ms >= 20).toSorted((a, b) => a.at - b.at), made = Object.entries(d.made).filter(([, n]) => n)
  return [`${title}: ${d.seconds.toFixed(0)} s, ${d.frames} frames at ${i.width}x${i.height}, ${i.adapter || 'no WebGPU'}, ${i.threads} thread${i.threads > 1 ? 's' : ''}${i.worker ? ' in a worker' : ''}, screen ${d.hz} Hz${d.quality ? `, quality ${['low', 'medium', 'high', 'ultra'][d.quality.tier]} at ${d.quality.scale.toFixed(2)}` : ''}`,
    `loading${d.cold ? ', first visit' : ', second visit'}: first picture after ${(d.load.first / 1000).toFixed(2)} s; ${steps.map(s => `${s.name} ${(s.ms / 1000).toFixed(2)}`).join(', ')}`,
    `fps ${d.fps.toFixed(1)}, ${(d.late * 100).toFixed(1)}% of the frames late${d.fps < d.asked * 0.95 ? `; the browser asked for ${d.asked.toFixed(1)}, the GPU got behind` : ''}`, `  ms${''.padEnd(24)}     p50     p95     p99   worst`, row('gap between pictures', d.gap), row('page thread', d.page), ...PARTS.map(k => row('  ' + NAMES[k], d.parts[k])), ...(Object.keys(d.zones).length ? ['  zones of the game', ...top(d.zones, 5, 0.02)] : []),
    ...(d.gpu ? [row('GPU', d.gpu), ...top(d.passes, 8, 0.02), `${row('picture done after', d.behind)}   the GPU works ${Math.round(d.busy * 100)}% of the time`] : ['  GPU: this browser gives no times']),
    `a frame: ${c('draws')} draws, ${c('dispatches')} dispatches, ${c('passes')} passes, ${c('submits')} submits, ${c('pipelines')} pipelines and ${c('groups')} groups set, ${c('writes')} writes of ${(d.calls.bytes.p50 / 1024).toFixed(0)} KB`,
    `made while playing: ${made.length ? made.map(([k, n]) => `${n} ${k} (${(n / d.frames).toFixed(1)} a frame)`).join(', ') : 'nothing'}; memory: game ${(d.memory / 1048576).toFixed(0)} MB, ${d.heap ? `page ${(d.heap / 1048576).toFixed(0)} MB, cleared ${d.cleared} times` : 'that of its scripts is not told in a worker'}`,
    d.long.length ? `pauses over 33 ms: ${d.long.length}\n${d.long.toSorted((a, b) => b.ms - a.ms).slice(0, 4).map(l => `  ${l.ms.toFixed(0)} ms at ${(l.at / 1000).toFixed(1)} s: ${l.what}`).join('\n')}` : 'pauses over 33 ms: none',
    ...(d.gpuErrors || d.errors.length ? [`PROBLEM: ${d.gpuErrors} GPU errors${d.errors.length ? `; the page said: ${d.errors.slice(0, 3).join(' | ').slice(0, 400)}` : ''}`] : []), `held up by ${v.by}: ${v.text}`].join('\n')
}
/// One line for each of several games.
export function table(list) {
  const w = Math.max(6, ...list.map(([n]) => n.length))
  return [`${'game'.padEnd(w)}  first picture   fps   gap p95   worst    page     GPU  held up by`, ...list.map(([n, d]) => typeof d === 'string' ? `${n.padEnd(w)}  ${d}` : `${n.padEnd(w)}  ${((d.load.first / 1000).toFixed(2) + ' s').padStart(13)}${d.fps.toFixed(1).padStart(6)}${d.gap.p95.toFixed(1).padStart(10)}${d.gap.max.toFixed(1).padStart(8)}${d.page.p50.toFixed(2).padStart(8)}${(d.gpu ? d.gpu.p50.toFixed(2) : '-').padStart(8)}  ${verdict(d).by}`)].join('\n')
}

const flat = d => ({ 'first picture': d.load.first, 'gap p95': d.gap.p95, 'page thread': d.page.p50, ...Object.fromEntries(PARTS.map(k => [NAMES[k], d.parts[k].p50])), ...(d.gpu ? { GPU: d.gpu.p50 } : {}), ...Object.fromEntries(Object.entries(d.passes).map(([n, s]) => ['GPU ' + n, s.p50])), ...Object.fromEntries(Object.entries(d.zones).map(([n, s]) => ['zone ' + n, s.p50])) })
const counts = d => ({ draws: d.calls.draws.p50, passes: d.calls.passes.p50, writes: d.calls.writes.p50, bytes: d.calls.bytes.p50, 'objects made': Object.values(d.made).reduce((a, b) => a + b, 0) / d.frames * 60 })
/// What `compare` needs of a run, for a file.
export const keep = d => ({ v: 1, at: new Date().toISOString(), size: `${d.info.width}x${d.info.height}`, adapter: d.info.adapter, cold: d.cold, times: flat(d), counts: counts(d) })
/// Medians that grew by more than 20 % and 1.5 ms, the first picture by 300 ms, or counts by more than 20 % and 10. `gpu` false leaves the GPU out, `quiet` false judges no times at all, only counts.
/// Processors with little to do change their clocks: the same build took 1.0 and 1.6 ms of the page thread, 1.2 and 2.3 of the GPU. So less than 1.5 ms is told, but is no regression.
export function compare(old, d, gpu = true, quiet = true) {
  if (!old?.times) throw new Refusal('that file holds no measurement', 'write one with --json FILE')
  const now = keep(d), out = [], little = [], other = ['size', 'adapter', 'cold'].filter(k => old[k] !== now[k])
  for (const [n, t] of Object.entries(now.times)) { const was = old.times[n] ?? 0; if ((gpu || !n.startsWith('GPU')) && t > was * 1.2 && t - was > (n === 'first picture' ? 300 : 0.2)) (quiet && t - was > 1.5 ? out : little).push(`${n} ${was.toFixed(2)} -> ${t.toFixed(2)} ms`) }
  for (const [n, t] of Object.entries(now.counts)) { const was = old.counts[n] ?? 0; if (t > was * 1.2 && t - was > 10) out.push(`${n} ${Math.round(was)} -> ${Math.round(t)}`) }
  const note = other.length ? ` (not alike: ${other.map(k => `${k} was ${old[k]}, is ${now[k]}`).join('; ')})` : ''
  return { bad: out.length, text: (out.length ? `REGRESSED since ${old.at.slice(0, 16)}: ${out.join(', ')}` : `no regression since ${old.at.slice(0, 16)}`) + (little.length ? `\n${quiet ? 'grew by less than 1.5 ms, which the clocks of processors at rest do too' : 'not judged, for the machine is busy'}: ${little.join(', ')}` : '') + note }
}

/// Chrome trace events for ui.perfetto.dev: the host, the game's zones and the GPU side by side, above what the browser says of itself.
export function trace(m, title) {
  // The browser counts from the start of the machine. The mark `bones` stands in both clocks.
  const sync = m.events?.find(e => e.name === 'bones' && e.args?.data?.startTime !== undefined), zero = sync ? sync.ts - sync.args.data.startTime * 1000 : 0, t = x => zero + x * 1000, pid = 1, ev = [{ ph: 'M', pid, tid: 0, name: 'process_name', args: { name: `Bones: ${title}` } }, { ph: 'M', pid, tid: 0, name: 'process_sort_index', args: { sort_index: -10 } }]
  const line = (tid, name) => ev.push({ ph: 'M', pid, tid, name: 'thread_name', args: { name } }, { ph: 'M', pid, tid, name: 'thread_sort_index', args: { sort_index: tid } }), put = (tid, name, at, dur, args) => { if (dur > 0) ev.push({ ph: 'X', pid, tid, name, ts: t(at), dur: dur * 1000, args }) }
  line(1, 'pictures and pauses'); line(2, 'page thread (sums of a frame, laid end to end)'); line(3, "the game's zones"); line(4, 'GPU')
  const pauses = new Map(m.long.map(l => [l.at, l.what]))
  for (const f of [...(m.start ?? []), ...m.frames]) {
    if (f.gap) put(1, pauses.has(f.at) ? `pause: ${pauses.get(f.at)}` : 'picture', f.at - f.gap, f.gap, { frame: f.n })
    put(2, `frame ${f.n}`, f.at, f.page, { ...f.calls, late: f.late, quality: f.quality }); let at = f.at; for (const k of PARTS) { put(2, NAMES[k], at, f[k]); at += f[k] }
    for (const [n, a, d] of f.zones ?? []) put(3, n, a, d)
    for (const [k, [a, d]] of Object.entries(f.spans ?? {})) put(4, m.slots[k] ?? `slot ${k}`, a, d, { frame: f.n })
    ev.push({ ph: 'C', pid, name: 'draws', ts: t(f.at), args: { draws: f.calls.draws } }, { ph: 'C', pid, name: 'KB sent', ts: t(f.at), args: { KB: f.calls.bytes / 1024 } }, { ph: 'C', pid, name: 'page memory, MB', ts: t(f.at), args: { MB: f.heap / 1048576 } })
  }
  return JSON.stringify({ traceEvents: [...ev, ...(m.events ?? []).map(e => e.pid === pid ? { ...e, pid: 1e6 } : e)], displayTimeUnit: 'ms' })
}
/// The browser's own count of the thread that the game runs on, from its tracing: ms of a frame on average, to check `page.avg` against. Null without a trace.
export function told(m) {
  const mark = m.events?.find(e => e.name === 'bones' && e.args?.data?.startTime !== undefined), game = m.events?.find(e => e.name === 'bones game'); if (!mark || !game) return null
  // A frame may be several callbacks. Beside ours it holds only the calls between the browser and the page.
  const from = mark.ts + (m.from - mark.args.data.startTime) * 1000, l = m.events.filter(e => e.name === 'FireAnimationFrame' && e.pid === game.pid && e.tid === game.tid && e.ts >= from)
  return l.length ? l.reduce((s, e) => s + (e.dur ?? 0), 0) / 1000 / m.frames.length : null
}
