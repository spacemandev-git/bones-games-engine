// node tools/net-walk.mjs [DIR]: two people in two browsers walk with clicks through the town of `bones new --kind world --walk click`, on a bad line (150 ms there and back, 3 % lost), first over a
// direct line, then over WebSockets. Then the server is stopped and started again, and they walk on. Wrong is: a correction of 30 cm or more, a jump, somebody who is not where the other one sees them,
// and whoever does not come back as the same person at the same place. Clicks and keys are real ones of the browser. Pictures go into DIR. About a minute and a half once built.
import { spawn, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { launch, serve, shoot } from './browser.mjs'
import { clickThing } from './agent/thing.mjs'
import { dom, opened, pass, started } from './agent/web-start.mjs'
import { EV } from './agent/script.mjs'

const GAME = 'walk_town', LAG = '150 0 3', MOST = 0.3, PACE = 4.2, dir = process.argv[2], data = mkdtempSync(join(tmpdir(), 'bones-walk-')), mine = !existsSync(`games/${GAME}`), why = [], log = [], open = []
const sleep = ms => new Promise(r => setTimeout(r, ms)), must = (ok, what) => { if (!ok) why.push(what) }, far = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2])
const until = async (f, s, what) => { for (const t = Date.now(); Date.now() - t < s * 1000; await sleep(50)) { const x = await f(); if (x) return x } throw Error(`waited ${s} s in vain for ${what}`) }
let server; process.on('exit', () => { server?.kill('SIGKILL'); rmSync(data, { recursive: true, force: true }); if (mine) rmSync(`games/${GAME}`, { recursive: true, force: true }) }); for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => process.exit(130))
if (dir) mkdirSync(dir, { recursive: true })
const make = (cmd, args, env) => { const r = spawnSync(cmd, args, { env: { ...process.env, ...env }, encoding: 'utf8' }); if (r.status) { console.error(r.stdout + r.stderr); process.exit(1) } }
if (mine) make('node', ['tools/bones', 'new', GAME, '--kind', 'world', '--walk', 'click'])
make('tools/blood', ['build', `${GAME}.main`, '-o', `build/${GAME}`]); make('sh', ['tools/build-web.sh', GAME], { BONES_AGENT: '1' })

/// The server of one line: the same port, key and data each time.
async function begin(line, port) {
  let said = ''; server = spawn(`build/${GAME}`, ['serve', '--port', String(port), '--data', join(data, line), '--per-address', '100', ...(line === 'socket' ? ['--address', 'none'] : [])], { stdio: ['ignore', 'pipe', 'pipe'] })
  for (const s of [server.stdout, server.stderr]) s.on('data', d => { said += d; log.push(`server: ${String(d).trim()}`) })
  return until(() => { if (server.exitCode !== null) throw Error(`the server ended: ${said}`); return /^key (\S+)/m.exec(said)?.[1] }, 60, 'the server')
}
const end = async () => { const s = server; s.kill('SIGTERM'); await until(() => s.exitCode !== null || s.signalCode, 20, 'the end of the server'); must(s.exitCode === 0, `the server ended with ${s.exitCode ?? s.signalCode}`) }

