#!/usr/bin/env node
// study.mjs OUT FILE.glb[@WORD…] …: every model alone, as the bench sees it: one sheet each (eight sides, the four modes whole and near, at play
// distance, in motion) and a table of all numbers, `OUT/numbers.json` and `OUT/table.txt`.
import fs from 'node:fs'
import path from 'node:path'
import { Img } from './lib/png.mjs'
import { shoot, variant, pic, YAWS } from './lib/shots.mjs'
import { numbers } from './lib/numbers.mjs'

const [out, ...files] = process.argv.slice(2)
if (!out || !files.length) { console.log('study.mjs OUT FILE.glb …'); process.exit(1) }
const BACK = [70, 72, 80, 255], all = {}
for (const f of files) {
  const [file, ...words] = f.split('@'), name = path.basename(file).replace(/\.[^.]+$/, ''), dir = `${out}/${name}`
  let facts
  try { facts = shoot(file, dir, variant(words.join('@'))) } catch (e) { console.log(`${name}: ${String(e.message).split('\n')[0]}`); continue }
  const n = numbers(dir, facts)
  all[name] = { facts, detail: n.detail, colour: n.colour, painted: n.painted }
  const S = 1536, sheet = new Img(S, 192 + 384 * 2 + 192, BACK)
  YAWS.forEach((y, i) => sheet.paste(pic(dir, `turn-${y}`).scaled(192, 192), i * 192, 0))
  ;['full', 'clay', 'relief', 'colour'].forEach((m, i) => { sheet.paste(pic(dir, m).scaled(384, 384), i * 384, 192); sheet.paste(pic(dir, `near-${m}`).scaled(384, 384), i * 384, 576); sheet.text(i * 384 + 6, 198, m) })
  const whole = pic(dir, 'full')
  sheet.paste(whole.scaled(120, 120), 20, 996); sheet.paste(whole.scaled(60, 60), 170, 1056); sheet.text(6, 966, 'at play distance: 120 and 60 pixels')
  if (fs.existsSync(`${dir}/move-0.png`) && facts.clips.length) for (let k = 0; k < 6; k++) sheet.paste(pic(dir, `move-${k}`).scaled(192, 192), 384 + k * 192, 960)
  sheet.write(`${out}/${name}.png`)
  const d = n.detail
  console.log(`${name}: ${facts.triangles} triangles, fine ${d.full.fine.toFixed(3)} middle ${d.full.middle.toFixed(3)} large ${d.full.large.toFixed(3)}, clay fine ${d.clay.fine.toFixed(3)}`)
}
fs.writeFileSync(`${out}/numbers.json`, JSON.stringify(all, null, 1))
const f3 = x => x.toFixed(3), pc = x => (x * 100).toFixed(0).padStart(3)
const head = 'model                                     tris  maps(largest) relief joints clips | full: fine middle large busy% rest% | clay: fine middle | relief: fine | colour: fine middle | light p5 p50 p95  sat strong% hues | uv% | painted light: left up front'
const rows = Object.entries(all).map(([k, v]) => { const d = v.detail, c = v.colour, t = v.facts
  return `${k.padEnd(40)} ${String(t.triangles).padStart(6)} ${String(t.maps.length).padStart(2)}(${String(Math.max(0, ...t.maps.map(m => m[0]))).padStart(4)}) ${String(t.material_maps.relief).padStart(6)} ${String(t.joints).padStart(6)} ${String(t.clips.length).padStart(5)} | ${f3(d.full.fine)} ${f3(d.full.middle)} ${f3(d.full.large)} ${pc(d.full.busy)} ${pc(d.full.rest)} | ${f3(d.clay.fine)} ${f3(d.clay.middle)} | ${f3(d.relief.fine)} | ${f3(d.colour.fine)} ${f3(d.colour.middle)} | ${f3(c.dark)} ${f3(c.mid)} ${f3(c.light)} ${f3(c.saturation)} ${pc(c.strong)} ${c.hues} | ${pc(t.uv_square_covered)} | ${v.painted.left.toFixed(2)} ${v.painted.up.toFixed(2)} ${v.painted.front.toFixed(2)}` })
fs.writeFileSync(`${out}/table.txt`, [head, ...rows].join('\n') + '\n')
