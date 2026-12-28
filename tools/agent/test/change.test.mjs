// node --test tools/agent/test/change.test.mjs: the road for a game that exists. `bones guide --game NAME "what to change"` says where the words stand in the game,
// what the engine has for them, and how this game reaches a setting. Builds nothing.
import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { ROOT } from '../core.mjs'
import { change, own, reach, wanted } from '../change.mjs'
import { guide } from '../guide.mjs'
import { scratch, sweep } from './scratch.mjs'

const G = scratch('change'), dir = join(ROOT, 'games', G); after(() => sweep())
const write = files => { rmSync(dir, { recursive: true, force: true }); for (const [f, t] of Object.entries(files)) { mkdirSync(dirname(join(dir, f)), { recursive: true }); writeFileSync(join(dir, f), t) } }
const GAME = `namespace ${G}\npub struct Game {\n    pub k: kit.Kit\n    level: kit.Level\n    hero: kit.Hero\n    pets: Vec<cast.Being>\n    coins: u32 = 0\n}\npub fn init() -> Game needs { rhi.Host, plat.Plat } {\n    let k = kit.Kit.open(kit.KitDesc { title: "T", camera: "orbit distance 5.2" })\n    k.bind("jump", "Jump", app.KEY_SPACE, kit.PAD_A)\n}\nfn Game.step(mut me: Game) {\n    // the jump is taken here\n    me.hero.step(mut me.level.world, me.k.move_world(), true, me.k.actions.pressed("jump"), true)\n}\n`

