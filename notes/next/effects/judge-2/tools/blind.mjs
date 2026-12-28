#!/usr/bin/env node
// node blind.mjs OLD_DIR NEW_DIR OUT: copies every sheet of both states to OUT/CODE.png under a random code,
// and writes OUT/../blind-key.tsv (code, state, effect), which the judge opens only after the marks are written.
import { readdirSync, copyFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { randomInt } from 'node:crypto'
const [a, b, out] = process.argv.slice(2); mkdirSync(out, { recursive: true })
const all = []
for (const [state, d] of [['old', a], ['new', b]]) for (const f of readdirSync(d).filter(f => f.endsWith('.png')).sort()) all.push({ state, name: f.slice(0, -4), from: join(d, f) })
for (let i = all.length - 1; i > 0; i--) { const j = randomInt(i + 1);[all[i], all[j]] = [all[j], all[i]] }
const key = all.map((e, i) => { const code = String(i + 1).padStart(3, '0'); copyFileSync(e.from, join(out, code + '.png')); return `${code}\t${e.state}\t${e.name}` })
writeFileSync(out + '-key.tsv', key.join('\n') + '\n')
console.log(all.length + ' sheets blinded')
