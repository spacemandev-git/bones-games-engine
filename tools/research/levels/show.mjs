#!/usr/bin/env node
// show.mjs FILE.jsonl [N...] out=DIR [kind=map|story|both] [bones]: pictures of levels in the plain form (or, with `bones`, of lines of levels_dump).
import fs from 'node:fs'
import { lines, fromBones } from './lib/plain.mjs'
import { whole, storyboard, wayOf } from './lib/draw.mjs'
const a = process.argv.slice(2), opt = Object.fromEntries(a.filter(x => x.includes('=')).map(x => x.split('='))), words = a.filter(x => !x.includes('='))
let L = lines(words[0]); if (words.includes('bones')) L = L.map(fromBones)
const pick = words.slice(1).filter(x => /^\d+$/.test(x)).map(Number), out = opt.out ?? 'build/show'; fs.mkdirSync(out, { recursive: true })
for (const i of pick.length ? pick : [0]) { const l = L[i], name = `${out}/${l.id}`
  if (opt.kind !== 'story') fs.writeFileSync(`${name}.png`, whole(l, { way: opt.way ? wayOf(l) : null }).png())
  if (opt.kind !== 'map') fs.writeFileSync(`${name}-story.png`, storyboard(l).png())
  console.log(name) }
