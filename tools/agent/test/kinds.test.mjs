// node --test --test-force-exit tools/agent/test/kinds.test.mjs (one alone: --test-name-pattern=race): every game that `bones new` makes passes the playtest as it is, and so does every empty one (--test-name-pattern=empty). No graphics card.
import { test, describe, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT, Session, sleep } from '../core.mjs'
import { build, create, kinds, test as play } from '../build.mjs'
import { OPS } from '../ops.mjs'
import { Runs } from '../link.mjs'
import { playtest } from '../playtest.mjs'

// A world needs a server: world.test.mjs. The game without a kind is games/starter with a link added, so it is not here: games/starter has none.
const games = [...Object.keys(kinds()).filter(k => k !== 'world').map(k => `start_${k}`)]
/// What the tester drives, sails and flies itself, without the game's autopilot.
const steered = ['start_race', 'start_boat', 'start_flight']
describe('kinds', { concurrency: 4 }, () => { for (const g of games) test(`${g} passes untouched`, async () => {
  const ctx = { session: new Session(`test-kinds-${g}`) }, exe = await build(ctx, g, false), r = await playtest(ctx, g, { exe, draw: false }); console.log(r.text.split('\n').slice(0, 2).join('\n')); assert.ok(r.ok, r.text); assert.deepEqual(r.missed, [])
  if (steered.includes(g)) assert.doesNotMatch(r.text, /CALM=1/)
}) })

/// `--empty`: made here, for no folder of games/ has them. All goals are reached, their own tests pass, and the shared world lets a crowd in.
describe('empty', { concurrency: 4 }, () => {
  const all = Object.keys(kinds()), name = k => 'test_empty_' + k, away = () => all.forEach(k => rmSync(join(ROOT, 'games', name(k)), { recursive: true, force: true }))
  before(() => { away(); for (const k of all) create(name(k), k, [], [], true) }); after(away)
  for (const k of all) test(`an empty ${k} can be won`, async () => {
    const g = name(k), ctx = { session: new Session(`test-${g}`) }, exe = await build(ctx, g, false), r = await playtest(ctx, g, { exe, draw: false }); console.log(r.text.split('\n').slice(0, 2).join('\n')); assert.ok(r.ok, r.text); assert.deepEqual(r.missed, [])
    assert.match(await play(ctx, 'games/' + g), /\d tests? pass/)
    if (k !== 'world') return
    try {
      await OPS.run.run(ctx, { game: g, crowd: 12 }); const log = Runs.parts(ctx.session, g, 'crowd')[0].log
      for (const t0 = Date.now(); !readFileSync(log, 'utf8').includes('12 of 12 are in'); await sleep(100)) assert.ok(Date.now() - t0 < 30000, readFileSync(log, 'utf8'))
    } finally { await OPS.stop.run(ctx, {}) }
  })
})
