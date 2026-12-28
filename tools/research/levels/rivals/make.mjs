#!/usr/bin/env node
// rivals/make.mjs WHO SEEDS.txt > FILE.jsonl: the levels of a rival in the plain form. WHO: agent-floor agent-stage agent2-floor agent2-stage rot-digger rot-uniform rot-rogue rot-cellular nethack supertux.
// Run rivals/fetch.sh first. Makers that give only walls and floor get their things from lib/dress.mjs, and their name says so.
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { dress } from '../lib/dress.mjs'
const here = new URL('.', import.meta.url).pathname, got = here + '../build/rivals/', [who, seedFile] = process.argv.slice(2)
const seeds = seedFile ? fs.readFileSync(seedFile, 'utf8').split('\n').filter(l => /^\d+$/.test(l.trim())).map(l => l.trim()) : []
const out = l => console.log(JSON.stringify(l))
if (/^agent2?-/.test(who)) for (const s of seeds) { const [dir, part] = who.split('-'), l = JSON.parse(execFileSync('node', [`${here}${dir}/${part}.mjs`, s])); out({ id: `${who}-${s}`, maker: who, ...l }) }
else if (who.startsWith('rot-')) {
  const ROT = createRequire(import.meta.url)(got + 'rot-js/dist/rot.js'), kind = who.slice(4), [w, h] = kind === 'cellular' ? [72, 44] : [64, 40]
  for (const s of seeds) { ROT.RNG.setSeed(Number(BigInt(s) % 2147483647n)); const g = Array.from({ length: h }, () => Array(w).fill('#'))
    let m
    if (kind === 'cellular') { m = new ROT.Map.Cellular(w, h); m.randomize(0.48); for (let i = 0; i < 4; i++) m.create(); m.connect((x, y, v) => { g[y][x] = v ? '#' : '.' }, 0); for (let x = 0; x < w; x++) g[0][x] = g[h - 1][x] = '#'; for (let y = 0; y < h; y++) g[y][0] = g[y][w - 1] = '#' }
    else { m = new ROT.Map[{ digger: 'Digger', uniform: 'Uniform', rogue: 'Rogue' }[kind]](w, h); m.create((x, y, v) => { g[y][x] = v ? '#' : '.' }); if (m.getRooms) for (const r of m.getRooms()) r.getDoors?.((x, y) => { g[y][x] = '+' }) }
    out(dress({ id: `${who}-${s}`, maker: `${who}+dress`, view: 'top', w, h, rows: g.map(r => r.join('')) }, s)) }
} else if (who === 'nethack') {
  const M = { ' ': '#', '-': '#', '|': '#', '.': '.', '#': '.', '+': '+', S: '+', '}': '%', L: '^', T: 'T', F: '#', P: '~', x: '#' }
  for (const f of fs.readdirSync(got + 'nethack').filter(f => f.endsWith('.des'))) { const t = fs.readFileSync(got + 'nethack/' + f, 'utf8'); let name = '', n = 0
    for (const part of t.split(/^(?=(?:MAZE|LEVEL):)/m)) { name = (part.match(/^(?:MAZE|LEVEL):\s*"([^"]+)"/) ?? [])[1]; const maps = [...part.matchAll(/^MAP\n([\s\S]*?)^ENDMAP/gm)]; if (!name || maps.length !== 1) continue
      const rows = maps[0][1].split('\n').filter(Boolean), w = Math.max(...rows.map(r => r.length)); if (w < 30 || rows.length < 12) continue
      const g = [Array(w + 2).fill('#').join(''), ...rows.map(r => '#' + [...r.padEnd(w)].map(c => M[c] ?? '.').join('') + '#'), Array(w + 2).fill('#').join('')]
      const L = { id: `nethack-${name}`, maker: 'hand:nethack+dress', view: 'top', w: w + 2, h: g.length, rows: g }
      const up = part.match(/^STAIR:\((\d+),(\d+)\),up/m), down = part.match(/^STAIR:\((\d+),(\d+)\),down/m); if (up && down) { L.start = [+up[1] + 1, +up[2] + 1]; L.goal = [+down[1] + 1, +down[2] + 1] }
      out(dress(L, 1000 + n++)) } }
} else if (who === 'supertux') {
  // Tux runs 10 cells a second and jumps 5.2 cells high: these stages are counted and played with their own hero.
  const tiles = fs.readFileSync(got + 'supertux/tiles.strf', 'utf8'), attr = new Map()
  for (const m of tiles.matchAll(/\(tiles\s+\(width \d+\)\s*\(height \d+\)\s*\(ids([\d\s]+)\)\s*\(attributes([\d\s]+)\)/g)) { const ids = m[1].trim().split(/\s+/), at = m[2].trim().split(/\s+/); ids.forEach((id, i) => attr.set(+id, +at[i])) }
  for (const m of tiles.matchAll(/\(tile\s+\(id (\d+)\)([\s\S]*?)\n  \)/g)) { let a = 0; if (/\(solid #t\)/.test(m[2])) a |= 1; if (/\(unisolid #t\)/.test(m[2])) a |= 3; if (/\(hurts #t\)/.test(m[2])) a |= 0x400; if (/\(coin #t\)/.test(m[2])) a |= 0x40; const n = m[2].match(/\(attributes (\d+)\)/); if (n) a |= +n[1]; attr.set(+m[1], a) }
  const FOES = /^\s*\((snowball|smartball|mriceblock|spiky|jumpy|bouncingsnowball|mrbomb|stalactite|flyingsnowball|captainsnowball|sspiky|igel|walkingleaf|poisonivy)\s*$/
  for (const f of fs.readdirSync(got + 'supertux').filter(f => f.endsWith('.stl'))) { const t = fs.readFileSync(got + 'supertux/' + f, 'utf8'), sector = t.split(/\(sector/)[1] ?? ''
    const tm = [...sector.matchAll(/\(tilemap\s+\(solid #t\)[\s\S]*?\(width (\d+)\)\s*\(height (\d+)\)\s*\(tiles([\d\s]+)\)/g)].sort((a, b) => b[1] * b[2] - a[1] * a[2])[0]; if (!tm) continue
    const w = +tm[1], h = +tm[2], ids = tm[3].trim().split(/\s+/).map(Number), things = [], g = []
    for (let y = 0; y < h; y++) { let row = ''; for (let x = 0; x < w; x++) { const a = attr.get(ids[y * w + x]) ?? 0; row += a & 0x400 ? '^' : (a & 3) === 3 ? '=' : a & 1 ? '#' : '.'; if (a & 0x40) things.push(['coin', x, y]) } g.push(row) }
    const ls = sector.split('\n'); let start = null, goal = null
    ls.forEach((l, i) => { const xy = () => { let x, y; for (let j = i + 1; j < i + 9 && j < ls.length; j++) { const a = ls[j].match(/^\s*\(x ([\d.-]+)\)/), b = ls[j].match(/^\s*\(y ([\d.-]+)\)/); if (a) x = Math.floor(a[1] / 32); if (b) y = Math.floor(b[1] / 32); if (/^    \(/.test(ls[j])) break } return [x, y] }
      if (FOES.test(l)) { const [x, y] = xy(); if (x >= 0 && y >= 0) things.push(['foe', x, y]) }
      if (/\(spawnpoint/.test(l) && /"main"/.test(ls[i + 1])) start = xy(); if (/\(sequencetrigger/.test(l) && /endsequence/.test(ls[i + 1])) goal = xy(); if (/^\s*\(coin\s*$/.test(l)) { const [x, y] = xy(); things.push(['coin', x, y]) } })
    if (!start || !goal) continue
    const floor = x => { for (let y = 1; y < h; y++) if ('#='.includes(g[y][x]) && !'#'.includes(g[y - 1][x])) return y - 1; return h - 2 }
    out({ id: `supertux-${f.replace('.stl', '')}`, maker: 'hand:supertux', view: 'side', w, h, rows: g, start: [start[0], Math.min(start[1], h - 1)], goal: [goal[0], floor(goal[0])], things, hero: { speed: 10, jump: 18.1, g: 31.25, w: 0.9, h: 0.95, dt: 1 / 60 } }) }
}
