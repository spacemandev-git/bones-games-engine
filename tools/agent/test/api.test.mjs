// What `bones api` tells: against the compiler, name by name; within one reading; and found by plain words.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { all, api, apiOp, finds, list, parse } from '../api.mjs'
import { ROOT, exec } from '../core.mjs'

const last = n => n.split('.').at(-1), packs = () => Object.values(all().by).filter(p => !p.lib)

test('a source file is read as the compiler reads it', () => {
  const { ns, items } = parse('/// The package.\nnamespace a.b\n\nconst HID: str = """\npub fn fake() {}\n"""\n//# Making\n/// Makes one.\n/// Twice.\npub fn T.new<X: Y>(\n    s: str = "}{",\n    f: |u32| -> () from {},\n) -> T needs { rhi.Host } fails { Bad } { T { x: 1 } }\n//#\n/// What it is.\n@derive(Copy) pub struct T {\n    /// In metres. // not feet\n    pub x: f32 = 1.0 // a remark\n    own: u8\n    pub m: Map<str, (u32, u32)> = Map.new(), pub v: V = V { a: 1, b: "," }\n}\npub struct One { pub a: u32, pub b: str = "x, y" }\npub enum E { A, B(u32, str) }\npub const L: [str; 2] = ["a",\n    "b"]\npub trait R { fn go(mut s: Self)\n    /// Ends.\n    fn end(s: Self) -> bool { true }\n}\n')
  assert.equal(ns, 'a.b'); assert.deepEqual(items.map(x => x.name), ['T.new', 'T', 'One', 'E', 'L', 'R'])
  const [make, t, one, e, l, r] = items; assert.equal(make.sig, 'pub fn T.new<X: Y>( s: str = "}{", f: |u32| -> () from {}, ) -> T needs { rhi.Host } fails { Bad }'); assert.equal(make.part, 'Making'); assert.equal(make.doc, 'Makes one.\nTwice.')
  assert.equal(t.part, ''); assert.deepEqual(t.fields.map(f => [f.name, f.pub, f.type, f.def, f.doc]), [['x', true, 'f32', '1.0', 'In metres. // not feet'], ['own', false, 'u8', undefined, ''], ['m', true, 'Map<str, (u32, u32)>', 'Map.new()', ''], ['v', true, 'V', 'V { a: 1, b: "," }', '']])
  assert.deepEqual(one.fields.map(f => f.def), [undefined, '"x, y"']); assert.deepEqual(e.fields.map(f => f.text), ['A', 'B(u32, str)']); assert.match(l.sig, /"b"\]$/); assert.deepEqual(r.fields.map(f => [f.text, f.doc]), [['fn go(mut s: Self)', ''], ['fn end(s: Self) -> bool', 'Ends.']])
})

