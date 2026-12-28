#!/usr/bin/env node
// judge/make2x.mjs OUT: one more kit of pairs for the second judging, added after the first answers came in: the mended maker against the agent of round one, which was the rival Bones lost to.
// It adds to build/judge2/key.json and takes levels 78.. in the order of the seeds. Kits pairs-a-6 and pairs-b-6.
import fs from 'node:fs'
import { lines, fromBones } from '../lib/plain.mjs'
import { whole, storyboard, wayOf } from '../lib/draw.mjs'
import { rng } from '../lib/dress.mjs'
import { Pic } from '../lib/png.mjs'
const out = process.argv[2], D = new URL('../data/', import.meta.url).pathname, r = rng(2026122803), kf = new URL('../build/judge2/key.json', import.meta.url).pathname, key = JSON.parse(fs.readFileSync(kf))
const B = (d, n) => lines(`${D}${d}/${n}.jsonl`).map(fromBones), R = n => lines(`${D}rivals/${n}.jsonl`), M = { 'new-crypt': B('new', 'crypt'), 'new-platform': B('new', 'platform'), 'new-ridge': B('new', 'ridge'), 'agent-floor': R('agent-floor'), 'agent-stage': R('agent-stage') }
const used = new Set([...Object.keys(key.sense), ...Object.keys(key.pairs), ...Object.keys(key.oat)]), code = () => { for (;;) { let s = ''; for (let i = 0; i < 4; i++) s += 'ABCDEFGHJKLMNPQRSTUVWXYZ'[(r() * 24) | 0]; if (!used.has(s)) { used.add(s); return s } } }
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0;[a[i], a[j]] = [a[j], a[i]] } return a }
const strong = l => l.view === 'side' && /^ridge-/.test(l.id), tag = (p, l) => { if (!strong(l)) return p; const q = new Pic(p.w, p.h + 16, 0xffffff); q.text(2, 2, 'STRONGER HERO: STEPS OF 5, GAPS OF 7', 0x000000, 2); q.paste(p, 0, 16); return q }
const pairs = []
const vs = (a, b, n, at) => { for (let i = 0; i < n; i++) pairs.push([M[a][at + i], M[b][at + i], a, b]) }
vs('new-crypt', 'agent-floor', 12, 78); vs('new-platform', 'agent-stage', 12, 78); vs('new-ridge', 'agent-stage', 6, 90)
const card = l => { const m = whole(l, { way: wayOf(l), wide: l.view === 'top' ? 640 : 760 }), s = storyboard(l, { c: l.view === 'top' ? 8 : 7 }), p = new Pic(Math.max(m.w, s.w), m.h + s.h + 8, 0xffffff); p.paste(m, 0, 0); p.paste(s, 0, m.h + 8); return tag(p, l) }
const pairPic = (a, b) => { const A = card(a), Bc = card(b), p = new Pic(A.w + Bc.w + 40, Math.max(A.h, Bc.h) + 30, 0xffffff); p.text(4, 4, 'A', 0x000000, 4); p.text(A.w + 44, 4, 'B', 0x000000, 4); p.paste(A, 0, 28); p.paste(Bc, A.w + 40, 28); p.rect(A.w + 18, 0, 4, p.h, 0x000000); return p }
shuffle(pairs)
for (const flip of [0, 1]) pairs.forEach(([a, b, wa, wb], i) => { const name = `pairs-${flip ? 'b' : 'a'}-6`, c = code(), swap = (i + flip) % 2 === 1; fs.mkdirSync(`${out}/${name}`, { recursive: true })
  key.pairs[c] = { kit: name, pair: 1000 + i, A: swap ? wb : wa, B: swap ? wa : wb, idA: (swap ? b : a).id, idB: (swap ? a : b).id }; fs.writeFileSync(`${out}/${name}/${c}.png`, (swap ? pairPic(b, a) : pairPic(a, b)).png()) })
fs.writeFileSync(kf, JSON.stringify(key, null, 1)); console.log(pairs.length, 'pairs more')
