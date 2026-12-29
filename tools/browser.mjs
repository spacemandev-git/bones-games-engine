// Finds Chromium and starts it without a window and with WebGPU, for every tool that needs a browser.
import { readdirSync, readFileSync, realpathSync, existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'; import { join, sep } from 'node:path'; import { homedir, tmpdir } from 'node:os'; import { spawnSync } from 'node:child_process'; import { createServer } from 'node:http'; import { started } from './agent/web-start.mjs'
const mac = process.platform === 'darwin', win = process.platform === 'win32', cache = process.env.PLAYWRIGHT_BROWSERS_PATH || join(homedir(), mac ? 'Library/Caches/ms-playwright' : '.cache/ms-playwright')
const places = ['chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing', 'chrome-mac/Chromium.app/Contents/MacOS/Chromium', 'chrome-linux/chrome', 'chrome-linux64/chrome', 'chrome-linux-arm64/chrome']
// Windows: Edge is always there. Direct3D 12 needs no flags; those for Vulkan leave WebGPU without an adapter. The profile is a new folder in TEMP.
const edge = win ? [process.env['ProgramFiles(x86)'], process.env.ProgramFiles].filter(Boolean).map(d => join(d, 'Microsoft/Edge/Application/msedge.exe')).find(existsSync) : undefined
// UNCAPPED=1: frames as fast as the graphics card draws them, not 60 a second. To measure with.
const system = mac ? ['--enable-features=Vulkan', '--use-angle=metal'] : win ? [] : ['--enable-features=Vulkan', '--use-angle=vulkan', '--disable-vulkan-surface', '--ignore-gpu-blocklist'], uncapped = process.env.UNCAPPED ? ['--disable-gpu-vsync', '--disable-frame-rate-limit'] : []
// Two graphics cards in one machine: Chromium draws the page with one and WebGPU with the other, and cannot pass the picture between them.
const nvidia = mac || process.env.VK_DRIVER_FILES ? undefined : ['/etc/vulkan/icd.d/nvidia_icd.json', '/usr/share/vulkan/icd.d/nvidia_icd.json'].find(existsSync)
// WebGL draws through EGL there, and the first maker of it that EGL finds is often Mesa, whose processor then draws. The file that names NVIDIA's gives the card. A machine that has the card but
// not the file, such as a container, is left to Chromium's own choice, which finds the card by Vulkan.
const egl = nvidia && ['/usr/share/glvnd/egl_vendor.d/10_nvidia.json', '/etc/glvnd/egl_vendor.d/10_nvidia.json'].find(existsSync), angle = mac || win || nvidia && !egl ? [] : ['--use-angle=gl-egl']
/** False before `npm ci`. Ask before a long build; what needs no browser must run without playwright-core, so nothing here loads it but `launch`. */
export const driver = () => { try { import.meta.resolve('playwright-core'); return true } catch { return false } }
export const NO_DRIVER = ['playwright-core, which drives the browser, is not installed', 'npm ci']
/** The Chromium that `launch` takes, or undefined: then `launch` ends the program. */
export const installed = () => process.env.CHROME || (existsSync(cache) ? readdirSync(cache) : []).filter(d => /^chromium-\d+$/.test(d)).sort().reverse().flatMap(d => places.map(p => join(cache, d, p))).find(existsSync) || edge
/** What a page must be sent with so that its game may use several threads. */
export const ISOLATED = { 'cross-origin-opener-policy': 'same-origin', 'cross-origin-embedder-policy': 'require-corp' }
/** Where an installed browser lies: `chrome`, `edge`, or a path as it is. */
export const find = name => { const at = { chrome: ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/opt/google/chrome/chrome', ...[process.env.ProgramFiles, process.env['ProgramFiles(x86)'], process.env.LOCALAPPDATA].filter(Boolean).map(d => join(d, 'Google/Chrome/Application/chrome.exe'))], edge: ['/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge', '/usr/bin/microsoft-edge', edge].filter(Boolean) }[name] ?? [name], f = at.find(existsSync); if (!f) { console.error(`no browser ${name} here; looked at ${at.join(', ')}`); process.exit(1) } return f }
/** A folder for a browser's profile. In a profile that is new to them, Chrome and Edge on Windows try the user's account with an empty password, to learn whether it has one,
 *  and ten such failures in ten minutes lock the account. They do not where `Local State` says that this was done since the password last changed. Every tool takes its profiles from here. */
const calm = dir => { if (win && !existsSync(join(dir, 'Local State'))) { mkdirSync(dir, { recursive: true })
  writeFileSync(join(dir, 'Local State'), JSON.stringify({ password_manager: { os_password_blank: false, os_password_last_changed: String((Date.now() + 11644473600000) * 1000) } })) } return dir }  // microseconds since 1601
/** A new one in TEMP, gone when this program ends. */
export const profile = () => { const dir = mkdtempSync(join(tmpdir(), 'bones-browser-')); process.on('exit', () => { try { rmSync(dir, { recursive: true, force: true, maxRetries: 5 }) } catch { /* the browser still holds it */ } }); return calm(dir) }
/** BROWSER=webkit or firefox: Playwright's build of that engine instead of Chromium, for tools that ask nothing of Chromium alone. */
export const ENGINE = process.env.BROWSER || 'chromium'
const SOFTWARE = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
/** Waits while somebody measures on the graphics card, where BONES_CARD_LOCK says how to know: tools/card-free.sh. */
export const cardFree = () => { if (process.env.BONES_CARD_LOCK) spawnSync('sh', [join(import.meta.dirname, 'card-free.sh')], { stdio: 'inherit' }) }
/** `more` goes to Chromium as it is, `headed` opens a window. With `old` a browser for pages that use WebGL2 instead of WebGPU: through Vulkan, Chromium without a window loses WebGL after half a second.
 *  `old` = 'software' has no graphics card at all: the processor draws, as in a container or a test machine.
 *  `home` is a folder in which the browser and the graphics driver keep what they stored, for a second visit; then a context comes back.
 *  A video decoded on the card takes the context of WebGL along when there is no window, so with `old` the processor decodes. */
export async function launch(old = false, more = [], headed = false, home = '') {
  if (!driver()) { console.error(NO_DRIVER.join('. Do: ')); process.exit(1) }
  if (old !== 'software') cardFree()
  const { chromium, firefox, webkit } = await import('playwright-core')
  if (ENGINE !== 'chromium') { const e = { firefox, webkit }[ENGINE], how = { headless: !headed }; return home ? e.launchPersistentContext(join(home, 'profile'), { ...how, viewport: { width: 1280, height: 800 } }) : e.launch(how) }
  const hidden = headed ? [] : ['--headless=new']
  const exe = installed()
  if (!exe) { console.error(`no Chromium in ${cache}. Do: npx playwright-core install chromium, or set CHROME to a browser with WebGPU`); process.exit(1) }
  // SwiftShader is a Vulkan driver too: with another one named, the card would draw and nobody would notice.
  const plain = old === 'software', env = { ...process.env }; if (plain) delete env.VK_DRIVER_FILES
  const how = { executablePath: exe, headless: !headed, ...((nvidia || home || plain) && { env: { ...env, ...(nvidia && !plain && { VK_DRIVER_FILES: nvidia, ...(egl && !process.env.__EGL_VENDOR_LIBRARY_FILENAMES && { __EGL_VENDOR_LIBRARY_FILENAMES: egl }) }), ...(home && { __GL_SHADER_DISK_CACHE_PATH: home, MESA_SHADER_CACHE_DIR: home }) } }), args: [...more, ...(old === 'software' ? [...hidden, ...SOFTWARE] : old ? [...hidden, '--ignore-gpu-blocklist', '--enable-gpu', '--disable-accelerated-video-decode', ...angle, ...uncapped] : [...hidden, '--enable-unsafe-webgpu', '--enable-gpu', ...system, ...uncapped])] }
  if (home) return chromium.launchPersistentContext(calm(join(home, 'profile')), { ...how, viewport: { width: 1280, height: 800 } })
  // On Windows with a profile of ours: launch() makes one of its own and takes no other.
  const b = win ? (await chromium.launchPersistentContext(profile(), how)).browser() : await chromium.launch(how), fresh = b.newPage.bind(b), context = b.newContext.bind(b)
  // A page of this machine comes, however busy it is: 30 seconds, as Playwright has it, were too few beside a full test run.
  const patient = c => { c.setDefaultNavigationTimeout(180000); return c }; b.newContext = async o => patient(await context(o))
  b.newPage = async o => { const p = patient(await fresh(o)); return old ? p : seen(p) }; return b
}
/** Whether a picture of the page holds the WebGPU canvas. Headless Chromium leaves it out on Linux, and on Windows where nobody is signed in at a screen (a service, SSH). */
export const SHOWN = mac || win && !!process.env.SESSIONNAME
/// Where it does not, the finished frame is read back and laid over it; `false` when there is none or it is one flat colour.
const lay = async page => await page.evaluate(async () => { if (!window.bones?.picture) return false; const { w, h, rgba } = await window.bones.picture(), all = new Uint32Array(rgba.buffer), s = document.createElement('canvas'); s.id = 'still'; s.width = w; s.height = h; s.style.cssText = 'position:fixed;inset:0'; s.getContext('2d').putImageData(new ImageData(rgba, w, h), 0, 0); document.getElementById('c').after(s); return all.some(x => x !== all[0]) })
const lift = page => page.evaluate(() => document.getElementById('still')?.remove())
/** What Chromium says when the sound device of this machine fails, as that of a remote desktop without its visitor: no fault of a game. */
export const MACHINE = /^The AudioContext encountered an error from the audio device/
/** The page's own `screenshot` shows the game, too, on every system: a maker's script uses that one, and a black picture says nothing about why. */
const seen = page => { if (SHOWN || page.plain) return page; page.plain = page.screenshot.bind(page); page.screenshot = async o => { await lay(page).catch(() => {}); try { return await page.plain(o) } finally { await lift(page).catch(() => {}) } }; return page }
/** Takes a picture of the page as `page.screenshot` does. False when the frame is one flat colour. */
export async function shoot(page, path) {
  const drawn = SHOWN || await lay(page)
  await page.evaluate(() => { for (const id of ['w', 'quick']) document.getElementById(id)?.remove() })  // the painted sky of rhi/web/index.html fades for 0.15 s after the first frame; a quick build wears a sign
  await (page.plain ?? page.screenshot.bind(page))({ path }); if (!SHOWN) await lift(page)
  return drawn
}
const TYPES = { html: 'text/html', js: 'text/javascript', wasm: 'application/wasm', json: 'application/json', css: 'text/css', png: 'image/png' }
/** A web server for one folder: { home, close }. `headers` go with every file. */
export async function serve(dir, { headers = ISOLATED } = {}) {
  const root = realpathSync(dir), srv = createServer((q, r) => { try { const p = decodeURIComponent(new URL(q.url, 'http://x').pathname), f = realpathSync(join(root, p.endsWith('/') ? p + 'index.html' : p)); if (!f.startsWith(root + sep)) throw 0
    const b = readFileSync(f); r.writeHead(200, { ...headers, 'content-type': TYPES[f.split('.').pop()] ?? 'application/octet-stream' }); r.end(b) } catch { r.statusCode = 404; r.end() } })
  await new Promise(ok => srv.listen(0, '127.0.0.1', ok)); return { home: `http://127.0.0.1:${srv.address().port}/`, close: () => { srv.closeAllConnections(); srv.close() } }
}
/** Opens a page that is ready to be published, such as build/web/NAME, as a player's browser does, and waits until the game runs. For a tester of one's own, with real keys: `page` is
 *  Playwright's, `said(/words/)` waits for the next line of the console with these words and gives it, `close()` ends it all and fails when the page had an error.
 *  `query` goes into the address (`SEED=7`), `old` as in `launch`. */
export async function visit(dir, { size = '1280x720', query = '', old = false, patience = 30 } = {}) {
  if (!existsSync(join(dir, 'index.html'))) throw Error(`there is no page in ${dir}. Do: tools/build-web.sh NAME`)
  const srv = await serve(dir), [width, height] = size.split('x').map(Number), browser = await launch(old), page = await browser.newPage({ viewport: { width, height } }), lines = [], wrong = []; let at = 0, wake = () => {}
  const end = async () => { await browser.close().catch(() => {}); srv.close() }
  page.on('pageerror', e => { if (MACHINE.test(e.message)) return; wrong.push(e.message); wake() }); page.on('console', m => { const t = m.text(); if (MACHINE.test(t) || /^Failed to load resource\b.*\b404\b/.test(t)) return; if (m.type() === 'error') wrong.push(t); lines.push(t); wake() })
  await page.goto(`${srv.home}?${query}`); const why = await started(page); if (why) { await end(); throw Error(why) }
  // A key that comes before the first pictures finds no title to act on.
  await page.waitForFunction(() => window.bones.stands() && window.bones.frames > 10, null, { timeout: 240000 }).catch(async () => { await end(); throw Error(`the game draws no pictures. Its last lines:\n  ${lines.slice(-8).join('\n  ')}`) })
  const said = async (words, seconds = patience) => { for (const t0 = Date.now(); ;) { while (at < lines.length) if (lines[at++].match(words)) return lines[at - 1]
    const left = t0 + seconds * 1000 - Date.now(); if (left <= 0) { await end(); throw Error(`the console said nothing like ${words} for ${seconds} s. Its last lines:\n  ${lines.slice(-8).join('\n  ')}`) }
    let timer; await new Promise(ok => { wake = ok; timer = setTimeout(ok, left) }); clearTimeout(timer) } }
  return { page, lines, said, close: async () => { await end(); if (wrong.length) throw Error(`the page had errors:\n  ${wrong.join('\n  ')}`) } }
}
/** Where the game of a page runs: the worker of its own, or the page (docs/WEB_THREADS.md). Ask when `window.bones` is there. The workers after the first only help the game and never answer. */
export const home = async page => await page.evaluate(() => !!window.bones?.worker) ? page.workers().find(w => w.url().startsWith('blob:')) : page
/** Runs `f`, a function or a script, before the page's own scripts, on the page and in every worker of the game: `addInitScript` reaches only the page.
 *  `host` is the text of the game's host.js, where Node cannot fetch it from the address that the browser sees. */
export async function everywhere(page, f, host) {
  const code = typeof f === 'string' ? f : `(${f})()`; await page.addInitScript(f)
  await page.route(u => u.pathname.endsWith('/host.js'), async r => { const a = host ? null : await r.fetch(); await r.fulfill({ ...(a ? { response: a } : { contentType: 'text/javascript' }), body: `if (typeof document === 'undefined') { ${code} }\n` + (host ?? await a.text()) }) })
}
