#!/usr/bin/env node
// faults.mjs [DATA_DIR OUT.json]: what only Bones' own data can tell (rooms by their purpose, pieces, picks), counted over all seeds. Prints one line a finding; rows go to build/counts/faults.json.
import fs from 'node:fs'
import { lines, fromBones } from './lib/plain.mjs'
import * as walk from './lib/walk.mjs'
const D = process.argv[2] ? process.argv[2].replace(/\/?$/, '/') : new URL('./data/', import.meta.url).pathname, out = {}, say = (k, v) => { out[k] = v; console.log(k, JSON.stringify(v)) }
const med = v => [...v].sort((a, b) => a - b)[v.length >> 1]
for (const name of ['crypt', 'rogue', 'cave', 'isle', 'farm']) { const raw = lines(`${D}${name}.jsonl`), n = raw.length
  // Rooms at the end of a side way (treasure, crystal, camp, shrine, mine …) that hold nothing but a light.
  let emptyEnds = 0, ends = 0, levels = 0; const roles = {}, bbox = [], ex = []
  for (const b of raw) { let any = false; b.rooms.forEach((r, i) => { if (['start', 'goal', 'way', 'loop', 'branch', 'field', 'yard', 'lawn'].includes(r[4])) return; ends++; roles[r[4]] = (roles[r[4]] ?? 0) + 1
      const has = b.spots.some(s => s[0] !== 'light' && s[0] !== 'hero' && s[2] >= r[0] && s[2] < r[0] + r[2] && s[3] >= r[1] && s[3] < r[1] + r[3]); if (!has) { emptyEnds++; any = true } }); if (any) { levels++; if (ex.length < 3) ex.push(b.seed) }
    let x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1; const L = fromBones(b); for (let y = 0; y < L.h; y++) for (let x = 0; x < L.w; x++) if (walk.openAt(L, x, y)) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y) } bbox.push(+(((x1 - x0 + 1) * (y1 - y0 + 1)) / (L.w * L.h)).toFixed(2)) }
  say(`${name}: end rooms with nothing in them`, { rooms: `${emptyEnds} of ${ends}`, levels: `${levels} of ${n}`, roles, seeds: ex }); say(`${name}: share of the map the level spans (middle)`, med(bbox))
  // How the loop compares with the way: rooms on each, and which is shorter on foot.
  if (name !== 'isle' && name !== 'farm') { let shorter = 0; const wr = [], lr = []; for (const b of raw) { const w = b.rooms.filter(r => r[4] === 'way').length, l = b.rooms.filter(r => r[4] === 'loop').length; wr.push(w); lr.push(l); if (l < w) shorter++ } say(`${name}: rooms on the way / on the loop (middle), loop has fewer rooms`, { way: med(wr), loop: med(lr), levels: `${shorter} of ${n}` })
    const mood = {}; for (const b of raw) for (const p of b.picks) mood[p.join(' ')] = (mood[p.join(' ')] ?? 0) + 1; say(`${name}: picks`, mood) }
}
{ const raw = lines(`${D}isle.jsonl`); let rim = 0, short = 0, frag = 0; const roads = [], ex = []
  for (const b of raw) { const L = fromBones(b); let edge = 0; for (let x = 0; x < L.w; x++) { if (walk.openAt(L, x, 0)) edge++; if (walk.openAt(L, x, L.h - 1)) edge++ } for (let y = 0; y < L.h; y++) { if (walk.openAt(L, 0, y)) edge++; if (walk.openAt(L, L.w - 1, y)) edge++ } if (edge >= 10) { rim++; if (ex.length < 3) ex.push(b.seed) }
    const d = walk.steps(L, [L.start]), way = d[L.goal[1] * L.w + L.goal[0]]; if (way < 40) short++
    // Is the road one piece from start to goal? Walk on road cells only.
    const R = { ...L, rows: L.rows.map(r => [...r].map(c => c === '_' ? '.' : '#').join('')), things: [] }; const road = L.rows.join('').split('_').length - 1; roads.push(road)
    let near = null; for (let y = 0; y < L.h && !near; y++) for (let x = 0; x < L.w && !near; x++) if (R.rows[y][x] === '.' && Math.abs(x - L.start[0]) + Math.abs(y - L.start[1]) <= 4) near = [x, y]
    const rd = near ? walk.steps(R, [near]) : null; let ok = false; if (rd) for (let y = 0; y < L.h; y++) for (let x = 0; x < L.w; x++) if (rd[y * L.w + x] >= 0 && Math.abs(x - L.goal[0]) + Math.abs(y - L.goal[1]) <= 4) ok = true; if (!ok) frag++ }
  say('isle: land runs into the rim of the map on ten cells or more', { levels: `${rim} of ${raw.length}`, seeds: ex }); say('isle: goal under 40 steps from the start', `${short} of ${raw.length}`); say('isle: no unbroken road from start to goal', { levels: `${frag} of ${raw.length}`, road_cells_middle: med(roads) }) }
for (const name of ['ridge', 'platform']) { const raw = lines(`${D}${name}.jsonl`); const kinds = {}, per = [], twice = []; let same = 0
  for (const b of raw) { const seq = b.rooms.filter(r => r[4] === 'way').map(r => r[5]); per.push(new Set(seq).size); let rep = 0; for (let i = 1; i < seq.length; i++) if (seq[i] === seq[i - 1]) rep++; twice.push(rep); if (rep > 0) same++; for (const s of seq) kinds[s] = (kinds[s] ?? 0) + 1 }
  say(`${name}: pieces on the way`, { kinds, different_in_one_level_middle: med(per), pieces_in_one_level_middle: med(raw.map(b => b.rooms.filter(r => r[4] === 'way').length)), same_piece_twice_running: `${same} of ${raw.length} levels`, picks: raw.reduce((m, b) => { for (const p of b.picks) m[p[1]] = (m[p[1]] ?? 0) + 1; return m }, {}), left_out: raw.filter(b => b.left_out.length).length, tries_over_one: raw.filter(b => b.tries > 1).length }) }
{ const raw = lines(`${D}farm.jsonl`); const L = fromBones(raw[0]), d = walk.steps(L, [L.start]); const near = {}; for (let y = 0; y < L.h; y++) for (let x = 0; x < L.w; x++) if (walk.openAt(L, x, y) && d[y * L.w + x] < 0) { const k = [L.rows[y - 1]?.[x], L.rows[y + 1]?.[x], L.rows[y][x - 1], L.rows[y][x + 1]].filter(Boolean).sort().join(''); near[k] = (near[k] ?? 0) + 1 } say('farm: what walls in the cells nobody reaches (first seed)', near) }
fs.writeFileSync(process.argv[3] ?? new URL('./build/counts/faults.json', import.meta.url), JSON.stringify(out, null, 1))
