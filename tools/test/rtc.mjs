// node tools/test/rtc.mjs [ECHO]: engine/rtc against a real Chromium, over real sockets of this machine (tools/blood build rtc_echo.main -o build/rtc_echo).
// Both take each role once: thousands of messages come back whole, both ways of ending are noticed, and so is an end that dies.
import { spawn } from 'node:child_process'
import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { launch } from '../browser.mjs'

const exe = process.argv[2] || 'build/rtc_echo', t0 = performance.now(), kids = new Set(); let bad = 0
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) bad++ }
const until = async (done, ms) => { for (const t = performance.now(); !done();) { if (performance.now() - t > ms) return false; await new Promise(r => setTimeout(r, 20)) } return true }
/** Starts an echo; on another port when the first is taken. */
async function start(...places) {
  for (let i = 0; ; i++) {
    const port = 20000 + Math.floor(Math.random() * 12000), p = spawn(exe, [String(port), ...places], { stdio: ['ignore', 'ignore', 'pipe'] }); p.port = port; p.said = ''; kids.add(p); p.on('exit', () => { p.over = true })
    p.stderr.on('data', d => { p.said += d }); await until(() => p.over || /rtc_echo on/.test(p.said), 10000)
    if (!p.over) return p; if (i === 20) throw Error(`the echo ended: ${p.said}`)
  }
}
const site = createServer((q, r) => { r.setHeader('content-type', q.url === '/page.js' ? 'text/javascript' : 'text/html'); r.end(q.url === '/page.js' ? readFileSync(join(import.meta.dirname, 'rtc-page.js')) : '<!doctype html><title>rtc</title>') }).listen(0, '127.0.0.1')
await new Promise(r => site.once('listening', r))
// Without the flag Chromium leaves out the machine's own loopback, and the test would need a network.
const browser = await launch(false, ['--allow-loopback-in-peer-connection'])
/** A page with a connection `c` to `echo`. */
async function visit(echo, offers) {
  const p = await browser.newPage(); p.on('pageerror', e => check(false, `the page: ${e.message}`)); await p.goto(`http://127.0.0.1:${site.address().port}/`)
  await p.evaluate(async ([url, offers]) => { window.k = await import('./page.js'); window.c = await k.connect(url, offers) }, [`ws://127.0.0.1:${echo.port}`, offers]); return p
}
/** What the echo said of the connection of a page. */
const theirs = async (p, echo) => { const name = (await p.evaluate(() => c.said[0])).split(' ')[1]; return () => echo.said.split('\n').filter(l => l.includes(name)) }

async function talk(echo, offers) {
  const who = offers ? 'the browser offers' : 'the game offers', p = await visit(echo, offers), said = await theirs(p, echo)
  const f = await p.evaluate(async () => ({ took: c.took, card: c.card, ...await k.facts(c.pc) }))
  check(f.state === 'connected', `${who}: open after ${f.took.toFixed(0)} ms, DTLS ${f.dtls} as ${f.role}, ${f.cipher}`)
  check(!/\d+\.\d+\.\d+\.\d+/.test(f.card.split('\n').slice(1).join()), `${who}: its card hides the addresses, so it has to come first`)
  const [loose, firm] = await p.evaluate(async () => [await k.echo(c.loose, 3000, 16), await k.echo(c.firm, 3000, 64)])
  check(!loose.bad && loose.back > loose.sent * .95, `${who}: ${loose.back} of ${loose.sent} loose messages came back whole in ${loose.ms} ms`)
  check(!firm.bad && firm.back === firm.sent, `${who}: ${firm.back} of ${firm.sent} reliable messages came back in order in ${firm.ms} ms`)
  if (offers) {
    await p.evaluate(() => c.ws.send('close')); const gone = await p.waitForFunction(() => c.loose.readyState === 'closed', null, { timeout: 3000 }).then(() => true, () => false)
    check(gone, `${who}: it notices at once that the game has left`)
  } else { await p.evaluate(() => c.pc.close()); check(await until(() => said().some(l => /closed/.test(l)), 2000), `${who}: the game notices at once that the page has left: ${said().at(-1)}`) }
  await p.close()
}
async function killed() {
  const echo = await start(), a = await visit(echo, false), said = await theirs(a, echo)
  // The process of the page dies without a word.
  const cdp = await a.context().newCDPSession(a); cdp.send('Page.crash').catch(() => {})
  check(await until(() => said().some(l => /closed/.test(l)), 19000), `a page that dies is noticed: ${said().at(-1)}`)
}
async function deserted() {
  const echo = await start(), p = await visit(echo, true); echo.kill('SIGKILL'); const t = performance.now()
  const ok = await p.waitForFunction(() => /disconnected|failed/.test(c.pc.connectionState), null, { timeout: 15000 }).then(() => true, () => false)
  check(ok, `the browser notices a game that dies after ${((performance.now() - t) / 1000).toFixed(1)} s`)
}
try { const echo = await start(); await Promise.all([talk(echo, true).then(() => talk(echo, false)), killed(), deserted()]) } catch (e) { check(false, e.message) }
finally { await browser.close(); site.close(); for (const p of kids) p.kill('SIGKILL') }
console.log(`${bad ? `${bad} failed` : 'all passed'} in ${((performance.now() - t0) / 1000).toFixed(1)} s`); process.exit(bad ? 1 : 0)
