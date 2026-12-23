// Holds one web build in headless Chromium and offers the same private socket as a native game (see link.mjs).
// Started by link.mjs only: settings come in BONES_WEB, the socket in BONES_LINK, the secret in BONES_LINK_TOKEN.
import { createServer as http } from 'node:http'
import { createServer } from 'node:net'
import { timingSafeEqual } from 'node:crypto'
import { readFileSync, readdirSync, existsSync, realpathSync } from 'node:fs'
import { join, extname, sep } from 'node:path'
import { homedir } from 'node:os'
import { chromium } from 'playwright-core'

const { dir, set, size, script } = JSON.parse(process.env.BONES_WEB), token = Buffer.from(process.env.BONES_LINK_TOKEN), [width, height] = size.split('x').map(Number), root = realpathSync(dir)
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.wasm': 'application/wasm' }
const srv = http((q, r) => {
  try {
    if (q.headers.host !== `127.0.0.1:${srv.address().port}`) throw 0
    const p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p === '/bones-script') { r.end(readFileSync(script)); return }
    const f = realpathSync(join(root, p === '/' ? 'index.html' : p)); if (!f.startsWith(root + sep)) throw 0
    const b = readFileSync(f); r.setHeader('content-type', mime[extname(f)] || 'application/octet-stream'); r.end(b)
  } catch { r.statusCode = 404; r.end() }
}).listen(0, '127.0.0.1')
await new Promise(r => srv.once('listening', r))
const cache = process.env.PLAYWRIGHT_BROWSERS_PATH || join(homedir(), process.platform === 'darwin' ? 'Library/Caches/ms-playwright' : '.cache/ms-playwright')
const exe = process.env.CHROME || (existsSync(cache) ? readdirSync(cache) : []).filter(d => /^chromium-\d+$/.test(d)).sort().reverse().flatMap(d => ['chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing', 'chrome-mac/Chromium.app/Contents/MacOS/Chromium', 'chrome-linux/chrome', 'chrome-linux64/chrome'].map(p => join(cache, d, p))).find(existsSync)
if (!exe) { console.error(`no Chromium in ${cache}. Do: npx playwright-core install chromium, or set CHROME to a browser with WebGPU`); process.exit(1) }
const browser = await chromium.launch({ executablePath: exe, args: ['--headless=new', '--enable-unsafe-webgpu', '--enable-gpu', '--use-angle=metal', '--enable-features=Vulkan'] })
let client = null, errors = 0; const quit = async () => { await browser.close().catch(() => {}); process.exit(0) }
// Nobody asked anything for 15 minutes: whoever started this is gone.
let idle = setTimeout(quit, 900000); const awake = () => { clearTimeout(idle); idle = setTimeout(quit, 900000) }
process.on('SIGTERM', quit); browser.on('disconnected', () => process.exit(1))
const page = await browser.newPage({ viewport: { width, height } })
page.on('console', m => { if (m.text().includes('404')) return; if (m.type() === 'error') errors++; console.log(m.text()) }); page.on('pageerror', e => { errors++; console.log('page error: ' + e.message) })
const send = o => client?.write(typeof o === 'string' ? o + '\n' : JSON.stringify(o) + '\n')
const shots = new Map()
await page.exposeFunction('bonesReply', async line => { const id = +/^\{"id":(\d+)/.exec(line)?.[1], file = shots.get(id); if (file) { shots.delete(id); if (line.includes('"ok":true')) await page.screenshot({ path: file }) } send(line) })
const query = new URLSearchParams(set); query.delete('BONES_SIZE'); if (script) query.set('BONES_SCRIPT', 'bones-script')
await page.goto(`http://127.0.0.1:${srv.address().port}/?${query}`)
await page.waitForFunction(() => window.bones || document.getElementById('m')?.textContent, null, { timeout: 60000 })
const failed = await page.evaluate(() => window.bones ? '' : document.getElementById('m').textContent); if (failed) { console.log('page error: ' + failed); await browser.close(); process.exit(1) }
const linked = await page.evaluate(() => { const l = window.bones.link; if (!l) return false; l.send = t => { l.fast = false; window.bonesReply(t) }; return true })

/// DOM names of the key codes games know (USB usages).
const DOM = { 40: 'Enter', 41: 'Escape', 42: 'Backspace', 43: 'Tab', 44: 'Space', 45: 'Minus', 46: 'Equal', 54: 'Comma', 55: 'Period', 56: 'Slash', 79: 'ArrowRight', 80: 'ArrowLeft', 81: 'ArrowDown', 82: 'ArrowUp', 224: 'ControlLeft', 225: 'ShiftLeft', 226: 'AltLeft', 229: 'ShiftRight' }
const dom = k => DOM[k] ?? (k >= 4 && k < 30 ? 'Key' + String.fromCharCode(61 + k) : k >= 30 && k < 40 ? 'Digit' + (k - 29) % 10 : k >= 58 && k < 70 ? 'F' + (k - 57) : null)
// Requests the page itself does not know: `frames N` waits, `picture FILE` films a game without a link, `key down|up CODE`
// presses a key on the page's real keyboard. The game stands still from there to its next request, so that the key falls into that step.
async function own(id, verb, arg) {
  if (verb === 'frames') { await page.waitForFunction(n => window.bones.frames >= n, +arg, { timeout: 120000 }); return { id, ok: true, frames: await page.evaluate(() => window.bones.frames), gpuErrors: await page.evaluate(() => window.bones.errors()), errors } }
  if (verb === 'key') { const [way, code] = arg.split(' '), k = dom(+code); if (!k) throw Error(`no key has code ${code}`); await page.evaluate(() => { window.bones.link.hold = true }); await page.keyboard[way](k); return { id, ok: true } }
  await page.screenshot({ path: arg }); return { id, ok: true, w: width, h: height }
}
createServer(c => {
  let buf = '', in_ = false; c.setEncoding('utf8'); c.on('error', () => {}); c.on('close', () => { if (client === c) client = null })
  c.on('data', async d => {
    awake(); buf += d; if (buf.length > 1 << 20) return c.destroy(); let i
    while ((i = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, i); buf = buf.slice(i + 1)
      if (!in_) { const t = Buffer.from(line); if (t.length !== token.length || !timingSafeEqual(t, token)) return c.destroy(); in_ = true; client = c; continue }
      const [, id, verb, arg] = /^(\d+) (\S+) ?(.*)$/.exec(line) || []; if (!id) continue
      if (verb === 'frames' || verb === 'picture' || verb === 'key') own(+id, verb, arg).then(send, e => send({ id: +id, ok: false, error: e.message }))
      else if (!linked) send({ id: +id, ok: false, error: 'this game has no link' })
      else { if (verb === 'shot') shots.set(+id, arg); await page.evaluate(l => { const k = window.bones.link; k.in.push(l); k.hold = false; if (/^\d+ step \d+ none/.test(l)) k.fast = true }, line).catch(e => send({ id: +id, ok: false, error: e.message })) }
    }
  })
}).listen(process.env.BONES_LINK)
