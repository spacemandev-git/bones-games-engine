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
  assert.match(t, /phys\.CharacterDesc[^\n]*\n      in this game: me\.hero\.body\.d\.jump_height = 1\.1/); assert.match(t, /kit\.Hero\.step\(mut w: phys\.World/)
  assert.match(t, /^- jumping: .*`h\.body\.d\.jump_height`$/m); assert.match(t, new RegExp(`^Then: bones check ${G} after every edit · a test for the new rule in ${G}_tests\\.blood, bones test ${G}`, 'm'))
  assert.ok(t.length < 3000, `${t.length} letters`)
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
  // Words that the game does not have yet: said so, with what to read.
  assert.match(change(G, 'a grappling hook'), new RegExp(`None of these words stands in the game's files yet: grappling, hook\\. Read ${G}\\.blood whole`))
})
