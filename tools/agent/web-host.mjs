// Holds one web build in headless Chromium and offers the same private socket as a native game (see link.mjs).
// Started by link.mjs only: settings come in BONES_WEB, the socket in BONES_LINK, the secret in BONES_LINK_TOKEN.
import { createServer as http } from 'node:http'
import { createServer } from 'node:net'
import { timingSafeEqual } from 'node:crypto'
import { readFileSync, existsSync, readdirSync, realpathSync, renameSync, writeFileSync } from 'node:fs'
import { join, extname, sep } from 'node:path'
import { launch, home, shoot, ISOLATED, MACHINE } from '../browser.mjs'
import { dom, visit, started, opened, pass, reached, unheard, PATIENCE } from './web-start.mjs'
import { trapped, stoppedIn, hangs } from './web-fault.mjs'

const token = Buffer.from(process.env.BONES_LINK_TOKEN)
async function serve(dir, script, prefix = '/', library, given) {
  const root = realpathSync(dir)
  const mime = { '.html': 'text/html', '.js': 'text/javascript', '.wasm': 'application/wasm', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.ttf': 'font/ttf', '.woff2': 'font/woff2' }
  const srv = http((q, r) => {
    try {
      if (q.headers.host !== `127.0.0.1:${srv.address().port}`) throw 0
      const p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (!p.startsWith(prefix)) throw 0; if (script && p === '/bones-script') { r.end(readFileSync(script)); return }
      // Whoever edits a scene in the running game may add any model of the library: their names, and those that the build has not.
      if (library && p === '/library/models/') { r.end(readdirSync(join(library, 'models')).join('\n')); return }
      const own = library && p.startsWith('/library/') && !existsSync(join(root, p)) && realpathSync(join(library, p.slice(9))); if (own && own.startsWith(library + sep)) { r.end(readFileSync(own)); return }
      // What a tool has laid down for this run alone.
      if (given && p.startsWith('/given/')) { const top = realpathSync(given), f = realpathSync(join(top, p.slice(7))); if (!f.startsWith(top + sep)) throw 0; r.end(readFileSync(f)); return }
      const f = realpathSync(join(root, p === prefix ? 'index.html' : p.slice(prefix.length))); if (!f.startsWith(root + sep)) throw 0
      const b = readFileSync(f); if (prefix === '/') for (const k in ISOLATED) r.setHeader(k, ISOLATED[k]); r.setHeader('content-type', mime[extname(f)] || 'application/octet-stream'); r.end(b)
    } catch { r.statusCode = 404; r.end() }
  }).listen(0, '127.0.0.1')
  await new Promise((ok, no) => srv.once('listening', ok).once('error', no))
  return srv
}
// GPU=webgl2 plays as in a browser without WebGPU: GPU=webgl2 tools/bones playtest NAME --web. (link.mjs hands on no BONES_ settings.)
const old = process.env.GPU === 'webgl2', browser = await launch(old)
let errors = 0; const quit = async () => { await browser.close().catch(() => {}); process.exit(0) }
// A browser for short visits goes away one minute after the last page closes.
const lifetime = process.argv[2] === '--visit' ? 60000 : 900000
let idle = setTimeout(quit, lifetime); const awake = () => { clearTimeout(idle); idle = setTimeout(quit, lifetime) }
process.on('SIGTERM', quit); browser.on('disconnected', () => process.exit(1))
// One client at a time, like a native game; the others wait their turn. Requests get numbers of our own, because every client
// counts from 1 and may leave before its answer comes.
let client = null, serial = 0; const queue = [], asked = new Map()
const answer = (n, body) => { const a = asked.get(n); asked.delete(n); if (a && !a.c.destroyed) a.c.write(`{"id":${a.id},${body}\n`) }, say = (n, o) => answer(n, JSON.stringify(o).slice(1))
// Only the private link may ask for a visit. It gets a new server, page and storage every time.
if (process.argv[2] === '--visit') listen(async (c, line) => {
  const [, id, data] = /^(\d+) visit (.*)$/.exec(line) || []
  if (!id) return c.destroy()
  clearTimeout(idle)
  try {
    const result = await visit(browser, serve, JSON.parse(data))
    c.write(JSON.stringify({ id: +id, ok: true, result }) + '\n')
  } catch (e) { c.write(JSON.stringify({ id: +id, ok: false, error: e.message }) + '\n') }
  finally { awake() }
})
else await hold()

async function hold() {
  const { dir, set, size, script, assets, library, save, given } = JSON.parse(process.env.BONES_WEB), [width, height] = size.split('x').map(Number), srv = await serve(dir, script, '/', library, given)
  const page = await browser.newPage({ viewport: { width, height } })
  // What a program writes comes out of a page as a download: a tool that waits for it finds it in the folder of the run.
  page.on('download', d => { const f = join(save, d.suggestedFilename()); return d.saveAs(f + '.part').then(() => renameSync(f + '.part', f)).catch(e => console.log(`page error: ${d.suggestedFilename()} was not written: ${e.message}`)) })
  page.on('console', m => { if (/^Failed to load resource\b.*\b404\b/.test(m.text())) return; if (m.type() === 'error' && !MACHINE.test(m.text())) errors++; console.log(m.text()) }); page.on('pageerror', e => { if (MACHINE.test(e.message)) return console.log(e.message); errors++; const why = trapped(e); if (!why) console.log('page error: ' + e.message); halt(why || e.message) })
  // A game that has stopped answers nobody any more, so whoever waits hears it at once, and where it was. An error of the page alone does not stop it.
  let over = ''; const stop = why => { over ||= why; for (const n of [...asked.keys()]) say(n, { ok: false, error: over }) }
  const halt = async why => { const s = await page.evaluate(() => ({ said: document.getElementById('m')?.textContent, frames: window.bones?.frames })).catch(() => ({})); if (/^The game stopped/.test(s.said)) { const all = stoppedIn(why, s.frames); console.log('page error: ' + all); stop(all) } else if (why !== 'unreachable') console.log('page error: ' + why) }
  // A picture waits until the shaders and pipelines that are on their way are made, for else it shows what stands in for them. Not for ever: a game may ask for new ones all the time.
  const made = () => page.evaluate(() => { if (window.bones.link) window.bones.link.hold = false }).then(() => page.waitForFunction(() => !window.bones.busy(), null, { timeout: 60000 })).catch(() => console.log('page error: after 60 s shaders are still being made: this picture may show what stands in for them'))
  // A game that draws and never answers has not opened its link: whoever asks is told so, for else a request waits ten minutes.
  let heard = false, deaf = '', listening; const checkLink = () => unheard(() => page.evaluate(() => window.bones.busy() ? null : window.bones.frames), () => heard).then(why => { deaf = why; if (why) for (const n of [...asked.keys()]) say(n, { ok: false, error: why }) }, () => {})
  // The letters of `bones run --web --tell` on their way, for `leave`.
  const letters = { sent: 0, open: 0 }; if (set.BONES_TELL) { const ours = f => q => { if (q.url().startsWith(set.BONES_TELL)) f() }; page.on('request', ours(() => { letters.sent++; letters.open++ })); for (const e of ['requestfinished', 'requestfailed']) page.on(e, ours(() => letters.open--)) }
  // A scene that was edited in the running game goes into the game's own file, and into the copy that the page looks at again. Only a scene that is there already.
  const keep = (name, text) => { for (const at of [assets, dir]) if (at) try { const root = realpathSync(at), f = realpathSync(join(root, name)); if (f.startsWith(root + sep) && f.endsWith('.scene')) writeFileSync(f, text) } catch (e) { console.log(`${name} was not saved: ${e.message}`) } }
  await page.exposeFunction('bonesReply', async line => { const w = /^scene (\S+)\n([^]*)$/.exec(line); if (w) return keep(w[1], w[2]); heard = true; const m = /^\{"id":(\d+),/.exec(line); if (!m) return; const file = asked.get(+m[1])?.file; if (file && line.includes('"ok":true')) { await made(); await shoot(page, file) } answer(+m[1], line.slice(m[0].length)) })
  const query = new URLSearchParams(set); query.delete('BONES_SIZE'); if (old) query.set('gpu', 'webgl2'); if (script) query.set('BONES_SCRIPT', 'bones-script')
  await page.goto(`http://127.0.0.1:${srv.address().port}/?${query}`, { waitUntil: 'commit', timeout: PATIENCE })
  const failed = await started(page); if (failed) { console.log('page error: ' + failed); await Promise.race([browser.close().catch(() => {}), new Promise(r => setTimeout(r, 3000))]); process.exit(1) }
  // The graphics card is where the game is, mostly in a worker: `window.bones` of the page does not know it.
  if (old && !await (await home(page)).evaluate(() => !!globalThis.bones.device.webgl)) { console.log('page error: GPU=webgl2 was asked for, but the page draws with WebGPU'); await browser.close(); process.exit(1) }
  if (old) console.log('drawn with WebGL2')
  const noLink = await page.evaluate(opened), linked = !noLink
  // A program that was given files may think for minutes in one picture; its tool has a limit of its own.
  if (!given) hangs(page, { done: () => !!over, say: t => console.log('[bones] ' + t) }).then(why => { if (why) { errors++; console.log('page error: ' + why); stop(why) } }, () => {})

  // Requests the page itself does not know: `frames N` waits for that picture or the last one of a game that ends by itself, `picture FILE` films a game without a link, `key down|up CODE`
  // presses a key on the page's real keyboard. The game stands still from there to its next request, so that the key falls into that step. `leave` ends the game as `quit` does, and waits
  // until what it tells at its end has arrived, 2 s at most: a browser that is closed at once takes that along.
  async function own(verb, arg) {
    if (verb === 'frames') { await page.waitForFunction(reached, [+arg, !!set.BONES_FRAMES], { timeout: 120000 }); return { ok: true, frames: await page.evaluate(() => window.bones.frames), gpuErrors: await page.evaluate(() => window.bones.errors()), errors } }
    if (verb === 'key') { const [way, code] = arg.split(' '), k = dom(+code); if (!k) throw Error(`no key has code ${code}`); await page.evaluate(() => { window.bones.link.hold = true }); await page.keyboard[way](k); return { ok: true } }
    if (verb === 'leave') { const was = letters.sent, end = Date.now() + 2000; await page.evaluate(pass, `${++serial} quit `); for (let still = 0; still < 3 && Date.now() < end; await new Promise(r => setTimeout(r, 20))) still = letters.sent > was && !letters.open ? still + 1 : 0; return { ok: true } }
    // What has just been answered is drawn with two frames later.
    await made(); await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))); await made(); await shoot(page, arg); return { ok: true, w: width, h: height }
  }
  async function request(c, line) {
    const [, id, verb, arg] = /^(\d+) (\S+) ?(.*)$/.exec(line) || []; if (!id) return; const n = ++serial, no = e => say(n, { ok: false, error: e.message }); asked.set(n, { c, id, file: verb === 'shot' ? arg : '' })
    if (over) no({ message: over })
    else if (verb === 'frames' || verb === 'picture' || (verb === 'key' || verb === 'leave') && linked) own(verb, arg).then(o => say(n, o), no)
    else if (!linked) no({ message: noLink })
    else if (deaf) no({ message: deaf })
    else { if (!heard) listening ??= checkLink(); if (verb === 'shot') await made(); await page.evaluate(pass, `${n} ${verb} ${arg}`).catch(no) }
  }
  listen(request)
}

function listen(request) {
  createServer(c => {
    let buf = '', in_ = false; c.setEncoding('utf8'); c.on('error', () => {})
    const lines = () => { let i; while ((i = buf.indexOf('\n')) >= 0 && (!in_ || client === c)) { const line = buf.slice(0, i); buf = buf.slice(i + 1); if (in_) request(c, line); else { const t = Buffer.from(line); if (t.length !== token.length || !timingSafeEqual(t, token)) return c.destroy(); in_ = true; if (client) queue.push(turn); else client = c } } }
    const turn = () => { if (c.destroyed) return false; client = c; lines(); return true }
    c.on('close', () => { if (client !== c) return; client = null; while (queue.length && !queue.shift()()); })
    c.on('data', d => { awake(); buf += d; if (buf.length > 1 << 20) return c.destroy(); lines() })
  }).listen(process.env.BONES_LINK)
}
