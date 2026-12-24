// Finds Chromium and starts it without a window and with WebGPU, for every tool that needs a browser.
import { readdirSync, existsSync } from 'node:fs'; import { join } from 'node:path'; import { homedir } from 'node:os'
import { chromium } from 'playwright-core'
const mac = process.platform === 'darwin', win = process.platform === 'win32', cache = process.env.PLAYWRIGHT_BROWSERS_PATH || join(homedir(), mac ? 'Library/Caches/ms-playwright' : '.cache/ms-playwright')
const places = ['chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing', 'chrome-mac/Chromium.app/Contents/MacOS/Chromium', 'chrome-linux/chrome', 'chrome-linux64/chrome', 'chrome-linux-arm64/chrome']
// Windows: Edge is always there. Direct3D 12 needs no flags; those for Vulkan leave WebGPU without an adapter. The profile is a new folder in TEMP.
const edge = win ? [process.env['ProgramFiles(x86)'], process.env.ProgramFiles].filter(Boolean).map(d => join(d, 'Microsoft/Edge/Application/msedge.exe')).find(existsSync) : undefined
// UNCAPPED=1: frames as fast as the graphics card draws them, not 60 a second. To measure with.
const system = mac ? ['--enable-features=Vulkan', '--use-angle=metal'] : win ? [] : ['--enable-features=Vulkan', '--use-angle=vulkan', '--disable-vulkan-surface', '--ignore-gpu-blocklist'], uncapped = process.env.UNCAPPED ? ['--disable-gpu-vsync', '--disable-frame-rate-limit'] : []
// Two graphics cards in one machine: Chromium draws the page with one and WebGPU with the other, and cannot pass the picture between them.
const nvidia = mac || process.env.VK_DRIVER_FILES ? undefined : ['/etc/vulkan/icd.d/nvidia_icd.json', '/usr/share/vulkan/icd.d/nvidia_icd.json'].find(existsSync)
/** What a page must be sent with so that its game may use several threads. */
export const ISOLATED = { 'cross-origin-opener-policy': 'same-origin', 'cross-origin-embedder-policy': 'require-corp' }
/** Where an installed browser lies: `chrome`, `edge`, or a path as it is. */
export const find = name => { const at = { chrome: ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/opt/google/chrome/chrome', ...[process.env.ProgramFiles, process.env['ProgramFiles(x86)'], process.env.LOCALAPPDATA].filter(Boolean).map(d => join(d, 'Google/Chrome/Application/chrome.exe'))], edge: ['/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge', '/usr/bin/microsoft-edge', edge].filter(Boolean) }[name] ?? [name], f = at.find(existsSync); if (!f) { console.error(`no browser ${name} here; looked at ${at.join(', ')}`); process.exit(1) } return f }
/** `more` goes to Chromium as it is, `headed` opens a window. With `old` a browser for pages that use WebGL2 instead of WebGPU: through Vulkan, Chromium without a window loses WebGL after half a second.
 *  `home` is a folder in which the browser and the graphics driver keep what they stored, for a second visit; then a context comes back. */
export async function launch(old = false, more = [], headed = false, home = '') {
  const hidden = headed ? [] : ['--headless=new']
  const exe = process.env.CHROME || (existsSync(cache) ? readdirSync(cache) : []).filter(d => /^chromium-\d+$/.test(d)).sort().reverse().flatMap(d => places.map(p => join(cache, d, p))).find(existsSync) || edge
  if (!exe) { console.error(`no Chromium in ${cache}. Do: npx playwright-core install chromium, or set CHROME to a browser with WebGPU`); process.exit(1) }
  const how = { executablePath: exe, headless: !headed, ...((nvidia || home) && { env: { ...process.env, ...(nvidia && { VK_DRIVER_FILES: nvidia }), ...(home && { __GL_SHADER_DISK_CACHE_PATH: home, MESA_SHADER_CACHE_DIR: home }) } }), args: [...more, ...(old ? [...hidden, '--ignore-gpu-blocklist', '--enable-gpu', ...(mac || win ? [] : ['--use-angle=gl-egl']), ...uncapped] : [...hidden, '--enable-unsafe-webgpu', '--enable-gpu', ...system, ...uncapped])] }
  return home ? chromium.launchPersistentContext(join(home, 'profile'), { ...how, viewport: { width: 1280, height: 800 } }) : chromium.launch(how)
}
/** Takes a picture of the page. Headless Chromium on Linux leaves the WebGPU canvas black, so there the finished frame is read back and laid over it.
 *  False when that frame is one flat colour. */
export async function shoot(page, path) {
  const drawn = mac || win || await page.evaluate(async () => { if (!window.bones?.picture) return false; const { w, h, rgba } = await window.bones.picture(), all = new Uint32Array(rgba.buffer), s = document.createElement('canvas'); s.id = 'still'; s.width = w; s.height = h; s.style.cssText = 'position:fixed;inset:0'; s.getContext('2d').putImageData(new ImageData(rgba, w, h), 0, 0); document.getElementById('c').after(s); return all.some(x => x !== all[0]) })
  await page.evaluate(() => document.getElementById('w')?.remove())  // the painted sky of rhi/web/index.html fades for 0.6 s after the first frame
  await page.screenshot({ path }); if (!mac && !win) await page.evaluate(() => document.getElementById('still')?.remove())
  return drawn
}
