// Finds Chromium and starts it without a window and with WebGPU, for every tool that needs a browser.
import { readdirSync, existsSync } from 'node:fs'; import { join } from 'node:path'; import { homedir } from 'node:os'
import { chromium } from 'playwright-core'
const mac = process.platform === 'darwin', cache = process.env.PLAYWRIGHT_BROWSERS_PATH || join(homedir(), mac ? 'Library/Caches/ms-playwright' : '.cache/ms-playwright')
const places = ['chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing', 'chrome-mac/Chromium.app/Contents/MacOS/Chromium', 'chrome-linux/chrome', 'chrome-linux64/chrome', 'chrome-linux-arm64/chrome']
// Two graphics cards in one machine: Chromium draws the page with one and WebGPU with the other, and cannot pass the picture between them.
const nvidia = mac || process.env.VK_DRIVER_FILES ? undefined : ['/etc/vulkan/icd.d/nvidia_icd.json', '/usr/share/vulkan/icd.d/nvidia_icd.json'].find(existsSync)
/** What a page must be sent with so that its game may use several threads. */
export const ISOLATED = { 'cross-origin-opener-policy': 'same-origin', 'cross-origin-embedder-policy': 'require-corp' }
export async function launch() {
  const exe = process.env.CHROME || (existsSync(cache) ? readdirSync(cache) : []).filter(d => /^chromium-\d+$/.test(d)).sort().reverse().flatMap(d => places.map(p => join(cache, d, p))).find(existsSync)
  if (!exe) { console.error(`no Chromium in ${cache}. Do: npx playwright-core install chromium, or set CHROME to a browser with WebGPU`); process.exit(1) }
  return chromium.launch({ executablePath: exe, ...(nvidia && { env: { ...process.env, VK_DRIVER_FILES: nvidia } }), args: ['--headless=new', '--enable-unsafe-webgpu', '--enable-gpu', '--enable-features=Vulkan', ...(mac ? ['--use-angle=metal'] : ['--use-angle=vulkan', '--disable-vulkan-surface', '--ignore-gpu-blocklist'])] })
}
/** Takes a picture of the page. Headless Chromium on Linux leaves the WebGPU canvas black, so there the finished frame is read back and laid over it.
 *  False when that frame is one flat colour. */
export async function shoot(page, path) {
  const drawn = mac || await page.evaluate(async () => { if (!window.bones?.picture) return false; const { w, h, rgba } = await window.bones.picture(), all = new Uint32Array(rgba.buffer), s = document.createElement('canvas'); s.id = 'still'; s.width = w; s.height = h; s.style.cssText = 'position:fixed;inset:0'; s.getContext('2d').putImageData(new ImageData(rgba, w, h), 0, 0); document.getElementById('c').after(s); return all.some(x => x !== all[0]) })
  await page.evaluate(() => document.getElementById('w')?.remove())  // the painted sky of rhi/web/index.html fades for 0.6 s after the first frame
  await page.screenshot({ path }); if (!mac) await page.evaluate(() => document.getElementById('still')?.remove())
  return drawn
}
