// Finds Chromium and starts it without a window and with WebGPU, for every tool that needs a browser.
import { readdirSync, existsSync } from 'node:fs'; import { join } from 'node:path'; import { homedir } from 'node:os'
import { chromium } from 'playwright-core'
const mac = process.platform === 'darwin', cache = process.env.PLAYWRIGHT_BROWSERS_PATH || join(homedir(), mac ? 'Library/Caches/ms-playwright' : '.cache/ms-playwright')
const places = ['chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing', 'chrome-mac/Chromium.app/Contents/MacOS/Chromium', 'chrome-linux/chrome', 'chrome-linux64/chrome', 'chrome-linux-arm64/chrome']
export async function launch() {
  const exe = process.env.CHROME || (existsSync(cache) ? readdirSync(cache) : []).filter(d => /^chromium-\d+$/.test(d)).sort().reverse().flatMap(d => places.map(p => join(cache, d, p))).find(existsSync)
  if (!exe) { console.error(`no Chromium in ${cache}. Do: npx playwright-core install chromium, or set CHROME to a browser with WebGPU`); process.exit(1) }
  return chromium.launch({ executablePath: exe, args: ['--headless=new', '--enable-unsafe-webgpu', '--enable-gpu', '--enable-features=Vulkan', ...(mac ? ['--use-angle=metal'] : ['--use-angle=vulkan', '--disable-vulkan-surface', '--ignore-gpu-blocklist'])] })
}