test('the words of a wish are found in the game, in the engine, and on the way from the game to a setting', () => {
  write({ 'package.blood': 'Package { name: "x", entry: "x.main" }\n', [`${G}.blood`]: GAME, [`${G}_tests.blood`]: `namespace ${G}\ntest "jump" { assert true }\n`, 'assets/world.scene': 'scene world\nentity start at=0,0,0\n  spawn who=player\n' })
  const t = change(G, 'the jump: higher')
  assert.match(t, new RegExp(`^games/${G}: ${G}_tests\\.blood 2 lines · ${G}\\.blood 16 lines · assets/world\\.scene 3 lines$`, 'm'))
  assert.match(t, /^It has: camera "orbit distance 5\.2" · me\.k: kit\.Kit · me\.level: kit\.Level · me\.hero: kit\.Hero · me\.pets\[i\]: cast\.Being$/m)
  // Its own lines, the code before the tests, and no comment.
  assert.match(t, new RegExp(`Where your words stand in the game:\\n  ${G}\\.blood:11  k\\.bind\\("jump", "Jump", app\\.KEY_SPACE, kit\\.PAD_A\\)\\n  ${G}\\.blood:15  me\\.hero\\.step\\(`)); assert.ok(!t.includes('is taken here'))
  // The setting, by the way this game has to it.
  assert.match(t, /^A setting of the engine that this game reaches \(a larger number is higher\):\n  phys\.CharacterDesc\.jump_height: f32 = 1\.1[^\n]*\n      in this game: me\.hero\.body\.d\.jump_height$/m)
  // The setting stands before the ready call, and that before the lines of the game; a call that only shares letters is not there.
  assert.ok(t.indexOf('A setting of the engine') < t.indexOf('Ready for it') && t.indexOf('Ready for it') < t.indexOf('Where your words stand')); assert.doesNotMatch(t, /jumped|crouch_height/)
  assert.match(t, /^- jumping: .*`h\.body\.d\.jump_height`$/m); assert.match(t, new RegExp(`^Then: bones check ${G} after every edit · a test for the new rule in ${G}_tests\\.blood, bones test ${G}`, 'm'))
  assert.ok(t.length < 1500, `${t.length} letters`)
})
test('a field of the engine is reached by the shortest way, through lists too, and not at all where there is none', () => {
  const { fields, me } = own(GAME); assert.equal(me, 'me'); assert.deepEqual(fields.map(f => f.name), ['k', 'level', 'hero', 'pets'])
  assert.equal(reach(fields, 'kit.Hero', me), 'me.hero'); assert.equal(reach(fields, 'phys.Character', me), 'me.hero.body'); assert.equal(reach(fields, 'phys.CharacterDesc', me), 'me.hero.body.d')
  assert.equal(reach(fields, 'kit.KitDesc', me), 'me.k.desc'); assert.match(reach(fields, 'cast.Creature', me), /^me\.pets\[i\]\./); assert.equal(reach(fields, 'vehicle.Car', me), undefined)
  assert.deepEqual(own('fn main() {}'), { fields: [], me: 'g' })
})
test('a wish that names nothing, and a game that is not there, are refused with what to write', async () => {
  write({ 'package.blood': 'Package { name: "x", entry: "x.main" }\n', [`${G}.blood`]: GAME })
  assert.throws(() => change(G, 'make it better'), e => e.refusal && /does not say what to change\nDo: name the thing: bones guide --game \S+ "the jump/.test(e.message)); assert.throws(() => change(G, ''), e => e.refusal && /say what to change/.test(e.message))
  assert.throws(() => change('no_such_game_here', 'jump'), e => e.refusal && /there is no game/.test(e.message)); assert.deepEqual(wanted('Make the JUMP higher, please'), ['jump'])
  // Through the command, as it is called.
  assert.match((await guide.run({}, { game: G, topic: 'jump higher' })).text, /in this game: me\.hero\.body\.d\.jump_height/)
  // A word of degree alone says how, and not what.
  for (const w of ['brighter', 'make it faster', 'too close']) assert.throws(() => change(G, w), e => e.refusal && /says how, but not what\nDo: name the thing beside it/.test(e.message), w)
  // Words that the game does not have yet: said so, with what to read.
  assert.match(change(G, 'a grappling hook'), new RegExp(`None of these words stands in the game's files yet: grappling, hook\\. Read ${G}\\.blood whole`))
})

// Wishes in the words of somebody who has never seen the engine, against two games: one that has the thing, one that has not.
// Each answer begins, after the line of files, with the line of this game to change or the line to add; it never searches for a word of degree, and stays short.
const FULL = `namespace ${G}
pub struct Game {
    k: kit.Kit
    level: kit.Level
    hero: kit.Hero
    coins: u32 = 0
}
pub fn init() -> Game needs { rhi.Host, plat.Plat } {
    let k = kit.Kit.open(kit.KitDesc {
        title: "Windmill Village", tagline: "Find the coins", assets: "games/${G}/assets"
        camera: "orbit distance 5.2 height 1.5 pitch -14", song: .Some(mixer.SongDesc { mood: .Happy, key: 7 })
    })
    k.bind("jump", "Jump", app.KEY_SPACE, kit.PAD_A)
    k.ready()
    k.sound("coin", "coin")
    let l = kit.Level.open(k, "village")
    let h = kit.Hero.cast(mut k, mut l.world, "rambler", cast.Options {}, math.Vec3.ZERO, 0.0)
    Game { k, level: l, hero: h }
}
fn Game.step(mut g: Game) {
    g.hero.step(mut g.level.world, g.k.move_world(), g.k.actions.held("run"), g.k.actions.pressed("jump"), true)
    for c in g.level.take(g.hero.body.pos, 0.7) { g.k.hear("coin") }
    u.close()
}
fn Game.hud(mut g: Game) { g.k.ui.scene_text("\${g.coins}", 28.0) }
`
const VILLAGE = `scene village
entity air
  sun azimuth=232 height=33 power=6
entity elsa at=-4,0,4
  npc who=florist-2 does=wander say="Good morning!"
prefab lamp
  entity glass
    light point power=7 range=9 color=#ffc070
end
entity lamps of=lamp
prefab coin
  entity disc
    pickup what=coin
end
entity coin_1 of=coin at=0.5,0,8
entity coin_2 of=coin at=-13,0,1.5
`
const BARE = `namespace ${G}
pub struct Round { pub need: u32, pub left: f32 = 90.0 }
pub struct Game {
    k: kit.Kit
    level: kit.Level
    hero: kit.Hero
    round: Round = Round { need: 1 }
}
pub fn init() -> Game needs { rhi.Host, plat.Plat } {
    let k = kit.Kit.open(kit.KitDesc { title: "Bare", assets: "games/${G}/assets" })
    k.ready()
}
`
const first = (t, n = 4) => t.split('\n').slice(1, 1 + n).join('\n')
test('everyday wishes lead to the line of this game, or to the line to add', () => {
  const full = { 'package.blood': 'Package { name: "x", entry: "x.main", deps: [Dep { name: "kit" }, Dep { name: "mixer" }, Dep { name: "sky" }] }\n', [`${G}.blood`]: FULL, 'assets/village.scene': VILLAGE }
  const bare = { 'package.blood': 'Package { name: "x", entry: "x.main" }\n', [`${G}.blood`]: BARE, 'assets/world.scene': 'scene world\nentity air\n  sky look=fair\nentity start\n  spawn who=player\n' }
  const table = [
    // The four that a first reader found wrong.
    [full, 'play music in the background', /^The music of this game:\n  \S+\.blood:11  camera: [^\n]*song: \.Some\(mixer\.SongDesc/, /None of these words|Shaker|Crowd\.play/],
    [full, 'it should be night', /^Hour and weather of this game:\n  assets\/village\.scene:3  sun azimuth=232 height=33 power=6\n  write `sky look=night` in place of that `sun` line/, /shadows|residents/],
    [full, 'the camera is too close', /^The camera of this game:\n  \S+\.blood:11  camera: "orbit distance 5\.2[^\n]*\n  `distance 5\.2`: a larger number is further away\./, /u\.close|Facets|Pen\.close/],
    [bare, 'the camera is too close', /^This game has no camera yet: add `camera: "orbit distance 6 pitch -14"` to the `kit\.KitDesc/, /close\(/],
    // Many names for one thing, and the thing where the game has none.
    [full, 'another soundtrack', /^The music of this game:\n  \S+\.blood:11 /, null],
    [bare, 'add a tune', /^This game has no music yet: add `song: \.Some\(mixer\.SongDesc \{ mood: \.Calm \}\)` to the `kit\.KitDesc/, null],
    [bare, 'it should be night', /^Hour and weather of this game:\n  assets\/world\.scene:3  sky look=fair\n  write `look=night` in that `sky` line\./, null],
    [full, 'make it rain', /write `sky look=rain` in place of that `sun` line/, null],
    [bare, 'a sunset', /write `look=golden_hour` in that `sky` line/, null],
    // Words of degree and direction become the number beside the thing.
    [full, 'the hero should run faster', /^A setting of the engine that this game reaches \(a larger number is faster\):\n  kit\.Hero\.run: f32 = 5\.4\n      in this game: g\.hero\.run/, null],
    [full, 'the lamps are too dim', /^The light of this game:\n  assets\/village\.scene:8  light point power=7[^\n]*\n[^\n]*\n  `power=7`: a larger number is brighter\./, null],
    [bare, 'the round is too short', /In this game \(a larger number lasts longer\):\n  \S+\.blood:2  pub struct Round[^\n]*\n      `left: f32 = 90\.0`/, null],
    [bare, 'more time', /^The time of this game:\n  \S+\.blood:2  pub struct Round[^\n]*\n  `left: f32 = 90\.0` is the number to change\./, /App\.time/],
    [full, 'more coins', /^The things to collect of this game:\n  assets\/village\.scene:13  pickup what=coin\n[^\n]*\n  2 of prefab coin, the first: assets\/village\.scene:15  entity coin_1 of=coin/, null],
    [full, 'the camera should look from above', /that is the kind `top`: write `"top` at the start of those words, as in `camera: "top distance 22"`/, null],
    [full, 'first person view', /that is the kind `first`[^\n]*as in `camera: "first"`/, /The people of this game/],
    // Things of the scene, and of the code.
    [full, 'a villager who says hello', /^The people of this game:\n  assets\/village\.scene:5  npc who=florist-2/, null],
    [bare, 'add a lake', /^This game has no water yet: add to the scene `entity lake at=0,-0\.5,0` with a line `water size=100,100/, null],
    [bare, 'I want a dash on shift', /^This game has no keys yet: add `k\.bind\("dash", "Dash", app\.KEY_E, kit\.PAD_X\)` before `k\.ready\(\)`/, /Camera\.shift|Rect\.shift/],
    [full, 'call the game Mill Run', /^The title of this game:\n  \S+\.blood:10  title: "Windmill Village"/, null],
    [full, 'a sound when a coin is taken', /^The sounds of this game:\n  \S+\.blood:15  k\.sound\("coin", "coin"\)/, null],
    [full, 'show the score on the screen', /^The words on the picture of this game:\n  \S+\.blood:25 [^\n]*scene_text/, null],
    [bare, 'add an enemy that follows me', /^It has:[^\n]*\nReady for it[^\n]*\n- enemies: `kit\.Chaser\.new\(mut l, at, 1\.6, 0\.4\)`/, /Film\.follow|Body\.follow/]
  ]
  let now; const bad = []
  for (const [game, wish, begins, never] of table) {
    if (now !== game) { write(game); now = game }
    const t = change(G, wish), head = first(t, 5)
    if (!begins.test(head) || never?.test(t) || t.length >= 1700 || !/\nThen: bones check \S+ after every edit/.test(t)) bad.push(`${wish} (${t.length} letters):\n${t}`)
  }
  assert.equal(bad.length, 0, `${bad.length} of ${table.length} wishes go wrong:\n\n${bad.join('\n\n')}`)
})
