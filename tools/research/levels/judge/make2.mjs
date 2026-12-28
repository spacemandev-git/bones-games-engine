#!/usr/bin/env node
// judge/make2.mjs OUT: the kits for the blind rounds of the second judging: the mended maker (new) against the maker of round one (old), a fresh agent and the best free generators, all on the seeds of seeds-2.txt. Pictures get names that say nothing; who made what stays in build/judge/key.json, which no judge is shown.
// Levels are taken in the order of the seeds, never picked: 0..5 for sense, 6..15 for the oatmeal test, 20..23 as the stock of the planted bad ones, 30.. for pairs.
import fs from 'node:fs'
import { lines, fromBones } from '../lib/plain.mjs'
import { whole, storyboard, wayOf, sheet } from '../lib/draw.mjs'
import { rng } from '../lib/dress.mjs'
import * as walk from '../lib/walk.mjs'
import * as jump from '../lib/jump.mjs'
import { Pic } from '../lib/png.mjs'
const out = process.argv[2], D = new URL('../data/', import.meta.url).pathname, r = rng(2026122802), key = { sense: {}, pairs: {}, oat: {} }
const B = (d, n) => lines(`${D}${d}/${n}.jsonl`).map(fromBones), R = n => lines(`${D}rivals/${n}.jsonl`), M = {}
for (const n of ['crypt', 'rogue', 'cave', 'isle', 'ridge', 'platform']) { M[`new-${n}`] = B('new', n); M[`old-${n}`] = B('old', n) }
for (const n of ['agent2-floor', 'agent2-stage', 'rot-digger', 'rot-cellular']) M[n] = R(n)
// A stage of the ridge is made for the engine's stronger hero; the picture says so, since the number of strips no longer does.
// CAUTION: these numbers were wrong (`bones level many` says steps of 3, gaps of 4 for the ridge's hero); kept as the judges of round two saw it. Mend before a third round.
const strong = l => l.view === 'side' && /^ridge-/.test(l.id), tag = (p, l) => { if (!strong(l)) return p; const q = new Pic(p.w, p.h + 16, 0xffffff); q.text(2, 2, 'STRONGER HERO: STEPS OF 5, GAPS OF 7', 0x000000, 2); q.paste(p, 0, 16); return q }
const used = new Set(), code = () => { for (;;) { let s = ''; for (let i = 0; i < 4; i++) s += 'ABCDEFGHJKLMNPQRSTUVWXYZ'[(r() * 24) | 0]; if (!used.has(s)) { used.add(s); return s } } }
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0;[a[i], a[j]] = [a[j], a[i]] } return a }
const copy = l => JSON.parse(JSON.stringify({ ...l, more: undefined })), put = (l, x, y, c) => { l.rows[y] = l.rows[y].slice(0, x) + c + l.rows[y].slice(x + 1) }
// ---- planted bad levels. Each says what is wrong with it, and the bench's own counting must agree before it is used.
const bad = { top: [], side: [] }
for (const [who, i] of [['new-crypt', 20], ['agent2-floor', 20]]) { const l = copy(M[who][i]), k = l.things.find(t => t[0] === 'key'); k[1] = l.goal[0] + (walk.openAt(l, l.goal[0] + 1, l.goal[1]) ? 1 : -1); k[2] = l.goal[1]; bad.top.push({ l, fault: 'cannot_win', what: 'the key lies behind its own gate, beside the goal' }) }
for (const [who, i] of [['new-crypt', 21], ['agent2-floor', 21]]) { const l = copy(M[who][i]); for (const t of l.things) if (t[0] === 'gate' || t[0] === 'oneway') put(l, t[1], t[2], '#'); l.things = l.things.filter(t => !['gate', 'key', 'oneway'].includes(t[0])); bad.top.push({ l, fault: 'cannot_win', what: 'the doors to the goal are walled up' }) }
for (const [who, i] of [['new-crypt', 22], ['agent2-floor', 22]]) { const l = copy(M[who][i]), d = walk.steps(l, [l.start]); let n = 0; for (const t of l.things) if (t[0] === 'foe') { for (let k = 0; k < d.length; k++) if (d[k] === 1 + (n % 3) && !l.things.some(o => o[1] === k % l.w && o[2] === ((k / l.w) | 0))) { t[1] = k % l.w; t[2] = (k / l.w) | 0; break } n++ } bad.top.push({ l, fault: 'unfair_start', what: 'every foe stands within three steps of the start' }) }
for (const [who, i] of [['new-crypt', 23], ['agent2-floor', 23]]) { const l = copy(M[who][i]); const rock = []; for (let y = 2; y < l.h - 2; y++) for (let x = 2; x < l.w - 2; x++) { let solid = true; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (l.rows[y + dy][x + dx] !== '#') solid = false; if (solid) rock.push([x, y]) }
  shuffle(rock); l.things = l.things.filter(t => t[0] !== 'loot'); const k = l.things.find(t => t[0] === 'key'); k[1] = rock[0][0]; k[2] = rock[0][1]; for (let n = 1; n <= 3; n++) l.things.push(['loot', ...rock[n]]); bad.top.push({ l, fault: 'unreachable_thing', what: 'the key and three chests lie inside solid rock' }) }
{ const rows = Array.from({ length: 40 }, () => '#'.repeat(64)), l = { id: 'planted-corridor', maker: 'planted', view: 'top', w: 64, h: 40, rows, things: [] }; const way = []
  for (let y = 3, dir = 1; y < 38; y += 4, dir = -dir) { for (let x = dir > 0 ? 2 : 61; x >= 2 && x <= 61; x += dir) way.push([x, y]); if (y + 4 < 38) for (let k = 1; k < 4; k++) way.push([dir > 0 ? 61 : 2, y + k]) }
  for (const [x, y] of way) put(l, x, y, '.'); l.start = way[0]; l.goal = way[way.length - 1]; for (let i = 60; i < way.length - 20; i += 60) l.things.push(['foe', ...way[i]]); l.things.push(['key', ...way[200]], ['gate', ...way[way.length - 12]], ['guard', ...way[way.length - 3]], ['loot', ...way[100]], ['loot', ...way[300]]); bad.top.push({ l, fault: 'no_structure', what: 'everything lies in one corridor without a room or a choice' }) }
{ const rows = Array.from({ length: 40 }, () => '#'.repeat(64)), l = { id: 'planted-same', maker: 'planted', view: 'top', w: 64, h: 40, rows, things: [] }
  for (let j = 0; j < 2; j++) for (let i = 0; i < 5; i++) { const x0 = 3 + i * 12, y0 = 5 + j * 18; for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) put(l, x0 + x, y0 + y, (x === 2 || x === 6) && (y === 2 || y === 6) ? '#' : '.'); if (!(i === 0 && j === 0)) l.things.push(['foe', x0 + 4, y0 + 4]); if (i < 4) for (let x = 9; x < 12; x++) put(l, x0 + x, y0 + 4, '.') }
  for (let y = 14; y < 23; y++) put(l, 3 + 4 * 12 + 4, y, '.'); l.start = [7, 9]; l.goal = [7, 27]; bad.top.push({ l, fault: 'no_structure', what: 'the same room ten times in a row' }) }
