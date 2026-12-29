// A rule heard where nobody described one costs more than one that is missed: sentences about games and about the world in which no rule stands.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { find } from '../mechanics.mjs'

test('no rule is heard in sentences that describe none, however near their words are to a fight', () => {
  const all = readFileSync(new URL('mechanics-fight-ordinary.txt', import.meta.url), 'utf8').split(/\r?\n/).filter(Boolean)
  assert.ok(all.length >= 200)
  assert.deepEqual(all.flatMap(s => find(s).hits.map(h => `${h.name} (${h.words.map(w => w.w).join(' ')}): ${s}`)), [])
})
