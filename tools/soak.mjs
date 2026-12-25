// The runner behind tools/soak.sh, which says what each kind does.
import { spawn, execFile, execFileSync } from 'node:child_process'; import { createInterface } from 'node:readline'
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync, readdirSync } from 'node:fs'; import { resolve } from 'node:path'; import { createServer } from 'node:http'
const [kind, ...games] = process.argv.slice(2), E = process.env, out = resolve('build/soak'), linux = process.platform === 'linux'
const frames = +(E.FRAMES || (kind === 'long' ? 20000 : 600)), jobs = +(E.JOBS || 4), seed = +(E.SEED || 1), size = E.SIZE || '1280x720'
const [W, H] = size.split('x').map(Number)

// Random input that is the same every time for one seed and game: keys held for a while, the mouse, buttons, wheel, fingers, text, and the window left now and then.
export function monkey(name, n) {
  let s = seed; for (const c of name) s = Math.imul(s ^ c.charCodeAt(0), 16777619) >>> 0
  const r = () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ s >>> 15, s | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296 }, i = m => Math.floor(r() * m), pick = a => a[i(a.length)]
  const keys = [4, 6, 7, 8, 9, 19, 20, 21, 22, 26, 26, 26, 30, 31, 32, 33, 34, 40, 42, 43, 44, 44, 79, 80, 81, 82, 224, 225], ev = []
  const at = (f, ...e) => ev.push([f, ...e]), place = () => [i(W), i(H)]
  for (let f = 5; f < n; f += 1 + i(12)) { const x = r(), hold = 1 + i(x < 0.05 ? 300 : 60)
    if (x < 0.45) { const k = pick(keys); at(f, 1, k); at(f + hold, 2, k) } else if (x < 0.65) at(f, 4, 0, i(200) - 100, i(120) - 60)
    else if (x < 0.75) at(f, 3, 0, ...place()); else if (x < 0.88) { const b = 1 + i(3), p = place(); at(f, 3, 0, ...p); at(f, 5, b, ...p); at(f + hold, 6, b, ...p) }
    else if (x < 0.93) at(f, 7, 0, 0, i(7) - 3); else if (x < 0.97) { const id = 1 + i(4); at(f, 11, id, ...place()); at(f + 3, 12, id, ...place()); at(f + 6, 13, id, ...place()) }
    else if (x < 0.99) at(f, 14, pick([65, 97, 48, 32, 233, 0x1f600])); else at(f, 10, 0) }
  return ev.sort((a, b) => a[0] - b[0]).map(e => e.join(' ')).join('\n') + '\n' }

// What the GPU driver says each process holds, in MB. Empty where nvidia-smi is missing.
let gpu = {}; const smi = () => execFile('nvidia-smi', ['--query-compute-apps=pid,used_memory', '--format=csv,noheader,nounits'], (e, t) => { if (!e) gpu = Object.fromEntries(t.trim().split('\n').map(l => l.split(',').map(Number))) })
function usage(pid) { try {
  if (linux) { const s = readFileSync(`/proc/${pid}/stat`, 'utf8').split(') ')[1].split(' '); return { cpu: (+s[11] + +s[12]) * 10, mb: +/VmRSS:\s+(\d+)/.exec(readFileSync(`/proc/${pid}/status`, 'utf8'))[1] / 1024 } }
  const [rss, t] = execFileSync('ps', ['-o', 'rss=,time=', '-p', pid], { encoding: 'utf8' }).trim().split(/\s+/); return { cpu: t.split(':').reduce((a, b) => a * 60 + +b, 0) * 1000, mb: rss / 1024 } } catch { return null } }