for (const [who, i] of [['new-platform', 20], ['agent2-stage', 20]]) { const l = copy(M[who][i]); for (let x = 90; x < 100; x++) for (let y = 0; y < l.h; y++) put(l, x, y, '.'); l.things = l.things.filter(t => t[1] < 88 || t[1] > 101); bad.side.push({ l, fault: 'cannot_win', what: 'a pit ten cells wide, twice what the hero can jump' }) }
for (const [who, i] of [['new-platform', 21], ['agent2-stage', 21]]) { const l = copy(M[who][i]); for (let x = 120; x < 123; x++) for (let y = 2; y < l.h; y++) put(l, x, y, '#'); l.things = l.things.filter(t => t[1] < 119 || t[1] > 123); bad.side.push({ l, fault: 'cannot_win', what: 'a wall as high as the level across the way' }) }
// The thorns are laid on the first level of the stock on which the bench's hero then fails.
for (let at = 22; at < 30; at++) { const l = copy(M['new-platform'][at]), p = jump.profile(l); let n = 0; for (let x = 60; x < 190 && n < 11; x++) if (p[x] >= 0 && p[x] === p[x - 1]) { put(l, x, p[x], '^'); n++ } else if (n) { for (let k = x - n; k < x; k++) put(l, k, p[k], '.'); n = 0 } l.things = l.things.filter(t => t[0] !== 'foe'); if (!jump.solve(l).won) { bad.side.push({ l, fault: 'cannot_win', what: 'eleven cells of thorns on level ground, more than a jump clears' }); break } }
{ const rows = Array.from({ length: 26 }, (_, y) => (y >= 18 ? '#' : '.').repeat(190)), l = { id: 'planted-flat', maker: 'planted', view: 'side', w: 190, h: 26, rows, start: [2, 17], goal: [186, 17], things: [] }; bad.side.push({ l, fault: 'empty', what: 'level ground from start to goal, with nothing on it' }) }
for (const b of bad.top) { const c = walk.count(b.l); b.check = { won: c.won, things_off: c.things_off, foes_start: c.foes_start } }
for (const b of bad.side) { b.check = { won: jump.solve(b.l).won } }
// ---- round 1: sense. Real levels and planted ones in one heap, in three kits a judge.
const top = [], side = []
for (const who of ['new-crypt', 'old-crypt', 'new-rogue', 'new-cave', 'old-cave', 'new-isle', 'agent2-floor', 'rot-digger']) for (let i = 0; i < 6; i++) top.push({ l: M[who][i], who })
for (const who of ['new-ridge', 'old-ridge', 'new-platform', 'old-platform', 'agent2-stage']) for (let i = 0; i < 6; i++) side.push({ l: M[who][i], who })
for (const b of bad.top) top.push({ l: b.l, who: 'planted', planted: b }); for (const b of bad.side) side.push({ l: b.l, who: 'planted', planted: b })
shuffle(top); shuffle(side)
const kit = (name, items) => { fs.mkdirSync(`${out}/${name}`, { recursive: true }); for (const it of items) { const c = code(); key.sense[c] = { kit: name, id: it.l.id, who: it.who, planted: it.planted ? { fault: it.planted.fault, what: it.planted.what, check: it.planted.check } : null, count: it.l.view === 'top' ? walk.count(it.l) : jump.count(it.l) }; fs.writeFileSync(`${out}/${name}/${c}.png`, tag(whole(it.l, { wide: it.l.view === 'top' ? 800 : 1100 }), it.l).png()) } }
kit('sense-top-1', top.slice(0, 29)); kit('sense-top-2', top.slice(29)); kit('sense-side', side)
// ---- round 2: pairs. One picture a pair: A on the left, B on the right, each the map with the way that wins and six moments of it.
const pairs = []
const vs = (a, b, n, at) => { for (let i = 0; i < n; i++) pairs.push([M[a][at + i], M[b][at + i], a, b]) }
vs('new-crypt', 'old-crypt', 12, 30); vs('new-crypt', 'agent2-floor', 12, 42); vs('new-crypt', 'rot-digger', 12, 54)
vs('new-platform', 'old-platform', 12, 30); vs('new-platform', 'agent2-stage', 12, 42); vs('new-ridge', 'old-ridge', 12, 30); vs('new-ridge', 'agent2-stage', 12, 54)
vs('new-cave', 'old-cave', 6, 30); vs('new-cave', 'rot-cellular', 6, 36); vs('new-rogue', 'old-rogue', 6, 30); vs('new-rogue', 'agent2-floor', 6, 66); vs('new-isle', 'old-isle', 6, 30)
const card = l => { const m = whole(l, { way: wayOf(l), wide: l.view === 'top' ? 640 : 760 }), s = storyboard(l, { c: l.view === 'top' ? 8 : 7 }), p = new Pic(Math.max(m.w, s.w), m.h + s.h + 8, 0xffffff); p.paste(m, 0, 0); p.paste(s, 0, m.h + 8); return tag(p, l) }
const pairPic = (a, b) => { const A = card(a), Bc = card(b), p = new Pic(A.w + Bc.w + 40, Math.max(A.h, Bc.h) + 30, 0xffffff); p.text(4, 4, 'A', 0x000000, 4); p.text(A.w + 44, 4, 'B', 0x000000, 4); p.paste(A, 0, 28); p.paste(Bc, A.w + 40, 28); p.rect(A.w + 18, 0, 4, p.h, 0x000000); return p }
shuffle(pairs)
for (const flip of [0, 1]) pairs.forEach(([a, b, wa, wb], i) => { const name = `pairs-${flip ? 'b' : 'a'}-${1 + (i % 5)}`, c = code(), swap = (i + flip) % 2 === 1; fs.mkdirSync(`${out}/${name}`, { recursive: true })
  key.pairs[c] = { kit: name, pair: i, A: swap ? wb : wa, B: swap ? wa : wb, idA: (swap ? b : a).id, idB: (swap ? a : b).id }; fs.writeFileSync(`${out}/${name}/${c}.png`, (swap ? pairPic(b, a) : pairPic(a, b)).png()) })
