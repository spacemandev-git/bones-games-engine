// A headless Chromium with WebGPU, for the tools that look at web builds. $CHROME names another browser; $PLAYWRIGHT_BROWSERS_PATH another folder of them.
import { readdirSync, existsSync } from 'node:fs'; import { join } from 'node:path'; import { homedir } from 'node:os'
import { chromium } from 'playwright-core'
const mac = process.platform === 'darwin', cache = process.env.PLAYWRIGHT_BROWSERS_PATH || join(homedir(), mac ? 'Library/Caches/ms-playwright' : '.cache/ms-playwright')
const inside = ['chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing', 'chrome-mac/Chromium.app/Contents/MacOS/Chromium', 'chrome-linux/chrome', 'chrome-linux64/chrome']
/** The newest Chromium that Playwright has put on this machine. */
export const find = () => process.env.CHROME || (existsSync(cache) ? readdirSync(cache) : []).filter(d => /^chromium-\d+$/.test(d)).sort((a, b) => b.split('-')[1] - a.split('-')[1]).flatMap(d => inside.map(p => join(cache, d, p))).find(existsSync)
export async function launch() {
  const executablePath = find(); if (!executablePath) throw Error(`no Chromium in ${cache}. Do: npx playwright-core install chromium, or set CHROME to a browser with WebGPU`)
  return chromium.launch({ executablePath, args: ['--headless=new', '--enable-unsafe-webgpu', '--enable-gpu', ...(mac ? ['--use-angle=metal'] : []), '--enable-features=Vulkan'] })
}
