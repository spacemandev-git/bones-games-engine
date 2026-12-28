#!/usr/bin/env node
// sheet.mjs OUT: the contact sheets of the report: the first six seeds of every maker, small, all in the same plain drawing; and one picture for each fault of the list.
import fs from 'node:fs'
import { lines, fromBones } from './lib/plain.mjs'
import { whole, wayOf, sheet } from './lib/draw.mjs'
import { Pic } from './lib/png.mjs'
const out = process.argv[2], D = new URL('./data/', import.meta.url).pathname, B = n => lines(`${D}${n}.jsonl`).map(fromBones), R = n => lines(`${D}rivals/${n}.jsonl`); fs.mkdirSync(out, { recursive: true })
const rows = (makers, c, name, wide) => { const pics = [], labels = []; for (const [label, ls] of makers) ls.slice(0, 6).forEach((l, i) => { pics.push(whole(l, { c, wide })); labels.push(i === 0 ? label : '') }); fs.writeFileSync(`${out}/${name}.png`, sheet(pics, labels, 6).png()) }
const nh = R('nethack')
rows([['BONES CRYPT', B('crypt')], ['BONES ROGUE STARTER', B('rogue')], ['AGENT IN HALF AN HOUR', R('agent-floor')], ['ROT.JS DIGGER', R('rot-digger')], ['ROT.JS UNIFORM', R('rot-uniform')], ['ROT.JS ROGUE', R('rot-rogue')], ['NETHACK BY HAND', [nh[0], nh[3], nh[6], nh[9], nh[12], nh[15]]]], 3, 'sheet-floors')
rows([['BONES CAVE', B('cave')], ['ROT.JS CELLULAR', R('rot-cellular')], ['BONES ISLE', B('isle')], ['BONES FARM', B('farm')]], 3, 'sheet-land')
{ const parts = [['BONES RIDGE', B('ridge')], ['BONES PLATFORM STARTER', B('platform')], ['AGENT IN HALF AN HOUR', R('agent-stage')], ['SUPERTUX BY HAND', R('supertux')]].map(([label, ls]) => sheet(ls.slice(0, 3).map(l => whole(l, { c: 4 })), [label, '', ''], 3))
  const p = new Pic(Math.max(...parts.map(q => q.w)), parts.reduce((h, q) => h + q.h, 0), 0xffffff); let y = 0; for (const q of parts) { p.paste(q, 0, y); y += q.h } fs.writeFileSync(`${out}/sheet-stages.png`, p.png()) }
const one = (name, l, c) => fs.writeFileSync(`${out}/${name}.png`, whole(l, { c, way: wayOf(l) }).png())
one('fault-cave-loop', B('cave')[7], 7); one('fault-isle-corner', B('isle')[7], 6); one('fault-crypt-empty', B('crypt')[0], 7); one('fault-farm', B('farm')[7], 5); one('fault-ridge-same', B('ridge')[0], 5); one('fault-platform-flat', B('platform')[0], 5)
console.log(fs.readdirSync(out).map(f => `${f} ${(fs.statSync(`${out}/${f}`).size / 1024) | 0} kB`).join('\n'))
