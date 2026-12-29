// node tools/test/pads.mjs [GAME]: a web build of ui_demo in headless Chromium with gamepads that a script plays, in place of real ones:
// signs of each family, shaking and its end, a pad that goes and comes, and a device nobody knows, learned from its own page. Pictures: build/pads-web.
// A game looks at its pads once in a picture. So a press lasts for some pictures, not for a time: on a busy machine a short one falls between two.
import { createServer } from 'node:http'; import { mkdirSync, readFileSync } from 'node:fs'; import { join, extname } from 'node:path'
import { launch, shoot, ISOLATED } from '../browser.mjs'
const root = join('build/web', process.argv[2] ?? 'ui_demo'), dir = 'build/pads-web', mime = { '.html': 'text/html', '.js': 'text/javascript', '.wasm': 'application/wasm' }
mkdirSync(dir, { recursive: true })
const srv = createServer((q, r) => { try { const p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.includes('..')) throw 0; const b = readFileSync(join(root, p === '/' ? 'index.html' : p)); for (const k in ISOLATED) r.setHeader(k, ISOLATED[k]); r.setHeader('content-type', mime[extname(p)] ?? (p === '/' ? 'text/html' : 'application/octet-stream')); r.end(b) } catch { r.statusCode = 404; r.end() } }).listen(0, '127.0.0.1')
await new Promise(r => srv.once('listening', r))
// Runs in the page: `pads.plug` puts a device in, `pads.press` holds a button for a while, `pads.shakes` is what the motors were told.
const standIn = () => {
  const list = [null, null, null, null], shakes = []; let seen = 0
  window.pads = { list, shakes, frames: () => seen,
    plug: (i, id, mapping = 'standard', buttons = 17, axes = 4) => { list[i] = { id, index: i, connected: true, mapping, timestamp: 0, axes: Array(axes).fill(0), buttons: Array.from({ length: buttons }, () => ({ pressed: false, touched: false, value: 0 })), vibrationActuator: { effects: ['dual-rumble', 'trigger-rumble'], playEffect: async (kind, o) => { shakes.push({ kind, ...o }); return 'complete' } } }; dispatchEvent(new Event('gamepadconnected')) },
    pull: i => { list[i] = null },
    set: (i, b, on) => { const x = list[i].buttons[b]; x.pressed = !!on; x.value = +on },
    // Until the game has drawn `n` more pictures: enough for the page to tell the worker, and for the worker to look.
    seen: async (n = 5) => { const to = bones.frames + n; while (bones.frames < to) await new Promise(r => setTimeout(r, 10)) },
    press: async (i, b) => { pads.set(i, b, 1); await pads.seen(); pads.set(i, b, 0); await pads.seen() },
    lean: async (i, a, v, n = 5) => { pads.list[i].axes[a] = v; await pads.seen(n); pads.list[i].axes[a] = 0; await pads.seen() } }
  navigator.getGamepads = () => { seen++; return list }
}
const b = await launch(false); let bad = 0, count = 0
const check = (name, ok, more = '') => { count++; if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok ? '' : ' ' + more}`) }
async function open(query, first) {
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } }), log = []
  p.on('console', m => { log.push(m.text()); if (m.type() === 'error' && !m.text().includes('404')) check('no error on the page', false, m.text()) }); p.on('pageerror', e => check('no error on the page', false, e.message))
  await p.addInitScript(standIn); if (first) await p.addInitScript(first)
  await p.goto(`http://127.0.0.1:${srv.address().port}/?${query}`); return { p, log }
}
const until = (p, n) => p.waitForFunction(n => window.bones?.frames >= n, n, { timeout: 240000 })
const see = async (p, name) => check(`${name}: there is a picture`, await shoot(p, join(dir, name + '.png')))
const end = async (p, name) => { await see(p, name); check(`${name}: no GPU errors`, await p.evaluate(() => bones.errors()) === 0); await p.close() }
// What stands on the page now, by the tree that BONES_DUMP=2 prints again and again.
const shows = async (p, log, what, ...words) => { let t = ''; for (const t0 = Date.now(); Date.now() - t0 < 60000;) { log.length = 0; await p.evaluate(() => pads.seen(2)); t = log.filter(l => l.startsWith('ui ')).at(-1) ?? t; if (t && words.every(w => w[0] === '!' ? !t.includes(w.slice(1)) : t.includes(w))) return check(what, true) } check(what, false, words.join(', ') + ' in ' + t.slice(0, 1500)) }
/** Leans up or down until the row that begins with `what` has the focus. The tree is printed at every tenth picture. */
const row = async (p, log, what, lean) => {
  for (let k = 0; k < 24; k++) {
    let t; log.length = 0; for (const t0 = Date.now(); !(t = log.filter(l => l.startsWith('ui ')).at(-1)) && Date.now() - t0 < 60000;) await p.evaluate(() => pads.seen(2))
    const l = (t ?? '').split('\n').map(l => l.trim()), to = l.findIndex(l => l.startsWith(what)), at = l.findIndex(l => / focus\b/.test(l)); if (to >= 0 && at === to) return true
    await lean(at < to ? 1 : -1, [5, 3, 2, 4][k % 4])
  }
  return false
}
const press = (p, ...k) => p.evaluate(async k => { for (const b of k) await pads.press(0, b) }, k)

