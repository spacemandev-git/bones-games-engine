// Ordinary sentences: words of the rules that mean something else, one a line in mechanics-ordinary.txt. None of them describes a rule, so none may be heard.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { find } from '../mechanics.mjs'

test('no rule is heard in ordinary sentences', () => {
  const lines = readFileSync(new URL('mechanics-ordinary.txt', import.meta.url), 'utf8').split(/\r?\n/).filter(Boolean)
  assert.ok(lines.length >= 100); assert.deepEqual(lines.flatMap(s => find(s).hits.map(h => `${h.name} (${h.words.map(w => w.w).join(' ')}): ${s}`)), [])
})
