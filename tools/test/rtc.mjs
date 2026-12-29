// node tools/test/rtc.mjs [ECHO] [--webkit]: engine/rtc against a real Chromium, over real sockets of this machine (tools/blood build rtc_echo.main -o build/rtc_echo).
// Both take each role once: thousands of messages come back whole, both ways of ending are noticed, and so is an end that dies.
// --webkit: messages both ways with the WebKit of macOS instead. It keeps away from loopback, so the echo listens on the network of this machine meanwhile.
import { spawn } from 'node:child_process'
import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { networkInterfaces } from 'node:os'
import { launch } from '../browser.mjs'

const exe = process.argv.slice(2).find(a => !a.startsWith('--')) || 'build/rtc_echo', t0 = performance.now(), kids = new Set(); let bad = 0, slow = 0
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) bad++ }
/** What must happen soon. On a busy machine it may take longer: exit code 75 when nothing else is wrong, and tools/test.mjs tries once more, alone. */
const soon = (ok, what) => { console.log(`${ok ? 'ok  ' : 'SLOW'} ${what}`); if (!ok) slow++ }
/** An end that went must be noticed at all, or it is a fault; and within `ms`, or it is slow. */
const LONG = 60000, noticed = (ok, from, ms, what) => ok ? soon(performance.now() - from < ms, what) : check(false, what)
const until = async (done, ms) => { for (const t = performance.now(); !done();) { if (performance.now() - t > ms) return false; await new Promise(r => setTimeout(r, 20)) } return true }
/** Starts an echo; on another port when the first is taken. */
async function start(...places) {
  for (let i = 0; ; i++) {
    const port = 20000 + Math.floor(Math.random() * 12000), p = spawn(exe, [String(port), ...places], { stdio: ['ignore', 'ignore', 'pipe'] }); p.port = port; p.said = ''; kids.add(p); p.on('exit', () => { p.over = true })
    p.stderr.on('data', d => { p.said += d }); await until(() => p.over || /rtc_echo on/.test(p.said), 60000)
    if (!p.over) return p; if (i === 20) throw Error(`the echo ended: ${p.said}`)
  }
}
let html = '<!doctype html><title>rtc</title>'
const site = createServer((q, r) => { const js = q.url === '/page.js'; r.setHeader('content-type', js ? 'text/javascript' : 'text/html'); r.end(js ? readFileSync(join(import.meta.dirname, 'rtc-page.js')) : html) }).listen(0, '127.0.0.1')
await new Promise(r => site.once('listening', r))
if (process.argv.includes('--webkit')) {
  const ip = Object.values(networkInterfaces()).flat().find(a => a.family === 'IPv4' && !a.internal)?.address; if (!ip) { console.error('this machine is on no network'); process.exit(2) }
  const echo = await start(ip)
  html = `<!doctype html><script type="module">const say = t => webkit.messageHandlers.say.postMessage(t)
    try {
      const k = await import('./page.js')
      for (const offers of [true, false]) {
        const who = offers ? 'WebKit offers' : 'the game offers', c = await k.connect('ws://127.0.0.1:${echo.port}', offers), f = await k.facts(c.pc)
        say('ok   ' + who + ': open after ' + c.took.toFixed(0) + ' ms, DTLS ' + f.dtls + ' as ' + f.role)
        for (const d of [c.loose, c.firm]) { const n = await k.echo(d, 1500, 16); say((!n.bad && n.back > n.sent * (d.ordered ? .999 : .95) ? 'ok   ' : 'FAIL ') + who + ': ' + n.back + ' of ' + n.sent + (d.ordered ? ' reliable' : ' loose') + ' messages came back whole in ' + n.ms + ' ms') }
        c.pc.close()
      }
      say('done')
    } catch (e) { say('FAIL ' + e.message); say('done') }</script>`
  let said = ''; const p = spawn('swift', [join(import.meta.dirname, 'rtc-webkit.swift'), `http://127.0.0.1:${site.address().port}/`], { stdio: ['ignore', 'pipe', 'inherit'] })
  p.stdout.on('data', d => { said += d; process.stdout.write(d) }); await new Promise(r => p.on('close', r)); echo.kill(); process.exit(/^done/m.test(said) && !/^FAIL/m.test(said) ? 0 : 1)
}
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
  check(!loose.bad, `${who}: no loose message came back changed`); soon(loose.back > loose.sent * .95, `${who}: ${loose.back} of ${loose.sent} loose messages came back in ${loose.ms} ms`)
  check(!firm.bad && firm.back === firm.sent, `${who}: ${firm.back} of ${firm.sent} reliable messages came back in order in ${firm.ms} ms`)
  if (offers) {
    const t = performance.now(), gone = p.waitForFunction(() => c.loose.readyState === 'closed', null, { timeout: LONG }).then(() => true, () => false); await p.evaluate(() => c.ws.send('close'))
    noticed(await gone, t, 3000, `${who}: it notices at once that the game has left`)
  } else { const t = performance.now(); await p.evaluate(() => c.pc.close()); noticed(await until(() => said().some(l => /closed/.test(l)), LONG), t, 2000, `${who}: the game notices at once that the page has left: ${said().at(-1)}`) }
  await p.close()
}
async function killed() {
  const echo = await start(), a = await visit(echo, false), said = await theirs(a, echo)
  // The process of the page dies without a word.
  const cdp = await a.context().newCDPSession(a), t = performance.now(); cdp.send('Page.crash').catch(() => {})
  noticed(await until(() => said().some(l => /closed/.test(l)), LONG), t, 19000, `a page that dies is noticed: ${said().at(-1)}`)
}
async function deserted() {
  const echo = await start(), p = await visit(echo, true); echo.kill('SIGKILL'); const t = performance.now()
  const ok = await p.waitForFunction(() => /disconnected|failed/.test(c.pc.connectionState), null, { timeout: LONG }).then(() => true, () => false)
  noticed(ok, t, 15000, `the browser notices a game that dies after ${((performance.now() - t) / 1000).toFixed(1)} s`)
}
try { const echo = await start(); await Promise.all([talk(echo, true).then(() => talk(echo, false)), killed(), deserted()]) } catch (e) { check(false, e.message) }
finally { await browser.close(); site.close(); for (const p of kids) p.kill('SIGKILL') }
console.log(`${bad ? `${bad} failed` : slow ? `${slow} too slow` : 'all passed'} in ${((performance.now() - t0) / 1000).toFixed(1)} s`); process.exit(bad ? 1 : slow ? 75 : 0)
