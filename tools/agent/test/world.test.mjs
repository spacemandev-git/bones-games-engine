// node --test --test-force-exit tools/agent/test/world.test.mjs: a shared world, made with `bones new`, gets a server and a crowd from `bones run`. No graphics card.
import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, rmSync } from 'node:fs'
import { Session, alive, sleep } from '../core.mjs'
import { OPS } from '../ops.mjs'
import { Runs } from '../link.mjs'
import { isWorld } from '../world.mjs'

const G = 'start_world', ctx = { session: new Session('test-world') }, log = r => readFileSync(r.log, 'utf8')
rmSync(ctx.session.path('world', '.'), { recursive: true, force: true }) // what an earlier run left, perhaps of an older version, is no world of this one
/// Waits for what a log says. A program that has ended says no more, so a fault shows at once; two minutes are for the busiest machine.
const until = async (runs, f) => { for (const t0 = Date.now(); !f(); await sleep(50)) assert.ok(Date.now() - t0 < 120000 && runs.every(r => alive(r.pid)) || f(), runs.map(log).join('')) }
after(() => OPS.stop.run(ctx, {}))

test('only a game that serves its world is one', () => { assert.ok(isWorld(G)); for (const g of ['start_coop', 'starter', 'agent_demo', 'realm_demo']) assert.ok(!isWorld(g), g) })
test('a crowd needs a world', async () => { await assert.rejects(OPS.run.run(ctx, { game: 'agent_demo', crowd: 5 }), /no server of its own/) })
test('run starts one server, sends a crowd of several programs, and stop saves the world', async () => {
  const said = await OPS.run.run(ctx, { game: G, crowd: 70 }); assert.match(said.text, /the server has started: REALM_URL=udp:\/\/127\.0\.0\.1:\d+ REALM_KEY=\w{40,}/)
  const again = await OPS.run.run(ctx, { game: G, crowd: 1 }); assert.match(again.text, /the server is running/)
  const all = Runs.list(ctx.session), server = Runs.parts(ctx.session, G, 'server'), crowd = Runs.parts(ctx.session, G, 'crowd'); assert.equal(server.length, 1); assert.equal(crowd.length, 3); assert.equal(Runs.find(ctx.session, G), undefined, 'neither is a game to play')
  await until(crowd, () => crowd.every(r => /\b(50 of 50|20 of 20|1 of 1)\b/.test(log(r))))
  await OPS.stop.run(ctx, { game: G }); assert.ok(!all.some(r => alive(r.pid))); assert.match(log(server[0]), /saved, goodbye/)
})
test('a player with another key is told so, in the log too', async () => {
  const first = await OPS.run.run(ctx, { game: G, crowd: 1 }), url = /REALM_URL=(\S+)/.exec(first.text)[1]
  await OPS.run.run(ctx, { game: G, draw: false, env: { REALM_URL: url, REALM_KEY: '6KTNNKQM74X5DLAY63PN83V725PQCBCD8W9BVD8JSJWAW9VHK8WG' } }); const me = Runs.find(ctx.session, G); assert.ok(me)
  await until([me], () => /world: The server there is not the one this game knows/.test(log(me)))
  await OPS.stop.run(ctx, {})
})
