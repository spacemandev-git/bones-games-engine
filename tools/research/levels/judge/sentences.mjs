#!/usr/bin/env node
// judge/sentences.mjs OUT: after the first judge of the oatmeal test has written its sentences, puts them, numbered in another order, beside the second judge's pictures.
// Which sentence means which level stays in build/judge/order-WHO.json.
import fs from 'node:fs'
import { rng } from '../lib/dress.mjs'
const out = process.argv[2], key = JSON.parse(fs.readFileSync(new URL('../build/judge/key.json', import.meta.url))), r = rng(77)
for (const k of fs.readdirSync(out).filter(k => k.endsWith('-say'))) { const f = fs.readdirSync(`${out}/${k}`).find(f => f.startsWith('answer-')); if (!f) continue
  const rows = fs.readFileSync(`${out}/${k}/${f}`, 'utf8').split('\n').filter(l => l.trim().startsWith('{')).map(l => JSON.parse(l)).filter(a => a.id !== 'ALL' && key.oat[a.id])
  for (let i = rows.length - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0;[rows[i], rows[j]] = [rows[j], rows[i]] }
  const who = k.slice(4, -4); fs.writeFileSync(`${out}/oat-${who}-find/SENTENCES.md`, rows.map((a, i) => `${i + 1}. ${a.sentence}`).join('\n') + '\n'); fs.writeFileSync(new URL(`../build/judge/order-${who}.json`, import.meta.url), JSON.stringify(rows.map(a => key.oat[a.id].id))); console.log(who, rows.length) }
