// What `bones api` tells: against the compiler, name by name; within one reading; and found by plain words.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { all, api, apiOp, finds, list, parse, NONE, none } from '../api.mjs'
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
  for (const p of packs()) assert.ok(list(p).length < 6000 && list(p, true).length < 8000, `${p.name}: ${list(p).length} characters`)
  const kit = api(['kit']), games = readdirSync(join(ROOT, 'games')).filter(g => /^(starter|start_)/.test(g)).flatMap(g => readdirSync(join(ROOT, 'games', g)).filter(f => f.endsWith('.blood')).map(f => readFileSync(join(ROOT, 'games', g, f), 'utf8'))).join('\n')
  assert.match(kit, /what games use most is told most fully and the rest by name/); assert.match(kit, /Dep \{ name: "kit", caps: \[\.Scheduler\] \}/); assert.match(kit, /\n {4}camera: str = "orbit", /); assert.match(kit, /\nKit\.open\(move d: KitDesc\) -> Kit {2}\[RP\]/); assert.match(kit, /\n\.begin\(\) -> bool {2}\[RP\]/); assert.ok(api(['kit'], true).length > kit.length)
  // What a starter uses is never among the names that are only for the engine.
  for (const p of packs()) for (const x of p.items) if (x.inside && !x.name.includes('.')) assert.ok(!new RegExp(`(?<![\\w.])${p.name}\\.${x.name}\\b`).test(games), `${p.name}.${x.name}`)
  assert.match(api(), /\n {2}kit +the wiring/); assert.match(api(['input']), /^app: /, 'the names of input begin with app')
})

