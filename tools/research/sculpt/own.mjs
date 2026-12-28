#!/usr/bin/env node
// own.mjs FILE.glb[@WORD…] [height=1.8] [kind=figure|ship|building|piece|small] [plates=chest,greave,…] [out=DIR]: what a maker may ask of their OWN model, without any original.
// Open edges and holes one looks into, parts that touch nothing, plates that stretch in the clips, the size of a texel, light with a direction
// painted into colour, a pattern that repeats, and the guards of the judge. Lines that begin with ! want mending, lines with - are to be looked at.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { TOOL, variant, yieldToMeasuring, pic } from './lib/shots.mjs'
import { Img } from './lib/png.mjs'
import { detail, colour, painted, repeats } from './lib/measure.mjs'

const args = process.argv.slice(2), opt = Object.fromEntries(args.filter(a => /^[a-z]+=/.test(a)).map(a => a.split(/=(.*)/s).slice(0, 2))), spec = args.find(a => !/^[a-z]+=/.test(a))
if (!spec) { console.log('own.mjs FILE.glb[@WORD…] [height=1.8] [kind=figure|ship|building|piece|small] [plates=PART,PART] [out=DIR]'); process.exit(1) }
const [file, ...words] = spec.split('@'), v = variant(words.join('@')), f = v.fault ? `+${v.fault}` : '', p = v.pose ? `,${v.pose}` : ''
const dir = opt.out || fs.mkdtempSync(path.join(os.tmpdir(), 'sculpt-own-'))
fs.mkdirSync(dir, { recursive: true })
yieldToMeasuring()
const shots = ['full', 'clay', 'colour', 'normal'].flatMap(m => [`${dir}/${m}.png,${m}${f},35,8,1,0,768${p}`, `${dir}/${m}-back.png,${m}${f},215,8,1,0,768${p}`])
const out = execFileSync(TOOL, [file, '--form', ...shots], { encoding: 'utf8', maxBuffer: 1 << 26 }).split('\n')
const facts = JSON.parse(out.find(l => l.startsWith('{'))), form = out.slice(out.findIndex(l => l.startsWith('form: ')))
const say = [], tall = +opt.height || facts.size[1], plates = (opt.plates || '').split(',').filter(Boolean)
const both = m => ['', '-back'].map(s => pic(dir, m + s)), size = im => { const b = im.box(); return b ? Math.max(b[2] - b[0], b[3] - b[1]) : im.w }
const mean = (m, k) => both(m).map(im => detail(im, size(im))[k]).reduce((a, b) => a + b, 0) / 2
say.push(`${path.basename(file)}: ${facts.triangles} triangles, ${facts.maps.length} maps (${facts.maps.map(m => m[0]).join(', ')}), relief ${facts.material_maps.relief}, roughness ${facts.material_maps.orm}, ${facts.joints} joints, ${facts.clips.length} clips, ${(facts.bytes / 1e6).toFixed(1)} MB`)
// What kind of thing it is decides the limit: kind=figure, ship, building or small; without the word, a model with joints is a figure and any other a ship or building.
const kind = opt.kind || (facts.joints > 0 ? 'figure' : 'ship'), most = { figure: 25000, ship: 30000, building: 30000, piece: 12000, small: 5000 }[kind] || 30000
if (facts.triangles > most) say.push(`! ${facts.triangles} triangles: a ${kind} may have ${most} (a figure 25,000, a ship or building 30,000, a main piece such as a weapon or a trophy 12,000, a small thing 5,000; say which with kind=)`)
if (!facts.material_maps.relief || !facts.material_maps.orm) say.push('! no relief or no roughness map: both must be maps of the file, so that it answers a moving light')
// Texels.
const mm = facts.texel_in_heights.map(t => t * tall * 1000)
say.push(`${mm[0] > 1.6 && kind === 'figure' ? '!' : ' '} a texel is ${mm[0].toFixed(2)} mm in the middle and ${mm[1].toFixed(2)} mm where it is coarsest (nine tenths of the surface are finer), at a height of ${tall.toFixed(2)} m; a figure wants 1.6 mm or less with one set of 2,048. ${(facts.uv_square_covered * 100).toFixed(0)} % of the square of coordinates is in use${facts.surface_without_map > 0.01 ? `; ${(facts.surface_without_map * 100).toFixed(0)} % of the surface has no colour map` : ''}`)
// Open edges, and what the engine's own check finds.
const open = [...facts.open_edge_by_part].sort((a, b) => b[1] - a[1])
say.push(`${facts.open_edge_in_heights > 5 ? '-' : ' '} open edge (edges that one triangle has alone): ${facts.open_edge_in_heights.toFixed(1)} heights of the model${open.length ? `; most in ${open.slice(0, 8).map(o => `${o[0]} ${o[1].toFixed(1)}`).join(', ')}` : ''}. A closed body has none; cloth and cards have them by right`)
for (const l of form.slice(1)) if (/^[!-] /.test(l)) say.push(l.replace(/^- (\d+ open edges)/, '  $1'))
// Plates in motion.
const moved = facts.stretch_by_part.filter(q => q[1] > 0.02).sort((a, b) => b[1] - a[1])
if (!facts.clips.length) say.push('- no clip: nothing can be said about plates in motion')
else {
  say.push(`  in its clips these parts change the length of an edge by more than 2 %: ${moved.length ? moved.map(q => `${q[0]} ${(q[1] * 100).toFixed(0)} %`).join(', ') : 'none'} (share of the part's surface, in its worst clip)`)
  for (const q of moved) if (plates.some(n => q[0].toLowerCase().includes(n.toLowerCase()))) say.push(`! the plate ${q[0]} bends: ${(q[1] * 100).toFixed(0)} % of it stretches by more than 2 %; weigh it to one joint`)
  if (!plates.length && moved.length) say.push('- name your plates with plates=PART,PART and a plate among these is told as a fault')
  for (const c of facts.stretch) if (c[3] > 0.1) say.push(`- clip ${c[0]}: ${(c[3] * 100).toFixed(0)} % of the surface stretches by more than 15 %`)
}
// Paint.
const pl = painted(both('colour'), both('normal')), worst = Math.max(...Object.values(pl).map(Math.abs))
say.push(`${worst > 0.3 ? '-' : ' '} light with a direction painted into colour: left ${pl.left.toFixed(2)}, up ${pl.up.toFixed(2)}, front ${pl.front.toFixed(2)} (lit clay gives 0.6 to 0.8; over 0.3 is looked at; a roof or moss on top counts too)`)
const col = colour(pic(dir, 'colour')), fine = mean('full', 'fine'), middle = mean('full', 'middle'), clay = mean('clay', 'fine')
say.push(`${fine < 0.035 ? '!' : ' '} detail with maps: fine ${fine.toFixed(3)}, middle ${middle.toFixed(3)}; as clay fine ${clay.toFixed(3)} (under 0.035 with maps a figure, ship, vehicle or building is bare)`)
say.push(`${col.saturation > 0.35 ? '-' : ' '} colour: mean saturation ${col.saturation.toFixed(2)}, strong colour on ${(col.strong * 100).toFixed(0)} % of the surface, light from ${col.dark.toFixed(2)} to ${col.light.toFixed(2)} (released figures: 0.09 to 0.21, 1 to 4 %, 0.03 to 0.57)`)
const rep = both('colour').map(repeats).sort((a, b) => b.peak - a.peak)[0]
say.push(`  a pattern that comes again: ${rep.peak.toFixed(2)} at a shift of ${(rep.shift * 100).toFixed(0)} % of the size (no verdict: long straight panel lines count as much as even bricks)`)
console.log(say.join('\n'))
fs.writeFileSync(`${dir}/own.txt`, say.join('\n') + '\n')
if (!opt.out) fs.rmSync(dir, { recursive: true, force: true })
