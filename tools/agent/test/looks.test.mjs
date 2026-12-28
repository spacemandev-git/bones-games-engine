// node --test tools/agent/test/looks.test.mjs: the looks for running games in library/styles, as text: faults that only a shader compiler of one browser would find, or nobody.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT } from '../core.mjs'

const LIB = join(ROOT, 'library/styles'), text = f => readFileSync(join(LIB, f), 'utf8'), names = (t, r) => [...t.matchAll(r)].map(m => m[1])
const engine = ['game', 'camera'].map(f => readFileSync(join(ROOT, `engine/style/${f}.blood`), 'utf8')).join('\n'), known = [...names(engine, /^"?([a-z]+)\|[nc]\|/gm), 'ground', 'paper', 'ink', 'main', 'second', 'accent', 'light', 'dark']
/// The text of a shader with all that it takes in.
const full = (f, seen = []) => { assert.ok(!seen.includes(f), `${f} takes itself in`); return text(f).replace(/^\/\/@with +(\S+)$/gm, (_, w) => { assert.ok(existsSync(join(LIB, w)), `${f}: there is no ${w}`); return full(w, [...seen, f]) }) }
const looks = readdirSync(LIB).filter(f => f.endsWith('.style') && /^(game|camera)\b/m.test(text(f))).map(f => f.slice(0, -6))

test('there are looks, and the engine\'s settings were found', () => { assert.ok(looks.length >= 11, looks.join()); assert.ok(known.includes('calm') && known.includes('warm') && known.includes('bend'), known.join()) })
for (const l of looks) test(l, () => {
  const s = text(`${l}.style`), code = full(`${names(s, /^(?:game|camera)\b.*\bshader=([a-z0-9-]+)/gm)[0]}.wgsl`), own = names(s, /^own ([a-z]+)=/gm)
  for (const m of s.matchAll(/^own ([a-z]+)=(-?[\d.]+) (-?[\d.]+) (-?[\d.]+) (\S.*)$/gm)) assert.ok(+m[3] <= +m[2] && +m[2] <= +m[4], `${m[1]} lies outside of its bounds`)
  const used = new Set(names(code, /\bLOOK_([A-Z]+)\b/g).map(n => n.toLowerCase()))
  for (const n of used) assert.ok(known.includes(n) || own.includes(n), `LOOK_${n.toUpperCase()} is no setting`)
  // `strength` is taken off the others before a shader sees them.
  for (const n of own) if (n !== 'strength') assert.ok(used.has(n), `nothing reads the setting ${n}`)
  // The text stands in every shader of a game: a plain name would clash with one of theirs.
  for (const n of names(code, /\bfn\s+(\w+)/g)) assert.match(n, /^(look|hand|ink)_/, `${n} needs a prefix of its own`)
  const [drawn, shot = ''] = code.split('//@shot'), light = drawn.split('//@page')[0], page = drawn.split('//@page')[1] ?? ''
  if (/^camera\b/m.test(s)) assert.match(shot, /\bfn look_shot\(q: Shot\) -> vec3f/, 'a camera has a function look_shot behind //@shot')
  for (const half of [light, page, shot]) { const fns = names(half, /\bfn\s+(\w+)/g); assert.equal(new Set(fns).size, fns.length, 'a function is there twice') }
  for (const half of [page, shot]) assert.doesNotMatch(half, /\bbones[._]/, 'a finished picture knows nothing of the world')
  // Chrome refuses derivatives behind an `if` unless the function says that it means them.
  for (const m of code.matchAll(/^(.*?)\bfn\s+(\w+)[^\n]*(?:\n(?!\}|.*\bfn\s).*)*/gm)) if (/\b(fwidth|dpd[xy])\w*\(/.test(m[0])) assert.match(m[1], /derivative_uniformity/, `${m[2]} takes derivatives`)
})

// A look is not told that somebody is made of planes: it knows them by how matt they are, a number of engine/figure. Whoever moves one of the two must move the other.
test('looks know people of planes by the roughness that engine/figure gives them', () => {
  const figure = f => readFileSync(join(ROOT, `engine/figure/${f}.blood`), 'utf8'), body = (t, name) => t.match(new RegExp(`^fn ${name}\\([^]*?^}`, 'm'))?.[0] ?? assert.fail(`engine/figure has no ${name} any more: this test must learn where the materials are`)
  const rough = t => names(t, /\brough: ([\d.]+)/g).map(Number), flat = rough(body(figure('facet_body'), 'flat_materials'))[0]
  const [least] = names(text('faces.wgsl'), /fn look_mark_planes\(q: Ink\) -> bool \{[^}]*\bq\.rough > ([\d.]+)/g).map(Number), near = text('hand.wgsl').match(/fn hand_person\([^\n]*abs\(q\.rough - ([\d.]+)\) < ([\d.]+)/)?.slice(1).map(Number)
  // Skin and hair of painted and lifelike people, the first and the sixth of each list, and strands: the rules for planes are not for them.
  const weave = figure('weave'), soft = ['materials', 'painted_materials'].flatMap(n => { const r = rough(body(weave, n)); return [r[0], r[5]] }).concat(rough(body(weave, 'strand_material'))[0])
  assert.ok(flat && least && near && soft.length === 5 && soft.every(Boolean), `not found: ${flat}, ${least}, ${near}`)
  // A picture of the scene may keep roughness in 8 bits.
  assert.ok(flat > least + 1 / 255, `flat_materials in facet_body.blood says ${flat}, look_mark_planes in faces.wgsl asks for more than ${least}: no look would know a face of planes`)
  assert.ok(Math.abs(flat - near[0]) < near[1] - 1 / 510, `flat_materials in facet_body.blood says ${flat}, hand_person in hand.wgsl asks for ${near[0]}: clothes of people of planes would be things`)
  for (const r of soft) assert.ok(r + 1 / 255 < least, `weave.blood has skin or hair of ${r}, which looks take for planes from ${least}`)
  // One place asks for it. A number of its own in another look would be forgotten.
  for (const f of readdirSync(LIB).filter(f => f.endsWith('.wgsl') && f !== 'faces.wgsl' && f !== 'hand.wgsl')) assert.doesNotMatch(text(f), /\bq\.rough *[<>]=? *0?\.9|step\( *0?\.9\d*, *q\.rough/, `${f}: ask look_mark_planes`)
})