/// The server has let them in and said where they stand; before that a figure is at 0 0.
const there = s => /^walker_[1-9]/.test(s.notes?.me ?? '') && !!s.player && (s.player[0] !== 0 || s.player[2] !== 0)
/// Somebody in a browser of their own.
async function person(name, url) {
  const b = await launch(false); open.push(b); const page = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage(), wait = new Map(); let n = 0
  page.on('pageerror', e => why.push(`${name}: ${e.message}`)); page.on('console', m => log.push(`${name}: ${m.text()}`)); await page.exposeFunction('bonesReply', t => { const m = JSON.parse(t); wait.get(m.id)?.(m); wait.delete(m.id) })
  const p = { name, page, seen: null }
  p.enter = async () => { p.seen = null; await page.goto(url); const bad = await started(page) || await page.evaluate(opened); if (bad) throw Error(`${name}: ${bad}`); await until(async () => there(await p.ask()), 90, `${name} in the world`) }
  p.ask = async () => {
    const id = ++n, got = new Promise((ok, no) => { const t = setTimeout(() => no(Error(`${name}'s game does not answer`)), 120000); wait.set(id, m => { clearTimeout(t); ok(m) }) }); await page.evaluate(pass, `${id} state`); const s = await got
    // Nobody is faster than they can walk, but for a correction that fades.
    if (p.seen && s.player && s.notes.me === p.seen.notes.me) { const d = far(s.player, p.seen.player), may = PACE * 1.1 * (s.tick - p.seen.tick + 3) / 60 + MOST; must(d <= may, `${name} jumped ${d.toFixed(2)} m in ${s.tick - p.seen.tick} ticks`) } if (there(s)) p.seen = s
    return s
  }
  /// Real input, and then so many ticks and at least two pictures, so that the game has met it.
  p.pass = async ticks => { const t = (await p.ask()).tick, f = await page.evaluate(() => bones.frames); await until(async () => (await p.ask()).tick >= t + ticks && await page.evaluate(() => bones.frames) >= f + 2, 60, `${name}'s game to go on`) }
  p.go = async (ticks, events) => {
    let at = 0
    for (const e of events) {
      if (e.t > at) { await p.pass(e.t - at); at = e.t }
      if (e.kind === EV.move) await page.mouse.move(e.x, e.y); else if (e.kind === EV.down || e.kind === EV.up) await page.keyboard[e.kind === EV.down ? 'down' : 'up'](dom(e.code)); else await page.mouse[e.kind === EV.press ? 'down' : 'up']({ button: ['left', 'middle', 'right'][e.code - 1] })
    }
    await p.pass(ticks - at)
  }
  const done = async id => (await p.ask()).goals[`point_${id}`]
  p.click = async id => { if (await done(id)) return; try { log.push(`${name}: ${await clickThing(p.ask, p.go, { id: String(id) })}`) } catch (e) { if (!await done(id)) throw Error(`${name}: ${e.message}`) } }
  /// To one point after the other. Of a pair the first is only meant for half a second.
  p.walk = async ids => { for (const q of ids) { const [a, b] = [q].flat(); await p.click(a); if (b) { await sleep(500); await p.click(b) } await until(() => done(b ?? a), 40, `${name} at point ${b ?? a}`) } }
  /// Stands still, and the news of it has reached everybody.
  p.rest = async () => { let was = await p.ask(); await until(async () => { await sleep(1000); const s = await p.ask(), still = far(s.player, was.player) < 0.01; was = s; return still }, 30, `${name} to stand still`); return p.ask() }
  p.right = async when => { const s = await p.ask(); must(s.values.corrected < MOST, `${name} was corrected by ${s.values.corrected?.toFixed(2)} m ${when}`); return s.values.corrected }
  await p.enter(); return p
}
const sees = async (p, q) => { const a = await p.ask(), b = await q.ask(), m = a.markers[b.notes.me]; must(m, `${p.name} does not see ${q.name}`); if (m) must(far(m, b.player) < MOST, `${p.name} sees ${q.name} ${far(m, b.player).toFixed(2)} m from where they are`) }

const site = await serve(join('build/web', GAME)); let said = []
try {
  for (const [i, line] of ['direct', 'socket'].entries()) {
    const port = 21000 + (process.pid * 2 + i) % 20000, key = await begin(line, port), url = `${site.home}?${new URLSearchParams({ BONES_LINK: '1', REALM_URL: `ws://127.0.0.1:${port}`, REALM_KEY: key, BONES_LAG: LAG })}`
    const both = await Promise.all([person('Ann', url), person('Bob', url)]), [ann, bob] = both
    if (line === 'direct') await until(async () => (await Promise.all(both.map(p => p.ask()))).every(s => s.notes.line === 'direct'), 30, 'the direct lines')
    await Promise.all([ann.walk([2, [4, 6], 4, 10]), bob.walk([7, 3, [1, 5], 1])]); const before = await Promise.all(both.map(p => p.rest())); await sees(ann, bob); await sees(bob, ann); const most = await Promise.all(both.map(p => p.right('on the way')))
    for (const [k, s] of before.entries()) must(s.notes.line === line, `${both[k].name} went by ${s.notes.line}, not ${line}`); if (dir) await shoot(ann.page, join(dir, `${line}-ann.png`))
    // The new server has all points again: that is how one sees that the news is its own.
    await end(); await sleep(1500); must(await begin(line, port) === key, 'the server has another key'); await Promise.all([[ann, 6], [bob, 3]].map(([p, id]) => until(async () => { const s = await p.ask(); return s.notes.line !== 'none' && s.goals[`point_${id}`] === false }, 60, `${p.name} in the world again`)))
    const after = await Promise.all(both.map(p => p.rest())); for (const [k, p] of both.entries()) { must(after[k].notes.me === before[k].notes.me, `${p.name} came back as somebody else`); must(far(after[k].player, before[k].player) < MOST, `${p.name} came back ${far(after[k].player, before[k].player).toFixed(2)} m from where they stood`) }
    await Promise.all([ann.walk([4, 6]), bob.walk([5, 3])]); await Promise.all(both.map(p => p.rest())); await sees(ann, bob); await sees(bob, ann); most.push(...await Promise.all(both.map(p => p.right('after the server began again'))))
    // A page that is opened again.
    const place = await ann.rest(); await ann.enter(); const again = await ann.rest(); must(again.notes.me === place.notes.me && far(again.player, place.player) < MOST, 'Ann opened the page again and was somebody else, or somewhere else')
    for (const p of both) must(!await p.page.evaluate(() => bones.errors()), `${p.name} had GPU errors`); if (dir) await shoot(bob.page, join(dir, `${line}-bob.png`))
    await end(); for (const b of open.splice(0)) await b.close(); said.push(`${line}: corrected by ${Math.max(...most).toFixed(2)} m at most`)
  }
} catch (e) { why.unshift(e.message) } finally { for (const b of open) await b.close().catch(() => {}); site.close() }
console.log(why.length ? [...new Set(why), ...said, ...log.slice(-40)].join('\n') : `ok: ${said.join('; ')}`); process.exit(why.length ? 1 : 0)