test('a name is told in full, a field leads to its type, and a wrong name to the nearest', () => {
  const looks = [...readFileSync(join(ROOT, 'engine/ui/theme.blood'), 'utf8').matchAll(/^theme (\w+)/gm)].map(m => m[1]), told = api(['kit.KitDesc.theme'], false, false); assert.ok(looks.length > 3); for (const t of looks) assert.ok(told.includes('`' + t + '`'), t)
  const two = api(['kit.KitDesc', 'Ui.title_screen']); assert.match(two, /\n {4}mouse_look: bool = true {2}\/\/ The mouse turns the camera/); assert.match(two, /\n {4}players: u32 = 1 {2}\/\/ Up to 4 play/); assert.match(two, /fn Ui\.title_screen\(mut u: Ui, name: str/); assert.match(two, /In a game: .*title_screen\(/)
  assert.match(api(['KitDesc.camera']), /^# kit\.KitDesc/); assert.match(api(['g.k.ui.title_screen']), /^# ui\.Ui\.title_screen/); assert.match(api(['ui.Theme']), /ui\.ButtonLook: Flat \| Gradient/); assert.match(api(['begin']), /is the name of \d+ things/); assert.match(api(['math.Vec3']), /a library of Blood/)
  for (const [bad, good] of [['Ui.title_scren', /ui\.Ui\.title_screen\(/], ['phys.World.raycast', /phys\.World\.ray\(/], ['kit.KitDescr', /kit\.KitDesc /], ['std.Vec', /blood guide std/], ['zzzzqqqq', /--find/]]) assert.throws(() => api([bad]), e => e.refusal && good.test(e.message), bad)
  assert.match(api(['kit.KitDesc', 'kit.nothing_like']), /there is no public name "kit\.nothing_like"/)
  // The same word in another form is nearer than a slip of the finger: there is no `translate`, there is `from_translation`.
  for (const [bad, good] of [['math.Mat4.translate', /these, or: .*\n {2}math\.Mat4\.from_translation\(/], ['math.Mat4.translation', /these, or: .*\n {2}math\.Mat4\.from_translation\(/], ['math.Mat4.rotate_y', /math\.Mat4\.from_rotation_y\(/], ['math.Vec3.len', /math\.Vec3\.length\(/]]) assert.throws(() => api([bad]), e => e.refusal && good.test(e.message), bad)
})

test('plain words find the name', () => {
  const wishes = { 'draw a line on the screen': /ui\.Canvas\.line\(/, 'hurt the player': /Health\.hurt/, 'enemy follows the player': /kit\.Chaser/, 'explosion with particles': /Kit\.burst/, 'how high is the ground': /\.height\(/, 'dig a hole in blocks': /Voxels\.dig/, 'button on the screen for touch': /touch_button/, 'invite friends online': /invite/, 'walk and jump': /Hero\.step/, 'load a sprite sheet': /art\.|sprite\.Sheet/, 'health bar': /Ui\.bar|hearts/, 'find a path round walls': /way|path|route/, 'drive a car': /kit\.Ride|Car/, 'collect coins': /Level\.take/, 'add a lamp': /Kit\.light/, 'split screen for two players': /turn_to|Split/, 'load a level from a file': /Level\.open/, 'score at the end': /Kit\.over|results_screen/, 'save the game': /logic\.save\b/, 'camera from above': /RigKind|KitDesc/, 'pause menu': /pause_screen|ui\.Pause/,
    'raycast': /phys\.World\.ray/, 'shoot a projectile': /phys\.World\.ray/, 'random number': /logic\.Rng\.new/, 'open a door': /Level\.slide/, 'day night cycle': /Kit\.wear/, 'can the enemy see the player': /Level\.hides/, 'pause the game': /Kit\.playing/, 'detect collision between player and coin': /Level\.take/ }
  for (const [w, r] of Object.entries(wishes)) assert.ok(finds(w).split('\n').slice(0, 8).some(l => r.test(l.split('  //')[0])), `${w}:\n${finds(w)}`)
  assert.throws(() => finds('zzzzqqqq'), e => e.refusal); assert.match(apiOp.run({}, { find: 'draw\na line' }).text, /line/)
})

test('a type by its name is told as one writes with it, within one reading, and several names share one answer', () => {
  const kit = api(['kit.Kit'], false, false); assert.ok(kit.length <= 3000, `kit.Kit takes ${kit.length} letters`)
  // What the short page of a game kind shows in use is named; the rest keeps its signature as far as one reading goes, the most used first,
  // and so does a call that only a part of the whole game shows: nobody may have asked for that part.
  for (const call of ['.light(l: gfx.Light)', '.hit(name: str, b: Hit) -> u32', 'ticks: u64 = 0', 'on the page with its use (bones guide third, first or side):', 'A call or field in full: bones api kit.Kit.NAME']) assert.ok(kit.includes(call), call)
  assert.match(kit, /on the page with its use[^]*\bended\b[^]*\bhear_at\b/); assert.doesNotMatch(kit, /\.hear_at\(name: str/)
  // A small type is whole; a call stays short and sends nobody on; a comment that says its name again is left out.
  const hero = api(['kit.Hero'], false, false); assert.match(hero, /hidden: bool = false {2}\/\/ In first person nobody sees it/); assert.match(hero, /\.learn_file\(mut k: Kit, name: str, file: str, how: Take\)/); assert.match(hero, /\blearn_whole\b/)
  assert.doesNotMatch(api(['kit.Hero.step'], false, false), /--more/); assert.match(api(['kit.Hero.step'], false, false), /\nNear: /)
  // One call is one reading, however many names it asks for: the calls first, and the types share the rest.
  const many = api(['kit.Kit', 'kit.Level', 'kit.Hero', 'ui.Ui', 'gfx.Light', 'mixer.Play', 'kit.KitDesc', 'ui.Area', 'gfx.Frame', 'gfx.Batch', 'phys.World', 'logic.Actions'], false, false); assert.ok(many.length <= 12500, `twelve names take ${many.length} letters`)
  const some = api(['kit.Level', 'kit.Hero', 'ui.Area'], false, false); assert.ok(some.length <= 5000, `three names take ${some.length} letters`); assert.equal(some.split('A call or field in full: bones api ').length, 2)
  for (const n of ['# kit.Kit', '# kit.Level', '# ui.Area', '# logic.Actions']) assert.ok(many.includes(n), n)
})

test('a name asked for alone comes with its whole comment, among many with the first sentence', () => {
  // What an argument means stands in the later sentences: `shown` of a dialogue, the words `hit` knows, what `rect_of` is for.
  for (const [n, says] of [['ui.Ui.dialogue', /`shown` is seconds since the line began\. Answers which reply was chosen/], ['kit.Kit.hit', /`name` is `light heavy critical shot blast/], ['ui.Ui.rect_of', /Use it to draw your own things there/]]) {
    const ask = names => apiOp.run({}, { names }).text, one = ask(n); assert.match(one, says, n); assert.ok(one.length < 2200, `${n}: ${one.length} letters`)
    const many = ask(`${n} kit.Hero.step kit.Level.take ui.Area`); assert.doesNotMatch(many, says, `${n} among four`)
  }
  assert.match(apiOp.run({}, { names: 'ui.Ui.dialogue ui.Ui.rect_of' }).text, /`shown` is seconds[^]*Use it to draw your own things/)
})
test('a wish for what is not there is told so, with the way by hand, until the engine has it', () => {
  for (const [w, says] of [['drag', /^Not there yet: dragging in the interface\. [^\n]*button_pressed\[1\]/], ['drag and drop a card onto a slot', /^Not there yet: dragging/], ['cool-down', /^Not there yet: a cool-down shown on a button or cell\. [^\n]*logic\.Cooldown\.of\(seconds\)/]]) assert.match(finds(w), says, w)
  // What is there is found by the words people have for it, also where the names do not hold them.
  for (const [w, r] of [['tooltip', /^ui\.Ui\.hint\(/], ['cool-down', /^logic\.Cooldown/m], ['cooldown of an ability', /^logic\.Cooldown/m], ['mouse pointer', /^app\.Input /], ['where is a widget on the screen', /^ui\.Ui\.rect_of\(/m]]) assert.match(finds(w), r, `${w}:\n${finds(w)}`)
  assert.doesNotMatch(finds('shake the camera'), /Not there yet/); assert.doesNotMatch(finds('drag of a parachute in the wind'), /^(?!Not there yet)[^]*Not there yet/)
  // Every name such a line gives is a name of the engine, and a call takes as many arguments as it is given.
  const { by } = all(), has = (p, t, n) => by[p].items.some(x => x.name === `${t}.${n}`) || by[p].items.find(x => x.name === t)?.fields.some(f => f.name === n)
  const owner = { u: ['ui', 'Ui'], c: ['logic', 'Cooldown'], 'k.app.input': ['app', 'Input'] }
  for (const r of NONE) {
    assert.ok(r.say.length < 700, r.what)
    for (const [, o, n] of r.say.matchAll(/`(u|c|k\.app\.input)\.(\w+)/g)) assert.ok(has(...owner[o], n), `${r.what}: ${o}.${n}`)
    for (const [, n, args] of r.say.matchAll(/`u\.(\w+)\(((?:[^()`]|\([^()]*\))*)\)`/g)) { if (args === '..') continue; const sig = by.ui.items.find(x => x.name === `Ui.${n}`).sig, want = sig.slice(sig.indexOf('(') + 1).split(/, (?=\w+: )/).length - 1; assert.equal(args.split(/, (?![^(]*\))/).length, want, `${n}(${args}) against ${sig}`) }
  }
  // A row falls silent by itself on the day the engine gets the thing: nothing has to be taken out of the table.
  const ui = by.ui.items; ui.push({ name: 'Ui.drag', kind: 'fn', fields: [], doc: '', sig: 'pub fn Ui.drag(mut u: Ui)' })
  try { assert.deepEqual(none('drag an item'), []); assert.equal(none('cool-down').length, 1) } finally { ui.pop() }
  assert.equal(none('drag an item').length, 1)
})
