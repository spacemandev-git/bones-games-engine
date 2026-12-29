// node --test --test-force-exit tools/agent/test/kinds.test.mjs (one alone: --test-name-pattern=race): every game that `bones new` makes passes the playtest as it is, and so does every empty one (--test-name-pattern=empty). No graphics card.
import { test, describe, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT, Session, alive, sleep } from '../core.mjs'
import { BARE, build, create, kinds, test as play } from '../build.mjs'
import { OPS } from '../ops.mjs'
import { Link, Runs, forget, start } from '../link.mjs'
import { playtest } from '../playtest.mjs'
import { EV } from '../script.mjs'
import { scratch, sweep } from './scratch.mjs'
import { load, compare } from '../png.mjs'

// A world needs a server: world.test.mjs. The game without a kind is games/starter with a link added, so it is not here: games/starter has none.
const games = [...Object.keys(kinds()).filter(k => k !== 'world').map(k => `start_${k}`)]
/// What the tester drives, sails and flies itself, without the game's autopilot.
const steered = ['start_race', 'start_boat', 'start_flight']
describe('kinds', { concurrency: 4 }, () => { for (const g of games) test(`${g} passes untouched`, async () => {
  const ctx = { session: new Session(`test-kinds-${g}`) }, exe = await build(ctx, g, false), r = await playtest(ctx, g, { exe, draw: false }); console.log(r.text.split('\n').slice(0, 2).join('\n')); assert.ok(r.ok, r.text); assert.deepEqual(r.missed, [])
  if (steered.includes(g)) assert.doesNotMatch(r.text, /CALM=1/)
}) })

/// What the best run does not pass through: the title, as a player has it, and the closing screen of a round that was lost. Three short runs.
test('a game on the kit shows its title with menus, and its closing screen when the round is lost', { timeout: 1800000 }, async () => {
  const ctx = { session: new Session('test-kinds-start_tiles') }, shot = a => OPS.screenshot.run(ctx, { game: 'start_tiles', size: '320x180', ...a }), differ = (a, b) => compare(load(a.images.at(-1)), load(b.images.at(-1)), 8).changed
  const title = await shot({ menus: true, frame: 60 }), entered = await shot({ menus: true, play: 'Enter, wait 1s' }); assert.ok(differ(entered, title) > 0.05, 'with menus the title comes first, and Enter begins the round')
  const lost = await shot({ until: 'lost' }); assert.ok(lost.ok, lost.text); assert.match(lost.text, /^\S+\.png: start_tiles at frame \d+ \(\d+\.\d s\), the round ended: "Lost in the dark, 0 stars"; this is its closing screen, as a player has it$/m)
  assert.ok(differ(lost, entered) > 0.05, 'the closing screen lies over the game')
})
test('a picture waits for a line of the log, and says so when none comes', { timeout: 1800000 }, async () => {
  const ctx = { session: new Session('test-kinds-start_third') }, shot = until => OPS.screenshot.run(ctx, { game: 'start_third', size: '320x180', until, frame: 600 })
  const r = await shot('log things,'); assert.ok(r.ok, r.text); assert.match(r.text, /^\S+\.png: start_third at frame (\d+) \(\d+\.\d s\), the log says: level: \d+ things, .*\ntick \1 /m)
  await assert.rejects(() => shot('log no such words'), e => e.refusal && /^a line with "no such words" in the log: that did not happen in 10 s of play/.test(e.message) && /app\.log\(TEXT\)/.test(e.message))
})

/// What a game asks behind `drawing` it asks in no picture that a tool leaves out: the one in which a key goes down is drawn all the same.
test('a key that is pressed while no picture is drawn is heard behind `drawing` too', async () => {
  const g = scratch('heard'), file = join(ROOT, 'games', g, `${g}.blood`), asks = 'if !g.k.drawing() { return }\n', ctx = { session: new Session(`test-${g}`) }
  try {
    create(g, 'third', [], [], true); const code = readFileSync(file, 'utf8'); assert.equal(code.split(asks).length, 2)
    writeFileSync(file, code.replace(asks, `${asks}    if g.k.app.input.hit(13) { g.heard += 1 }\n    g.k.agent.note("heard", "\${g.heard}")\n`).replace(/^(pub struct Game \{\n)/m, '$1    heard: u32 = 0\n'))
    const p = start(ctx.session, g, { exe: await build(ctx, g, false), size: '64x64', paused: true })
    try {
      const l = await Link.open(p.r), key = (t, kind) => ({ t, kind, code: 13, x: 0, y: 0 }), s = await l.play([key(41, EV.down), key(44, EV.up), key(61, EV.down), key(64, EV.up)], 90, { draw: 'none' })
      assert.equal(s.notes.heard, '2')
    } finally { forget(p.r) }
  } finally { sweep() }
})

/// The default of the engine stays off, so that a game that exists looks as it did: new ones say it themselves.
test('every new game with a scene leaves out the lamps that the day outshines', () => {
  const empty = 'tools/agent/empty', files = [...games.concat('start_world', 'starter').map(g => `games/${g}/${g}.blood`), ...readdirSync(join(ROOT, empty)).filter(f => f.endsWith('.blood')).map(f => `${empty}/${f}`)]
  const scenes = files.filter(f => existsSync(join(ROOT, f)) && readFileSync(join(ROOT, f), 'utf8').includes('kit.Level.open('))
  assert.ok(scenes.length > 12); for (const f of scenes) assert.match(readFileSync(join(ROOT, f), 'utf8'), /^ +k\.frame\.lamps_yield = true\b/m, f)
})

/// `--empty`: made here, for no folder of games/ has them. All goals are reached, their own tests pass, and the shared world lets a crowd in.
describe('empty', { concurrency: 4 }, () => {
  const all = [...Object.keys(kinds()), ...Object.keys(BARE)], name = k => scratch(k)
  before(() => { sweep(); for (const k of all) create(name(k), k, [], [], true) }); after(() => sweep())
  for (const k of all) test(`an empty ${k} can be won`, async () => {
    const g = name(k), ctx = { session: new Session(`test-${g}`) }, exe = await build(ctx, g, false), r = await playtest(ctx, g, { exe, draw: false }); console.log(r.text.split('\n').slice(0, 2).join('\n')); assert.ok(r.ok, r.text); assert.deepEqual(r.missed, [])
    assert.match(await play(ctx, 'games/' + g), /\d tests? pass/)
    if (k !== 'world') return
    try {
      await OPS.run.run(ctx, { game: g, crowd: 12 }); const { log, pid } = Runs.parts(ctx.session, g, 'crowd')[0], all = () => readFileSync(log, 'utf8').includes('12 of 12 are in')
      for (const t0 = Date.now(); !all(); await sleep(50)) assert.ok(Date.now() - t0 < 120000 && alive(pid) || all(), readFileSync(log, 'utf8'))
    } finally { await OPS.stop.run(ctx, {}) }
  })
})