test('every public name of every package is in its list, as the compiler has it', async () => {
  const r = await exec('tools/blood', ['map', 'engine', 'organs', '--sig', '--all', '--json'], { limit: 1 << 26 }); assert.equal(r.code, 0, r.err)
  const mine = new Map(), full = {}, short = {}, words = t => new Set(t.match(/[\w#]+/g)), missing = [], other = []; let n = 0
  for (const p of packs()) { for (const x of p.items) mine.set(`${x.file} ${p.name}.${x.name}`, x); full[p.name] = words(list(p, true)); short[p.name] = words(list(p)) }
  for (const s of JSON.parse(r.out).sigs) if (/^(@\S+ )*pub /.test(s.sig) && !/_tests\.blood$/.test(s.file)) {
    n++; const pkg = s.name.split('.')[0], x = mine.get(`${s.file} ${s.name}`); if (!x || !full[pkg].has(last(s.name)) || !short[pkg].has(last(s.name))) { missing.push(s.name); continue }
    if (s.kind === 'fn' && x.sig.replace(/\s/g, '') !== s.sig.replace(/\s/g, '')) other.push(`${s.name}: ${x.sig}, not ${s.sig}`)
  }
  assert.ok(n > 6000, `${n} public names`); assert.deepEqual(missing, []); assert.deepEqual(other, [])
  for (const d of readdirSync(join(ROOT, 'engine'))) if (existsSync(join(ROOT, 'engine', d, 'package.blood'))) assert.match(api([d]), /^\w+: /, d)
})

test('a package fits one reading, and says what it leaves out', () => {
  for (const p of packs()) assert.ok(list(p).length < 21000, `${p.name}: ${list(p).length} characters`)
  const kit = api(['kit']), games = readdirSync(join(ROOT, 'games')).filter(g => /^(starter|start_)/.test(g)).flatMap(g => readdirSync(join(ROOT, 'games', g)).filter(f => f.endsWith('.blood')).map(f => readFileSync(join(ROOT, 'games', g, f), 'utf8'))).join('\n')
  assert.match(kit, /comments of \d+ less used names are left out: .*--all/); assert.match(kit, /Dep \{ name: "kit", caps: \[\.Scheduler\] \}/); assert.match(kit, /\n {4}camera: str = "orbit" {2}\/\/ A `seq\.RigDesc` as text/); assert.match(kit, /\nKit\.open\(move d: KitDesc\) -> Kit {2}\[RP\]/); assert.match(kit, /\n\.begin\(\) -> bool {2}\[RP\]/); assert.match(kit, /\n- Sound, shaking pads and effects:\n/); assert.ok(api(['kit'], true).length > kit.length)
  // What a starter uses is never among the names that are only for the engine.
  for (const p of packs()) for (const x of p.items) if (x.inside && !x.name.includes('.')) assert.ok(!new RegExp(`(?<![\\w.])${p.name}\\.${x.name}\\b`).test(games), `${p.name}.${x.name}`)
  assert.match(api(), /\n {2}kit +the wiring/); assert.match(api(['input']), /^app: /, 'the names of input begin with app')
})

test('a name is told in full, a field leads to its type, and a wrong name to the nearest', () => {
  const looks = [...readFileSync(join(ROOT, 'engine/ui/theme.blood'), 'utf8').matchAll(/^theme (\w+)/gm)].map(m => m[1]), told = api(['kit.KitDesc']); assert.ok(looks.length > 3); for (const t of looks) assert.ok(told.includes('`' + t + '`'), t)
  const two = api(['kit.KitDesc', 'Ui.title_screen']); assert.match(two, /gets a button\. False for games/); assert.match(two, /\n {4}players: u32 = 1\n\}/); assert.match(two, /fn Ui\.title_screen\(mut u: Ui, name: str/); assert.match(two, /In a game: .*title_screen\(/)
  assert.match(api(['KitDesc.camera']), /^# kit\.KitDesc/); assert.match(api(['g.k.ui.title_screen']), /^# ui\.Ui\.title_screen/); assert.match(api(['ui.Theme']), /ui\.ButtonLook: Flat \| Gradient/); assert.match(api(['begin']), /is the name of \d+ things/); assert.match(api(['math.Vec3']), /a library of Blood/)
  for (const [bad, good] of [['Ui.title_scren', /ui\.Ui\.title_screen\(/], ['phys.World.raycast', /phys\.World\.ray\(/], ['kit.KitDescr', /kit\.KitDesc /], ['std.Vec', /blood guide std/], ['zzzzqqqq', /--find/]]) assert.throws(() => api([bad]), e => e.refusal && good.test(e.message), bad)
  assert.match(api(['kit.KitDesc', 'kit.nothing_like']), /there is no public name "kit\.nothing_like"/)
})

test('plain words find the name', () => {
  const wishes = { 'draw a line on the screen': /ui\.Canvas\.line\(/, 'hurt the player': /Health\.hurt/, 'enemy follows the player': /kit\.Chaser/, 'explosion with particles': /Kit\.burst/, 'how high is the ground': /\.height\(/, 'dig a hole in blocks': /Voxels\.dig/, 'button on the screen for touch': /touch_button/, 'invite friends online': /invite/, 'walk and jump': /Hero\.step/, 'load a sprite sheet': /art\.|sprite\.Sheet/, 'health bar': /Ui\.bar|hearts/, 'find a path round walls': /way|path|route/, 'drive a car': /kit\.Ride|Car/, 'collect coins': /Level\.take/, 'add a lamp': /Kit\.light/, 'split screen for two players': /turn_to|Split/, 'load a level from a file': /Level\.open/, 'score at the end': /Kit\.over|results_screen/, 'save the game': /logic\.save\b/, 'camera from above': /RigKind|KitDesc/, 'pause menu': /pause_screen|ui\.Pause/ }
  for (const [w, r] of Object.entries(wishes)) assert.ok(finds(w).split('\n').slice(0, 8).some(l => r.test(l.split('  //')[0])), `${w}:\n${finds(w)}`)
  assert.throws(() => finds('zzzzqqqq'), e => e.refusal); assert.match(apiOp.run({}, { find: 'draw\na line' }).text, /line/)
})
