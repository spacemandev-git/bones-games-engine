// node tools/net-person.mjs [DIR]: two people instead of bots, in a room of `start_party`, with real input. Ann opens the link, types her name, begins the match and
// plays with the keyboard; Bob is her guest and has a phone. Fails when a key, the thumb or the button on the screen does nothing, or one press counts twice.
// Pictures go into DIR. Needs build/web/start_party and build/relay. BONES_WORKER=0: games on their pages.
import { spawn } from 'node:child_process'; import { mkdirSync } from 'node:fs'; import { join } from 'node:path'; import { launch, shoot } from './browser.mjs'
const START = [560, 472], DASH = [795, 290], dir = process.argv[2], sleep = ms => new Promise(r => setTimeout(r, ms)), why = [], log = [], port = 21000 + process.pid % 20000; if (dir) mkdirSync(dir, { recursive: true })
const share = spawn('node', ['tools/bones', 'share', 'start_party', '--built', '--fresh', '--port', String(port)], { env: { ...process.env, BONES_SESSION: `person-${process.pid}` } }); process.on('exit', () => share.kill()); for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => process.exit(130))
let said = ''; for (const s of [share.stdout, share.stderr]) s.on('data', d => { said += d })
const until = async (f, s, what) => { for (const t = Date.now(); Date.now() - t < s * 1000;) { const x = await f(); if (x) return x; await sleep(30) } throw Error(`waited in vain for ${what}`) }, must = (ok, what, ...o) => { if (!ok) why.push(`${what}: ${JSON.stringify(o)}`) }
const picture = async (p, n) => { if (dir) await shoot(p, join(dir, n + '.png')) }, far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
const b = await launch(false), open = async (name, options, url) => { const c = await b.newContext(options), p = await c.newPage(); p.told = []; p.on('pageerror', e => why.push(`${name}: ${e.message}`)); p.on('console', m => { log.push(`${name}: ${m.text()}`); const r = /party: (\{.*\})/.exec(m.text()); if (r) p.told.push(JSON.parse(r[1])) }); await p.goto(url); return [p, c] }
/// Where somebody is by the second word from now on: the first may have been on its way.
const now = async p => { const n = p.told.length; await until(() => p.told.length > n + 1, 20, 'a word from the game'); return p.told.at(-1) }
/// How many dashes began since the word number `n`: the ticks until the next one jump up.
const dashes = (p, n) => p.told.slice(n - 1).filter((t, i, l) => i && t.rest > l[i - 1].rest).length
try {
  const url = await until(() => /on this machine: +(\S+)/.exec(said)?.[1], 20, 'bones share'), link = more => url.replace('/#', `/?BONES_TELL=1&BONES_SEED=5${process.env.BONES_WORKER ? '&BONES_WORKER=' + process.env.BONES_WORKER : ''}${more}#`)
  const [ann] = await open('Ann', { viewport: { width: 1280, height: 720 } }, link('')); await until(() => ann.evaluate(() => globalThis.bones?.frames > 20), 60, "Ann's page"); await sleep(1500); await picture(ann, '1-door')
  await ann.keyboard.type('Ann'); await ann.keyboard.press('Enter'); await until(() => log.some(l => /^Ann: net: looking/.test(l)), 30, "a room"); await picture(ann, '2-room')
  const [bob, c] = await open('Bob', { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }, link('&BONES_NAME=Bob')); await until(() => log.includes('Ann: net: Bob joined'), 60, 'Bob'); await sleep(1500); await picture(ann, '3-both'); await picture(bob, '4-phone')
  await ann.mouse.click(START[0], START[1]); await until(() => ann.told.length > 3 && bob.told.length > 3, 30, 'the match')
  const a = await now(ann); await ann.keyboard.down('d'); await sleep(700); await picture(ann, '5-runs'); await ann.keyboard.up('d'); const e = await now(ann); must(far(a, e) > 1, 'the key D does not move Ann', a, e)
  let n = ann.told.length; await ann.keyboard.press('Space'); await sleep(2500); must(dashes(ann, n) === 1, `Space dashes ${dashes(ann, n)} times`, ann.told.slice(n, n + 6))
  const s = await c.newCDPSession(bob), touch = (type, l) => s.send('Input.dispatchTouchEvent', { type, touchPoints: l.map(([x, y], id) => ({ x, y, id })) })
  const f = await now(bob); await touch('touchStart', [[150, 280]]); for (let i = 1; i <= 10; i++) { await touch('touchMove', [[150 - i * 7, 280]]); await sleep(20) } await sleep(700); await picture(bob, '6-thumb'); await touch('touchEnd', []); const g = await now(bob); must(far(f, g) > 1, 'the thumb does not move Bob', f, g)
  n = bob.told.length; await touch('touchStart', [DASH]); await sleep(60); await touch('touchEnd', []); await sleep(2500); must(dashes(bob, n) === 1, `the button on the screen dashes ${dashes(bob, n)} times`, bob.told.slice(n, n + 6))
  const errors = await ann.evaluate(() => bones.errors()) + await bob.evaluate(() => bones.errors()); must(!errors, 'GPU errors', errors)
} catch (e) { why.unshift(e.message) } finally { await b.close(); share.kill() }
console.log(why.length ? [...new Set(why), ...log.filter(l => !/party:/.test(l)).slice(-30), said].join('\n') : 'ok: keys, thumb and button do what they should in a room'); process.exit(why.length ? 1 : 0)
