#!/usr/bin/env node
// pair.mjs OUT A.glb B.glb [seed=1] [a=NAME] [b=NAME]: two models in the same views and the same two lights.
// A file may carry words: FILE.glb@coarse, @soft, @tall, @broad, @turn=15 plant a fault; @move, @idle, @clip=NAME pose it; @unturned is for a file
// that faces -Z. Several go one behind the other: FILE.glb@clip=hold@unturned. A folder that was drawn before is taken as it is.
//   OUT/beside.png       side by side with names, for whoever may know which is which
//   OUT/blind/*.png      the same without names, as 1 and 2 in an order drawn from the seed: near (conversation distance) and far (play distance)
//   OUT.key/key.txt      which is which; a folder beside OUT, so that OUT/blind can be handed on alone
//   OUT/report.json, report.txt   outline overlap from eight sides, detail by size, painted light, triangles, maps, bytes, clips
import fs from 'node:fs'
import path from 'node:path'
import { shoot, variant } from './lib/shots.mjs'
import { side, compare } from './lib/pair.mjs'

const args = process.argv.slice(2), opt = Object.fromEntries(args.filter(a => /^[a-z]+=/.test(a)).map(a => a.split(/=(.*)/s).slice(0, 2)))
const [out, ...two] = args.filter(a => !/^[a-z]+=/.test(a))
if (!out || two.length !== 2) { console.log('pair.mjs OUT A.glb B.glb [seed=1] [a=NAME] [b=NAME]'); process.exit(1) }
const sides = two.map((spec, i) => {
  const [file, ...words] = spec.split('@'), fault = words.join('@'), name = opt['ab'[i]] || path.basename(file).replace(/\.[^.]+$/, '') + (fault ? `@${fault}` : '')
  if (fs.statSync(file).isDirectory()) return side(name, file)
  const dir = `${out}/${'ab'[i]}`
  shoot(file, dir, variant(fault))
  return side(name, dir, spec)
})
console.log(compare(out, sides, opt.seed || '1').text)
