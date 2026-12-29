// What `bones api` tells: against the compiler, name by name; within one reading; and found by plain words.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { all, api, apiOp, finds, list, parse } from '../api.mjs'
import { topics } from '../guide.mjs'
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
    const theirs = s.sig.replace(new RegExp(`\\bfn (${pkg}\\.)([a-z_0-9]+\\.)*`), 'fn ') // since Blood 0.0.26 with the package in front
    if (s.kind === 'fn' && x.sig.replace(/\s/g, '') !== theirs.replace(/\s/g, '')) other.push(`${s.name}: ${x.sig}, not ${s.sig}`)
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
  // Shortened, a struct that games write out keeps the sentences of the fields they set most: `mouse_look` in half of them. `lean`, which none of them sets, goes first.
  assert.match(two, /\blean: bool = true(?!  \/\/)/)
  assert.match(api(['KitDesc.camera']), /^# kit\.KitDesc/); assert.match(api(['g.k.ui.title_screen']), /^# ui\.Ui\.title_screen/); assert.match(api(['ui.Theme']), /ui\.ButtonLook: Flat \| Gradient/); assert.match(api(['begin']), /is the name of \d+ things/); assert.match(api(['math.Vec3']), /a library of Blood/)
  for (const [bad, good] of [['Ui.title_scren', /ui\.Ui\.title_screen\(/], ['phys.World.raycast', /phys\.World\.ray\(/], ['kit.KitDescr', /kit\.KitDesc /], ['std.Vec', /blood guide std/], ['zzzzqqqq', /--find/]]) assert.throws(() => api([bad]), e => e.refusal && good.test(e.message), bad)
  assert.match(api(['kit.KitDesc', 'kit.nothing_like']), /there is no public name "kit\.nothing_like"/)
  // The same word in another form is nearer than a slip of the finger: there is no `translate`, there is `from_translation`.
  for (const [bad, good] of [['math.Mat4.translate', /these, or: .*\n {2}math\.Mat4\.from_translation\(/], ['math.Mat4.translation', /these, or: .*\n {2}math\.Mat4\.from_translation\(/], ['math.Mat4.rotate_y', /math\.Mat4\.from_rotation_y\(/], ['math.Vec3.len', /math\.Vec3\.length\(/]]) assert.throws(() => api([bad]), e => e.refusal && good.test(e.message), bad)
})

test('one call says which names it did not answer, and a free function is found below the type that it makes', () => {
  const text = apiOp.run({}, { names: [...Array(20).fill('kit.TICK'), 'ui.rgb', 'math.Vec3'].join(' ') }).text; assert.match(text, /Not answered[^\n]*: bones api ui\.rgb math\.Vec3$/); assert.doesNotMatch(apiOp.run({}, { names: 'ui.rgb' }).text, /Not answered/)
  assert.match(api(['ui.Color.rgb'], false, false), /^# ui\.rgb\n/); assert.match(api(['ui'], false, false), /\bui\.rgb, \.over/); assert.throws(() => api(['ui.Color.nonsense'], false, false), /no public name/)
})
test('plain words find the name', () => {
  const wishes = { 'draw a line on the screen': /ui\.Canvas\.line\(/, 'hurt the player': /Health\.hurt/, 'enemy follows the player': /kit\.Chaser/, 'explosion with particles': /Kit\.burst/, 'how high is the ground': /\.height\(/, 'dig a hole in blocks': /Voxels\.dig/, 'button on the screen for touch': /touch_button/, 'invite friends online': /invite/, 'walk and jump': /Hero\.step/, 'load a sprite sheet': /art\.|sprite\.Sheet/, 'health bar': /Ui\.bar|hearts/, 'find a path round walls': /way|path|route/, 'drive a car': /kit\.Ride|Car/, 'turn from three axes': /anim\.quat_of/, 'collect coins': /Level\.take/, 'add a lamp': /Kit\.light/, 'split screen for two players': /turn_to|Split/, 'load a level from a file': /Level\.open/, 'score at the end': /Kit\.over|results_screen/, 'save the game': /logic\.save\b/, 'camera from above': /RigKind|KitDesc/, 'pause menu': /pause_screen|ui\.Pause/,
    'raycast': /phys\.World\.ray/, 'shoot a projectile': /phys\.World\.ray/, 'random number': /logic\.Rng\.new/, 'open a door': /Level\.slide/, 'day night cycle': /Kit\.wear/, 'can the enemy see the player': /Level\.hides/, 'pause the game': /Kit\.playing/, 'detect collision between player and coin': /Level\.take/ }
  for (const [w, r] of Object.entries(wishes)) assert.ok(finds(w).split('\n').slice(0, 8).some(l => r.test(l.split('  //')[0])), `${w}:\n${finds(w)}`)
  // The one call that does it stands before the type it makes and all that only has to do with files.
  assert.match(finds('load a level from a file'), /^kit\.Level\.open\(/)
  // A type shows every call it has, also those that only the engine's own code uses so far; and what a name does not do is said with the one that does.
  assert.match(api(['nav.Spot']), /\.found\(\)/); assert.match(api(['asset.decode_image']), /held\.picture/)
  assert.throws(() => finds('zzzzqqqq'), e => e.refusal); assert.match(apiOp.run({}, { find: 'draw\na line' }).text, /line/)
})

test('a type by its name is told as one writes with it, within one reading, and several names share one answer', () => {
  const kit = api(['kit.Kit'], false, false); assert.ok(kit.length <= 3000, `kit.Kit takes ${kit.length} letters`)
  // What the short page of a game kind shows in use is named; the rest keeps its signature as far as one reading goes, the most used first,
  // and so does a call that only a part of the whole game shows: nobody may have asked for that part.
  for (const call of ['.burst(name: str, pos: math.Vec3) -> vfx.Playing', 'ticks: u64 = 0', 'on the page with its use (bones guide third, first or side):', 'A call or field in full: bones api kit.Kit.NAME']) assert.ok(kit.includes(call), call)
  assert.match(kit, /on the page with its use[^]*\bended\b[^]*\blight\b[^]*\bhear_at\b/); assert.doesNotMatch(kit, /\.hear_at\(name: str/)
  // Which calls those are changes with the games, so the rule is asked and no example: of the calls that the page does not show, the fifteen that games use most have their signature.
  const page = kit.slice(kit.indexOf('on the page with its use')), most = all().by.kit.items.filter(x => x.kind === 'fn' && x.name.startsWith('Kit.') && !new RegExp(`\\b${x.name.slice(4)}\\b`).test(page)).sort((a, b) => b.games - a.games || b.use - a.use).slice(0, 15).map(x => x.name.slice(4))
  assert.deepEqual(most.filter(n => !new RegExp(`\\n  (?:Kit)?\\.${n}\\(`).test(kit)), [])
  // A call counts where it is made on a name that is said to be its type: `l.take(..)` of a level is no use of `Kit.take`, and a string's
  // `join` none of `Kit.join`. Counted bare, such names stood here with their signatures, and what games call on a kit did not.
  const of = n => all().by.kit.items.find(x => x.name === n); assert.ok(of('Level.take').games > of('Kit.take').games, `Level.take ${of('Level.take').games}, Kit.take ${of('Kit.take').games}`); assert.ok(of('Kit.light').games > of('Kit.join').games)
  for (const rare of ['.take(n: u32)', '.join(hands: Hands)']) assert.ok(!kit.includes(rare), rare)
  // It holds state and no game writes it out: what games seldom read of it is told by name.
  assert.match(kit, /\n {4}\/\/ also: [^\n]*\bmoment\b/); assert.doesNotMatch(kit, /moment: Vec/)
  // A small type is whole; a call stays short and sends nobody on; a comment that says its name again is left out.
  const hero = api(['kit.Hero'], false, false); assert.match(hero, /hidden: bool = false {2}\/\/ In first person nobody sees it/); assert.match(hero, /\.learn_file\(mut k: Kit, name: str, file: str, how: Take\)/); assert.match(hero, /\blearn_whole\b/)
  // A call that only passes on to a part it holds says nothing itself: it is told in the words of that part's call, `Hero.equip` as `Actor.equip` of its look.
  // A type with few calls gets a little more room, so that the calls nobody could guess apart (`wear`, `worn`, `equip`) each have their sentence.
  for (const call of ['.equip(mut k: Kit, name: str) -> Vec<str>  [RP]  // Armour, clothes, weapons, tools: puts a thing of `assets/gear.txt` on', '.unequip(mut k: Kit, slot: str) -> Vec<str>  [RP]  // Takes off what is in a slot', '.worn() -> str  // All that is on, in one line of text', '.wear(mut k: Kit, line: str)  [RP]  // Puts on exactly what such a line says', '.ready(mut k: Kit, names: [str])  [RP]  // Makes these things for somebody before they put them on']) assert.ok(hero.includes(call), call)
  assert.ok(hero.length <= 3400, `kit.Hero takes ${hero.length} letters`); assert.match(api(['kit.Hero.equip'], false, false), /what had to come off goes back into the bag/)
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
test('a wish that a screen as a text file grants is told so first; what people call a thing finds it', () => {
  const pages = topics()
  for (const [w, page] of [['drag', 'screens'], ['drag and drop a card onto a slot', 'screens'], ['an inventory', 'screens'], ['cool-down', 'abilities'], ['cooldown of an ability', 'abilities'], ['radial wheel menu', 'abilities'], ['health bar over an enemy', 'abilities'], ['skill tree', 'abilities']]) {
    assert.match(finds(w), new RegExp(`^As a text file, [^\\n]*: bones guide ${page}\\n`), w); assert.ok(pages[page], page)
  }
  for (const [w, r] of [['tooltip', /^ui\.Ui\.hint\(/], ['cool-down', /^logic\.Cooldown/m], ['cooldown of an ability', /^logic\.Cooldown/m], ['mouse pointer', /^app\.Input /], ['where is a widget on the screen', /^ui\.Ui\.rect_of\(/m]]) assert.match(finds(w), r, `${w}:\n${finds(w)}`)
  for (const w of ['shake the camera', 'drag of a parachute in the wind', 'a wheel of a car', 'health of the player']) assert.doesNotMatch(finds(w), /As a text file/, w)
})
