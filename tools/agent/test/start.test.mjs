// node --test tools/agent/test/start.test.mjs: how long a browser is waited for, and when not. The page is a stand-in, so no browser is needed.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { spawnSync } from 'node:child_process'
import { readdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { started, reached, opened, pass } from '../web-start.mjs'
import { functions, trapped, hangs } from '../web-fault.mjs'
import { alive, Session } from '../core.mjs'; import { start, ahead, unwanted, forget } from '../link.mjs'

/// A page whose text and game are what `see` says. `quick`: long before the four minutes that a page is waited for.
const page = see => Object.assign(new EventEmitter(), { evaluate: async () => see() }), quick = async f => { const t0 = Date.now(), said = await f(); assert.ok(Date.now() - t0 < 60000, 'at once'); return said }

test('a page that starts late is waited for', async () => { let asked = 0; assert.equal(await started(page(() => ++asked > 5 ? { up: true } : {}), 60000, 10), ''); assert.equal(asked, 6) })
test('a page that never starts says so, with the load of the machine and what to do', async () => { assert.match(await started(page(() => ({})), 1000, 10), /^the game has not started within 1 s \(load \d+ on \d+ cores\)\. The machine is (busy: wait|not busy, so look)/) })
test('a page that says why it cannot start is not waited for', async () => { assert.equal(await quick(() => started(page(() => ({ said: 'This browser has no WebGPU' })))), 'This browser has no WebGPU') })
test('an error on the page ends the wait', async () => { const p = page(() => ({})); setTimeout(() => p.emit('pageerror', Error('unreachable')), 50); assert.equal(await quick(() => started(p)), 'unreachable') })
test('a page that dies ends the wait', async () => {
  const p = page(() => ({})); setTimeout(() => p.emit('crash'), 50); assert.match(await quick(() => started(p)), /^the page has died/)
  // The question that was on its way fails as well: what is told is the death.
  let dead; const q = page(() => { if (dead) throw Error('Target crashed'); return {} }); setTimeout(() => { dead = true; setTimeout(() => q.emit('crash'), 20) }, 50); assert.match(await quick(() => started(q)), /^the page has died/)
})
// The bench puts its marks into the text of host.js, so whoever changes that text there hears of it here and not in the middle of a measurement.
test('the bench of the worker finds its marks in host.js', () => { const r = spawnSync('node', [join(import.meta.dirname, '../../bench-worker.mjs'), '--marks'], { encoding: 'utf8' }); assert.equal(r.status, 0, r.stderr) })
test('the picture of a game that has ended short of its number is taken, and no game that still draws is cut off', () => {
  const b = { frames: 0, busy: () => false }, real = performance.now; let t = 0; globalThis.window = { bones: b }; performance.now = () => t
  try {
    const at = (ms, frames, ends = true) => { t = ms; b.frames = frames; return reached([61, ends]) }
    assert.ok(!at(0, 0)); assert.ok(!at(5000, 0), 'nothing drawn yet'); for (let i = 1; i <= 45; i++) assert.ok(!at(5000 + i * 100, i))
    assert.ok(!at(9900, 45)); assert.ok(!at(12000, 45, false), 'a game that goes on is waited for'); assert.ok(at(12000, 45)); assert.ok(at(12001, 61, false))
    delete b.waited; for (let i = 1; i <= 5; i++) assert.ok(!at(20000 + i * 1000, i)); assert.ok(!at(31000, 5), 'one that takes a second a picture is slow, not over'); assert.ok(at(33500, 5))
    delete b.waited; at(40000, 45); b.busy = () => true; assert.ok(!at(50000, 45), 'pipelines still compile'); b.busy = () => false; assert.ok(!at(50100, 45)); assert.ok(at(51000, 45))
  } finally { performance.now = real; delete globalThis.window }
})
test('ticks that nobody sees are played fast until the last of them is answered, also when many requests wait', () => {
  const said = [], link = { in: [], fast: false, hold: true }; globalThis.window = { bones: { link }, bonesReply: t => said.push(t) }
  try {
    assert.equal(opened(), ''); pass('1 step 60 none 1:26:0:0'); pass('2 step 60 last '); pass('3 step 24 all '); pass('4 step 9 none '); assert.ok(link.fast); assert.ok(!link.hold); assert.equal(link.in.length, 4)
    const after = ['one', 'two', 'three', 'four'].map(t => { link.send(t); return link.fast }); assert.deepEqual(after, [true, false, true, false], 'only the drawn step goes at the pace of the screen'); assert.equal(said.length, 4)
    assert.ok(link.hold, 'nothing is left to play: the page rests'); link.hold = false
    pass('5 state '); assert.ok(!link.fast); link.send('five'); assert.ok(!link.hold, 'a question ends nothing'); window.bones = { noLink: 'built without' }; assert.equal(opened(), 'built without')
  } finally { delete globalThis.window }
})
test('a run that was begun ahead is handed to whoever asks with the same words, and one that nobody took is ended', { skip: process.platform === 'win32' }, async () => {
  const session = new Session('test-ahead-' + process.pid), o = { exe: '/bin/sleep', args: ['60'], env: { A: '1' } }, ended = async p => { for (let i = 0; alive(p.r.pid) && i < 200; i++) await new Promise(ok => setTimeout(ok, 10)); return !alive(p.r.pid) }
  const mine = []; const took = p => { mine.push(p); return p }
  try {
    const logs = () => readdirSync(join(session.dir, 'logs')).length; ahead(session, 'agent_demo', o, false, 2); ahead(session, 'agent_demo', o); assert.equal(logs(), 2, 'who wishes again gets no more than were asked for'); const other = took(start(session, 'agent_demo', { ...o, env: { A: '2' } })), begun = logs(), one = took(start(session, 'agent_demo', { ...o })); assert.equal(logs(), begun, 'nothing new is begun'); assert.notEqual(one.r.pid, other.r.pid)
    const left = +spawnSync('pgrep', ['-P', String(process.pid), 'sleep'], { encoding: 'utf8' }).stdout.split('\n').find(p => p && +p !== one.r.pid && +p !== other.r.pid); assert.ok(alive(left)); unwanted(session); assert.ok(await ended({ r: { pid: left } })); assert.ok(alive(one.r.pid), 'who took one keeps it')
    const again = took(start(session, 'agent_demo', o)); assert.notEqual(again.r.pid, one.r.pid)
  } finally { unwanted(session); for (const p of mine) forget(p.r); rmSync(session.dir, { recursive: true, force: true }) }
})
// Names as a build that keeps them has them: package, function, and a number of the compiler behind it.
const H = '$1f2e3d4c5b6a79880f1e2d3c4b5a6978', LOOK = `blood$ui_ui.Ui.look_at${H}`, HUD = `blood$card_game_card_game.Game.hud${H}`, FRAME = `blood$card_game_card_game.frame_e6de6d2909568776335c412fd80a86cec4${H}`
test('a trap in a browser says what it was and in which functions, and one without names says nothing', () => {
  assert.deepEqual(functions(['$' + LOOK, 'frame', HUD, '$bones_frame', FRAME]), ['ui.Ui.look_at', 'card_game.Game.hud', 'card_game.frame'])
  const at = n => `    at module.wasm.${n} (http://x/game.wasm:wasm-function[1]:0x1)`, e = { message: 'unreachable', stack: ['RuntimeError: unreachable', at('L__blood_wasm_record_trap_id'), at('__blood_trap_bounds_check_id'), at(LOOK), at(HUD), at(FRAME)].join('\n') }
  assert.equal(trapped(e), 'an index past the end in ui.Ui.look_at, called from card_game.Game.hud < card_game.frame')
  assert.equal(trapped({ message: 'unreachable', stack: 'RuntimeError: unreachable\n    at http://x/game.wasm:wasm-function[106]:0xaf52' }), ''); assert.equal(trapped({ message: 'x is not a function', stack: e.stack }), '')
})
test('a game that turns in a loop is told with its place, and one that answers is left alone', async () => {
  const said = [], thread = ask => async () => ({ evaluate: ask }), page = { evaluate: async () => 42 }, where = async () => 'in card_game.Game.hud'
  assert.match(await hangs(page, { done: () => false, say: t => said.push(t), soon: 1, over: 2, where, thread: thread(() => new Promise(() => {})) }), /^the game hangs IN THE BROWSER: picture 42 has taken [23] s and is not done\. It is in card_game\.Game\.hud\./); assert.equal(said.length, 1)
  let n = 0; assert.equal(await hangs(page, { done: () => ++n > 6, soon: 0, over: 0, where, thread: thread(async () => 1) }), '')
})
