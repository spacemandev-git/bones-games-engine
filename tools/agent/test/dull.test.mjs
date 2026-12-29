// node --test tools/agent/test/dull.test.mjs: what `playtest` says of a dull game, from runs written down here. No game is started.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT } from '../core.mjs'
import { IDLE, QUIET, alone, byMoves, defeats, dullText, gap, kept, mute, told } from '../dull.mjs'
import { rules } from '../parts.mjs'

const at = (t, cues = {}, more = {}) => ({ t, s: { player: [0, 0, 0, 0], markers: {}, notes: {}, ...more, cues: Object.fromEntries(Object.entries(cues).map(([k, n]) => [k, [n, t, 1]])) } })
const over = (t, text, cues) => at(t, cues, { notes: { 'last round': text } })
const good = { idle: { over: 1800, first: 60, watched: 1800 }, won: 3600, quiet: [0, 300], keys: [], sounds: 6, has: { best: true, luck: true } }

test('who stands still: a clock alone, a pursuer, nothing at all', () => {
  assert.deepEqual(alone([at(30), at(60), over(5430, '1: The time is up, 0 stars')]), { over: 5400, lost: true, first: 5400, clock: true })
  assert.deepEqual(alone([at(30), at(630, { heavy: 1 }), over(1830, '1: Caught, lost', { heavy: 3 })]), { over: 1800, lost: true, first: 600, clock: false })
  const nothing = alone([at(30), at(9000)]); assert.equal(nothing.over, undefined); assert.equal(nothing.first, undefined)
  // The player's own steps are nothing that happens to him, a thing that moves in sight is.
  assert.equal(alone([at(0), at(60, { step: 4 })]).first, undefined); assert.equal(alone([at(0), at(60, {}, { markers: { wolf: [1, 0, 0] } })]).first, 60)
})
test('the longest silence of a run, and the rounds lost on its way', () => {
  assert.deepEqual(gap([at(0), at(60, { coin: 1 }), at(120, { coin: 1 }), at(3000, { coin: 2 }), at(3060, { coin: 2 })]), [60, 3000]); assert.deepEqual(gap([at(0), at(900)]), [0, 900])
  assert.equal(defeats([at(0), over(60, '1: Caught, lost'), over(120, '1: Caught, lost'), over(180, '2: All home, won'), over(240, '3: The time is up, 0 stars')]), 2)
})
test('a press without an answer is named, a walk, a wheel and a restart are not', () => {
  const s = (t, cues) => at(t, cues).s, idle = [s(0), s(6)], c = (name, cues, more) => ({ name, key: 44, alive: true, seen: [s(0), s(6, cues)], ...more }), walk = c('forward', {}), list = [walk, c('jump', {}), c('strike', { punch: 1 }), c('again', {}), c('wheel', {}, { turn: 0.02 }), c('dead', {}, { alive: false })]
  assert.deepEqual(mute(list, [walk], idle, walk).map(c => c.name), ['jump'])
  assert.deepEqual(mute([c('dash', {}, { both: [s(0), s(6, { whoosh: 1 })] })], [walk], idle, walk), [])
})
test('each line says what was seen and what to call, and a good game gets none', () => {
  assert.deepEqual(told(good), []); assert.equal(dullText([]), '')
  const says = (more, re) => { const l = told({ ...good, ...more }); assert.equal(l.length, 1, l.join('\n')); assert.match(l[0], re) }
  says({ idle: { watched: IDLE } }, /^nobody can lose/); says({ idle: { over: 5400, first: 5400, watched: 5400, clock: true } }, /^only the clock/); says({ won: 600 }, /^won at the first try in 10/)
  says({ quiet: [0, QUIET + 1] }, /nothing was heard/); says({ keys: [{ name: 'jump', key: 44 }] }, /^no answer to "jump" \(Space\)/); says({ sounds: 1 }, /^1 sound in/); says({ has: { best: false, luck: true } }, /logic\.save/); says({ has: { best: true, luck: false } }, /Rng/)
  assert.deepEqual(told({ ...good, won: 600, defeats: 1 }), []); assert.match(dullText(['x']), /bones guide play/)
})
test('the sources tell of a kept number and of chance', () => { assert.deepEqual(kept('let _ = logic.save("best", b, 1)'), { best: true, luck: false }); assert.deepEqual(kept('logic.Rng.new(k.seed, "loot")'), { best: false, luck: true }) })
test('the rules of play are short enough to end every page, and name calls that exist', () => {
  assert.ok(rules().length < 2200, `${rules().length} letters`); assert.equal(rules().match(/^\d\. /gm).length, 7); assert.ok(readFileSync(join(ROOT, 'skills/bones/references/play.md'), 'utf8').length < 5500)
})
test('a game of moves waits for the player and is told its solution: no pursuer, no haste and no chance are asked of it', () => {
  assert.ok(byMoves({ notes: { 'level 1 by': 'press right' } })); assert.ok(!byMoves({ player: [0, 0, 0, 0], notes: { 'lever by': 'hold use 3s' } })); assert.ok(!byMoves({ notes: {} }))
  const still = { ...good, idle: { watched: IDLE }, won: 600, has: { best: true, luck: false } }; assert.equal(told(still).length, 3); assert.deepEqual(told({ ...still, moves: true }), [])
})