const BAD = /blood blame|\[bones gpu\]|gpu error|panic|trap|overflow|out of bounds|\bnan\b|Sanitizer|runtime error/i
// Runs one game to its end: exit code, everything it wrote, and samples of { frame, ms, cpu, mb, gpu, objects }.
export function run(name, tag, env, limit = 1800, script) { return new Promise(done => {
  const dir = `${out}/${name}${tag}`, n = +env.BONES_FRAMES || 0; rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true }); mkdirSync(`${dir}/save`)
  writeFileSync(`${dir}/input`, script ?? monkey(name, n || 600)); const assets = resolve(`games/${name}/assets`)
  const p = spawn(resolve(E.SOAK_BIN || 'build', name), { cwd: dir, stdio: ['ignore', 'pipe', 'pipe'], env: { ...E, BONES_HEADLESS: '1', BONES_SIZE: size, BONES_SAVE: `${dir}/save`, BONES_SCRIPT: `${dir}/input`, BONES_COUNT: String(Math.max(1, Math.floor(n / 50))), ...(existsSync(assets) ? { BONES_ASSETS: assets } : {}), ...env } })
  const t0 = performance.now(), log = [], samples = []; let late = false; const timer = setTimeout(() => { late = true; p.kill('SIGKILL') }, limit * 1000)
  let shown = 0
  const line = l => { const m = /^\[bones\] frame (\d+):(.*)/.exec(l); if (!m) { if (log.length < 2000) log.push(l); return } shown = +m[1]; const u = usage(p.pid); if (u) samples.push({ frame: shown, ms: performance.now() - t0, ...u, gpu: gpu[p.pid] || 0, objects: m[2].trim() }) }
  createInterface({ input: p.stdout }).on('line', line); createInterface({ input: p.stderr }).on('line', line)
  p.on('close', (code, sig) => { clearTimeout(timer); writeFileSync(`${dir}/log`, log.join('\n') + '\n'); writeFileSync(`${dir}/samples.json`, JSON.stringify(samples)); done({ name, tag, shown, need: ['long', 'short', 'asan'].includes(kind) ? n : 0, code, sig, late, log, samples, dir, bad: log.filter(l => BAD.test(l)), sec: (performance.now() - t0) / 1000 }) }) }) }
export async function pool(list, f) { const q = [...list]; await Promise.all(Array.from({ length: jobs }, async () => { while (q.length) await f(q.shift()) })) }

const median = a => [...a].sort((x, y) => x - y)[a.length >> 1] ?? 0, MB = x => `${Math.round(x)}`.padStart(5)
// Growth is judged between the second and the last quarter: loading and caches are over by then.
export function judge(r) { const s = r.samples, k = s.length, a = s.slice(k >> 2, k >> 1), z = s.slice(k - (k >> 2)), why = [], num = o => o.match(/\d+/g).map(Number)
  if (r.late) why.push('hangs'); else if (r.code !== 0) why.push(`ends with ${r.sig || r.code}`); if (r.bad.length) why.push(`${r.bad.length} messages: ${r.bad[0].slice(0, 160)}`)
  if (r.tag === '-closed' && r.shown > 0) why.push(`presented ${r.shown} frames after quit at frame 0`)
  if (r.need && (s.at(-1)?.frame ?? 0) < r.need * 0.9) why.push(`only ${s.at(-1)?.frame ?? 0} of ${r.need} frames`); if (k < 8) return { why }; const mid = f => [median(a.map(f)), median(z.map(f))], cost = (q, f) => (f(q.at(-1)) - f(q[0])) / (q.at(-1).frame - q[0].frame), cpu = [cost(a, x => x.cpu), cost(z, x => x.cpu)], ms = [cost(a, x => x.ms), cost(z, x => x.ms)], mb = mid(x => x.mb), g = mid(x => x.gpu), third = f => median(s.slice(k >> 1, k - (k >> 2)).map(f))
  if (kind === 'long') { const m = third(x => x.mb), c = third(x => x.gpu); if (m > mb[0] + 4 && mb[1] > m + 4 && mb[1] > mb[0] * 1.03) why.push(`memory grows ${((mb[1] - mb[0]) / (median(z.map(x => x.frame)) - median(a.map(x => x.frame))) * 1000).toFixed(1)} MB per 1000 frames`); if (c > g[0] + 16 && g[1] > c + 16) why.push('GPU memory grows') // one step up is only the driver's next block
    if (cpu[1] > cpu[0] * 1.5 + 0.2) why.push('frames get slower'); const o = [s[k >> 1], s[k - 1 - (k >> 2)], s[k - 1]].map(x => num(x.objects)); if (o[2].some((x, i) => x > o[1][i] * 1.02 + 4 && o[1][i] > o[0][i] * 1.02 + 4)) why.push(`GPU objects grow: ${s[k >> 1].objects} -> ${s[k - 1].objects}`) }
  return { why, mb, g, cpu, ms } }