async function signs(name, id, plain, words) {
  // The pad was pressed before the page looked, as a browser wants it; the tree is printed at picture 40.
  const { p, log } = await open('UI_PAGE=pads&BONES_DUMP=1', `pads.plug(0, ${JSON.stringify(id)}); setInterval(() => pads.set(0, 13, Date.now() / 200 & 1), 50)`)
  await until(p, 45); const t = log.join('\n'); check(`${name}: hints say ${words.join(', ')}`, words.every(w => t.includes(`[${w}]`)) && t.includes(plain), t.slice(0, 300)); await end(p, name)
}
async function nobody() {
  const { p, log } = await open('UI_PAGE=hud&BONES_DUMP=1'); await until(p, 45)
  check('without a pad the hints name keys', !/\[(A|Cross|B)\]/.test(log.join('\n'))); await end(p, 'nobody')
}
async function refused() {
  const { p } = await open('UI_PAGE=hud', "navigator.getGamepads = () => { throw new DOMException('no', 'SecurityError') }"); await until(p, 30)
  check('a page that may not have gamepads runs on', true); await end(p, 'refused')
}
async function shakes() {
  const { p } = await open('UI_PAGE=pads', "pads.plug(0, 'Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 02ea)')"); await until(p, 20)
  // Down past the list and the row of shakes to the engine's switch, which goes on until it is switched off.
  const loud = () => p.evaluate(() => { const n = pads.shakes.filter(s => s.strongMagnitude + s.weakMagnitude > 0).length; pads.shakes.length = 0; return n }), pictures = n => p.evaluate(n => pads.seen(n), n)
  /** Whether the motors are told anything within `n` pictures: a second has sixty at most, so a slow machine has longer, never less. */
  const goes = async (n = 60) => { for (await loud(); n > 0; n -= 5) { await pictures(5); if (await loud()) return true } return false }
  await press(p, 13, 13, 13, 13); for (let k = 0; k < 5; k++) { await press(p, 0); await pictures(60); if (await goes()) break; await press(p, 13) }
  check('the engine shakes the pad and goes on', await goes())
  await p.evaluate(() => dispatchEvent(new Event('blur'))); await pictures(6); await loud(); await pictures(30); check('it stops when the player goes to another window', await loud() === 0)
  await p.evaluate(() => dispatchEvent(new Event('focus'))); await end(p, 'shakes')
}
async function learn() {
  // Twelve buttons in an order of its own, a stick on axes 0 and 1, and a throttle that rests at -1.
  const { p, log } = await open('UI_PAGE=settings&BONES_TAB=5&BONES_DUMP=2', "pads.plug(0, 'Arcade Stick (Vendor: 0f0d Product: 0011)', '', 12, 3); pads.list[0].axes[2] = -1"); await until(p, 30)
  // A stick that is held for 0.42 s goes on to the next row by itself, and a slow machine draws fewer than five pictures in that time. So nobody counts pushes here:
  // the page says which row has the focus. The push gets shorter where it went too far, and longer where nobody saw it.
  const lean = (a, v, n) => p.evaluate(([a, v, n]) => pads.lean(0, a, v, n), [a, v, n]), pictures = n => p.evaluate(n => pads.seen(n), n)
  for (let k = 0; k < 16; k++) await lean(1, 1); check('the stick reaches the row of the set-up', await row(p, log, 'button "Set up the buttons"', (v, n) => lean(1, v, n)), 'the focus never stood there'); await see(p, 'learn-before'); await press(p, 0); await pictures(40)
  await shows(p, log, 'the page that asks opens', 'Press what blinks'); await see(p, 'learn-first')
  // Its lower button is number 5, the right one 3, and so on.
  await press(p, 5, 3, 4, 2, 6, 7); await pictures(10)
  await see(p, 'learn-middle'); await press(p, 0, 1, 8, 9, 10, 11)
  // It has no cross and no second stick: Skip, with the mouse. Then its stick, to the right and down.
  const skip = async n => { for (let k = 0; k < n; k++) { await p.mouse.click(588, 548); await pictures(5) } }
  await skip(4); await lean(0, 1); await lean(1, 1); await skip(2); await pictures(15); await p.evaluate(() => { pads.set(0, 4, 1); pads.list[0].axes[0] = .9 }); await pictures(10); await shows(p, log, 'all is asked, and can be tried', 'Try them all'); await see(p, 'learn-try')
  // Number 5 says yes now, and held it keeps all this; number 3 says no, which leaves the settings.
  await p.evaluate(() => { pads.set(0, 4, 0); pads.list[0].axes[0] = 0 }); await pictures(15); await p.evaluate(() => pads.set(0, 5, 1)); await shows(p, log, 'held yes keeps it, and it can be forgotten', '!Try them all', 'Forget my set-up'); await p.evaluate(() => pads.set(0, 5, 0)); await pictures(5); await see(p, 'learn-kept'); await press(p, 3); await shows(p, log, 'its new no leaves the page', '!Forget my set-up'); await end(p, 'learn-left')
}
try { await Promise.all([signs('xbox', 'Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 02ea)', 'Xbox Wireless Controller', ['A', 'X']), signs('playstation', 'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)', 'DualSense Wireless Controller', ['Cross', 'Square']), signs('nintendo', '057e-2009-Pro Controller', '1  Pro Controller', ['B', 'Y'])]); await Promise.all([nobody(), refused()]); await Promise.all([shakes(), learn()]) } catch (e) { check('the test ran', false, e.message) } finally { await b.close(); srv.close() }
console.log(`${count - bad} of ${count} ok`); process.exit(bad ? 1 : 0)
