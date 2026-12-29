// node tools/test/site.mjs OUT [--pictures=DIR] [--only=TEXT] | --serve[=PORT] OUT: tries the page that tools/build-site.sh put into OUT.
// Layout at phone, tablet and desk sizes in Chromium and WebKit (nothing cut off, touch targets, weight, layout jumps), then the
// three ways to show a demo, and every failure that must end in the film. --serve only serves OUT, with the byte ranges that
// Safari wants for films; there, ?try=NAME presses the button of a demo by itself, uses its stick, and prints what became of it,
// for browsers that no tool can drive, such as the iPhone simulator: xcrun simctl openurl booted ADDRESS?try=show_isle. WebKit: npx playwright-core install webkit
import { createServer } from 'node:http'; import { readFileSync, existsSync, mkdirSync } from 'node:fs'; import { join, extname } from 'node:path'; import { gzipSync } from 'node:zlib'
import { webkit } from 'playwright-core'; import { launch } from '../browser.mjs'
const args = process.argv.slice(2), opt = n => args.find(a => a === '--' + n || a.startsWith(`--${n}=`))?.replace(/^[^=]*=?/, ''), root = args.find(a => !a.startsWith('--')), only = opt('only') || '', dir = opt('pictures')
if (!root || !existsSync(join(root, 'index.html'))) { console.error('usage: node tools/test/site.mjs OUT [--pictures=DIR] [--only=TEXT] | --serve[=PORT] OUT'); process.exit(2) }
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp4': 'video/mp4', '.m4a': 'audio/mp4', '.woff2': 'font/woff2', '.wasm': 'application/wasm' }
/** Runs in the page: presses, waits, pushes the stick, tells. A press by a script is no finger: full screen and sound stay shut. */
const drive = async id => {
  const wait = ms => new Promise(r => setTimeout(r, ms)), tell = o => fetch('/told', { method: 'POST', body: JSON.stringify(o) }), t0 = Date.now(), live = () => document.querySelector('.live'), css = getComputedStyle(document.documentElement)
  let limits; try { const a = await navigator.gpu?.requestAdapter(); limits = a && { textures: a.limits.maxSampledTexturesPerShaderStage, buffer: a.limits.maxBufferSize, card: a.info?.vendor + ' ' + a.info?.architecture } } catch (e) { limits = String(e) }
  await tell({ window: `${innerWidth}x${innerHeight} at ${devicePixelRatio}`, wide: document.documentElement.scrollWidth, side: css.getPropertyValue('--side'), secure: isSecureContext, gpu: !!navigator.gpu, limits, share: !!navigator.share, fullscreen: !!(document.body.requestFullscreen || document.body.webkitRequestFullscreen), memory: navigator.deviceMemory })
  if (!id) return; await wait(500); document.querySelector(`[data-live="${id}"]`).click()
  for (let last; Date.now() - t0 < 50000; await wait(250)) {
    const l = live(), v = l?.querySelector('video'), w = l?.querySelector('iframe')?.contentWindow, now = !l ? 'closed' : v ? (v.currentTime > .3 ? 'film plays' : 'film waits') : l.classList.contains('ready') ? 'live' : 'loading'
    if (now + l?.querySelector("[role=status]").textContent !== last) await tell({ after: ((Date.now() - t0) / 1000).toFixed(1), now, says: l?.querySelector('[role=status]').textContent, problem: w?.player?.problem, errors: w?.bones?.text?.().slice(0, 300) }); last = now + l?.querySelector("[role=status]").textContent
    if (now === 'film plays') break
    if (now === 'live') {
      const k = w.document.getElementById('c'), box = w.document.getElementById('thumbs'), keys = [], n0 = w.bones.frames, t1 = Date.now(); for (const n of ['keydown', 'keyup']) w.addEventListener(n, e => keys.push(n[3] + e.code))
      const push = (n, x, y) => box.dispatchEvent(new w.PointerEvent(n, { pointerId: 5, pointerType: 'touch', clientX: x, clientY: y, bubbles: true })), H = w.innerHeight
      push('pointerdown', 80, H - 100); push('pointermove', 80, H - 145); await wait(1500); push('pointerup', 80, H - 145); await wait(2500)
      await tell({ canvas: await w.bones.picture().then(p => `${p.w}x${p.h}`), frame: `${w.innerWidth}x${H}`, rate: +((w.bones.frames - n0) * 1000 / (Date.now() - t1)).toFixed(1), keys: keys.join(' '), errors: w.bones.errors() }); break
    }
  }
}
const srv = createServer((q, r) => {
  if (q.url === '/told') { let t = ''; q.on('data', d => { t += d }).on('end', () => { console.log(t); r.end() }); return }
  let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html'; const f = join(root, p); let b
  try { if (p.includes('..')) throw 0; b = readFileSync(f) } catch { r.statusCode = 404; return r.end() }
  const id = opt('serve') !== undefined && new URL(q.url, 'http://x').searchParams.get('try'); if (id !== null && id !== false && p.endsWith('index.html')) b = Buffer.from(String(b).replace('</body>', `<script>addEventListener('load', () => (${drive})(${JSON.stringify(id.replace(/\W/g, ''))}))</script></body>`))
  // A game runs in a worker, where no script that Playwright puts into a page arrives. So the same breakage stands before the worker's host.js; the cookie of the visit names it.
  const ill = p.endsWith('/host.js') && /\bbroken=(\w+)/.exec(q.headers.cookie || ''); if (ill) b = Buffer.from(`if (typeof document === 'undefined') (${ills[ill[1]]})()\n${b}`)
  const type = mime[extname(f)] || 'application/octet-stream', m = /^bytes=(\d+)-(\d*)$/.exec(q.headers.range || ''); r.setHeader('content-type', type); r.setHeader('accept-ranges', 'bytes')
  if (m) { const from = +m[1], to = m[2] ? Math.min(+m[2], b.length - 1) : b.length - 1; r.statusCode = 206; r.setHeader('content-range', `bytes ${from}-${to}/${b.length}`); b = b.subarray(from, to + 1) } else if (/text|javascript|wasm/.test(type)) { b = gzipSync(b); r.setHeader('content-encoding', 'gzip') }
  r.setHeader('content-length', b.length); r.end(q.method === 'HEAD' ? undefined : b)
}).listen(+opt('serve') || 0, '127.0.0.1'); await new Promise(r => srv.once('listening', r)); const home = `http://127.0.0.1:${srv.address().port}/`
if (opt('serve') !== undefined) { console.log(home); await new Promise(() => {}) }
let bad = 0; const say = (ok, name, more = '') => { if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${more ? ': ' + more : ''}`) }
if (dir) mkdirSync(dir, { recursive: true })
const phone = (width, height, scale = 3) => ({ viewport: { width, height }, screen: { width, height }, deviceScaleFactor: scale, isMobile: true, hasTouch: true })
const sizes = [['320', phone(320, 568, 2)], ['360', phone(360, 740)], ['390', phone(390, 664)], ['430', phone(430, 740)], ['land', phone(750, 342)], ['small-land', phone(568, 320, 2)], ['tablet', phone(820, 1106, 2)], ['tablet-land', phone(1180, 746, 2)], ['desk', { viewport: { width: 1440, height: 900 } }]]
const settle = async p => { await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += innerHeight * .8) { scrollTo({ top: y, behavior: 'instant' }); await new Promise(r => setTimeout(r, 25)) } await Promise.all([...document.images].filter(i => i.src && i.getClientRects().length).map(i => Promise.race([i.decode().catch(() => {}), new Promise(r => setTimeout(r, 2000))]))); scrollTo({ top: 0, behavior: 'instant' }) }); await p.waitForTimeout(150) }
async function layout(engine, name, how, b) {
  const c = await b.newContext(how), p = await c.newPage(), wrong = []; let sum = 0; p.on('pageerror', e => wrong.push(e.message)); p.on('response', async r => { sum += +(r.headers()['content-length'] || 0); if (r.status() >= 400) wrong.push(`${r.status()} ${r.url()}`) })
  await p.addInitScript(() => { window.jumps = 0; try { new PerformanceObserver(l => l.getEntries().forEach(e => { if (e.hadRecentInput) return; window.jumps += e.value; for (const x of e.sources) window.jumped = [...window.jumped || [], `${x.node?.nodeName?.toLowerCase()}.${x.node?.className || ''} from ${x.previousRect.y | 0} to ${x.currentRect.y | 0}`].slice(-4) })).observe({ type: 'layout-shift', buffered: true }) } catch {} })
  await p.goto(home); await p.waitForTimeout(500); const first = sum; await settle(p)
  const r = await p.evaluate(coarse => {
    const w = document.documentElement.clientWidth, vis = e => e.checkVisibility?.({ checkVisibilityCSS: true }) !== false && e.getClientRects().length, nm = e => `${e.tagName.toLowerCase()}${e.id ? '#' + e.id : e.className ? '.' + String(e.className).split(' ')[0] : ''} "${(e.textContent || e.alt || '').trim().slice(0, 24)}"`
    const inside = e => { for (let x = e.parentElement; x && x !== document.body; x = x.parentElement) if (/auto|scroll|hidden|clip/.test(getComputedStyle(x).overflowX)) return true }
    return {
      wide: document.documentElement.scrollWidth - w, cut: [...document.querySelectorAll('body *')].filter(e => vis(e) && !inside(e) && (e.getBoundingClientRect().right > w + 1 || e.getBoundingClientRect().left < -1)).slice(0, 5).map(nm),
      boxes: [...document.querySelectorAll('pre, .scroll, code')].filter(e => vis(e) && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline').map(nm),
      small: coarse ? [...document.querySelectorAll('a, button')].filter(e => vis(e) && !e.closest('p:not(.do):not(.links)') && !e.closest('.skip')).filter(e => { const r = e.getBoundingClientRect(); return r.height < 43.5 || (e.tagName === 'BUTTON' && r.width < 43.5) }).map(e => nm(e) + ' ' + Math.round(e.getBoundingClientRect().height)).slice(0, 9) : [],
      tiny: [...new Set([...document.querySelectorAll('body *')].filter(e => vis(e) && [...e.childNodes].some(n => n.nodeType === 3 && n.data.trim()) && parseFloat(getComputedStyle(e).fontSize) < 12.5).map(nm))].slice(0, 5), jumps: +window.jumps.toFixed(3), jumped: (window.jumped || []).join(', '), tall: document.body.scrollHeight }
  }, !!how.hasTouch)
  // Window by window: a picture of the whole page at once loses the rules for fingers and what sticks.
  if (dir) for (let i = 0, h = how.viewport.height; i * h < r.tall; i++) { await p.evaluate(y => scrollTo({ top: y, behavior: 'instant' }), i * h); await p.waitForTimeout(60); await p.screenshot({ path: `${dir}/${engine}-${name}-${String(i).padStart(2, '0')}.png`, scale: 'css' }) }
  const f = [r.wide > 0 && `scrolls sideways by ${r.wide}`, r.cut.length && `cut off: ${r.cut}`, how.hasTouch && r.boxes.length && `scrolls inside: ${r.boxes}`, r.small.length && `small targets: ${r.small}`, r.tiny.length && `tiny text: ${r.tiny}`, r.jumps > .02 && `layout jumps ${r.jumps} (${r.jumped})`, ...wrong].filter(Boolean)
  say(!f.length, `${engine} ${name}`, [...f, `${Math.round(first / 1000)} KB at first, ${Math.round(sum / 1000)} KB after reading it all, ${r.tall} high`].join('; ')); await c.close()
}
/** Browsers do not time a picture that fills the window, so this takes the end of its loading.
 *  A middling phone on 4G: 1.6 Mbit/s, 150 ms, a processor four times slower. The opening picture within 2.5 s, under 1 MB. */
async function speed(b) {
  const c = await b.newContext(phone(390, 664)), p = await c.newPage(), cdp = await c.newCDPSession(p); let sum = 0
  await cdp.send('Network.enable'); cdp.on('Network.loadingFinished', e => { sum += e.encodedDataLength }); await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 2e5, uploadThroughput: 9e4 }); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
  await p.addInitScript(() => { new PerformanceObserver(l => { const e = l.getEntries().at(-1); window.text = Math.round(e.startTime) }).observe({ type: 'largest-contentful-paint', buffered: true }); window.jumps = 0; new PerformanceObserver(l => l.getEntries().forEach(e => { window.jumps += e.value })).observe({ type: 'layout-shift', buffered: true }) })
  await p.goto(home); await p.waitForTimeout(2500); const r = await p.evaluate(async () => { const i = document.querySelector('.hero img'); await i.decode(); const e = performance.getEntriesByName(i.currentSrc)[0]; return { text, jumps, picture: Math.round(e.responseEnd), name: i.currentSrc.split('/').pop() } }); say(r.picture < 2300 && sum < 1e6 && r.jumps < .02, 'speed on slow 4G', `text after ${r.text} ms, ${r.name} all there after ${r.picture} ms, ${Math.round(sum / 1000)} KB before the first tap, layout jumps ${r.jumps.toFixed(3)}`); await c.close()
}
// How a demo ends up: [name, browser, size, address, what to break before the page and the worker of its game start, what must come].
const strip = () => { delete Object.getPrototypeOf(navigator).gpu }
const noAdapter = () => { navigator.gpu.requestAdapter = async () => null }
const noDevice = () => { GPUAdapter.prototype.requestDevice = async () => { throw Error('no device for you') } }
const lost = () => { const own = GPUAdapter.prototype.requestDevice; GPUAdapter.prototype.requestDevice = async function (...a) { const d = await own.apply(this, a); setTimeout(() => d.destroy(), 5000); return d } }
const trap = () => { const own = WebAssembly.instantiate; WebAssembly.instantiate = async (...a) => { const i = await own(...a); let n = 0; return { exports: { ...i.exports, bones_frame: g => { if (n++ > 40) throw new WebAssembly.RuntimeError('memory access out of bounds'); return i.exports.bones_frame(g) } } } } }
const still = () => { const own = WebAssembly.instantiate; WebAssembly.instantiate = async (...a) => { const i = await own(...a); return new Promise(r => setTimeout(() => r(i), 3e5)) } }
const slow = () => { const own = globalThis.requestAnimationFrame; if (globalThis !== globalThis.top) globalThis.requestAnimationFrame = f => setTimeout(() => own(f), 200) }
const blank = () => { if (globalThis === globalThis.top) return; const own = GPUCommandEncoder.prototype.copyTextureToBuffer; GPUCommandEncoder.prototype.copyTextureToBuffer = function (s, d, z) { if (z[0] < 100) return own.call(this, s, d, z) } }
// A shader is missing all the time, as in Firefox for seconds after the first picture. The game moves meanwhile, or it stands still after its first pictures.
const lacks = () => { if (globalThis.window) { let own; Object.defineProperty(window, 'bones', { get: () => own, set: v => { v.busy = () => true; own = v } }) } }
const stalls = () => { if (globalThis.window) { let own; Object.defineProperty(window, 'bones', { get: () => own, set: v => { let n = v.frames; Object.defineProperty(v, 'frames', { get: () => Math.min(n, 9), set: k => { n = k } }); v.busy = () => true; own = v } }) } }
const ills = { strip, noAdapter, noDevice, lost, trap, still, slow, blank, lacks, stalls }
const pocket = phone(390, 664), desk = { viewport: { width: 1280, height: 800 } }
const cases = [
  ['full on a desk', 'chromium', desk, 'show_isle', '', null, 'live'], ['light, own fingers', 'chromium', pocket, 'show_isle', '', null, 'live'], ['light on its side', 'chromium', phone(750, 342), 'show_isle', '', null, 'live'],
  ['show_worlds on a desk', 'chromium', desk, 'show_worlds', '', null, 'live'],
  ['shaders missing, moves', 'chromium', desk, 'show_isle', '', lacks, 'live'], ['shaders missing, stands still', 'chromium', desk, 'show_isle', '', stalls, 'offer'],
  ['film asked for', 'chromium', desk, 'show_isle', '?demo=film', null, 'film'],
  ['second visit, live', 'chromium', desk, 'show_isle', '', null, 'live'], ['second visit, film asked for', 'chromium', desk, 'show_isle', '?demo=film', null, 'film'], ['second visit, no adapter', 'chromium', pocket, 'show_isle', '', noAdapter, 'film'], ['second visit, trapped', 'chromium', pocket, 'show_isle', '', trap, 'film'],
  ['no WebGPU, phone', 'chromium', pocket, 'show_isle', '', strip, 'film'], ['no WebGPU, WebKit', 'webkit', pocket, 'show_isle', '', null, 'film'], ['no WebGPU, WebKit, side', 'webkit', phone(750, 342), 'show_isle', '', null, 'film'], ['no WebGPU, desk', 'webkit', desk, 'show_isle', '', null, 'film'],
  ['no adapter', 'chromium', pocket, 'show_isle', '', noAdapter, 'film'], ['no device', 'chromium', pocket, 'show_isle', '', noDevice, 'live'], ['device lost', 'chromium', pocket, 'show_isle', '', lost, 'film'], ['trapped', 'chromium', pocket, 'show_isle', '', trap, 'film'],
  ['blank picture', 'chromium', pocket, 'show_isle', '', blank, 'film'], ['start hangs', 'chromium', pocket, 'show_isle', '', still, 'offer'], ['five frames a second', 'chromium', pocket, 'show_isle', '', slow, 'offer']]
const page = readFileSync(join(root, 'index.html'), 'utf8'); for (const id of new Set([...page.matchAll(/data-live="(\w+)"/g)].map(m => m[1]))) if (id !== 'show_isle') cases.push([`${id} on a phone`, 'chromium', pocket, id, '', null, 'live'])
// Plants wait on an iPhone for Safari 27.3; other demos do not, and ?demo=light asks for them all the same.
const apple = v => ({ ...pocket, userAgent: `Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) ${v} Mobile/15E148 Safari/604.1` })
if (/data-live="show_isle"[^>]*? data-plants/.test(page)) cases.push(['iPhone, plants', 'chromium', apple('Version/27.2'), 'show_isle', '', null, 'film'], ['iPhone, plants, no version', 'chromium', apple('CriOS/148.0'), 'dogfight', '', null, 'film'], ['iPhone, plants, Safari 27.3', 'chromium', apple('Version/27.3'), 'show_isle', '', null, 'live'], ['iPhone, plants asked for', 'chromium', apple('Version/27.2'), 'show_isle', '?demo=light', null, 'live'], ['iPhone, no plants', 'chromium', apple('Version/27.2'), 'show_players', '', null, 'live'])
// A new page must not run with the script or the style of the last one, which a browser may still hold.
if ('marks'.includes(only)) for (const f of ['site.css', 'site.js']) say(new RegExp(`"${f}\\?v=\\w{12}"`).test(page), `the page asks for ${f} with a mark`)
// Demos without a 3D scene play without WebGPU too, and take the one copy of what that needs.
for (const [, id] of page.matchAll(/data-live="(\w+)"[^>]*? data-flat/g)) cases.push([`${id} without WebGPU`, 'chromium', desk, id, '', strip, 'live'], [`${id} without WebGPU on a phone`, 'chromium', pocket, id, '', strip, 'live'], [`${id} without an adapter`, 'chromium', desk, id, '', noAdapter, 'live'])
async function demo([name, engine, how, id, query, broken, want], b) {
  const c = await b.newContext(how), p = await c.newPage(); let note = ''; p.on('pageerror', e => { if (!/out of bounds/.test(e.message)) note += ' ' + e.message }); if (broken) { await p.addInitScript(broken); await c.addCookies([{ name: 'broken', value: broken.name, url: home }]) }
  try {
    // On a second visit the service worker of the page (isolate.js) is there, and demos may use several threads.
    if (/second visit/.test(name)) { await p.goto(home); await p.evaluate(() => navigator.serviceWorker.ready); await p.goto(home + query); if (!await p.evaluate(() => crossOriginIsolated)) note += ' NOT isolated' } else await p.goto(home + query); await p.locator(`[data-live="${id}"][data-into="stage"]`).click()
    const state = () => p.evaluate(() => { const l = document.querySelector('.live'), v = l?.querySelector('video'), f = l?.querySelector('iframe')?.contentWindow; return !l ? 'closed' : v ? (v.currentTime > .1 && v.videoWidth === 1280 ? 'film' : 'film waits') : !l.querySelector('.offer').hidden ? 'offer' : l.classList.contains('ready') ? 'live' : 'loading' })
    let s, t0 = Date.now(), soon = /lost|trapped|frames a/.test(name); while (Date.now() - t0 < 50000) { s = await state(); if (want === 'any' ? /^(film|live)$/.test(s) : s === want) break; await p.waitForTimeout(200) }
    const took = Date.now() - t0; await p.waitForTimeout(700); const say_ = await p.evaluate(() => document.querySelector('.live [role=status]')?.textContent)
    if (dir) await p.screenshot({ path: `${dir}/way-${name.replace(/\W+/g, '-')}.png` })
    if (s === 'live') note += ` ${await p.evaluate(() => document.querySelector('.live iframe').contentWindow.bones.threads?.() ?? 1)} threads,`
    // Otherwise the page takes a long start for a file that never came, and shows the film.
    if (s === 'live' && !await p.evaluate(() => document.querySelector('.live iframe').contentWindow.player.whole)) s = 'the page does not know that the game file is there'
    if (broken === stalls && await p.evaluate(() => document.querySelector('.live').classList.contains('ready'))) s = 'a demo that stands still is shown'
    // A demo has another layout for fingers, and only a phone or a tablet may get it.
    if (s === 'live' && await p.evaluate(() => !!document.querySelector('.live iframe').contentDocument.querySelector('meta[name=bones-set][content="TOUCH=1"]')) !== !!how.hasTouch) s = 'the demo is told wrongly whether there are fingers'
    if (s === 'live' && how.hasTouch) { // Push the stick up with the left thumb, then the picture must change; the canvas must be small.
      const x = await p.evaluate(async () => { const w = document.querySelector('.live iframe').contentWindow, k = w.document.getElementById('c'); w.keys = []; for (const n of ['keydown', 'keyup']) w.addEventListener(n, e => w.keys.push(n[3] + e.code)); w.mouse = 0; k.addEventListener('pointermove', e => { w.mouse += Math.abs(e.movementX) }); const s = await w.bones.picture(); return { px: s.w * s.h, w: s.w, css: k.clientWidth } })
      const cdp = await c.newCDPSession(p), { width: W, height: H } = how.viewport, touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y, id]) => ({ x, y, id })) })
      await touch('touchStart', [[80, H - 90, 1]]); await touch('touchMove', [[80, H - 130, 1]]); await p.waitForTimeout(300); await touch('touchStart', [[80, H - 130, 1], [W - 120, H - 200, 2]]); await touch('touchMove', [[80, H - 130, 1], [W - 60, H - 200, 2]]); await p.waitForTimeout(500); if (dir) await p.screenshot({ path: `${dir}/way-${name.replace(/\W+/g, '-')}-thumbs.png` }); await touch('touchEnd', []); await p.waitForTimeout(100)
      const y = await p.evaluate(() => { const w = document.querySelector('.live iframe').contentWindow; return { keys: w.keys.join(' '), mouse: Math.round(w.mouse) } }); note += ` ${x.w}/${x.css} px wide, keys ${y.keys}, look ${y.mouse}`; if (y.keys) s = 'thumbs do not work'; if (x.px > 7.3e5) s = 'too many pixels'
      await p.setViewportSize({ width: H, height: W }); await p.waitForTimeout(500); const t = await p.evaluate(async () => { const s = await document.querySelector('.live iframe').contentWindow.bones.picture(); return [s.w / s.h, innerWidth / innerHeight] }); if (Math.abs(t[0] - t[1]) > .1) s = `turned wrongly ${t}`
    }
    if (how.hasTouch && s !== 'closed') { await p.goBack({ waitUntil: 'commit' }).catch(() => {}); await p.waitForTimeout(300); if (await p.locator('.live').count()) note += ' STAYS OPEN after going back' }
    say((want === 'any' ? /^(film|live)$/.test(s) : s === want) && !/STAYS|NOT/.test(note), `demo ${name}`, `${s} after ${(took / 1000).toFixed(1)} s;${note} "${say_}"`)
  } catch (e) { say(false, `demo ${name}`, String(e.message).split('\n')[0] + note) } await c.close()
}
const open = {}, of = e => open[e] ??= e === 'webkit' ? webkit.launch() : launch(), jobs = []
for (const e of ['chromium', 'webkit']) for (const [n, how] of sizes) if (`${e} ${n}`.includes(only)) jobs.push(async () => layout(e, n, how, await of(e)))
if ('speed'.includes(only)) jobs.push(async () => speed(await of('chromium')))
for (const c of cases) if (`demo ${c[0]}`.includes(only)) jobs.push(async () => demo(c, await of(c[1])))
await Promise.all(Array.from({ length: 4 }, async () => { for (let j; (j = jobs.shift());) { let late; await Promise.race([j().catch(e => say(false, 'a check', e.message.split('\n')[0])), new Promise(r => { late = setTimeout(() => r(say(false, 'a check', 'took over 70 s')), 70000) })]); clearTimeout(late) } }))
for (const b of Object.values(open)) await b.then(b => b.close(), () => {}); srv.close(); console.log(bad ? `${bad} failed` : 'all good'); process.exit(bad ? 1 : 0)
