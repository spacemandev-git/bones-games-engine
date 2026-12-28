#!/usr/bin/env node
// page/make2.mjs: the pairs for the page after the second judging, into build/page/pairs.json: the mended maker against the old one, against two agents that worked alone, and against the free generators.
// Levels 80.. of each maker in the order of seeds-2.txt, never picked. Needs data/new, data/old and data/rivals as run2.sh makes them.
import fs from 'node:fs'
import { lines, fromBones } from '../lib/plain.mjs'
const D = new URL('../data/', import.meta.url).pathname, B = (d, n) => lines(`${D}${d}/${n}.jsonl`).map(fromBones).map(l => ({ ...l, maker: `bones ${d}: ${n}` })), R = n => lines(`${D}rivals/${n}.jsonl`), M = {}
for (const n of ['crypt', 'rogue', 'cave', 'isle', 'ridge', 'platform']) { M[`new-${n}`] = B('new', n); M[`old-${n}`] = B('old', n) }
for (const n of ['agent-floor', 'agent-stage', 'agent2-floor', 'agent2-stage', 'rot-digger', 'rot-cellular']) M[n] = R(n)
const slim = l => ({ view: l.view, w: l.w, h: l.h, rows: l.rows, start: l.start, goal: l.goal, things: l.things.filter(t => t[0] !== 'light'), hero: l.hero }), pairs = []
let at = 80
for (const [a, b, n] of [['new-crypt', 'old-crypt', 8], ['new-crypt', 'agent2-floor', 8], ['new-crypt', 'agent-floor', 6], ['new-crypt', 'rot-digger', 6], ['new-rogue', 'old-rogue', 4], ['new-rogue', 'agent2-floor', 4], ['new-cave', 'old-cave', 6], ['new-cave', 'rot-cellular', 4], ['new-isle', 'old-isle', 4],
  ['new-platform', 'old-platform', 8], ['new-platform', 'agent2-stage', 8], ['new-platform', 'agent-stage', 4], ['new-ridge', 'old-ridge', 8], ['new-ridge', 'agent2-stage', 8], ['new-ridge', 'agent-stage', 4]]) {
  for (let i = 0; i < n; i++) { const x = M[a][at + i], y = M[b][at + i]; pairs.push({ a: { who: x.maker, id: x.id, level: slim(x) }, b: { who: y.maker, id: y.id, level: slim(y) } }) } at += n }
fs.mkdirSync(new URL('../build/page/', import.meta.url).pathname, { recursive: true }); fs.writeFileSync(new URL('../build/page/pairs.json', import.meta.url).pathname, JSON.stringify(pairs))
console.log(pairs.length, 'pairs')
