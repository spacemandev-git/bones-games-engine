#!/usr/bin/env node
// sheet2.mjs OUT [fault NAME=SET/RECIPE:INDEX …]: the contact sheets of the second judging: the first six seeds of seeds-2.txt, the maker of round one above the mended one, then the rivals; and single levels with the way that wins.
import fs from 'node:fs'
import { lines, fromBones } from './lib/plain.mjs'
import { whole, wayOf, sheet } from './lib/draw.mjs'
import { Pic } from './lib/png.mjs'
const out = process.argv[2], D = new URL('./data/', import.meta.url).pathname, B = (d, n) => lines(`${D}${d}/${n}.jsonl`).map(fromBones), R = n => lines(`${D}rivals/${n}.jsonl`); fs.mkdirSync(out, { recursive: true })
const rows = (makers, c, name, wide) => { const pics = [], labels = []; for (const [label, ls] of makers) ls.slice(0, 6).forEach((l, i) => { pics.push(whole(l, { c, wide })); labels.push(i === 0 ? label : '') }); fs.writeFileSync(`${out}/${name}.png`, sheet(pics, labels, 6).png()) }
rows([['CRYPT BEFORE', B('old', 'crypt')], ['CRYPT MENDED', B('new', 'crypt')], ['ROGUE STARTER BEFORE', B('old', 'rogue')], ['ROGUE STARTER MENDED', B('new', 'rogue')], ['A SECOND AGENT ALONE', R('agent2-floor')], ['ROT.JS DIGGER', R('rot-digger')]], 3, 'sheet-floors')
rows([['CAVE BEFORE', B('old', 'cave')], ['CAVE MENDED', B('new', 'cave')], ['ROT.JS CELLULAR', R('rot-cellular')], ['ISLE BEFORE', B('old', 'isle')], ['ISLE MENDED', B('new', 'isle')], ['FARM BEFORE', B('old', 'farm')], ['FARM MENDED', B('new', 'farm')]], 3, 'sheet-land')
{ const parts = [['RIDGE BEFORE', B('old', 'ridge')], ['RIDGE MENDED', B('new', 'ridge')], ['PLATFORM STARTER BEFORE', B('old', 'platform')], ['PLATFORM STARTER MENDED', B('new', 'platform')], ['A SECOND AGENT ALONE', R('agent2-stage')]].map(([label, ls]) => sheet(ls.slice(0, 3).map(l => whole(l, { c: 4 })), [label, '', ''], 3))
  const p = new Pic(Math.max(...parts.map(q => q.w)), parts.reduce((h, q) => h + q.h, 0), 0xffffff); let y = 0; for (const q of parts) { p.paste(q, 0, y); y += q.h } fs.writeFileSync(`${out}/sheet-stages.png`, p.png()) }
for (const a of process.argv.slice(3)) { const [name, at] = a.split('='), [set, rest] = at.split('/'), [recipe, i] = rest.split(':'), l = (set === 'rivals' ? R(recipe) : B(set, recipe))[+i]; fs.writeFileSync(`${out}/${name}.png`, whole(l, { c: l.view === 'top' ? 6 : 5, way: wayOf(l) }).png()) }
console.log(fs.readdirSync(out).map(f => `${f} ${(fs.statSync(`${out}/${f}`).size / 1024) | 0} kB`).join('\n'))
