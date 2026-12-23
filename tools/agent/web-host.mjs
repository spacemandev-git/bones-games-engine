// Holds one web build in headless Chromium and offers the same private socket as a native game (see link.mjs).
// Started by link.mjs only: settings come in BONES_WEB, the socket in BONES_LINK, the secret in BONES_LINK_TOKEN.
import { createServer as http } from 'node:http'
import { createServer } from 'node:net'
import { timingSafeEqual } from 'node:crypto'
import { readFileSync, realpathSync } from 'node:fs'
import { join, extname, sep } from 'node:path'
import { launch, shoot, ISOLATED } from '../browser.mjs'

const { dir, set, size, script } = JSON.parse(process.env.BONES_WEB), token = Buffer.from(process.env.BONES_LINK_TOKEN), [width, height] = size.split('x').map(Number), root = realpathSync(dir)
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.wasm': 'application/wasm' }
const srv = http((q, r) => {
  try {
    if (q.headers.host !== `127.0.0.1:${srv.address().port}`) throw 0
    const p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p === '/bones-script') { r.end(readFileSync(script)); return }
    const f = realpathSync(join(root, p === '/' ? 'index.html' : p)); if (!f.startsWith(root + sep)) throw 0
    const b = readFileSync(f); for (const k in ISOLATED) r.setHeader(k, ISOLATED[k]); r.setHeader('content-type', mime[extname(f)] || 'application/octet-stream'); r.end(b)
  } catch { r.statusCode = 404; r.end() }
}).listen(0, '127.0.0.1')
await new Promise(r => srv.once('listening', r))
// GPU=webgl2 plays as in a browser without WebGPU: GPU=webgl2 tools/bones playtest NAME --web. (link.mjs hands on no BONES_ settings.)
const old = process.env.GPU === 'webgl2', browser = await launch(old)
let errors = 0; const quit = async () => { await browser.close().catch(() => {}); process.exit(0) }
// Nobody asked anything for 15 minutes: whoever started this is gone.
let idle = setTimeout(quit, 900000); const awake = () => { clearTimeout(idle); idle = setTimeout(quit, 900000) }
process.on('SIGTERM', quit); browser.on('disconnected', () => process.exit(1))
const page = await browser.newPage({ viewport: { width, height } })
page.on('console', m => { if (m.text().includes('404')) return; if (m.type() === 'error') errors++; console.log(m.text()) }); page.on('pageerror', e => { errors++; console.log('page error: ' + e.message) })
// One client at a time, like a native game; the others wait their turn. Requests get numbers of our own, because every client
// counts from 1 and may leave before its answer comes.
let client = null, serial = 0; const queue = [], asked = new Map()
const answer = (n, body) => { const a = asked.get(n); asked.delete(n); if (a && !a.c.destroyed) a.c.write(`{"id":${a.id},${body}\n`) }, say = (n, o) => answer(n, JSON.stringify(o).slice(1))
await page.exposeFunction('bonesReply', async line => { const m = /^\{"id":(\d+),/.exec(line); if (!m) return; const file = asked.get(+m[1])?.file; if (file && line.includes('"ok":true')) await shoot(page, file); answer(+m[1], line.slice(m[0].length)) })
const query = new URLSearchParams(set); query.delete('BONES_SIZE'); if (old) query.set('gpu', 'webgl2'); if (script) query.set('BONES_SCRIPT', 'bones-script')
await page.goto(`http://127.0.0.1:${srv.address().port}/?${query}`)
await page.waitForFunction(() => window.bones || document.getElementById('m')?.textContent, null, { timeout: 60000 })
const failed = await page.evaluate(() => window.bones ? '' : document.getElementById('m').textContent); if (failed) { console.log('page error: ' + failed); await browser.close(); process.exit(1) }
if (old && !await page.evaluate(() => !!window.bones.device.webgl)) { console.log('page error: GPU=webgl2 was asked for, but the page draws with WebGPU'); await browser.close(); process.exit(1) }
if (old) console.log('drawn with WebGL2')
const linked = await page.evaluate(() => { const l = window.bones.link; if (!l) return false; l.send = t => { l.fast = false; window.bonesReply(t) }; return true })

/// DOM names of the key codes games know (USB usages).
const DOM = { 40: 'Enter', 41: 'Escape', 42: 'Backspace', 43: 'Tab', 44: 'Space', 45: 'Minus', 46: 'Equal', 54: 'Comma', 55: 'Period', 56: 'Slash', 79: 'ArrowRight', 80: 'ArrowLeft', 81: 'ArrowDown', 82: 'ArrowUp', 224: 'ControlLeft', 225: 'ShiftLeft', 226: 'AltLeft', 229: 'ShiftRight' }
const dom = k => DOM[k] ?? (k >= 4 && k < 30 ? 'Key' + String.fromCharCode(61 + k) : k >= 30 && k < 40 ? 'Digit' + (k - 29) % 10 : k >= 58 && k < 70 ? 'F' + (k - 57) : null)
// Requests the page itself does not know: `frames N` waits, `picture FILE` films a game without a link, `key down|up CODE`
// presses a key on the page's real keyboard. The game stands still from there to its next request, so that the key falls into that step.
async function own(verb, arg) {
  if (verb === 'frames') { await page.waitForFunction(n => window.bones.frames >= n, +arg, { timeout: 120000 }); return { ok: true, frames: await page.evaluate(() => window.bones.frames), gpuErrors: await page.evaluate(() => window.bones.errors()), errors } }
  if (verb === 'key') { const [way, code] = arg.split(' '), k = dom(+code); if (!k) throw Error(`no key has code ${code}`); await page.evaluate(() => { window.bones.link.hold = true }); await page.keyboard[way](k); return { ok: true } }
  await shoot(page, arg); return { ok: true, w: width, h: height }
}
async function request(c, line) {
  const [, id, verb, arg] = /^(\d+) (\S+) ?(.*)$/.exec(line) || []; if (!id) return; const n = ++serial, no = e => say(n, { ok: false, error: e.message }); asked.set(n, { c, id, file: verb === 'shot' ? arg : '' })
  if (verb === 'frames' || verb === 'picture' || (verb === 'key' && linked)) own(verb, arg).then(o => say(n, o), no)
  else if (!linked) no({ message: 'this game has no link' })
  else await page.evaluate(l => { const k = window.bones.link; k.in.push(l); k.hold = false; if (/^\d+ step \d+ none/.test(l)) k.fast = true }, `${n} ${verb} ${arg}`).catch(no)
}
createServer(c => {
  let buf = '', in_ = false; c.setEncoding('utf8'); c.on('error', () => {})
  const lines = () => { let i; while ((i = buf.indexOf('\n')) >= 0 && (!in_ || client === c)) { const line = buf.slice(0, i); buf = buf.slice(i + 1); if (in_) request(c, line); else { const t = Buffer.from(line); if (t.length !== token.length || !timingSafeEqual(t, token)) return c.destroy(); in_ = true; if (client) queue.push(turn); else client = c } } }
  const turn = () => { if (c.destroyed) return false; client = c; lines(); return true }
  c.on('close', () => { if (client !== c) return; client = null; while (queue.length && !queue.shift()()); })
  c.on('data', d => { awake(); buf += d; if (buf.length > 1 << 20) return c.destroy(); lines() })
}).listen(process.env.BONES_LINK)
