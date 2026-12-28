#!/usr/bin/env node
// beside.mjs OUT.png LEFT_DIR RIGHT_DIR [LEFT_DIR RIGHT_DIR …]: pairs of models that `study.mjs` has drawn, side by side in the same light:
// whole and near with their maps, then as clay, and under each how strong its detail is in the three sizes, with maps and as clay.
import fs from 'node:fs'
import { Img } from './lib/png.mjs'
import { pic } from './lib/shots.mjs'
import { numbers } from './lib/numbers.mjs'

const [out, ...dirs] = process.argv.slice(2)
if (!out || dirs.length < 2 || dirs.length % 2) { console.log('beside.mjs OUT.png LEFT_DIR RIGHT_DIR …'); process.exit(1) }
const s = 300, rows = dirs.length / 2, sheet = new Img(s * 6 + 20, rows * (s + 26), [70, 72, 80, 255])
dirs.forEach((dir, i) => {
  const x = (i % 2) * (s * 3 + 20), y = Math.floor(i / 2) * (s + 26)
  ;['full', 'near-full', 'clay'].forEach((m, k) => sheet.paste(pic(dir, m).scaled(s, s), x + k * s, y))
  const n = numbers(dir, JSON.parse(fs.readFileSync(`${dir}/facts.json`, 'utf8'))), d = n.detail, f = v => v.toFixed(3).slice(1)
  sheet.text(x + 6, y + s + 6, `${n.facts.triangles} tri  maps ${n.facts.maps.length}  fine ${f(d.full.fine)} mid ${f(d.full.middle)} large ${f(d.full.large)}  clay ${f(d.clay.fine)} ${f(d.clay.middle)}  busy ${(d.full.busy * 100).toFixed(0)}% rest ${(d.full.rest * 100).toFixed(0)}%`, [255, 255, 255, 255], 2)
})
sheet.write(out)
