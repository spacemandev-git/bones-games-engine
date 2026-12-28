#!/usr/bin/env node
// planted.mjs OUT FILE.glb …: how far the counts can be trusted. Each model against itself, against a coarser one (a quarter of the triangles),
// one with its maps at an eighth, one with wrong proportions, one a tenth broader, itself with one arm turned at its joint by 8, 15 and 30 degrees, in two other poses (a moment of its move, a moment of its idle), and without its weapon.
// OUT/shots/NAME@CASE holds the pictures, OUT/pairs/NAME-CASE the comparisons as pair.mjs writes them, OUT/planted.txt the table.
import fs from 'node:fs'
import path from 'node:path'
import { shoot, variant } from './lib/shots.mjs'
import { side, compare } from './lib/pair.mjs'

const [out, ...files] = process.argv.slice(2)
if (!out || !files.length) { console.log('planted.mjs OUT FILE.glb …'); process.exit(1) }
const CASES = ['self', 'coarse', 'soft', 'tall', 'broad', 'turn=8', 'turn=15', 'turn=30', 'move', 'idle', 'drop'], f = x => x.toFixed(3), lines = ['model                            case    overlap: middle least | apart, 1/100 of height: middle most | fine  middle large (case / original) | clay fine | triangles']
for (const file of files) {
  const name = path.basename(file).replace(/\.[^.]+$/, ''), dir = v => `${out}/shots/${name}@${v}`
  const base = shoot(file, dir('self'))
  for (const c of CASES) {
    if (c === 'drop') { // without its weapon: the mesh whose name says so, or, where no name does, nothing
      const gun = base.mesh_names.map(m => m[0]).find(n => /weapon|gun|rifle|pistol|waffe|flame|staff|lance/i.test(n))
      if (!gun) continue
      shoot(file, dir(c), { fault: `drop=${gun}`, move: false })
    } else if (c !== 'self') { if ((c === 'move' || c === 'idle') && !base.clips.length) continue; shoot(file, dir(c), { ...variant(c), move: false }) }
    const r = compare(`${out}/pairs/${name}-${c}`, [side('original', dir('self')), side(c, dir(c))]).report, d = k => r.b.detail.full[k] / (r.a.detail.full[k] || 1)
    lines.push(`${name.slice(0, 32).padEnd(32)} ${c.padEnd(7)} ${f(r.outline.middle)} ${f(r.outline.least)} | ${(r.outline.apart.middle * 100).toFixed(2)} ${(r.outline.apart.most * 100).toFixed(2)} | ${d('fine').toFixed(2)}  ${d('middle').toFixed(2)}  ${d('large').toFixed(2)} | ${(r.b.detail.clay.fine / (r.a.detail.clay.fine || 1)).toFixed(2)} | ${r.b.triangles}`)
    console.log(lines.at(-1))
  }
}
fs.writeFileSync(`${out}/planted.txt`, lines.join('\n') + '\n')
