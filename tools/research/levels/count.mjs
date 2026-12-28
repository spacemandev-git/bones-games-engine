#!/usr/bin/env node
// count.mjs NAME=FILE.jsonl … [bones] out=DIR: counts every level (rows in DIR/NAME.counts.jsonl) and prints one summary a maker (DIR/summary.json).
import fs from 'node:fs'
import { lines, fromBones } from './lib/plain.mjs'
import * as walk from './lib/walk.mjs'
import * as jump from './lib/jump.mjs'
const a = process.argv.slice(2), bones = a.includes('bones'), sets = a.filter(x => x.includes('=') && !x.startsWith('out=')).map(x => x.split('=')), out = (a.find(x => x.startsWith('out=')) ?? 'out=build/counts').slice(4)
fs.mkdirSync(out, { recursive: true })
const q = (v, p) => { const s = [...v].sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))] : 0 }
const mid = v => `${q(v, .5)} (${q(v, .1)}..${q(v, .9)})`
const all = fs.existsSync(`${out}/summary.json`) ? JSON.parse(fs.readFileSync(`${out}/summary.json`)) : {}
for (const [name, file] of sets) {
  let L = lines(file); if (bones) L = L.map(fromBones)
  const side = L[0].view === 'side', C = L.map(l => side ? jump.count(l) : walk.count(l)), n = L.length, S = { n, view: L[0].view, size: `${L[0].w}x${L[0].h}` }
  fs.writeFileSync(`${out}/${name}.counts.jsonl`, C.map(c => JSON.stringify(c)).join('\n') + '\n')
  const rate = f => C.filter(f).length, col = k => C.filter(c => c.won).map(c => c[k])
  S.won = rate(c => c.won)
  if (!side) {
    Object.assign(S, { unreached: rate(c => c.unreached > 0), things_off: rate(c => c.things_off > 0), no_loop: rate(c => c.loops === 0), empty_side: rate(c => c.sides_empty > 0), foe_at_start: rate(c => c.foes_start > 0), no_foe_on_way: rate(c => c.foes > 0 && c.foes_way === 0),
      open: mid(col('open')), way: mid(col('way')), tour: mid(col('tour')), loops: mid(col('loops')), sides: mid(col('sides')), sides_empty: mid(col('sides_empty')), side_deep: mid(col('side_deep')), side_share: mid(col('side_share')), nothing: mid(col('nothing')), nothing_share: mid(col('nothing_share')), foes: mid(col('foes')), foes_way: mid(col('foes_way')), loot: mid(col('loot')), loot_way: mid(col('loot_way')), slow: mid(col('slow')),
      tension: [0, 1, 2, 3, 4].map(i => +(C.reduce((p, c) => p + c.tension[i], 0) / n).toFixed(2)) })
  } else {
    Object.assign(S, { traps: rate(c => c.traps > 0), coins_off: rate(c => c.coins_off > 0), loot_off: rate(c => c.loot_off > 0), no_two_ways: rate(c => c.won && c.two_ways === 0),
      time: mid(col('time')), jumps: mid(col('jumps')), nothing: mid(col('nothing')), nothing_all: mid(col('nothing_all')), nothing_share: mid(col('nothing_share')), turns: mid(col('turns')), two_ways: mid(col('two_ways')), climb: mid(col('climb')), coins: mid(col('coins')), foes: mid(col('foes')), thorns: mid(col('thorns')), gap_cols: mid(col('gap_cols')), planks: mid(col('planks')),
      tension: [...Array(10).keys()].map(i => +(C.filter(c => c.won).reduce((p, c) => p + c.tension[i], 0) / Math.max(1, S.won)).toFixed(2)) })
  }
  // How far the levels lie apart: every pair; and for each level the one most like it.
  const ap = side ? jump.apart : walk.apart, near = new Array(n).fill(1), every = []
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const d = ap(L[i], L[j]); every.push(d); if (d < near[i]) near[i] = d; if (d < near[j]) near[j] = d }
  S.apart = +q(every, .5).toFixed(3); S.apart_nearest = +q(near, .5).toFixed(3); S.apart_least = +Math.min(...every, 1).toFixed(3)
  // Windows that come again: inside one level, and in the next level of the list.
  const win = l => side ? (() => { const w = jump.words(l), o = []; for (let i = 0; i + 8 <= w.length; i++) { const t = w.slice(i, i + 8).join(' '); if (/[^0 ]/.test(t)) o.push(t) } return o })() : walk.windows(l)
  const W = L.map(win); let inside = [], across = []
  W.forEach((w, i) => { if (!w.length) return; const m = new Map(); for (const t of w) m.set(t, (m.get(t) ?? 0) + 1); inside.push(+(w.filter(t => m.get(t) > 1).length / w.length).toFixed(3)); const o = new Set(W[(i + 1) % n]); across.push(+(w.filter(t => o.has(t)).length / w.length).toFixed(3)) })
  S.again_inside = q(inside, .5); S.again_next = q(across, .5)
  // The range: how many fields of a fixed grid the levels fill (openness or climb against the length of the way).
  const fields = new Set(C.filter(c => c.won).map(c => side ? `${Math.floor(c.jumps / 3)}/${Math.floor(c.climb / 2)}` : `${Math.floor(c.open / 0.03)}/${Math.floor(c.tour / 15)}`)); S.range = fields.size
  all[name] = S; console.log(name, JSON.stringify(S))
}
fs.writeFileSync(`${out}/summary.json`, JSON.stringify(all, null, 1))
