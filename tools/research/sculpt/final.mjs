#!/usr/bin/env node
// final.mjs TABLE OUT [goes=2]: everything a final reading needs but the judges, in one go.
// TABLE has a line for each model, and lines for the company it is read in:
//   own NAME FILE.glb[@WORD…]                         a design of our own: the single question, in the fixed kit
//   pair NAME FILE.glb[@WORD…] ORIGINAL.glb[@WORD…]   a rebuild: beside its original, and alone in the fixed kit
//   anchor DIR                                        a model that was drawn before and stands in the fixed kit every time
//   control DIR DIR                                   a planted pair (a model beside itself, or beside a blurred one) for every pair kit
// It draws what is not drawn yet (OUT/shots/NAME, OUT/originals/NAME), runs the makers' check, and writes for each go three kits of single
// models (OUT/kits/alone-GO-N) and three of pairs (OUT/kits/pairs-GO-N), their keys into OUT/keys, and OUT/JUDGES.txt: one line a judge.
// The company is the same in every kit of single models: the answers move with it (see README), so it is fixed.
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { shoot, variant } from './lib/shots.mjs'

const here = path.dirname(fileURLToPath(import.meta.url)), args = process.argv.slice(2), [table, out] = args.filter(a => !a.includes('='))
const goes = +(args.find(a => a.startsWith('goes=')) || 'goes=2').slice(5)
if (!table || !out) { console.log('final.mjs TABLE OUT [goes=2]'); process.exit(1) }
const lines = fs.readFileSync(table, 'utf8').split('\n').map(l => l.trim().split(/\s+/)).filter(w => ['own', 'pair', 'anchor', 'control'].includes(w[0]))
const draw = (spec, dir) => { if (fs.existsSync(`${dir}/facts.json`)) return; const [file, ...words] = spec.split('@'); shoot(file, dir, variant(words.join('@'))) }
const alone = [], pairs = []
for (const w of lines) {
  if (w[0] === 'anchor') { alone.push(`alone ${w[1]}`); continue }
  if (w[0] === 'control') { pairs.push(`pair ${w[1]} ${w[2]}`); continue }
  const dir = `${out}/shots/${w[1]}`
  draw(w[2], dir); alone.push(`alone ${dir}`)
  // The makers' check sees the model as it lies in its file, so words that turn it are left out.
  const spec = w[2].split('@').filter(x => x !== 'unturned').join('@')
  try { fs.writeFileSync(`${out}/own-${w[1]}.txt`, execFileSync('node', [`${here}/own.mjs`, spec], { encoding: 'utf8', maxBuffer: 1 << 26 })) } catch (e) { fs.writeFileSync(`${out}/own-${w[1]}.txt`, String(e.message)) }
  if (w[0] === 'pair') { const o = `${out}/originals/${w[1]}`; draw(w[3], o); pairs.push(`pair ${o} ${dir}`) }
}
fs.mkdirSync(`${out}/keys`, { recursive: true }); fs.mkdirSync(`${out}/answers`, { recursive: true })
fs.writeFileSync(`${out}/keys/alone.txt`, alone.join('\n') + '\n'); fs.writeFileSync(`${out}/keys/pairs.txt`, pairs.join('\n') + '\n')
const judges = []
for (let g = 1; g <= goes; g++) for (let n = 1; n <= 3; n++) for (const kind of ['alone', 'pairs']) {
  if (kind === 'pairs' && !pairs.some(p => p.includes('/originals/'))) continue
  const kit = `${out}/kits/${kind}-${g}-${n}`
  // A second run lays the kits out anew: what the first one left goes.
  fs.rmSync(kit, { recursive: true, force: true }); fs.rmSync(`${out}/keys/${kind}-${g}-${n}.key`, { recursive: true, force: true })
  execFileSync('node', [`${here}/kit.mjs`, kit, `${out}/keys/${kind}.txt`, `seed=final-${kind}-${g}-${n}`])
  fs.renameSync(`${kit}.key`, `${out}/keys/${kind}-${g}-${n}.key`)
  judges.push(`${kind}-${g}-${n}\t${kit}\t${fs.readdirSync(kit).filter(f => f.endsWith('.png')).length} pictures\t${out}/answers/${kind}-${g}-${n}.jsonl`)
}
fs.writeFileSync(`${out}/JUDGES.txt`, judges.join('\n') + '\n')
console.log(`${alone.length} single models, ${pairs.length} pairs, ${judges.length} judges to send (three at a time): ${out}/JUDGES.txt\nLook at every sheet in ${out}/shots before a judge does. Then: node score.mjs ${out}/keys ${out}/answers ${judges.map(j => j.split('\t')[0]).join(' ')}`)
