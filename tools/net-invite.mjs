// node tools/net-invite.mjs [SECONDS] [DIR]: two browsers play start_coop together by an invitation, with no server between them but the one the page came from.
// Presses the buttons a player would, lets SECONDS pass (5) before the answer is pasted, as when a friend is slow, and compares the match. Pictures of the pages go into DIR.
// Needs build/web/start_coop.
import { createServer } from 'node:http'; import { readFileSync } from 'node:fs'; import { join, extname } from 'node:path'
import { launch, shoot } from './browser.mjs'
const [wait = '5', dir] = process.argv.slice(2), root = 'build/web/start_coop', mime = { '.html': 'text/html', '.js': 'text/javascript', '.wasm': 'application/wasm' }, sleep = ms => new Promise(r => setTimeout(r, ms))
const srv = createServer((q, r) => { try { const p = new URL(q.url, 'http://x').pathname; if (p.includes('..')) throw 0; const f = join(root, p === '/' ? 'index.html' : p), b = readFileSync(f); r.setHeader('content-type', mime[extname(f)] || 'application/octet-stream'); r.end(b) } catch { r.statusCode = 404; r.end() } }).listen(0, '127.0.0.1')
await new Promise(r => srv.once('listening', r))
// Chromium without a window cannot look up the names behind which it hides its own address, so it does not hide it.
const b = await launch(false, ['--disable-features=WebRtcHideLocalIpsWithMdns']), found = {}, why = [], log = [], page = {}, here = `http://127.0.0.1:${srv.address().port}/`
const until = async (f, ms, what) => { for (const t = Date.now(); Date.now() - t < ms && !why.length;) { const x = await f(); if (x) return x; await sleep(100) } throw Error(why[0] ?? `waited in vain for ${what}\n${log.join('\n')}`) }
const open = async (name, set) => {
  const p = page[name] = await (await b.newContext({ viewport: { width: 960, height: 600 } })).newPage(); p.on('pageerror', e => why.push(`${name}: ${e.message}`))
  p.on('console', m => { const l = m.text(); log.push(`${name}: ${l}`); const r = /net: result (\{.*\})/.exec(l); if (r) found[name] = JSON.parse(r[1]); if (/DESYNC|gave up/.test(l)) why.push(`${name}: ${l}`) })
  await p.addInitScript(() => { globalThis.copied = ''; Object.defineProperty(navigator, 'clipboard', { value: { writeText: async t => { copied = t } } }) })
  await p.goto(set.link ?? `${here}?${new URLSearchParams(set)}`); await until(() => p.evaluate(() => globalThis.bones?.frames > 30), 60000, `${name} to start`); return p
}
/// The buttons stand in the middle of a window of this size: `y` is how far down.
const press = async (p, y, x = 480) => { await p.mouse.click(x, y, { delay: 60 }); await sleep(700) }
const picture = async (p, name) => { if (dir) await shoot(p, join(dir, `invite-${name}.png`)) }
/// Tries the button until something was copied.
const copy = (p, y, what) => until(async () => { await press(p, y); return p.evaluate(() => copied) }, 20000, what)
try {
  const set = { BONES_AUTO: '1', BONES_TICKS: '600' }, host = await open('host', set)
  await picture(host, 'title'); await press(host, 335, 188); await picture(host, 'together'); await press(host, 256); await sleep(2500); await picture(host, 'host')
  const link = await copy(host, 249, 'the invitation'); console.log(link)
  const guest = await open('guest', { link: `${link}&${new URLSearchParams(set)}` }); await sleep(2500); await picture(guest, 'guest')
  const answer = await copy(guest, 280, 'the answer'); console.log(answer); await sleep(wait * 1000)
  await press(host, 325); await host.evaluate(t => { const d = new DataTransfer; d.setData('text', t); document.activeElement.dispatchEvent(new ClipboardEvent('paste', { clipboardData: d, bubbles: true, cancelable: true })) }, answer); await sleep(400); await picture(host, 'answered')
  const t = Date.now(); await until(() => found.host && found.guest, 60000, 'the end of the match'); await picture(host, 'match')
  if (found.host.hash !== found.guest.hash) why.push('no common end'); console.log(JSON.stringify({ same: !why.length, waited: +wait, seconds: (Date.now() - t) / 1000, hash: found.host.hash }))
} catch (e) { why.push(e.message); for (const k in page) await picture(page[k], `end-${k}`) } finally { await b.close() }
for (const w of why) console.error(w); process.exit(why.length ? 1 : 0)