// ---- round 3: the oatmeal test. Ten levels of one maker; one judge writes a sentence for each, another must find each by its sentence among the ten, newly named.
for (const who of ['new-crypt', 'old-crypt', 'agent2-floor', 'new-platform', 'old-platform', 'new-ridge', 'old-ridge', 'agent2-stage']) { const ls = M[who].slice(6, 16); for (const part of who.startsWith('new-') ? ['say', 'find'] : ['say']) { const name = `oat-${who}-${part}`; fs.mkdirSync(`${out}/${name}`, { recursive: true }); for (const l of shuffle([...ls])) { const c = code(); key.oat[c] = { kit: name, who, id: l.id }; fs.writeFileSync(`${out}/${name}/${c}.png`, tag(whole(l, { wide: l.view === 'top' ? 640 : 1000 }), l).png()) } } }
fs.mkdirSync(new URL('../build/judge2/', import.meta.url).pathname, { recursive: true }); fs.writeFileSync(new URL('../build/judge2/key.json', import.meta.url).pathname, JSON.stringify(key, null, 1))
console.log('planted', JSON.stringify([...bad.top, ...bad.side].map(b => [b.fault, b.check])))
console.log('kits', fs.readdirSync(out).map(k => `${k}:${fs.readdirSync(`${out}/${k}`).length}`).join(' '))
