// node --test --test-force-exit tools/agent/test/beasts.test.mjs: an animal is looked at, checked, filmed and exported like a person, from words, a ready name or a saved recipe.
import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT, Session } from '../core.mjs'; import { paged } from '../make.mjs'
import { load } from '../png.mjs'

const at = n => join(ROOT, 'build', `beasts-test-${process.pid}.${n}`), png = at('png'), txt = at('txt'), glb = at('glb'); after(() => { for (const f of [png, txt, glb]) rmSync(f, { force: true }) })
const bones = (...a) => { const r = spawnSync(join(ROOT, 'tools/bones'), ['character', ...a], { cwd: ROOT, encoding: 'utf8' }); return { code: r.status, text: `${r.stdout}${r.stderr}` } }

test('a saved animal goes through sheet, check and text', () => {
  const d = bones('describe', 'a brown cow', '--save', txt, '--out', png); assert.equal(d.code, 0, d.text); assert.match(readFileSync(txt, 'utf8'), /^beast form=cattle/m)
  const s = bones('sheet', txt, '--out', png); assert.equal(s.code, 0, s.text)
  const c = bones('check', txt); assert.equal(c.code, 0, c.text); assert.match(c.text, /triangles near, middle and far/); assert.match(c.text, /a leg is [\d.]+ pixels/)
  assert.match(bones('text', txt).text, /form=cattle/)
})
test('one animal has sixteen pictures, four across, two of them at 40 pixels', () => { const r = bones('sheet', 'a wolf', '--size', '110x90', '--out', png); assert.equal(r.code, 0, r.text); const im = load(png); assert.deepEqual([im.w, im.h], [4 * 110 + 12, 4 * 90 + 12]) })
test('words, ready animals and people stand on one sheet', () => { const r = bones('sheet', 'black cat, heron, ranger', '--view', 'side', '--size', '100x100', '--bare', '--out', png); assert.equal(r.code, 0, r.text); assert.deepEqual([load(png).w, load(png).h], [300, 100]) })
test('an animal walks, also uphill, and does its own moves on film', () => { for (const m of ['walk', 'uphill', 'pounce']) { const r = bones('film', 'a wolf', '--move', m, '--frames', '2', '--size', '100x80', '--out', png); assert.equal(r.code, 0, r.text) } const no = bones('film', 'a wolf', '--move', 'wave', '--out', png); assert.notEqual(no.code, 0); assert.match(no.text, /pounce/) })
test('an exported animal has its skeleton, and clips that end where they begin', () => {
  const r = bones('export', 'a wolf', '--save', glb); assert.equal(r.code, 0, r.text); assert.match(r.text, /3 clips/)
  const b = readFileSync(glb), j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString()), bin = 28 + b.readUInt32LE(12)
  assert.deepEqual(j.animations.map(a => a.name), ['stand', 'walk', 'run']); assert.ok(j.skins[0].joints.length > 30)
  for (const a of j.animations) for (const s of a.samplers) { const k = j.accessors[s.output], v = j.bufferViews[k.bufferView], n = { VEC3: 3, VEC4: 4 }[k.type], at = (i, c) => b.readFloatLE(bin + (v.byteOffset ?? 0) + (k.byteOffset ?? 0) + (i * n + c) * 4); let same = 0, turned = 0; for (let c = 0; c < n; c++) { same += Math.abs(at(0, c) - at(k.count - 1, c)); turned += Math.abs(at(0, c) + at(k.count - 1, c)) } assert.ok(Math.min(same, n === 4 ? turned : 9) < 0.01, `${a.name}: a joint jumps by ${same}`) }
})
test('a game with a person in it is not made of an animal', () => { const r = bones('new', 'beasts_test_never', '--say', 'beast form=canine'); assert.notEqual(r.code, 0); assert.match(r.text, /sheet "red fox"/) })
test('the studio in the browser build, as Windows takes it, draws a recipe from a file and hands the picture over', async () => {
  const ctx = { session: new Session(`beasts-${process.pid}`) }; writeFileSync(txt, '=== guard\nlook facet\nwear tunic\n=== smith\nlook facet\nwear apron\n')
  try {
    const r = await paged(ctx, 'character', { RECIPE: txt, OUT: png, CELLS: '0/front,1/side', COLS: '2', BONES_SIZE: '120x160' }, 120000); assert.doesNotMatch(r.text, /^wrong/m)
    const im = load(png), tones = new Set(); assert.deepEqual([im.w, im.h], [240, 160]); for (let i = 0; i < im.px.length; i += 4) tones.add(im.px.readUIntBE(i, 3)); assert.ok(tones.size > 200, `${tones.size} colours`)
  } finally { rmSync(ctx.session.dir, { recursive: true, force: true }) }
})
