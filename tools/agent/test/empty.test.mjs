// node --test --test-force-exit tools/agent/test/empty.test.mjs: `bones new NAME --kind KIND --empty` for every kind. What each is like is told here, that each builds and can be won: kinds.test.mjs.
import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ROOT } from '../core.mjs'
import { BARE, kinds } from '../build.mjs'
import { empty, onMoon, pick } from '../empty.mjs'
import { scratch, sweep } from './scratch.mjs'

const all = [...Object.keys(kinds()), ...Object.keys(BARE)], files = Object.fromEntries(all.map(k => [k, Object.fromEntries(empty('my_game', k))]))
const name = scratch(''), dir = join(ROOT, 'games', name), bones = (...a) => spawnSync(join(ROOT, 'tools/bones'), a, { encoding: 'utf8' })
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
    // The flat map and the board draw their own figures, points and walls.
    const [most, long] = k === 'tiles' || k === 'board' ? [264, 13900] : [208, 10900]; assert.ok(lines.length < most && t.length < long, `${k}: ${lines.length} lines, ${t.length} characters`); assert.ok(head.length >= 8 && head.length <= 15, `${k}: ${head.length} lines`)
    for (const w of [/The rules/, /A thing/, /last screen/, /A sound|a sound/, /`bones test my_game`/, /`bones playtest my_game`/]) assert.match(head.join('\n'), w, k)
  }
})
test('a game plays without the story of a starter', () => { for (const k of all) for (const [n, t] of Object.entries(files[k])) none(t, /lantern|jelly|jellies|village|ruin|owlet|feast/i, k + ' ' + n) })
test('who walks off the ground falls and comes back before the world ends', () => {
  for (const k of all) { const t = files[k]['assets/world.scene']; if (!t || k === 'flight') continue; const edge = +/max=(\d+)/.exec(t)[1], ground = +/terrain size=(\d+)/.exec(t)[1] / 2; assert.ok(edge >= ground + 20, `${k}: ground to ${ground}, world to ${edge}`) }
  // An aeroplane does not fall: it is turned back.
  assert.match(files.flight['my_game.blood'], /> 1450\.0 \{ g\.k\.start\(\) \}/); assert.match(files.flight['assets/world.scene'], /max=1500,/)
})
test('a kind with nothing finished to copy is an empty game with and without --empty, and its page says what to change', () => {
  const r = bones('new', name, '--kind', 'board'); assert.equal(r.status, 0, r.stderr); assert.match(r.stdout, /an empty game of kind board\nnext: bones guide board/); assert.equal(readFileSync(join(dir, name + '.blood'), 'utf8'), Object.fromEntries(empty(name, 'board'))[name + '.blood']); rmSync(dir, { recursive: true })
  const said = bones('new', name, '--empty', '--idea', 'push crates onto marks, and take a move back'); assert.equal(said.status, 0, said.stderr); assert.match(said.stdout, /an empty game of kind board/); rmSync(dir, { recursive: true })
})
test('parts of a text are for the kinds they name', () => { assert.equal(pick('a\n//? x y\nb\n//? z\nc\n//?\nd', 'y'), 'a\nb\nd'); assert.equal(pick('a\n//? x y\nb\n//? z\nc\n//?\nd', 'z'), 'a\nc\nd') })
test('a shared world can be walked with clicks: the same files, and nothing of the keys', () => {
  const f = Object.fromEntries(empty('my_game', 'world', 'click')), k = files.world
  assert.deepEqual(Object.keys(f), Object.keys(k)); assert.match(f['package.blood'], /name: "nav"/); assert.doesNotMatch(k['package.blood'], /name: "nav"/)
  for (const [n, t] of Object.entries(f)) { none(t, /^\/\/\?|\b(NAME|TITLE|KIND)\b/m, n); none(t, /\n\n\n|[ \t]\n/, n) }
  assert.match(f['rules.blood'], /net\.Path/); none(f['rules.blood'], /net\.Mover|seventh/, 'rules'); none(k['rules.blood'], /net\.Path|nav\./, 'rules of the keys'); assert.match(f['link.blood'], /\.Key \{ seed/)
  for (const w of ['cottage', 'smithy']) assert.match(f['assets/world.scene'], new RegExp(`kind=${w}`)); none(k['assets/world.scene'], /building/, 'the scene of the keys')
})
test('the command says what to read, tells of itself in one line, and takes light from an idea', () => {
  const plain = bones('new', name, '--kind', 'race'); assert.equal(plain.status, 0, plain.stderr); assert.equal(plain.stdout.match(/^.*--empty.*$/gm).length, 1); assert.match(plain.stdout, /bones new NAME --kind race --empty/); rmSync(dir, { recursive: true })
  const r = bones('new', name, '--empty'); assert.equal(r.status, 0, r.stderr); assert.match(r.stdout, /an empty game of kind third\nnext: these are the files that bones guide third prints/); assert.doesNotMatch(r.stdout, /--empty/); rmSync(dir, { recursive: true })
  const lit = bones('new', name, '--empty', '--idea', 'a first person game with soft shadows and forgiving jumps'); assert.equal(lit.status, 0, lit.stderr); assert.match(lit.stdout, /kind first/); assert.doesNotMatch(lit.stdout, /Applied.*[A-Z]{3}/)
  assert.match(readFileSync(join(dir, 'assets/world.scene'), 'utf8'), /^ +sun .*width=3/m); assert.ok(existsSync(join(dir, name + '_tests.blood')))
  // An idea for an empty game of a kind that has a short page: one answer with the files as they were written and the parts its words name.
  assert.match(lit.stdout, new RegExp('`' + name + '_tests\\.blood` plays the rules: ')); for (const f of [name + '.blood', 'assets/world.scene']) assert.ok(lit.stdout.includes(readFileSync(join(dir, f), 'utf8').trimEnd()), 'the answer prints ' + f)
  assert.match(lit.stdout, /^# First person · a game of your own$/m); assert.match(lit.stdout, new RegExp(`^# games/${name} is made`, 'm')); assert.match(lit.stdout, /Coyote time/); assert.doesNotMatch(lit.stdout, /see games\//)
  const again = bones('new', name, '--empty'); assert.equal(again.status, 1); assert.match(again.stderr, /taken/); rmSync(dir, { recursive: true })
  const fox = bones('new', name, '--empty', '--idea', 'a fox gathers berries behind a locked gate before night falls'); assert.equal(fox.status, 0, fox.stderr); assert.match(fox.stdout, /kind third; your words do not say from where it is seen/)
  assert.match(fox.stdout, /\n## door: [^]*\n## animal: /); assert.match(fox.stdout, /\(also: tools\/bones guide third [a-z ]+\)/); assert.ok(fox.stdout.length < 24000, `the answer has ${fox.stdout.length} letters`)
})
test('the games a test makes are its own: another run that is still going keeps its games', t => {
  const at = mkdtempSync(join(tmpdir(), 'bones-scratch-')); t.after(() => rmSync(at, { recursive: true, force: true }))
  // Our parent stands for a run that is still going, a process that has ended for one that is not.
  const mine = scratch('race'), theirs = scratch('race', process.ppid), left = scratch('race', spawnSync(process.execPath, ['-e', '']).pid)
  assert.notEqual(mine, theirs)
  for (const n of [mine, theirs, left, 'my_game']) mkdirSync(join(at, n))
  sweep(at)
  assert.deepEqual(readdirSync(at).sort(), ['my_game', theirs].sort())
  for (const k of all) assert.match(scratch(k, 4194304), /^[a-z][a-z0-9_]{1,30}$/, 'a name that `bones new` takes')
  assert.equal(spawnSync('git', ['check-ignore', '-q', `games/${mine}/package.blood`], { cwd: ROOT }).status, 0, 'git leaves it alone')
})
test('an empty game on a moon has no air, no meadow and no trees, and only an idea that plays there gets one', async () => {
  const idea = await import('../idea.mjs')
  for (const t of ['a walk on the moon', 'lunar lander with little fuel', 'you explore a small moon', 'moon base survival']) assert.ok(idea.onMoon(t), t)
  for (const t of ['a wolf howls at the moon', 'not on the moon but in a forest', 'a farm under the full moon', 'lunar new year parade']) assert.ok(!idea.onMoon(t), t)
  const plain = files.third['assets/world.scene'], there = onMoon(plain)
  assert.match(there, /^  sky look=airless weight=0\.165$/m); assert.match(there, /^  stars$/m); assert.match(there, /craters many=/); assert.doesNotMatch(there, /^  (cover|plants|sky look=fair)/m); assert.match(there, /^entity ground\n[^]*?^  terrain size=130 .*\n  vary$/m); assert.match(there, /^scene world min=-130,-40,-130 max=130,40,130$/m)
  assert.equal(onMoon(files.race['assets/world.scene']), files.race['assets/world.scene'])
  assert.match(idea.answer('you explore a small moon and collect crystals').text, /look=airless weight=0\.165[^]*craters many=/)
})
