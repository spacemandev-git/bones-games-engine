// node tools/net-dogfight.mjs [alone|invite|link|match ...] [DIR]: people instead of bots in games/dogfight, with real mouse, keys and thumbs. Without a name all four at once.
//   alone   one press and Ann flies: every key and the mouse do what they should, Escape stops time, and the end comes with its page
//   invite  no server but the one the page came from: Ann invites in the middle of her fight. Bob, on a phone, comes by a link and she opens his; Cem's answer she pastes
//   link    `tools/bones share`: Ann begins alone, Bob drops in by the same link with a phone, she closes the page, and he goes on as the host
//   match   the same room played by itself, two browsers and two native games: all must end with the same score, and again after the host has gone
// Pictures go into DIR. Needs build/web/dogfight and build/relay, `match` also build/dogfight.
import { spawn } from 'node:child_process'; import { createServer } from 'node:http'; import { mkdirSync, readFileSync } from 'node:fs'; import { extname, join } from 'node:path'; import { ISOLATED, launch, shoot } from './browser.mjs'
const MODES = ['alone', 'invite', 'link', 'match'], picked = process.argv.slice(2).filter(a => MODES.includes(a)), dir = process.argv.slice(2).find(a => !MODES.includes(a)), sleep = ms => new Promise(r => setTimeout(r, ms)), kids = [], T0 = Date.now()
if (dir) mkdirSync(dir, { recursive: true }); process.on('exit', () => kids.forEach(k => k.kill())); for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => process.exit(130))
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.wasm': 'application/wasm' }, srv = createServer((q, r) => { try { const p = new URL(q.url, 'http://x').pathname; if (p.includes('..')) throw 0; const b = readFileSync(join('build/web/dogfight', p === '/' ? 'index.html' : p)); for (const k in ISOLATED) r.setHeader(k, ISOLATED[k]); r.setHeader('content-type', mime[extname(p) || '.html'] ?? 'application/octet-stream'); r.end(b) } catch { r.statusCode = 404; r.end() } }).listen(0, '127.0.0.1')
await new Promise(r => srv.once('listening', r)); const here = `http://127.0.0.1:${srv.address().port}/`
const DESK = { viewport: { width: 1280, height: 720 } }, PHONE = { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }
/** Everybody has a browser of their own, as at home: two pages in one share the process that talks to the graphics card. */
function stage(mode) {
  const why = [], log = [], all = [], s = { why, log, results: {}, must: (ok, what, ...o) => { if (!ok) why.push(`${what}: ${JSON.stringify(o)}`) } }
  s.hear = (name, text) => { for (const l of String(text).split('\n')) if (l) { const r = /net: result (\{.*\})/.exec(l); if (r) (s.results[name] ??= []).push(JSON.parse(r[1])); if (!/pilot \{|404/.test(l)) { if (process.env.VERBOSE) console.log(mode, name, l.slice(0, 200)); log.push(`${((Date.now() - T0) / 1000).toFixed(1)} ${name}: ${l}`) } if (/trap|failure|DESYNC|gpu\]/.test(l)) why.push(`${name}: ${l}`) } }
  s.until = async (f, sec, what) => { for (const t = Date.now(); Date.now() - t < sec * 1000;) { const x = await f(); if (x) return x; await sleep(50) } throw Error(`waited in vain for ${what}`) }
  s.said = (name, words, sec = 40) => s.until(() => log.some(l => l.includes(` ${name}: `) && words.test(l)), sec, `${name}: ${words}`)
  s.open = async (name, options, url) => {
    // Chromium without a window cannot look up the names behind which it hides its own address, so it does not hide it.
    const b = await launch(false, ['--disable-features=WebRtcHideLocalIpsWithMdns']); all.push(b); const c = await b.newContext(options); await c.addInitScript(() => { globalThis.copied = ''; Object.defineProperty(navigator, 'clipboard', { value: { writeText: async t => { copied = t } } }) })
    const p = await c.newPage(), told = []; p.on('pageerror', e => why.push(`${name}: ${e.message}`)); p.on('console', m => { const t = m.text(), r = /pilot (\{.*\})/.exec(t); if (r) told.push(JSON.parse(r[1])); s.hear(name, t) }); await p.goto(url); await s.until(() => p.evaluate(() => !!globalThis.bones), 120, `${name}'s graphics card`); await s.until(() => p.evaluate(() => bones.frames > 20), 80, `${name}'s page`); await sleep(700)
    const cdp = options.hasTouch && await c.newCDPSession(p), fingers = (type, l) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: l.map(([x, y], id) => ({ x, y, id })) })
    return { p, c, told, fingers, tap: async (x, y) => { await fingers('touchStart', [[x, y]]); await sleep(80); await fingers('touchEnd', []); await sleep(400) }
      // How the plane is by the second word from now on: the first may have been on its way.
      , now: async () => { const n = told.length; await s.until(() => told.length > n + 1, 20, `a word from ${name}'s plane`); return told.at(-1) }
      , copied: act => s.until(async () => { await act(); await sleep(400); return p.evaluate(() => copied) }, 20, `${name}'s link`)
      , paste: t => p.evaluate(t => { const d = new DataTransfer; d.setData('text', t); document.activeElement.dispatchEvent(new ClipboardEvent('paste', { clipboardData: d, bubbles: true, cancelable: true })) }, t)
      , sound: async () => { s.must(!await p.evaluate(() => bones.errors()), `${name}: GPU errors`, await p.evaluate(() => bones.text?.())) }
      , picture: async n => { if (dir) await shoot(p, join(dir, `${mode}-${n}.png`)) } }
  }
  s.share = async more => { const port = 21000 + (process.pid * 4 + MODES.indexOf(mode)) % 20000, k = spawn('node', ['tools/bones', 'share', 'dogfight', '--built', '--fresh', '--port', String(port)], { env: { ...process.env, BONES_SESSION: `dogfight-${mode}-${process.pid}` } }); kids.push(k); let t = ''; for (const o of [k.stdout, k.stderr]) o.on('data', d => { t += d }); const m = await s.until(() => /on this machine: +(\S+\/#(\S+))/.exec(t), 20, 'bones share'); return { port, code: m[2], url: q => m[1].replace('/#', `/?${new URLSearchParams(q)}#`) } }
  // What everybody saw when it went wrong.
  s.look = async m => { mkdirSync('build/net-dogfight', { recursive: true }); let i = 0; for (const b of all) for (const p of b.contexts().flatMap(c => c.pages())) { const f = `build/net-dogfight/${m}-${++i}.png`; await shoot(p, f).then(() => why.push(`see ${f}`), () => {}) } }
  s.close = () => Promise.all(all.map(b => b.close())); return s
}
const turned = (a, b) => Math.abs(Math.atan2(Math.sin(a.way - b.way), Math.cos(a.way - b.way)))
/** A thumb steers, and the button Guns fires. */
async function thumbs(s, bob, n) {
  // On a slow machine his plane has flown by itself for a while, and may have met a mountain: he gets another.
  let a; await s.until(async () => (a = await bob.now()).health > 60, 20, 'a plane for Bob'); await bob.fingers('touchStart', [[120, 280]]); for (let i = 1; i <= 20; i++) { await bob.fingers('touchMove', [[120 + i * 4, 280]]); await sleep(20) }
  await sleep(1200); const z = await bob.now(); s.must(turned(a, z) > 0.4, 'the thumb does not steer', a, z); await bob.picture(n); await bob.fingers('touchStart', [[200, 280], [795, 290]]); const g = await bob.now(); s.must(g.firing, 'the button Guns does not fire', g); await bob.fingers('touchEnd', [])
}
const play = {
  async alone(s) {
    const ann = await s.open('Ann', DESK, `${here}?BONES_TELL=1&BONES_SEED=7&BONES_LONG=1500`), { p, now } = ann, key = p.keyboard; await ann.picture('1-title'); await key.press('Enter'); const a = await now(); s.must(a.speed > 50, 'Ann does not fly', a)
    await key.down('Space'); const fired = await now(); s.must(fired.firing, 'Space does not fire', fired); await key.up('Space'); await p.mouse.move(640, 360); await p.mouse.down(); const click = await now(); s.must(click.firing, 'the left button does not fire', click); await ann.picture('2-guns'); await p.mouse.up()
    await key.down('Shift'); const fast = await now(); s.must(fast.burning, 'Shift does not boost', fast); await key.up('Shift'); const f = await now(); await key.press('f'); const g = await now(); s.must(g.flares === f.flares - 1, 'F does not drop flares once', f, g)
    await key.down('a'); await sleep(1000); const h = await now(); await key.up('a'); s.must(turned(g, h) > 0.4, 'A does not turn', g, h); const x = await now(); for (let i = 0; i < 40; i++) { await p.mouse.move(640 + i * 14, 360); await sleep(16) } await sleep(1200); const y = await now(); s.must(turned(x, y) > 0.3, 'the mouse does not steer', x, y)
    await key.down('KeyV'); await sleep(400); await ann.picture('3-scores'); await key.up('KeyV'); await key.press('Escape'); await sleep(700); const n = ann.told.length; await ann.picture('4-pause'); await sleep(1200); s.must(ann.told.length === n, 'time goes on under the menu'); await key.press('Escape'); await now()
    // Nobody presses anything any more, and the match ends by its clock.
    await s.until(async () => { const n = ann.told.length; await sleep(1500); return ann.told.length === n }, 60, 'the end of the match'); await sleep(900); await ann.picture('5-end'); await key.press('Enter'); await now(); await ann.sound()
  },
  async invite(s) {
    const ann = await s.open('Ann', DESK, `${here}?BONES_TELL=1&BONES_SEED=7`), key = ann.p.keyboard; await key.press('Enter'); await ann.now(); await key.press('i'); await sleep(500); await ann.picture('1-name'); await key.type('Ann'); await key.press('Enter'); await sleep(2500); await ann.picture('2-letter')
    const letter = () => ann.copied(() => ann.p.mouse.click(640, 263)), link = await letter(); s.must(link.startsWith(`${here}?BONES_INVITE=BONES1-`), 'no link', link); await sleep(300); await key.press('Escape'); const a = await ann.now(); s.must(a.speed > 50 && a.health > 0, "Ann's fight does not go on", a)
    const bob = await s.open('Bob', PHONE, `${link}&BONES_NAME=Bob&BONES_TELL=1`); await sleep(2500); await bob.picture('3-answer'); const answer = await bob.copied(() => bob.tap(422, 176)); s.must(answer.startsWith(`${here}?BONES_ANSWER=BONES1-`), 'no answer', answer)
    // His answer is a link too: it opens in another tab of Ann's browser, and her game takes it from there.
    const tab = await ann.c.newPage(); await tab.goto(answer); await s.said('Ann', /net: Bob joined/, 60); const first = await bob.now(); s.must(first.health > 60, 'Bob begins in a wreck', first); if (dir) { await tab.waitForFunction(() => globalThis.bones?.frames > 20, null, { timeout: 60000 }).catch(() => {}); await sleep(600); await shoot(tab, join(dir, 'invite-4-tab.png')).catch(() => {}) } await tab.close(); await ann.p.bringToFront(); await ann.now(); await ann.picture('5-ann'); await thumbs(s, bob, '6-bob'); const b = await ann.now(); s.must(b.speed > 50 || b.health === 0, "Ann's plane is lost", b)
    // One more, whose answer is pasted. Where the other tab took the focus, her game shows its pause with the button; where not, she flies, and I is the key.
    await ann.p.evaluate(() => { copied = '' }); await key.press('i'); await sleep(300); await ann.p.mouse.click(640, 339); await sleep(2800); await ann.picture('7-again'); const second = await letter(); s.must(second !== link, 'the same invitation twice'); const cem = await s.open('Cem', DESK, `${second}&BONES_NAME=Cem&BONES_TELL=1`); await sleep(2500)
    const text = await cem.copied(() => cem.p.keyboard.press('Enter')); await ann.p.mouse.click(640, 376); await sleep(200); await ann.paste(`here: ${text}`); await s.said('Ann', /net: Cem joined/); await sleep(800); await ann.picture('8-both'); await cem.now(); await cem.picture('9-cem'); for (const x of [ann, bob, cem]) await x.sound()
    // The host goes, and nobody is thrown out: each flies on in a match of their own, and can invite somebody into it.
    await ann.p.close(); await s.said('Bob', /net: hosting now/, 60); await s.said('Cem', /net: hosting now/, 60); await bob.now(); await cem.now(); await bob.picture('10-alone'); await cem.p.evaluate(() => { copied = '' }); await cem.p.keyboard.press('i'); await sleep(2800); await cem.picture('11-invites')
    const third = await cem.copied(() => cem.p.mouse.click(640, 263)); s.must(third.startsWith(`${here}?BONES_INVITE=BONES1-`), 'whoever takes over cannot invite', third)
  },
  async link(s) {
    const { url } = await s.share(), ann = await s.open('Ann', DESK, url({ BONES_TELL: 1, BONES_SEED: 7 })); await ann.picture('1-door'); await ann.p.keyboard.type('Ann'); await ann.p.keyboard.press('Enter'); await sleep(1500); await ann.picture('2-room')
    await s.until(async () => { await ann.p.mouse.click(495, 468); await sleep(700); return ann.told.length }, 20, 'the match'); await ann.now(); await ann.p.keyboard.press('i'); await sleep(700); await ann.picture('3-letter'); await ann.p.keyboard.press('Escape')
    const bob = await s.open('Bob', PHONE, url({ BONES_NAME: 'Bob', BONES_TELL: 1 })); await s.said('Ann', /net: Bob joined/); await thumbs(s, bob, '4-thumb'); await ann.picture('5-ann'); await ann.sound(); await bob.sound(); await ann.p.close(); await s.said('Bob', /net: hosting now/); const g = await bob.now(); s.must(g.speed > 50 || g.health === 0, 'Bob does not go on alone', g); await sleep(500); await bob.picture('6-host')
  },
  async match(s) {
    const { port, code, url } = await s.share(), set = { BONES_AUTO: '1', BONES_LONG: '1200', BONES_SEED: '5' }, all = ['host', 'guest', 'one', 'two'], out = () => new Set(all.filter(n => n !== gone).map(n => JSON.stringify(s.results[n]?.at(-1)))); let gone
    const host = await s.open('host', DESK, url({ ...set, BONES_NAME: 'host', BONES_PLAYERS: 4 })); for (const n of ['one', 'two']) { const k = spawn('build/dogfight', [], { env: { ...process.env, ...set, BONES_NET: 'meet', BONES_ROOM: code, BONES_RELAY: `ws://127.0.0.1:${port}`, BONES_NAME: n, BONES_HEADLESS: '1', BONES_DRAW: '0' }, stdio: ['ignore', 'ignore', 'pipe'] }); kids.push(k); k.stderr.on('data', d => s.hear(n, d)) }
    const guest = await s.open('guest', DESK, url({ ...set, BONES_NAME: 'guest' }))
    // A browser that makes its shaders for long on a busy machine is taken for gone, and comes back by itself: then it is the next match that all four see to the end.
    await s.until(() => all.every(n => s.results[n]?.at(-1).seats === 4) && out().size === 1, 150, 'one end of a match for all four'); await guest.picture('1-end')
    // The next one begins by itself. In it the host goes away.
    await sleep(14000); await host.sound(); await guest.sound(); gone = 'host'; const before = all.map(n => s.results[n].length); await host.p.close(); await s.until(() => s.log.some(l => /(?<! host): net: hosting now$/.test(l)), 30, 'another host'); await s.until(() => all.every((n, i) => n === gone || s.results[n].length > before[i]), 60, 'the end of the second match'); s.must(out().size === 1, 'different ends after the host left', s.results)
  },
}
let bad = false; const one = async m => { const s = stage(m); try { await play[m](s) } catch (e) { s.why.unshift(`${e.message} (${/net-dogfight\.mjs:\d+:\d+(?=\)?\n?$)/.exec(e.stack.trim())?.[0] ?? ''})`); await s.look(m) } finally { await s.close() } if (s.why.length) bad = true; console.log(`${s.why.length ? 'FAIL' : 'ok'} ${m} ${((Date.now() - T0) / 1000).toFixed(0)} s${s.why.length ? `\n${[...new Set(s.why)].slice(0, 9).join('\n')}\n${s.log.slice(-25).join('\n')}` : ''}`) }
await Promise.all((picked.length ? picked : MODES).map(one)); srv.close(); kids.forEach(k => k.kill()); process.exit(bad ? 1 : 0)
