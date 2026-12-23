// node --test --test-force-exit tools/agent/test/kinds.test.mjs (one alone: --test-name-pattern=race): every game that `bones new` makes passes the playtest as it is. No graphics card.
import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import { Session } from '../core.mjs'
import { build, kinds } from '../build.mjs'
import { playtest } from '../playtest.mjs'

// A world needs a server: world.test.mjs. The game without a kind is games/starter with a link added, so it is not here: games/starter has none.
const games = [...Object.keys(kinds()).filter(k => k !== 'world').map(k => `start_${k}`)]
/// What the tester drives, sails and flies itself, without the game's autopilot.
const steered = ['start_race', 'start_boat', 'start_flight']
describe('kinds', { concurrency: 2 }, () => { for (const g of games) test(`${g} passes untouched`, async () => {
  const ctx = { session: new Session(`test-kinds-${g}`) }, exe = await build(ctx, g, false), r = await playtest(ctx, g, { exe, draw: false }); console.log(r.text.split('\n').slice(0, 2).join('\n')); assert.ok(r.ok, r.text); assert.deepEqual(r.missed, [])
  if (steered.includes(g)) assert.doesNotMatch(r.text, /CALM=1/)
}) })
