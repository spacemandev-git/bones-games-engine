// Finds Chromium and starts it without a window and with WebGPU, for every tool that needs a browser.
import { readdirSync, existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'; import { join } from 'node:path'; import { homedir, tmpdir } from 'node:os'
const mac = process.platform === 'darwin', win = process.platform === 'win32', cache = process.env.PLAYWRIGHT_BROWSERS_PATH || join(homedir(), mac ? 'Library/Caches/ms-playwright' : '.cache/ms-playwright')
const places = ['chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing', 'chrome-mac/Chromium.app/Contents/MacOS/Chromium', 'chrome-linux/chrome', 'chrome-linux64/chrome', 'chrome-linux-arm64/chrome']
// Windows: Edge is always there. Direct3D 12 needs no flags; those for Vulkan leave WebGPU without an adapter. The profile is a new folder in TEMP.
const edge = win ? [process.env['ProgramFiles(x86)'], process.env.ProgramFiles].filter(Boolean).map(d => join(d, 'Microsoft/Edge/Application/msedge.exe')).find(existsSync) : undefined
// UNCAPPED=1: frames as fast as the graphics card draws them, not 60 a second. To measure with.
const system = mac ? ['--enable-features=Vulkan', '--use-angle=metal'] : win ? [] : ['--enable-features=Vulkan', '--use-angle=vulkan', '--disable-vulkan-surface', '--ignore-gpu-blocklist'], uncapped = process.env.UNCAPPED ? ['--disable-gpu-vsync', '--disable-frame-rate-limit'] : []
// Two graphics cards in one machine: Chromium draws the page with one and WebGPU with the other, and cannot pass the picture between them.
const nvidia = mac || process.env.VK_DRIVER_FILES ? undefined : ['/etc/vulkan/icd.d/nvidia_icd.json', '/usr/share/vulkan/icd.d/nvidia_icd.json'].find(existsSync)
/** False before `npm ci`. Ask before a long build; what needs no browser must run without playwright-core, so nothing here loads it but `launch`. */
export const driver = () => { try { import.meta.resolve('playwright-core'); return true } catch { return false } }
export const NO_DRIVER = ['playwright-core, which drives the browser, is not installed', 'npm ci']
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
/** `more` goes to Chromium as it is, `headed` opens a window. With `old` a browser for pages that use WebGL2 instead of WebGPU: through Vulkan, Chromium without a window loses WebGL after half a second.
 *  `old` = 'software' has no graphics card at all: the processor draws, as in a container or a test machine.
 *  `home` is a folder in which the browser and the graphics driver keep what they stored, for a second visit; then a context comes back. */
export async function launch(old = false, more = [], headed = false, home = '') {
  if (!driver()) { console.error(NO_DRIVER.join('. Do: ')); process.exit(1) }
  const { chromium, firefox, webkit } = await import('playwright-core')
  if (ENGINE !== 'chromium') { const e = { firefox, webkit }[ENGINE], how = { headless: !headed }; return home ? e.launchPersistentContext(join(home, 'profile'), { ...how, viewport: { width: 1280, height: 800 } }) : e.launch(how) }
  const hidden = headed ? [] : ['--headless=new']
  const exe = process.env.CHROME || (existsSync(cache) ? readdirSync(cache) : []).filter(d => /^chromium-\d+$/.test(d)).sort().reverse().flatMap(d => places.map(p => join(cache, d, p))).find(existsSync) || edge
  if (!exe) { console.error(`no Chromium in ${cache}. Do: npx playwright-core install chromium, or set CHROME to a browser with WebGPU`); process.exit(1) }
  // SwiftShader is a Vulkan driver too: with another one named, the card would draw and nobody would notice.
  const plain = old === 'software', env = { ...process.env }; if (plain) delete env.VK_DRIVER_FILES
  const how = { executablePath: exe, headless: !headed, ...((nvidia || home || plain) && { env: { ...env, ...(nvidia && !plain && { VK_DRIVER_FILES: nvidia }), ...(home && { __GL_SHADER_DISK_CACHE_PATH: home, MESA_SHADER_CACHE_DIR: home }) } }), args: [...more, ...(old === 'software' ? [...hidden, ...SOFTWARE] : old ? [...hidden, '--ignore-gpu-blocklist', '--enable-gpu', ...(mac || win ? [] : ['--use-angle=gl-egl']), ...uncapped] : [...hidden, '--enable-unsafe-webgpu', '--enable-gpu', ...system, ...uncapped])] }
  if (home) return chromium.launchPersistentContext(calm(join(home, 'profile')), { ...how, viewport: { width: 1280, height: 800 } })
  return win ? (await chromium.launchPersistentContext(profile(), how)).browser() : chromium.launch(how)  // launch() makes a profile of its own and takes no other
}
/** Takes a picture of the page. Headless Chromium on Linux leaves the WebGPU canvas black, so there the finished frame is read back and laid over it.
 *  False when that frame is one flat colour. */
export async function shoot(page, path) {
  const drawn = mac || win || await page.evaluate(async () => { if (!window.bones?.picture) return false; const { w, h, rgba } = await window.bones.picture(), all = new Uint32Array(rgba.buffer), s = document.createElement('canvas'); s.id = 'still'; s.width = w; s.height = h; s.style.cssText = 'position:fixed;inset:0'; s.getContext('2d').putImageData(new ImageData(rgba, w, h), 0, 0); document.getElementById('c').after(s); return all.some(x => x !== all[0]) })
  await page.evaluate(() => document.getElementById('w')?.remove())  // the painted sky of rhi/web/index.html fades for 0.15 s after the first frame
  await page.screenshot({ path }); if (!mac && !win) await page.evaluate(() => document.getElementById('still')?.remove())
  return drawn
}
/** Where the game of a page runs: the worker of its own, or the page (docs/WEB_THREADS.md). Ask when `window.bones` is there. The workers after the first only help the game and never answer. */
export const home = async page => await page.evaluate(() => !!window.bones?.worker) ? page.workers().find(w => w.url().startsWith('blob:')) : page
/** Runs `f`, a function or a script, before the page's own scripts, on the page and in every worker of the game: `addInitScript` reaches only the page.
 *  `host` is the text of the game's host.js, where Node cannot fetch it from the address that the browser sees. */
export async function everywhere(page, f, host) {
  const code = typeof f === 'string' ? f : `(${f})()`; await page.addInitScript(f)
  await page.route(u => u.pathname.endsWith('/host.js'), async r => { const a = host ? null : await r.fetch(); await r.fulfill({ ...(a ? { response: a } : { contentType: 'text/javascript' }), body: `if (typeof document === 'undefined') { ${code} }\n` + (host ?? await a.text()) }) })
}
