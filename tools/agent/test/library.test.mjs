// node --test --test-force-exit tools/agent/test/library.test.mjs: the shared library, by itself and over the protocol. Needs no display.
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { createInterface } from 'node:readline'
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT } from '../core.mjs'
import { load } from '../png.mjs'
import { KINDS, find, hashOf, index, written } from '../library.mjs'

const dir = join(ROOT, 'build/library-test'), assets = join(ROOT, 'games/agent_demo/assets'), had = existsSync(assets), wait = new Map(); let p, id = 0
const ask = (method, params) => new Promise(ok => { wait.set(++id, ok); p.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n') })
const tool = async (name, args) => { const r = (await ask('tools/call', { name, arguments: args })).result; return { bad: r.isError, text: r.content[0].text, pictures: r.content.filter(c => c.type === 'image').length } }
const assetsOp = (what, args) => tool('assets', { do: what, ...args })
before(async () => {
  mkdirSync(dir, { recursive: true }); p = spawn(join(ROOT, 'tools/bones'), ['mcp'], { stdio: ['pipe', 'pipe', 'inherit'] }); createInterface(p.stdout).on('line', l => { const m = JSON.parse(l); wait.get(m.id)?.(m) })
  await ask('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'test', version: '1' } })
})
after(() => { p.stdin.end(); rmSync(dir, { recursive: true, force: true }); if (!had) rmSync(assets, { recursive: true, force: true }) })

test('the index is up to date, and every entry has a file, words and a picture', () => {
  const all = index(), least = { models: 60, materials: 60, decals: 20, effects: 25, sounds: 80, tunes: 6 }
  for (const [kind, { end }] of Object.entries(KINDS)) {
    const l = all.filter(e => e.kind === kind), names = readdirSync(join(ROOT, 'library', kind)).filter(f => f.endsWith(end)).map(f => f.slice(0, -end.length)).sort(), w = written(kind); assert.ok(l.length >= least[kind], kind); assert.deepEqual(l.map(e => e.name), names)
    for (const e of l) {
      assert.equal(hashOf(kind, e.name, w[e.name].view), e.hash, `${kind}/${e.name} changed: bones assets index`)
      assert.deepEqual([e.about, e.words], [w[e.name].about, w[e.name].words], `${kind}/${e.name}: bones assets index`); assert.ok(e.words.length > 2 && e.about.length > 8 && e.title, e.name); assert.ok(kind === 'models' ? e.triangles > 0 && e.size.every(x => x > 0) : kind === 'materials' || kind === 'decals' ? e.size > 0 : e.seconds > 0, e.name)
      const im = load(join(ROOT, 'library/thumbs', kind, e.name + '.png')); assert.equal(im.w, 192, e.name); assert.ok(new Set(im.px).size > 8, `${e.name} is empty`)
    }
    assert.ok(existsSync(join(ROOT, 'library/thumbs', kind + '.png')))
  }
  const size = d => readdirSync(d, { withFileTypes: true }).reduce((s, f) => s + (f.isDirectory() ? size(join(d, f.name)) : statSync(join(d, f.name)).size), 0); assert.ok(size(join(ROOT, 'library/thumbs')) < 6.5e6)
})
test('plain words find what is meant', () => {
  const top = (q, n = 5) => find(index(), q).slice(0, n).map(h => `${KINDS[h.entry.kind].one} ${h.entry.name}`)
  for (const [q, ...want] of [['something to sit on', 'model chair', 'model bench', 'model stool'], ['a place to sleep', 'model bed'], ['rain sound', 'sound drizzle_loop', 'sound storm_rain_loop'], ['noise of a crowd', 'sound tavern_loop'], ['footsteps in snow', 'effect snow_step', 'sound step_snow'], ['footprints on the ground', 'decal footprint'], ['blood on the wall', 'decal blood_drips', 'decal blood_splash'], ['skid marks', 'decal tyre_track'], ['wooden box', 'model crate', 'model chest'], ['castle wall texture', 'material dungeon_wall'], ['Sci-Fi weapon', 'model turret'], ['particles for picking up a coin', 'effect pickup_glint'], ['the player gets hurt', 'sound player_hurt'], ['lanterrn', 'model lantern']]) for (const w of want) assert.ok(top(q).includes(w), `${q}: ${top(q)}`)
  assert.equal(top('car')[0], 'model car'); assert.deepEqual(find(index(), 'qqqq'), []); assert.deepEqual(find(index(), 'something for the'), []); assert.ok(find(index(), 'rain sound').every(h => h.entry.kind === 'sounds')); assert.equal(find(index(), 'materials').length, index().filter(e => e.kind === 'materials').length)
})
test('search and show answer with words and a picture over the protocol', async () => {
  const t = (await ask('tools/list')).result.tools.find(t => t.name === 'assets'); assert.deepEqual(t.inputSchema.required, ['do']); assert.ok(!t.annotations?.readOnlyHint)
  const r = await assetsOp('search', { say: 'something to sit on' }); assert.ok(!r.bad, r.text); assert.match(r.text, /model stool: .* triangles\)/); assert.equal(r.pictures, 1)
  const none = await assetsOp('search', { what: 'qqqq' }); assert.ok(none.bad); assert.match(none.text, /Do: try other words/)
  const s = await assetsOp('show', { what: 'crate' }); assert.match(s.text, /model file=crate\.txt/); assert.equal(s.pictures, 1); assert.match((await assetsOp('show', { what: 'crat' })).text, /did you mean crate/); assert.match((await assetsOp('show', { what: 'blast_small' })).text, /say which: "effect blast_small"/); assert.match((await assetsOp('show', { what: 'sound blast_small' })).text, /k\.hear\("blast_small"\)/)
  assert.equal((await assetsOp('sheet', { what: 'sounds' })).pictures, 1); assert.equal((await assetsOp('sheet', { what: 'songs' })).pictures, 1); assert.ok((await assetsOp('sheet', { what: 'poems' })).bad); assert.ok((await assetsOp('show', {})).bad)
})
test('use copies into a game once and never over changes', async () => {
  const f = join(assets, 'barrel.txt'); rmSync(f, { force: true }); const a = await assetsOp('use', { what: 'barrel agent_demo' }); assert.ok(!a.bad, a.text); assert.match(a.text, /copied: games\/agent_demo\/assets\/barrel\.txt[\s\S]*model file=barrel\.txt/); assert.deepEqual(readFileSync(f), readFileSync(join(ROOT, 'library/models/barrel.txt')))
  assert.match((await assetsOp('use', { what: 'barrel agent_demo' })).text, /already there/); writeFileSync(f, 'mine'); const c = await assetsOp('use', { what: 'barrel agent_demo' }); assert.ok(c.bad); assert.match(c.text, /differs/); assert.equal(readFileSync(f, 'utf8'), 'mine'); rmSync(f)
  for (const [what, re] of [['barrel', /a name and a game/], ['barrel nope', /no game "nope"/], ['../../etc/passwd agent_demo', /the library has no/]]) { const r = await assetsOp('use', { what }); assert.ok(r.bad); assert.match(r.text, re) }
})
test('the cost of a model is told by part, at the levels asked for', async () => {
  const r = await tool('model', { do: 'check', what: 'stool', lods: '1,0.2' }); assert.ok(!r.bad, r.text); assert.match(r.text, /part +triangles +at 0\.2 +textures\n/); assert.match(r.text, /^leg x4 +\d+ +\d+ +\d+ KB/m); assert.match(r.text, /^all +\d+/m)
  assert.ok((await tool('model', { do: 'lods', what: 'stool', lods: '0.2,5' })).bad)
})
test('assets check judges the shape of a finished file, in every kind of file that comes in', async () => {
  const stand = 'model stand\nbase: box (0.6,0.05,0.6) at=(0,0.025,0) bevel=0 mat=oak\npost: cylinder 0.05 0.6 at=(0,0.35,0) bevel=0 mat=steel\n', at = n => `build/library-test/${n}`
  const file = async (n, more) => { writeFileSync(join(dir, n + '.txt'), stand + more + '\n'); const r = await tool('model', { do: 'export', what: at(n + '.txt'), save: at(n + '.glb') }); assert.ok(!r.bad || existsSync(join(dir, n + '.glb')), r.text); return assetsOp('check', { what: at(n + '.glb') }) }
  const good = await file('stand', ''); assert.ok(!good.bad, good.text); assert.match(good.text, /stand\.glb: format correct, shape sound/)
  for (const end of ['obj', 'stl', 'ply', 'fbx']) { const c = await assetsOp('convert', { what: at('stand.glb'), save: at('stand.' + end) }); assert.ok(!c.bad, c.text); const r = await assetsOp('check', { what: at('stand.' + end) }); assert.ok(!r.bad, r.text); assert.match(r.text, /format correct, shape sound\n  size 0\.6 x 0\.65 x 0\.6 m/) }
  for (const [n, more, says] of [['turned', 'flag: box (0.2,0.2,0.2) bevel=0 at=(0,0.75,0) mat=red flip=1', /! faces point inwards.*"flag"/], ['open', 'flag: mesh points=[(-0.1,0.65,-0.1),(0.1,0.65,-0.1),(0.1,0.65,0.1),(-0.1,0.65,0.1),(0,0.9,0)] faces=[(0,1,2),(0,2,3),(1,0,4),(2,1,4),(3,2,4)] mat=red', /! a hole in "flag"/], ['plane', 'flag: box (0.2,0.1,0.6) bevel=0 at=(0.2,0.05,0) mat=red', /! flicker, two colours in one plane/]]) { const r = await file(n, more); assert.ok(r.bad, r.text); assert.match(r.text, /format correct, shape with 1 fault/); assert.match(r.text, says) }
  writeFileSync(join(dir, 'broken.stl'), 'no triangles here'); const b = await assetsOp('check', { what: at('broken.stl') }); assert.ok(b.bad, b.text); assert.doesNotMatch(b.text, /format correct/); rmSync(join(dir, 'broken.stl'))
})
test('a model leaves as a file with levels and one texture, and the file verbs read it', async () => {
  const e = await tool('model', { do: 'export', what: 'stool', save: 'build/library-test/stool.glb', lods: '1,0.4', atlas: true }); assert.ok(!e.bad, e.text); assert.equal(e.pictures, 1); assert.equal(e.text.match(/1 materials.*reads back the same/g).length, 2, e.text)
  const f = 'build/library-test/stool.glb'; assert.match((await assetsOp('check', { what: f })).text, /format correct, shape sound/); assert.match((await assetsOp('info', { what: f })).text, /triangles/)
  const o = await assetsOp('convert', { what: f, save: 'build/library-test/stool.obj' }); assert.ok(!o.bad, o.text); assert.ok(existsSync(join(dir, 'stool.obj'))); const k = await assetsOp('pack', { what: 'build/library-test', save: 'build/library-test.pack' }); assert.ok(!k.bad, k.text); rmSync(join(ROOT, 'build/library-test.pack'))
  const x = await assetsOp('texture', { what: 'library/thumbs/materials/' + readdirSync(join(ROOT, 'library/thumbs/materials'))[0] + ' astc normal', save: 'build/library-test/t.ktx2' }); assert.ok(!x.bad, x.text); assert.match(x.text, /ASTC 4x4, \d+ levels/); assert.equal(readFileSync(join(dir, 't.ktx2')).toString('latin1', 1, 7), 'KTX 20')
  assert.match((await assetsOp('texture', { what: 'library/thumbs/materials.png dds', save: 'build/library-test/t.ktx2' })).text, /use bc, astc or etc2/)
  assert.ok((await tool('model', { do: 'export', what: 'stool', save: 'build/library-test/x.glb', lods: '1,7' })).bad); assert.match((await assetsOp('convert', { what: f, save: 'engine/x.obj' })).text, /not a place for assets/); assert.match((await assetsOp('info', { what: '/etc/passwd' })).text, /outside/); assert.ok((await assetsOp('convert', { what: f })).bad)
})
