// node --test --test-force-exit tools/agent/test/empty.test.mjs: `bones new NAME --kind KIND --empty` for every kind. What each is like is told here, that each builds and can be won: kinds.test.mjs.
import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, rmSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { join } from 'node:path'
import { ROOT } from '../core.mjs'
import { kinds } from '../build.mjs'
import { empty, pick } from '../empty.mjs'

const all = Object.keys(kinds()), files = Object.fromEntries(all.map(k => [k, Object.fromEntries(empty('my_game', k))]))
const name = 'test_empty_' + process.pid, dir = join(ROOT, 'games', name), bones = (...a) => spawnSync(join(ROOT, 'tools/bones'), a, { encoding: 'utf8' })
const none = (t, re, where) => { const m = re.exec(t); assert.ok(!m, `${where}: ${m?.[0]}`) }
after(() => rmSync(dir, { recursive: true, force: true }))

test('every kind has an empty game, which names kit, and none of the marks of its text are left', () => {
  for (const k of all) {
    const f = files[k]; assert.match(f['package.blood'], /name: "my_game"\n[^]*Dep \{ name: "kit"/, k); assert.ok(f['my_game.blood'] && f['start.blood'] && f['my_game_tests.blood'], k)
    for (const [n, t] of Object.entries(f)) { none(t, /^\/\/\?|\b(NAME|TITLE|KIND|VEHICLE|TOGETHER)\b|NETstd|NETpar|(?<!games\/)\bstart_\w+/m, k + ' ' + n); none(t, /\n\n\n|[ \t]\n/, k + ' ' + n) }
    if (f['assets/world.scene']) assert.match(f['my_game.blood'], /assets: "games\/my_game\/assets"/, k)
  }
})
test('the main file is short enough to read whole, and its head says where everything goes', () => {
  for (const k of all) {
    const t = files[k]['my_game.blood'], lines = t.split('\n'), head = lines.slice(0, lines.findIndex(l => l.startsWith('namespace')))
    assert.ok(lines.length < 180 && t.length < 9000, `${k}: ${lines.length} lines, ${t.length} characters`); assert.ok(head.length >= 8 && head.length <= 13, `${k}: ${head.length} lines`)
    for (const w of [/The rules/, /A thing/, /last screen/, /A sound|a sound/, /`bones test my_game`/, /`bones playtest my_game`/]) assert.match(head.join('\n'), w, k)
  }
})
test('a game plays without the story of a starter', () => { for (const k of all) for (const [n, t] of Object.entries(files[k])) none(t, /lantern|jelly|jellies|village|ruin|owlet|feast/i, k + ' ' + n) })
test('who walks off the ground falls and comes back before the world ends', () => {
  for (const k of all) { const t = files[k]['assets/world.scene']; if (!t || k === 'flight') continue; const edge = +/max=(\d+)/.exec(t)[1], ground = +/terrain size=(\d+)/.exec(t)[1] / 2; assert.ok(edge >= ground + 20, `${k}: ground to ${ground}, world to ${edge}`) }
  // An aeroplane does not fall: it is turned back.
  assert.match(files.flight['my_game.blood'], /> 1450\.0 \{ g\.k\.start\(\) \}/); assert.match(files.flight['assets/world.scene'], /max=1500,/)
})
test('parts of a text are for the kinds they name', () => { assert.equal(pick('a\n//? x y\nb\n//? z\nc\n//?\nd', 'y'), 'a\nb\nd'); assert.equal(pick('a\n//? x y\nb\n//? z\nc\n//?\nd', 'z'), 'a\nc\nd') })
test('the command says what to read, tells of itself in one line, and takes light from an idea', () => {
  const plain = bones('new', name, '--kind', 'race'); assert.equal(plain.status, 0, plain.stderr); assert.equal(plain.stdout.match(/^.*--empty.*$/gm).length, 1); assert.match(plain.stdout, /bones new NAME --kind race --empty/); rmSync(dir, { recursive: true })
  const r = bones('new', name, '--empty'); assert.equal(r.status, 0, r.stderr); assert.match(r.stdout, /an empty game of kind third\n[^]*blood whole, \d+ lines/); assert.doesNotMatch(r.stdout, /--empty/); rmSync(dir, { recursive: true })
  const lit = bones('new', name, '--empty', '--idea', 'a first person game with soft shadows and forgiving jumps'); assert.equal(lit.status, 0, lit.stderr); assert.match(lit.stdout, /kind first/); assert.doesNotMatch(lit.stdout, /Applied.*[A-Z]{3}/)
  assert.match(readFileSync(join(dir, 'assets/world.scene'), 'utf8'), /^ +sun .*width=3/m); assert.ok(existsSync(join(dir, name + '_tests.blood')))
  const again = bones('new', name, '--empty'); assert.equal(again.status, 1); assert.match(again.stderr, /taken/)
})