let failed = 0
export function say(ok, text) { if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${text}`) }
export function report(r) { const j = judge(r), f = r.samples.at(0), l = r.samples.at(-1), p = v => v ? `${v[0].toFixed(2)}>${v[1].toFixed(2)}`.padStart(12) : ''
  say(!j.why.length, `${(r.name + r.tag).padEnd(22)} ${String(l?.frame ?? 0).padStart(6)} frames ${r.sec.toFixed(0).padStart(4)} s  memory${MB(f?.mb ?? 0)} ${MB(j.mb?.[0] ?? 0)} ${MB(l?.mb ?? 0)} MB  GPU${MB(j.g?.[0] ?? 0)} ${MB(l?.gpu ?? 0)} MB  cpu${p(j.cpu)} ms  frame${p(j.ms)} ms  ${j.why.join('; ')}`) }

const storm = n => { const s = ['1x1', '4096x4096', '1x700', '900x1', '3x2', '1921x1081', '3840x2160', '640x360', '15x16'], o = []; for (let f = 20, i = 0; f < n - 20; f += 9, i++) o.push(`${f}:${s[i % s.length]}`); return [...o, `${n - 10}:${size}`].join(',') }
if (kind !== 'web') { smi(); setInterval(smi, 1500).unref() }
if (kind === 'long') { console.log('                                                    memory: first, second quarter, last                 per frame: second > last quarter'); await pool(games, async g => report(await run(g, '', { BONES_FRAMES: frames, BONES_SHOT: `${out}/${g}.png` }))) }
// Bad days: each has its own environment, messages that belong to it (`fine`), and one that explains an exit with 1 (`excuse`) or the status it must end with (`ends`; 69: no screen or card).
const spoil = dir => { let n = 0; for (const f of existsSync(dir) ? readdirSync(dir) : []) { const b = readFileSync(`${dir}/${f}`); writeFileSync(`${dir}/${f}`, b.subarray(0, b.length >> 1)); n++ } return n }
const days = {
  '-lost': { env: { BONES_FRAMES: 200, BONES_LOSE: 60 }, fine: /the GPU went away/ },
  '-nogpu': { env: { BONES_FRAMES: 60, BONES_GPU: 'none' }, fine: /cannot open the GPU/, ends: 69 },
  '-low': { env: { BONES_FRAMES: 120, BONES_GPU: 'low', BONES_RESIZE: storm(120) } },
  '-one': { env: { BONES_FRAMES: 1, BONES_SHOT: `${out}/one.png` } },
  '-closed': { env: { BONES_FRAMES: 60 }, script: '0 9\n' },
  '-nofiles': { env: { BONES_FRAMES: 120, BONES_ASSETS: `${out}/nothing` }, excuse: /was not found/ },
  '-nosave': { env: { BONES_FRAMES: 600, BONES_SAVE: '/dev/null/save' } },
  '-tiny': { env: { BONES_FRAMES: 300, BONES_SIZE: '1x1' } },
  '-huge': { env: { BONES_FRAMES: 20, BONES_SIZE: '7680x4320' } } }
// F5 (62) saves and F9 (66) loads in the demos that can.
async function bad(name) { for (const [tag, d] of Object.entries(days)) { const r = await run(name, tag, d.env, 240, d.script); r.bad = r.bad.filter(l => !d.fine?.test(l)); if (r.code === 1 && r.log.some(l => d.excuse?.test(l))) r.code = 0; if (d.ends) r.code = r.code === d.ends ? 0 : r.code || `0, not ${d.ends}`; report(r) }
  const a = await run(name, '-half', { BONES_FRAMES: 600 }, 240, '60 1 62\n62 2 62\n120 1 66\n122 2 66\n' + monkey(name, 600).split('\n').filter(l => +l.split(' ')[0] > 130).join('\n')); const n = spoil(`${a.dir}/save`); if (!n) return; const r = await run(name, '-half2', { BONES_FRAMES: 600, BONES_SAVE: `${a.dir}/save` }, 240, '60 1 66\n62 2 66\n'); report(r) }
if (kind === 'abuse') { mkdirSync(`${out}/nothing`, { recursive: true }); await pool(games, bad) }
if (kind === 'short') await pool(games, async g => report(await run(g, '-resize', { BONES_FRAMES: frames, BONES_RESIZE: storm(frames), BONES_SHOT: `${out}/${g}-resize.png` }, 300)))
if (kind === 'asan') await pool(games, async g => report(await run(g, '-asan', { BONES_FRAMES: frames, BONES_RESIZE: storm(frames), BONES_SHOT: `${out}/${g}-asan.png` }, 900)))
// The JS heaps of a page and of the first worker it starts, in which the game runs, together and after a collection.
async function heaps(cdp) {
  let first, n = 0; const calls = new Map(); cdp.on('Target.attachedToTarget', e => { if (e.targetInfo.type === 'worker') first ??= e.sessionId }); cdp.on('Target.receivedMessageFromTarget', e => { const m = JSON.parse(e.message); calls.get(m.id)?.(m.result) })
  await cdp.send('Target.setAutoAttach', { autoAttach: true, waitForDebuggerOnStart: false, flatten: false })
  const ask = m => new Promise(r => { calls.set(++n, r); cdp.send('Target.sendMessageToTarget', { sessionId: first, message: JSON.stringify({ id: n, method: m }) }) })
  return async () => { let sum = 0; for (const f of first ? [m => cdp.send(m), ask] : [m => cdp.send(m)]) { await f('HeapProfiler.collectGarbage'); sum += (await f('Runtime.getHeapUsage')).usedSize } return sum } }
// In a browser: the JS heap after a collection, wasm memory, and GPU buffers and textures that were made and not destroyed.
async function web(name) {
  const { launch, everywhere, home, ISOLATED } = await import('./browser.mjs'), secs = +(E.MINUTES || 3) * 60, root = resolve('build/web', name), mime = { html: 'text/html', js: 'text/javascript', wasm: 'application/wasm' }, input = monkey(name, secs * 60)
  const srv = createServer((q, r) => { const p = decodeURIComponent(new URL(q.url, 'http://x').pathname); try { if (p.includes('..')) throw 0; const b = p === '/soak-input' ? input : readFileSync(root + (p === '/' ? '/index.html' : p)); for (const k in ISOLATED) r.setHeader(k, ISOLATED[k]); r.setHeader('content-type', mime[p.includes('.') ? p.split('.').pop() : 'html'] || 'application/octet-stream'); r.end(b) } catch { r.statusCode = 404; r.end() } }).listen(0, '127.0.0.1')
  await new Promise(r => srv.once('listening', r)); const b = await launch(), bad = [], s = []
  try { const p = await b.newPage({ viewport: { width: W, height: H } }); p.on('console', m => { if (m.type() === 'error' && !m.text().includes('404')) bad.push(m.text()) }); p.on('pageerror', e => bad.push(e.message)); p.on('crash', () => bad.push('the page crashed'))
    await everywhere(p, () => { const s = globalThis.soak = { live: 0 }, make = WebAssembly.instantiate; WebAssembly.instantiate = async (...a) => { const r = await make(...a); s.mem = a[1]?.env?.memory || (r.exports || r.instance.exports).memory; return r }
      const gone = new WeakSet(); for (const [k, c] of [['createBuffer', GPUBuffer], ['createTexture', GPUTexture]]) { const f = GPUDevice.prototype[k], d = c.prototype.destroy; GPUDevice.prototype[k] = function (...a) { s.live++; return f.apply(this, a) }; c.prototype.destroy = function () { if (!gone.has(this)) { gone.add(this); s.live-- } return d.call(this) } } })
    const cdp = await p.context().newCDPSession(p), used = await heaps(cdp), at = `http://127.0.0.1:${srv.address().port}/`
    await p.goto(at + 'soak-input'); await p.evaluate(async () => { for (let i = 0; i < 20 && !await navigator.gpu?.requestAdapter(); i++) await new Promise(r => setTimeout(r, 200)) }) // Chromium on Linux may find the card only when asked again
    await p.goto(`${at}?BONES_SCRIPT=soak-input&BONES_SIZE=${size}`); await p.waitForFunction(() => window.bones?.frames > 2, null, { timeout: 90000 })
    const g = await home(p)
    for (let i = 0; i <= 24; i++) { s.push({ js: await used() / 1048576, t: performance.now(), ...await g.evaluate(() => ({ wasm: soak.mem.buffer.byteLength / 1048576, live: soak.live })), ...await p.evaluate(() => ({ frames: bones.frames, errors: bones.errors() })) }); if (i === 12) { await cdp.send('Page.setWebLifecycleState', { state: 'frozen' }); await new Promise(r => setTimeout(r, 2000)); await cdp.send('Page.setWebLifecycleState', { state: 'active' }); await p.bringToFront() } // the player looks at another tab for a while
      if (i < 24) await p.waitForTimeout(secs / 24 * 1000) }
    await p.screenshot({ path: `${out}/${name}-web.png` }) } catch (e) { bad.push(String(e.message).split('\n')[0]) } finally { await b.close(); srv.close() }
  const why = bad.length ? [`${bad.length} messages: ${bad[0].slice(0, 200)}`] : [], l = s.at(-1), show = (f, d = 0) => [s[6], s[12], l].map(x => (x?.[f] ?? 0).toFixed(d).padStart(5)).join(' '), fps = (a, b) => ((b?.frames - a?.frames) / (b?.t - a?.t) * 1000 || 0).toFixed(0)
  if (l?.errors) why.push(`${l.errors} GPU errors`); for (const [f, by] of [['js', 2], ['wasm', 8], ['live', 20]]) if (s.length > 24 && s[12][f] > s[6][f] + by && l[f] > s[12][f] + by) why.push(`${f} grows`)
  say(!why.length, `${name.padEnd(16)} ${String(l?.frames ?? 0).padStart(6)} frames  JS ${show('js', 1)} MB  wasm ${show('wasm')} MB  GPU objects ${show('live')}  frames per second ${fps(s[6], s[12])}>${fps(s[18], l)}  ${why.join('; ')}`) }
if (kind === 'web') { console.log('                                 after a quarter, half, all of the time'); await pool(games, web) }
process.exit(failed ? 1 : 0)
