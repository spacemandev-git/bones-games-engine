// node --test --test-force-exit tools/agent/test/bare.test.mjs: what a machine without a screen and a graphics card can do, and what it is told.
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { Session, exec } from '../core.mjs'
import { OPS } from '../ops.mjs'
import { build } from '../build.mjs'
import { Runs, waitingFor } from '../link.mjs'

const G = 'agent_demo', ctx = { session: new Session('test-bare') }, sh = (cmd, env) => exec(cmd[0], cmd.slice(1), { env, timeout: 300000 })
before(() => build(ctx, G, false)); after(() => OPS.stop.run(ctx, {}))

test('a game runs, plays and tells its state without drawing', async () => {
  const said = await OPS.run.run(ctx, { game: G, draw: false }); assert.match(said.text, /headless, paused at tick 0, drawing nothing/); assert.doesNotMatch(said.text, /bones look/)
  const r = Runs.need(ctx.session, G), at = async () => (await OPS.state.run(ctx, {})).text.split('\n').find(l => /^player/.test(l)), from = await at(); assert.doesNotMatch(waitingFor(r), /shaders/)
  const done = await OPS.play.run(ctx, { input: 'hold W 1s' }); assert.ok(done.ok); assert.equal(done.images, undefined); assert.match(done.text, /^tick 6\d /); assert.notEqual(await at(), from)
  await assert.rejects(async () => OPS.look.run(ctx, {}), e => e.refusal && /without drawing, so there is no picture/.test(e.message))
})
test('a window and a browser always draw', async () => { for (const how of ['window', 'web']) await assert.rejects(OPS.run.run(ctx, { game: G, draw: false, [how]: true }), /always draw/) })
for (const script of ['play', 'dev']) test(`${script}.sh fails with a plain sentence when there is no screen`, async () => {
  const r = await sh([`tools/${script}.sh`, G], { BONES_HEADLESS: '0', SDL_VIDEO_DRIVER: 'nothing' }), said = r.out + r.err; assert.notEqual(r.code, 0); assert.match(said, /needs a screen to open its window on/); assert.match(said, new RegExp(`${G} needs a screen and a graphics card\\. To test its rules without them: tools/bones playtest ${G} --draw=false`)); assert.doesNotMatch(said, /has started/)
})
for (const demo of ['terrain_demo', 'town_demo']) test(`${demo} tells no times when nothing was drawn`, async () => {
  const exe = await build(ctx, demo, false), look = env => sh([exe], { BONES_HEADLESS: '1', BONES_FRAMES: '3', ...env }), none = await look({ BONES_GPU: 'none' }), blind = await look({ BONES_DRAW: '0' })
  assert.equal(none.code, 69, none.out + none.err); assert.doesNotMatch(none.out + none.err, /cpu |gpu least|triangles in all/); assert.equal(blind.code, 0, blind.out + blind.err); assert.doesNotMatch(blind.out + blind.err, /gpu least/)
})
