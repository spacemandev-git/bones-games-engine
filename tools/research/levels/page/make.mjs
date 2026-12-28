#!/usr/bin/env node
// page/make.mjs: the pairs the page for people draws from, into build/page/pairs.json. Levels 60.. of each maker in the order of the seeds, never picked.
import fs from 'node:fs'
import { lines, fromBones } from '../lib/plain.mjs'
import * as walk from '../lib/walk.mjs'
import * as jump from '../lib/jump.mjs'
const D = new URL('../data/', import.meta.url).pathname, B = n => lines(`${D}${n}.jsonl`).map(fromBones), R = n => lines(`${D}rivals/${n}.jsonl`)
const M = { crypt: B('crypt'), rogue: B('rogue'), cave: B('cave'), ridge: B('ridge'), platform: B('platform'), 'agent-floor': R('agent-floor'), 'rot-digger': R('rot-digger'), 'rot-cellular': R('rot-cellular'), nethack: R('nethack').filter(l => walk.solve(l).won), 'agent-stage': R('agent-stage'), supertux: R('supertux').filter(l => jump.solve(l).won) }
const slim = l => ({ view: l.view, w: l.w, h: l.h, rows: l.rows, start: l.start, goal: l.goal, things: l.things.filter(t => t[0] !== 'light'), hero: l.hero }), pairs = []
for (const [a, b, n] of [['crypt', 'agent-floor', 10], ['rogue', 'agent-floor', 6], ['crypt', 'rot-digger', 8], ['cave', 'rot-cellular', 8], ['crypt', 'nethack', 6], ['crypt', 'rogue', 4], ['platform', 'agent-stage', 12], ['ridge', 'agent-stage', 8], ['platform', 'supertux', 3]])
  for (let i = 0; i < n; i++) { const x = M[a][60 + i + (a === 'crypt' ? pairs.length : 0)], y = M[b][(60 + i + pairs.length) % M[b].length]; pairs.push({ a: { who: `bones:${a}`, id: x.id, level: slim(x) }, b: { who: y.maker, id: y.id, level: slim(y) } }) }
fs.mkdirSync(new URL('../build/page/', import.meta.url).pathname, { recursive: true }); fs.writeFileSync(new URL('../build/page/pairs.json', import.meta.url).pathname, JSON.stringify(pairs))
console.log(pairs.length, 'pairs')
