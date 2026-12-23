// node --test --test-force-exit tools/agent/test/playtest.test.mjs: every bug games/agent_demo can switch on is found, and the healthy game passes.
import { test, before, describe } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Session } from '../core.mjs'
import { build } from '../build.mjs'
import { start, Link, forget } from '../link.mjs'
import { fromFile } from '../script.mjs'
import { playtest, signature } from '../playtest.mjs'

let exe; before(async () => { exe = await build({ session: new Session('test-play') }, 'agent_demo', false) })
/// A folder of its own for every bug, so that they can be looked for side by side.
const own = bug => ({ session: new Session(`test-play-${bug || 'none'}`) })
const run = async bug => { const r = await playtest(own(bug), 'agent_demo', { exe, env: bug ? { BUG: bug } : {} }); console.log(r.text.split('\n').slice(0, 3).join('\n')); return r }
/// Replays the input file of a finding on a fresh game.
async function replay(f, bug) { const p = start(own(bug).session, 'agent_demo', { exe, size: '64x64', env: { BUG: bug }, paused: true }); try { const l = await Link.open(p.r), h = fromFile(readFileSync(f.script, 'utf8')); return await l.play(h.events, Math.max(1, f.history.t), { draw: 'none' }) } finally { forget(p.r) } }

// Three at once, more are no faster: each starts up to eight games together, and a graphics driver opens them one after the other.
describe('playtest', { concurrency: 3 }, () => {
  test('the healthy game passes and is won', async () => { const r = await run(''); assert.ok(r.ok, r.text); assert.equal(r.done.length, 2); assert.deepEqual(r.missed, []) })
  const want = { dead: ['dead control', /"dash" \(Shift\)/], softlock: ['soft lock', /no input changes anything/], fall: ['fell out of the world', /left the world/], stuck: ['stuck', /cannot leave \(\S+ \S+ -3[45]/], spike: ['frame spike', /slow frame/], gpu: ['GPU error', /bad handle/], silent: ['silent sound', /nothing was audible/], unreachable: ['goal not reached', /"finish"/], nan: ['broken number', /"player" became NaN/], random: ['not deterministic', /sweeper/], crash: ['crash', /bounds_check.*course\.blood/] }
  for (const [bug, [kind, text]] of Object.entries(want)) test(`BUG=${bug} is found as "${kind}", with a picture and a replay`, async () => {
    const r = await run(bug), f = r.findings.find(f => f.kind === kind); assert.ok(f, r.text); assert.match(f.text, text); assert.ok(f.script); if (bug !== 'crash') assert.ok(f.picture); assert.deepEqual(r.findings.filter(x => x !== f).map(x => `${x.kind}: ${x.text}`), [], 'no false alarms')
    if (bug === 'fall') { const s = await replay(f, bug); assert.ok(s.player[1] < -9) } if (bug === 'stuck') { const a = await replay(f, bug), b = await replay(f, bug); assert.equal(signature(a), signature(b)); assert.ok(a.player[2] < -33.9) }
  })
})
