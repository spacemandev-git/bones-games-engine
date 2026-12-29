// node --test --test-force-exit tools/agent/test/places.test.mjs: every place of the example games `show_…` opens and runs for a third of a second, without a graphics card.
// The other suites open one place of each; a place that fell over at its first picture was seen by none of them.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT, exec, Session } from '../core.mjs'
import { build } from '../build.mjs'

const ctx = { session: new Session('test-places') }, text = f => readFileSync(join(ROOT, f), 'utf8')
/// How many names stand in the list NAME of a game: a place added there is opened here.
const count = (f, name) => { const n = new RegExp(`^const ${name}: \\[\\w+; (\\d+)\\]`, 'm').exec(text(f))?.[1]; assert.ok(n, `${f} has no list ${name} any more: say here how its places are counted`); return +n }, each = (n, key) => Array.from({ length: n }, (_, i) => ({ [key]: `${i}` }))
/// The places of a game, each as the environment that begins there. A game that is not named has one.
const PLACES = {
  show_styles: [...each(count('games/show_styles/show_styles.blood', 'PLACES'), 'SHOW_PLACE'), { SHOW_PLACE: '3', SHOW_NIGHT: '1' }],
  show_endless: each(4, 'LOOK'), show_isle: [{ RUNG: '4' }, { HOUR: '0.9' }], show_worlds: [{ WORLD: '4' }, { WORLD: '5' }],
}
const games = readdirSync(join(ROOT, 'games')).filter(g => g.startsWith('show_') && existsSync(join(ROOT, 'games', g, 'package.blood')) && text(`games/${g}/package.blood`).includes('"bones_frame"'))
test('every game named here is there', () => { assert.ok(games.length >= 7); for (const g of Object.keys(PLACES)) assert.ok(games.includes(g), g) })
for (const g of games) test(`${g}: every place opens and runs`, async () => {
  const exe = await build(ctx, g, false)
  for (const at of PLACES[g] ?? [{}]) {
    const where = `${g} ${JSON.stringify(at)}`, r = await exec(exe, [], { env: { BONES_HEADLESS: '1', BONES_DRAW: '0', BONES_FRAMES: '20', KIT_MENU: 'play', ...at }, timeout: 60000 }).catch(e => assert.fail(`${where}: ${e.message}`))
    assert.equal(r.code, 0, `${where}: ${(r.out + r.err).slice(-600)}`)
  }
})
