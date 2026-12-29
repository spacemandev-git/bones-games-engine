// node --test tools/agent/test/names.test.mjs: names in a game's code and scenes that point to nothing are told before it runs, and none of a shipped game is. Builds nothing.
import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { ROOT } from '../core.mjs'
import { camera, lost, meanings, meant, names, nearest, stuff } from '../names.mjs'
import { gathered, mistakes, problems } from '../told.mjs'
import { troubles } from '../shaders.mjs'
import { scratch, sweep } from './scratch.mjs'

const G = scratch('names'), dir = join(ROOT, 'games', G); after(() => sweep())
const write = files => { rmSync(dir, { recursive: true, force: true }); for (const [f, t] of Object.entries(files)) { mkdirSync(dirname(join(dir, f)), { recursive: true }); writeFileSync(join(dir, f), t) } }
const HEAD = `pub struct Game { pub k: kit.Kit, level: kit.Level, hero: kit.Hero }\nfn open() { let k = kit.Kit.open(kit.KitDesc { assets: "games/${G}/assets" })\n`
const says = (code, extra = {}) => { write({ [`${G}.blood`]: HEAD + code + '\n}\n', ...extra }); return lost(G).map(l => l.replace(`games/${G}/`, '').replace(`${G}.blood:`, '')) }
const one = (l, what) => { assert.equal(l.length, 1, l.join('\n')); assert.match(l[0], what) }

