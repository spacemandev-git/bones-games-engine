#!/usr/bin/env node
// score.mjs KEYS ANSWERS NAME…: what blind judges said, by what each item was. KEYS holds NAME.key/key.txt as kit.mjs wrote them,
// ANSWERS holds NAME.jsonl as judges wrote them. A model's kind is the folder its pictures lie in (…/KIND/MODEL or …/KIND/shots/MODEL), a planted
// case is MODEL@CASE. A kit whose name holds `far-` was shown at play distance.
import fs from 'node:fs'

const [keys, answers, ...names] = process.argv.slice(2)
if (!names.length) { console.log('score.mjs KEYS ANSWERS NAME…'); process.exit(1) }
const what = d => { const p = d.split('/'), m = p.at(-1), c = m.includes('@') ? m.split('@').slice(1).join('@') : '', home = p.at(-2) === 'shots' ? p.at(-3) : p.at(-2); return { kind: c && c !== 'self' ? `planted ${c}` : c === 'self' ? 'planted self' : home, model: m.split('@')[0], dir: d } }
const alone = {}, pairs = {}, per = {}, lines = {}, why = {}
const say = (k, a) => { if (a.why) (why[k] ??= []).push(String(a.why)) }
for (const n of names) {
  const key = Object.fromEntries(fs.readFileSync(`${keys}/${n}.key/key.txt`, 'utf8').trim().split('\n').map(l => { const w = l.split(' '); return [w[0], w] }))
  for (const line of fs.readFileSync(`${answers}/${n}.jsonl`, 'utf8').trim().split('\n')) {
    let a; try { a = JSON.parse(line) } catch { continue }
    const k = key[String(a.item).padStart(2, '0')]; if (!k) continue
    const far = /(^|-)far-/.test(n) ? 'far' : 'near'
    if (k[1].startsWith('lineup')) { const right = k[3].split('=')[1]
      const g = (lines[`${k[1]} | ${k[2].split('/').slice(-2).join('/')}`] ??= { right: 0, n: 0, said: [] }); g.n++; g.said.push(`${a.which}${String(a.which) === right ? '' : ` (it was ${right})`}`); if (String(a.which) === right) g.right++; continue }
    if (k[1] === 'alone') { const w = what(k[2]), yes = /^y/i.test(String(a.released)) ? 1 : 0
      const g = (alone[`${far} | ${w.kind}`] ??= { yes: 0, n: 0, sure: 0 }); g.yes += yes; g.n++; g.sure += +a.sure || 0
      const m = (per[`${far} | ${w.kind} | ${w.model}`] ??= { yes: 0, n: 0 }); m.yes += yes; m.n++
      if (!yes) say(`${far} | ${w.kind} | ${w.model}: not released`, a)
    } else { const one = what(k[2].slice(2)), two = what(k[3].slice(2)), b = String(a.better)
      // The reference is the original: the model as it is beside its planted case, or the one that is not a maker's (a maker's lies in a folder `ways…`, `ours` or `…/shots/`).
      const planted = [one, two].find(w => w.kind.startsWith('planted ') && w.kind !== 'planted self')
      const kind = planted ? planted.kind : one.kind === 'planted self' && two.kind === 'planted self' ? 'itself' : 'two different models'
      const maker = w => /^(ways|ours)/.test(w.kind) || (w.dir.includes('/shots/') && !w.dir.includes('/planted/'))
      const first = planted ? (one === planted ? '2' : '1') : maker(one) ? '2' : '1'
      const g = (pairs[kind] ??= { reference: 0, other: 0, same: 0, n: 0, design: 0 })
      if (/same/i.test(b)) g.same++; else if (kind === 'itself') g.other++; else if (b === first) g.reference++; else g.other++
      g.n++; if (/^y/i.test(String(a.same_design))) g.design++
      if (!/same/i.test(b) && b === first && !planted && kind !== 'itself') say(`pair | ${first === '1' ? two.model : one.model}: the original preferred`, a) }
  }
}
const pc = (a, b) => `${a}/${b}`.padStart(6)
console.log('ONE MODEL: "from a released game?" yes / answers, mean certainty')
for (const k of Object.keys(alone).sort()) console.log(`  ${k.padEnd(26)} ${pc(alone[k].yes, alone[k].n)}  ${(alone[k].sure / alone[k].n).toFixed(1)}`)
console.log('  by model:'); for (const k of Object.keys(per).sort()) console.log(`    ${k.padEnd(60)} ${pc(per[k].yes, per[k].n)}`)
if (Object.keys(pairs).length) { console.log('TWO MODELS: which is better made: the reference (the original) / the other / same; and "same design" yes')
  for (const k of Object.keys(pairs).sort()) { const g = pairs[k]; console.log(`  ${k.padEnd(26)} reference ${pc(g.reference, g.n)}  other ${pc(g.other, g.n)}  same ${pc(g.same, g.n)}  | same design ${pc(g.design, g.n)}`) } }
if (Object.keys(lines).length) { console.log('ONE MODEL AMONG MANY: the right number named / answers')
  for (const k of Object.keys(lines).sort()) console.log(`  ${k.padEnd(44)} ${pc(lines[k].right, lines[k].n)}  said: ${lines[k].said.join(', ')}`) }
if (Object.keys(why).length) { console.log('REASONS, as the judges gave them'); for (const k of Object.keys(why).sort()) { console.log(`  ${k}`); for (const t of why[k]) console.log(`    - ${t}`) } }
