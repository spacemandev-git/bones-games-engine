// node --test --test-force-exit tools/agent/test/playtest.test.mjs: every bug games/agent_demo can switch on is found, and the healthy game passes.
import { test, before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Session } from '../core.mjs'
import { build } from '../build.mjs'
import { start, Link, forget } from '../link.mjs'
import { fromFile } from '../script.mjs'
import { playtest, signature } from '../playtest.mjs'

const ctx = { session: new Session('test-play') }; let exe; before(async () => { exe = await build(ctx, 'agent_demo', false) })
const run = async bug => { const r = await playtest(ctx, 'agent_demo', { exe, env: bug ? { BUG: bug } : {} }); console.log(r.text.split('\n').slice(0, 3).join('\n')); return r }
/// Replays the input file of a finding on a fresh game.
async function replay(f, bug) { const p = start(ctx.session, 'agent_demo', { exe, size: '64x64', env: { BUG: bug }, paused: true }); try { const l = await Link.open(p.r), h = fromFile(readFileSync(f.script, 'utf8')); return await l.play(h.events, Math.max(1, f.history.t), { draw: 'none' }) } finally { forget(p.r) } }

test('the healthy game passes and is won', async () => { const r = await run(''); assert.ok(r.ok, r.text); assert.equal(r.done.length, 2); assert.deepEqual(r.missed, []) })
const want = { dead: ['dead control', /"dash" \(Shift\)/], softlock: ['soft lock', /no input changes anything/], fall: ['fell out of the world', /left the world/], stuck: ['stuck', /cannot leave \(\S+ \S+ -3[45]/], spike: ['frame spike', /slow frame/], gpu: ['GPU error', /bad handle/], silent: ['silent sound', /nothing was audible/], unreachable: ['goal not reached', /"finish"/], nan: ['broken number', /"player" became NaN/], random: ['not deterministic', /sweeper/], crash: ['crash', /bounds_check.*course\.blood/], pad: ['dead gamepad control', /"dash" works on Shift but not on the pad \(L1\)/] }
for (const [bug, [kind, text]] of Object.entries(want)) test(`BUG=${bug} is found as "${kind}", with a picture and a replay`, async () => {
  const r = await run(bug), f = r.findings.find(f => f.kind === kind); assert.ok(f, r.text); assert.match(f.text, text); assert.ok(f.script); if (bug !== 'crash') assert.ok(f.picture); assert.deepEqual(r.findings.filter(x => x !== f).map(x => `${x.kind}: ${x.text}`), [], 'no false alarms')
  if (bug === 'fall') { const s = await replay(f, bug); assert.ok(s.player[1] < -9) } if (bug === 'stuck') { const a = await replay(f, bug), b = await replay(f, bug); assert.equal(signature(a), signature(b)); assert.ok(a.player[2] < -33.9) }
})
test('without copies of the game the same is found', async () => { const r = await playtest(ctx, 'agent_demo', { exe, copies: false, env: { BUG: 'unreachable' } }); assert.deepEqual(r.findings.map(f => f.kind), ['goal not reached'], r.text); assert.equal(r.done.length, 1) })
test('without drawing goals and controls are still judged', async () => { const r = await playtest(ctx, 'agent_demo', { exe, draw: false, env: { BUG: 'dead' } }); assert.deepEqual(r.findings.map(f => f.kind), ['dead control'], r.text); assert.deepEqual(r.images, []); assert.match(r.text, /nothing was drawn/) })
test('the browser build does the same, and is caught when it does not', async () => {
  const web = await build(ctx, 'agent_demo', true), good = await playtest(ctx, 'agent_demo', { exe, web }); assert.ok(good.ok, good.text); assert.match(good.text, /browser: 7 keys and 3 pad inputs do the same as natively, the best run ends in the same state there, no page or GPU errors/)
  const bad = await playtest(ctx, 'agent_demo', { exe, web, env: { BUG: 'web' } }), f = bad.findings[0]; assert.deepEqual(bad.findings.map(f => f.kind), ['browser differs'], bad.text); assert.match(f.text, /the player.*after "dash" on the keyboard \(Shift\)/); assert.match(bad.text, /--web/)
})