test('a sound, an effect, a mark and a gesture that nobody made are told with their line, the nearest name and what makes them', () => {
  one(says('k.sound("jump", "soft hop")\nk.hear("jmup")'), /^4 sound: no sound is called "jmup"; near it: jump\. Make it: k\.sound\("jmup", "words"\)$/)
  one(says('k.sound("thud", "soft thud")\nk.hear("door_creak")'), /there are thud\. The library has one: bones assets use "sound door_creak" /)
  one(says('k.effect("puff", "small dust")\nlet _ = k.burst("pufff", at)'), /^4 effect: .*near it: puff/); one(says('h.learn("slash", kit.SLASH)\n}\nfn f(mut h: kit.Hero) { h.act("slsh")'), /gesture: .*near it: slash/)
  one(says('k.mark("scorch", at, up, 0.0)'), /decal: no decal is called "scorch"/); one(says('k.shake("bang", 1.0)'), /there is no shake "bang"; there are tap, hit/)
})
test('every move of the engine is known, also one that is written in a single line', () => {
  // `nod`, `sit` and nine more stand in one line in engine/anim/moves.blood; the long ones span several.
  assert.deepEqual(says('h.learn_whole("yes", "nod", false)\nh.learn_whole("rest", "sit", false)\nh.learn_whole("hello", "wave", false)\n}\nfn f(mut h: kit.Hero) { h.act("yes")\nh.act("rest")\nh.act("hello")'), [])
  one(says('h.learn_whole("yes", "nodd", false)\n}\nfn f(mut h: kit.Hero) { h.act("yes")'), /there is no move "nodd"; near it: nod/)
})
test('a name is followed through functions, lists, constants and fields', () => {
  one(says('cue(mut k, "win")\ncue(mut k, "wni")\nk.sound("win", "fanfare")\n}\nfn cue(mut k: kit.Kit, name: str) { k.hear(name)'), /^4 sound: .*"wni"/)
  one(says('for t in LOOPS { play_loop(k, t) }\n}\nconst LOOPS: [str; 2] = ["night"\n  "river"]\nfn play_loop(k: kit.Kit, name: str) { let _ = app.load_now(k.path("loops/$name.ogg"))', { 'assets/loops/night.ogg': 'x' }), /^6 file: there is no assets\/loops\/river\.ogg/)
  one(says('for (n, w) in [("thud", "soft thud"), ("swish", "whoosh")] { k.sound(n, w) }\nk.hear("thud")\nk.hear("swihs")'), /"swihs"; near it: swish/)
  const folk = 'struct Folk { name: str, portrait: str }\nconst FOLK: [Folk; 2] = [Folk { name: "Mira", portrait: "mira" }, Folk { name: "Tom", portrait: "none" }]\nfn face(k: kit.Kit, f: Folk) { if f.portrait != "none" { let _ = art.Png.ask(k.path("portraits/${f.portrait}.png")) }'
  one(says(`}\n${folk}`), /^5 file: there is no assets\/portraits\/mira\.png/); assert.deepEqual(says(`}\n${folk}`, { 'assets/portraits/mira.png': 'x' }), [])
})
test('a word for stuff that the library lacks comes with the two nearest it has, or with all the names, once', () => {
  const scene = t => ({ 'assets/world.scene': `scene world\n${t.map((w, i) => `entity e${i} at=${i},0,0\n  material say="${w}"`).join('\n')}\n` })
  // Near in kind, where no letter is near: nobody has to call `mat list` and come back.
  one(says('', scene(['polished chrome'])), /^assets\/world\.scene:3 material: no word in "polished chrome" names a material; nearest in kind: steel, foil\. Write one of them, with words of your own beside it: material say="steel, polished chrome"\. All: bones mat list$/)
  one(says('', scene(['crystal'])), /nearest in kind: glass, ice\./); one(says('', scene(['ivory keys'])), /nearest in kind: ceramic, marble\./)
  // Near in letters goes first, as before; a word that names stuff is no finding.
  one(says('', scene(['marbel'])), /near it: marble/); assert.deepEqual(says('', scene(['chrome steel', 'obsidian', 'wet asphalt'])), [])
  // Nothing near at all: the names themselves, in the first such finding of a run and not in the second.
  const two = says('', scene(['blubberwork', 'zzyzx'])); assert.equal(two.length, 2); assert.match(two[0], /no word in "blubberwork" names a material; the \d+ there are: brick, painted brick, [^\n]*, circuit\. A word beside the name colours it/); assert.match(two[1], /no word in "zzyzx" names a material\. All of them: bones mat list$/)
})
test('what is only known when the game runs is not guessed at', () => {
  for (const c of ['k.hear("step $n")', 'k.sound("step_$i", "soft step")\nk.hear("step_3")', 'for l in text.lines() { k.sound(l, l) }\nlet list = "wind rain"\nk.hear("rain")', 'let n = pick()\nk.hear(n)', 'other.hear("nobody")', '// k.hear("not this")\nlet a = "k.hear(\\"nor this\\")"', '}\ntest "a mistake" { k.hear("nobody") }\nfn g() {'])
    assert.deepEqual(says(c), [], c)
})
test('a scene: files that are missing, materials without a known word, plants, cars, places the code asks for', () => {
  const scene = 'scene world\nentity wall at=1,0,1\n  material say=herringbone_parquet\nentity b at=1,0,2\n  material say="old mossy brick"\nentity c at=1,0,3\n  model file=barrel.txt\nentity d\n  sound name=wind file=wnd.sfx\nentity e\n  material say=blubberwork\n  plants kinds="oak 2, brich 1"\nentity car\n  vehicle name=rally_car\nentity gate\n  script name=slide to=0,3,0\nentity f\n  npc who=wizzard-3\n'
  const l = says('k.hear("wind")\n}\nfn f(mut l: kit.Level) { l.slide("gate", 1.0)\nl.slide("gaet", 1.0)\nlet _ = l.model("spark.txt")', { 'assets/world.scene': scene, 'assets/wind.sfx': 'x' }), has = what => assert.ok(l.some(x => what.test(x)), `${what} is not among\n${l.join('\n')}`)
  has(/world\.scene:3 material: "herringbone_parquet" is a file of the library, not words: bones assets use "material herringbone_parquet" \S+, then material file=herringbone_parquet\.mat/); has(/world\.scene:7 model: there is no assets\/barrel\.txt\. The library has it: bones assets use barrel /)
  has(/world\.scene:9 sound: there is no assets\/wnd\.sfx; near it: wind\.sfx/); has(/world\.scene:11 material: no word in "blubberwork" names a material/); has(/world\.scene:12 plant: .*"brich"; near it: birch/); has(/^6 scene: .*"gaet"; near it: gate/); has(/^7 model: no scene names the model spark\.txt/)
  assert.equal(l.length, 7, l.join('\n')); assert.deepEqual(names(G).people.map(p => p.text), ['wizzard-3'])
})
test('an action that was never bound and the words of a camera are told with what to write', () => {
  one(says('k.bind("jump", "Jump", app.KEY_SPACE, kit.PAD_A)\n}\nfn step(mut g: Game) { if g.k.actions.pressed("jmp") { }'), /^5 action: no action is called "jmp"; near it: jump\. Bind it before k\.ready\(\): k\.bind\("jmp", "Jmp", app\.KEY_E, kit\.PAD_X\)$/)
  one(says('k.bind("jump", "Jump", app.KEY_SPACE, kit.PAD_A)\n}\nfn step(mut g: Game) { if g.k.actions.held("dash") { }'), /action: no action is called "dash"; there are jump, forward, back, left, right/)
  // What every kit binds itself, what the game adds by hand, and a name made while the game runs are left alone.
  assert.deepEqual(says('k.bind("jump", "Jump", app.KEY_SPACE, kit.PAD_A)\nlet _ = k.actions.add("fire", "F PadB")\n}\nfn step(mut g: Game, n: u32) { if g.k.actions.pressed("jump") || g.k.actions.held("forward") || g.k.actions.pressed("fire") || g.k.actions.pressed("slot_$n") || g.k.actions.value("move_x") > 0.0 { }'), [])
  // A game without a kit binds its actions in its own way: nothing is said about it.
  assert.deepEqual(says('}\nfn step(mut g: Game) { if g.k.actions.pressed("anything") { }'), [])
  const cam = code => { write({ [`${G}.blood`]: `pub struct Game { pub k: kit.Kit }\nfn open() { let k = kit.Kit.open(kit.KitDesc { assets: "games/${G}/assets", camera: ${code} })\n}\n` }); return lost(G).map(l => l.replace(`games/${G}/${G}.blood:`, '')) }
  one(cam('"orbit dist 5.2 height 1.5 tilt -14"'), /^2 camera: an orbit camera has no "dist"; near it: distance.*\. Write: "orbit distance 5\.2 height 1\.5 pitch -14"$/)
  one(cam('"topdown distance 22"'), /camera: there is no camera "topdown"; near it: top\. Write: "top distance 22"/); one(cam('"orbit distance far"'), /camera: "distance" needs a number after it, not "far"/)
  one(cam('"wobble 3"'), /there is no camera "wobble"; there are orbit, shoulder, chase/)
  for (const good of ['"orbit"', '"orbit distance 5.2 height 1.5 pitch -14 recenter 2.5"', '"iso wide 18"', '"side distance 12 height 2.1"', 'if wide { "top distance 22" } else { "orbit" }']) assert.deepEqual(cam(good), [], good)
  assert.equal(camera('first'), undefined)
})
test('a word is first looked up by what it means: sunset is the golden hour, not dust', () => {
  one(says('let _ = sky.Look.named("sunset")'), /^3 look: there is no look "sunset"; near it: golden_hour$/); one(says('let _ = sky.Look.named("mooonlit")'), /near it: moonlit/)
  assert.equal(meant('creature', 'unicorn'), 'horse'); assert.equal(meant('move', 'backflip'), 'roll')
  assert.equal(meant('look', 'Sunset'), 'golden_hour'); assert.equal(meant('shape', 'cube'), 'box'); assert.equal(meant('sound', 'ding'), 'bell'); assert.equal(meant('look', 'golden_hour'), undefined)
  // Every right side of the table is a word the engine has, and no left side is one: else the table would turn a right word into another.
  const src = f => readFileSync(join(ROOT, 'engine', f), 'utf8'), quoted = t => [...t.matchAll(/"([^"\n]+)"/g)].map(m => m[1])
  const has = { look: [...src('sky/look.blood').matchAll(/^ {4}\("(\w+)"/gm)].map(m => m[1]), shape: ['box', ...quoted(/match s \{[^\n]*/.exec(src('scene/shape.blood'))[0])], cover: /field kind choice of=([\w,]+) default=meadow/.exec(src('kit/blocks.blood'))[1].split(','),
    camera: quoted(/const RIG_FIELDS[^\n]*/.exec(src('seq/rig.blood'))[0]), rig: quoted(/const RIG_KINDS[^\n]*/.exec(src('seq/rig.blood'))[0]), sound: quoted(/const PRESETS[^=]*=\s*\[[^\]]*/.exec(src('mixer/sfx.blood'))[0]),
    creature: [...`${src('figure/creature.blood').match(/const CREATURES[^\n]*/)[0]}${/const BEASTS[^=]*= \[([\s\S]*?)\n\]/.exec(src('figure/wild_names.blood'))[1]}`.matchAll(/\("(\w+)",/g)].map(m => m[1]), move: [...src('anim/moves.blood').matchAll(/^ {4}\("(\w+)", (?:"|[A-Z])/gm)].map(m => m[1]),
    block: [...`${src('scene/standard.blood')}\n${src('kit/blocks.blood')}`.matchAll(/^block (\w+)/gm)].map(m => m[1]), field: [...`${src('scene/standard.blood')}\n${src('kit/blocks.blood')}`.matchAll(/^ {2}field (\w+)/gm)].map(m => m[1]) }
  for (const [kind, said, right] of meanings()) { assert.ok(has[kind]?.includes(right), `${kind}: "${right}" (for "${said}") is not a word of the engine`); if (kind !== 'field') assert.ok(!has[kind].includes(said), `${kind}: "${said}" is a word of the engine itself`) }
  // A field by another name is only told where the reader has refused it and the block has the right one: `scale` is a field of a model, and not of a mesh.
  assert.ok(meanings().length > 150)
})
test('the words for materials are those that the engine reads', () => { for (const w of ['old mossy brick, wet', 'planks covered in snow', 'red brick', 'cobblestones', 'cast iron', 'wool']) assert.ok(stuff(w), w); for (const w of ['herringbone_parquet', 'blubber', 'old and wet']) assert.ok(!stuff(w), w) })
test('nearest: slips, shared parts, and nothing for what is far', () => { assert.deepEqual(nearest('piont', ['paint', 'point', 'door'])[0], 'point'); assert.deepEqual(nearest('gem', ['gem_pickup', 'door']), ['gem_pickup']); assert.deepEqual(nearest('sparkle', ['door', 'thud']), []) })
test('no shipped game has a name that points to nothing, and none takes long', () => {
  for (const g of readdirSync(join(ROOT, 'games')).filter(g => existsSync(join(ROOT, 'games', g, 'package.blood')) && !/^(test_|names_)/.test(g))) { // What the processor spent on it, not the clock: other programs beside this one take no part in that.
    const t = process.cpuUsage(); assert.deepEqual(lost(g), [], g); const { user, system } = process.cpuUsage(t), ms = (user + system) / 1000; assert.ok(ms < 1500, `${g} took ${ms} ms of the processor`) }
})
test('mistakes of a log stand in the answer: all, each once, with how often, after everything else', () => {
  const log = `hello\nmistake: a\n[bones gpu] bad handle 4\nmistake: b\nmistake: a\n`; assert.deepEqual(troubles(log, 'starter').slice(-2), ['mistake: a (2 times)', 'mistake: b'])
  const many = Array.from({ length: 25 }, (_, i) => `mistake: no sound is called s${i}`); assert.deepEqual(troubles(many.join('\n'), 'starter'), many)
  assert.deepEqual(gathered(['mistake: a', { note: 'x' }, 'mistake: a (3 times)', 'mistake: b']), [{ note: 'x' }, 'mistake: a (3 times)', 'mistake: b'])
  const all = mistakes('mistake: a\nmistake: a'); mistakes('12 ms log mistake: a\nmistake: c', all); assert.equal(problems(all), '\nPROBLEM mistake: a (2 times)\nPROBLEM mistake: c')
})
