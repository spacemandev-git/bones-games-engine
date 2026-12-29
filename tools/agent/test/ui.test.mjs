// node --test --test-force-exit tools/agent/test/ui.test.mjs: screens as text files. What a screen may name comes from the game's code, the ready ones go into every starter, and each is in order everywhere.
import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { ROOT, Session } from '../core.mjs'
import { misread } from '../recipes.mjs'
import { create, kinds } from '../build.mjs'
import { writeEmpty } from '../empty.mjs'
import { UI, graft, ready, screenNames, shapes } from '../ui.mjs'
import { load } from '../png.mjs'
import { scratch, sweep } from './scratch.mjs'

const G = scratch('ui'), dir = join(ROOT, 'games', G), ctx = { session: new Session('test-ui') }; after(() => { rmSync(dir, { recursive: true, force: true }); sweep() })
const write = files => { rmSync(dir, { recursive: true, force: true }); for (const [f, t] of Object.entries(files)) { mkdirSync(dirname(join(dir, f)), { recursive: true }); writeFileSync(join(dir, f), t) } }
const CODE = `namespace a
@derive(ui.Shown, std.Eq) pub enum Kind { Food, Tool(u32) }
/// A thing, with a brace in a text.
@derive(ui.Shown) pub struct Thing { name: str = "a {b", icon: str, kind: Kind = .Food, count: u32 = 1 }
@derive(ui.Shown) pub struct Bag {
    // coins: str
    coins: u32 = 0
    things: Vec<Thing> = []
    best: Option<Thing> = Option.None
    @ui.Shown(skip) hidden: str = ""
}
struct Other { x: u32 }
fn Game.go(mut g: Game) {
    g.screens.show(mut g.k, "bag", g.bag)
    if g.screens.did("eat") is .Some(i) { }
    g.screens.show(mut g.k, "shop", g.bag)
}
struct Game { bag: Bag, screens: kit.Screens = kit.Screens {} }
`
test('the names a screen may use are read from the code of the game', () => {
  const s = shapes([CODE]); assert.deepEqual([...s.keys()].sort(), ['Bag', 'Kind', 'Thing']); assert.deepEqual(s.get('Kind').words, ['Food', 'Tool']); assert.deepEqual(s.get('Bag').fields.map(f => f[0]), ['coins', 'things', 'best'])
  write({ 'a.blood': CODE, 'assets/bag.ui': 'screen bag\n  top\n    button "Eat" does=eat\n' }); const { head, lost } = screenNames(G)
  assert.match(head, /^Thing name:text icon:text kind:word\(Food\|Tool\) count:num$/m); assert.match(head, /^Bag coins:num things:list\(Thing\) best:group\(Thing\)$/m); assert.match(head, /^screen bag Bag$/m); assert.match(head, /^actions eat$/m)
  assert.equal(lost.length, 1); assert.match(lost[0], /a\.blood:16 screen: there is no assets\/shop\.ui; there is: bag/)
})
test('a screen that is shown with what a function returns is read by that type, though a field has the name of the function', () => {
  write({ 'a.blood': 'namespace a\n@derive(ui.Shown) pub struct Card { name: str }\n@derive(ui.Shown) pub struct Hand { cards: Vec<Card> = [] }\nfn cards() -> Hand { Hand {} }\nfn Game.go(mut g: Game) { g.screens.show(mut g.k, "p", cards()) }\nstruct Game { screens: kit.Screens }\n', 'assets/p.ui': 'screen p\n  left\n' })
  assert.match(screenNames(G).head, /^screen p Hand$/m)
})
test('a field and a list of one name are told apart, and names asked for in a loop count as asked', () => {
  const types = '@derive(ui.Shown) pub struct Quest { name: str }\n@derive(ui.Shown) pub struct Quests { quests: Vec<Quest> = [], done: u32 = 0 }\n', game = (fields, shown, ask) => `namespace a\n${types}struct Book { quests: Quests }\n${fields}\nfn Game.go(mut g: Game) {\n    g.screens.show(mut g.k, "log", ${shown})\n    ${ask}\n}\n`
  const ui = 'window "Log"\n  list quests\n    slot icon={name} does=take right=menu over=seen\n'
  for (const [fields, shown] of [['struct Game {\n    quests: Quests\n}', 'g.quests'], ['struct Game { quests: Quests, screens: kit.Screens }', 'g.quests'], ['struct Game {\n    quests: Quest\n    book: Option<Book>\n}', 'g.book.quests']]) {
    write({ 'a.blood': game(fields, shown, 'if g.screens.did("menu") is .Some(i) { }\n    if g.screens.over("seen") is .Some(i) { }\n    if g.screens.did("tame") is .Some(i) { }'), 'assets/log.ui': ui, 'assets/things.json': JSON.stringify({ frames: { 'ice.png': {}, fire: {} } }), 'assets/bread.png': '' }); const { head, lost } = screenNames(G)
    assert.match(head, /^screen log Quests$/m, fields); assert.match(head, /^actions menu seen tame$/m); assert.match(head, /^pictures bread things:ice things:fire$/m); assert.equal(lost.length, 1, lost.join('\n')); assert.match(lost[0], /has does=tame; there is: take menu/)
  }
  write({ 'a.blood': game('struct Game { quests: Quests }', 'g.quests', 'for w in ["take", "menu"] { if g.screens.did(w) is .Some(i) { } }\n    if g.screens.over("seen") is .Some(i) { }'), 'assets/log.ui': ui }); const { head, lost } = screenNames(G); assert.doesNotMatch(head, /^actions/m); assert.deepEqual(lost, [])
})
test('a picture of the game under the name of a sign of the engine is told, with file and line', () => {
  const ui = 'screen bag\n  top\n    icon bread\n    icon coin // icon sword\n', files = { 'a.blood': CODE.replace(/.*"shop".*\n/, '').replace(/.*"eat".*\n/, ''), 'assets/bag.ui': ui, 'assets/bread.png': '', 'assets/sword.png': '', 'assets/coin.png': '' }
  write(files); const { lost } = screenNames(G); assert.equal(lost.length, 1, lost.join('\n')); assert.match(lost[0], /assets\/bag\.ui:4 screen: `coin` is a sign of the engine, so assets\/coin\.png is not shown/)
  write({ ...files, 'a.blood': files['a.blood'].replace('g.screens.show', 'g.screens.all.picture("coin", g.coin)\n    g.screens.show') }); assert.deepEqual(screenNames(G).lost, [])
})
test('the looks that a game draws itself are known to its screens', () => {
  const code = `namespace a\nstruct Game { screens: kit.Screens }\nfn Game.go(mut g: Game) {\n    g.screens.look(mut g.k, "orb") { c, own => c.circle(own.r.cx(), own.r.cy(), 9.0, blue) }\n    g.screens.look(mut g.k, "ring") { c, own => c.rect(own.r, blue) }\n}\n`
  write({ 'a.blood': code, 'assets/bag.ui': 'left\n  button "Eat" does=eat look=orb\n' }); const { head, lost } = screenNames(G)
  assert.match(head, /^looks orb ring$/m); assert.equal(lost.length, 1); assert.match(lost[0], /a\.blood:5 screen: no screen has look=ring/)
})
test('a screen is looked at and checked in a theme of the game, from a file', async () => {
  write({ 'assets/mine.theme': 'theme Mine\nsurface #203018\naccent #ffcc33\n', 'assets/bad.theme': 'theme Bad\naccent golden\n', 'assets/a.ui': 'window "A"\n  text "One"\n' }); const at = f => `games/${G}/assets/${f}`, out = 'build/ui-theme-test.png'
  const r = await UI.ui.run(ctx, { do: 'look', what: at('a.ui'), theme: `${at('mine.theme')},Comic`, out }), p = load(join(ROOT, out)); rmSync(join(ROOT, out)); assert.ok(r.ok, r.text); assert.ok(p.w > 2560)
  const c = await UI.ui.run(ctx, { do: 'check', what: at('a.ui'), theme: at('mine.theme') }); assert.ok(c.ok, c.text); assert.match(c.text, /mine\.theme/)
  const b = await UI.ui.run(ctx, { do: 'check', what: at('a.ui'), theme: at('bad.theme') }); assert.ok(!b.ok); assert.match(b.text, /line 2: `accent golden`: it takes a colour/)
  await assert.rejects(UI.ui.run(ctx, { do: 'look', what: at('a.ui'), theme: at('none.theme') }), /there is no file/)
})
test('a wrong word in a screen or a theme is told with its line, all at once', async () => {
  write({
    'a.blood': CODE.replace('    g.screens.show(mut g.k, "shop", g.bag)\n', '    if g.screens.did("drink") is .Some(i) { }\n') + 'const T: ui.Theme = kit.KitDesc { theme: """\n    theme Mine\n    accent golden\n    buton Lip\n    """ }\nconst U: str = kit.KitDesc { theme: "Paper" }\n',
    'assets/bag.ui': 'screen bag key=i\n  window "Bag"\n    grid things columns=4\n      slot icon={icon} count={cuont} tone={kind}\n    buton "Eat" does=eat\n    text "{coins}" if=kind==Foot\n'
  })
  const { wrong, lost } = await misread(ctx, G), all = [...wrong, ...lost].join('\n')
  for (const l of [/assets\/bag\.ui:4 screen: .*`cuont`.*did you mean `count`/, /assets\/bag\.ui:5 screen: there is no part `buton`; did you mean `button`/, /a\.blood:\d+ theme: `accent golden`: it takes a colour/, /a\.blood:\d+ theme: a theme has no `buton`; did you mean `button`/, /a\.blood:\d+ theme: there is no theme `Paper`; there are Midnight/, /a\.blood:15 screen: no screen has does=eat|a\.blood:16 screen: no screen has does=drink; there is: eat/]) assert.match(all, l)
})
test('a slip in what a screen shows while playing is told: a key, an entity, a list of its own', async () => {
  write({
    'a.blood': `namespace a\n@derive(ui.Shown) pub struct Play { skills: Vec<f32> = [], tool: u64 = 0, foes: Vec<Option<math.Vec3>> = [] }\nfn init() { k.bind("cast", "Cast", app.KEY_Q, kit.PAD_X)\n k.bind("tools", "Tools", app.KEY_T, kit.PAD_Y) }\nfn Game.go(mut g: Game) {\n    g.screens.show(mut g.k, "play", g.play)\n    if g.screens.did("jump") is .Some(i) { }\n    if g.screens.did("tool") is .Some(i) { }\n    if g.screens.did("cast") is .Some(i) { }\n}\nstruct Game { play: Play, screens: kit.Screens = kit.Screens {} }\n`,
    'assets/world.scene': 'scene w\nentity door at=0,0,0\n  mesh box\nentity hut of=door\n',
    'assets/play.ui': 'given\n  skills icon act: flame cast, sword kast\n  tools name icon: Axe sword\nabilities skills action={act} icon={icon} wait=it does=cast\nwheel tools "{nmae}" action=tols sets=tool\nmark over=doors\n  prompt cast "Open"\nmark foes over={it} up=2\n  marker skul\n'
  })
  const { head } = screenNames(G); assert.match(head, /^bound .*\bcast tools$/m); assert.match(head, /^places door hut$/m); assert.match(head, /^Play skills:list\(\) tool:num foes:list\(Vec3\)$/m)
  const { wrong, lost } = await misread(ctx, G), all = [...wrong, ...lost].join('\n')
  for (const l of [/play\.ui:4 screen: .*binds no key `kast`.*did you mean `cast`/, /play\.ui:5 screen: .*`nmae`.*did you mean `name`/, /play\.ui:5 screen: .*binds no key `tols`.*`tools`/, /play\.ui:6 screen: the scene has no entity `doors`; did you mean `door`/, /play\.ui:9 screen: there is no icon `skul`; did you mean `skull`/, /a\.blood:7 screen: no screen has does=jump/]) assert.match(all, l)
  assert.equal(all.split('\n').length, 6, all)
})
// Without features.blood, as games made before it and shared ones are: the lines go into the main file.
test('every ready screen goes into every kit starter, once, and tells what is in the way', () => {
  const all = ready(); assert.ok(Object.keys(all).length >= 3); for (const [n, e] of Object.entries(all)) { assert.ok(e.about && e.blood, n); assert.match(e.ui, new RegExp(`^screen ${n}\\b`, 'm')) }
  for (const k of Object.keys(kinds())) {
    rmSync(dir, { recursive: true, force: true }); create(G, k, [], [], true); rmSync(join(dir, 'features.blood'), { force: true }); const src = readFileSync(join(dir, G + '.blood'), 'utf8'); if (!/\bkit\.Kit\b/.test(src) || !/\bfn frame\(mut g: Game\)/.test(src)) continue
    // Clothes are changed on a hero: a game without one is told so.
    const hero = /^\s*(pub )?hero: kit\.Hero/m.test(src), fits = Object.entries(all).filter(([n]) => hero || n !== 'wardrobe'); if (!hero) assert.throws(() => graft(G, 'wardrobe', 'wardrobe', all.wardrobe), /no `hero/)
    for (const [n, e] of fits) graft(G, n, n, e); graft(G, 'bag', 'chest', all.bag)
    const t = readFileSync(join(dir, G + '.blood'), 'utf8'); assert.equal(t.match(/screens: kit\.Screens/g).length, 1, k); for (const n of [...fits.map(x => x[0]), 'chest']) assert.equal(t.split(`g.${n}_screen()`).length, 2, `${k} ${n}`)
    assert.ok(t.indexOf('g.bag_screen()') > t.indexOf('k.drawing()'), k); assert.match(t.slice(t.indexOf('g.chest_screen()')), /^g\.chest_screen\(\)\n    .*\.show(_flat)?\(/, `${k}: the screens stand right before what finishes the picture`); if (hero) { assert.match(t, /kit\.Hero\.cast\(/, k); assert.doesNotMatch(t, /hero = kit\.Hero\.new\(/, k); assert.match(readFileSync(join(dir, 'assets/gear.txt'), 'utf8'), /^steel helmet/m) } assert.ok(t.indexOf('abilities_keys(mut k)') > 0 && t.indexOf('abilities_keys(mut k)') < t.indexOf('k.ready()'), k); assert.match(readFileSync(join(dir, 'chest.blood'), 'utf8'), /struct ChestItem[^]*fn Game\.chest_screen[^]*"chest", g\.chest\)/)
    const { head, lost } = screenNames(G); assert.deepEqual(lost, [], k); for (const [n, t] of [['bag', 'Bag'], ['shop', 'Shop'], ['skills', 'Skills'], ['abilities', 'Abilities'], ['hud', 'Hud'], ['chest', 'Chest']]) assert.match(head, new RegExp(`^screen ${n} ${t}$`, 'm'), `${k} ${n}`)
    assert.throws(() => graft(G, 'bag', 'bag', all.bag), /already/)
  }
})
test('in a game with features a screen changes features.blood and not the main file', () => {
  rmSync(dir, { recursive: true, force: true }); writeEmpty(dir, G, 'third'); const main = readFileSync(join(dir, G + '.blood'), 'utf8'), all = ready(); for (const n of ['bag', 'abilities', 'wardrobe']) graft(G, n, n, all[n]); graft(G, 'bag', 'chest', all.bag)
  const t = readFileSync(join(dir, 'features.blood'), 'utf8'), code = readFileSync(join(dir, 'chest.blood'), 'utf8'); assert.equal(readFileSync(join(dir, G + '.blood'), 'utf8'), main.replace(/kit\.Hero\.new\((mut \w+, mut [\w.]+), anim\.HumanDesc \{\s*\}, /, 'kit.Hero.cast($1, "wayfarer", cast.Options {}, ')); assert.equal(t.match(/screens: kit\.Screens/g).length, 1)
  for (const l of ['bag: Bag = Bag.sample()', 'chest: Chest = Chest.sample()', 'if now is .Draw { g.bag_screen() }', 'if now is .Open { abilities_keys(mut g.k) }']) assert.equal(t.split(`\n    ${l}\n`).length, 2, l)
  assert.match(code, /g\.features\.screens\.show\(mut g\.k, "chest", g\.features\.chest\)/); assert.doesNotMatch(code, /\bg\.(screens|chest)\b/); const { head, lost } = screenNames(G); assert.deepEqual(lost, []); assert.match(head, /^screen chest Chest$/m); assert.throws(() => graft(G, 'bag', 'bag', all.bag), /struct Features already/)
})
test('the ready screens are in order in every theme and size, and are drawn with their sample', async () => {
  for (const n of Object.keys(ready())) { const r = await UI.ui.run(ctx, { do: 'check', what: n }); assert.ok(r.ok, r.text) }
  const r = await UI.ui.run(ctx, { do: 'look', what: 'bag', theme: 'Comic,Neon', size: 'phone', out: 'build/ui-test.png' }), p = load(join(ROOT, 'build/ui-test.png')); rmSync(join(ROOT, 'build/ui-test.png')); assert.ok(r.ok, r.text); assert.ok(p.w > 860 && p.h > 930)
  await assert.rejects(UI.ui.run(ctx, { do: 'look', what: 'nothing' }), /one of: .*bag/)
})
