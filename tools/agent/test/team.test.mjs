// node --test --test-force-exit tools/agent/test/team.test.mjs: `bones team` and the merging of `bones join`, for a game in a repository of its own. No compiler: the check at the end of a join is that of `bones check`.
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { appendFileSync, existsSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'; import { join } from 'node:path'
import { ROOT, exec } from '../core.mjs'
import { clashes, join_, names } from '../team.mjs'

const T = realpathSync(mkdtempSync(join(tmpdir(), 'bones-team-'))), fox = join(T, 'fox'), h = { g: 'fox', top: fox, sub: '', team: 'fox-team/' }, seat = i => join(T, 'fox-team', String(i))
const id = { GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@localhost', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@localhost', GIT_CONFIG_COUNT: '2', GIT_CONFIG_KEY_0: 'commit.gpgsign', GIT_CONFIG_VALUE_0: 'false', GIT_CONFIG_KEY_1: 'core.autocrlf', GIT_CONFIG_VALUE_1: 'false' }, env = { BONES_CACHE: join(T, 'cache'), BONES_SESSION: 'team-test' }
Object.assign(process.env, id)
const git = async (at, ...a) => { const r = await exec('git', a, { cwd: at }); assert.equal(r.code, 0, `git ${a.join(' ')}\n${r.all}`); return r.out.trim() }, commit = async (at, what) => { await git(at, 'add', '-A'); await git(at, 'commit', '-qm', what) }
const bones = (at, ...a) => exec(process.execPath, [join(ROOT, 'tools/bones'), ...a], { cwd: at, env }), ok = async (at, ...a) => { const r = await bones(at, ...a); assert.equal(r.code, 0, `bones ${a.join(' ')}\n${r.all}`); return r.all }, no = async (re, at, ...a) => { const r = await bones(at, ...a); assert.notEqual(r.code, 0, r.all); assert.match(r.all, re) }
const edit = (f, a, b) => { const t = readFileSync(f, 'utf8'); assert.ok(t.includes(a), `${f}: ${a}`); writeFileSync(f, t.replace(a, () => b)) }
before(async () => { await ok(T, 'new', 'fox', '--empty', '--kind', 'third', '--idea', 'a fox gathers berries') })
after(() => rmSync(T, { recursive: true, force: true }))

test('a team needs a repository without open changes, and gets a checkout each beside it', async () => {
  await no(/no Git repository[^]*git init/, fox, 'team', '2'); await git(fox, 'init', '-q', '-b', 'main'); await commit(fox, 'fox'); appendFileSync(join(fox, 'fox.blood'), '// open\n'); await no(/not committed[^]*fox\.blood/, fox, 'team', '2'); await git(fox, 'checkout', '-q', '.')
  await no(/how many/, fox, 'team'); await no(/has no team/, fox, 'join'); await ok(fox, 'team', '2'); const said = await ok(fox, 'team', '4'); assert.equal(said.match(/was there/g).length, 2); for (const i of [1, 2, 3, 4]) assert.ok(said.includes(seat(i)) && existsSync(join(seat(i), 'fox.blood')))
  await no(/checkout of fox-team\/1/, seat(1), 'join')
})
test('features and ready screens of several branches come together, and what meets stays out and is told', async () => {
  await ok(seat(1), 'feature', 'add', 'shop'); edit(join(seat(1), 'shop.blood'), '.Open => {}', '.Open => g.k.bind("shop", "Shop", app.KEY_B, kit.PAD_Y)'); await commit(seat(1), 'shop')
  await ok(seat(2), 'feature', 'add', 'fox', 'day'); await ok(seat(2), 'ui', 'add', 'fox', 'bag'); edit(join(seat(2), 'day.blood'), '.Open => {}', '.Open => g.k.bind("day", "Day", app.KEY_B, kit.PAD_X)'); await commit(seat(2), 'day')
  await ok(seat(3), 'ui', 'add', 'fox', 'skills'); await commit(seat(3), 'skills'); writeFileSync(join(seat(4), 'loose.txt'), 'x')
  const a = await join_(h), said = a.said.join('\n'); assert.deepEqual([a.joined, a.out], [['fox-team/1', 'fox-team/3'], ['fox-team/2', 'fox-team/4']], said); assert.match(said, /key KEY_B: day\.blood:\d+ and shop\.blood:\d+/); assert.match(said, /not committed:\n +\?\? loose\.txt/); assert.equal(await git(fox, 'status', '--porcelain'), '')
  edit(join(seat(2), 'day.blood'), 'KEY_B', 'KEY_N'); await commit(seat(2), 'key'); rmSync(join(seat(4), 'loose.txt')); const b = await join_(h); assert.deepEqual([b.joined, b.out], [['fox-team/2'], []], b.said.join('\n'))
  const list = readFileSync(join(fox, 'features.blood'), 'utf8'); for (const l of ['screens: kit.Screens', 'pub shop: shop.State', 'pub day: day.State', '    bag: Bag', '    skills: Skills', 'shop.run(', 'day.run(', 'g.bag_screen()', 'g.skills_screen()']) assert.equal(list.split(l).length, 2, `${l}\n${list}`)
})
test('the same line, and the same names in other files, keep a branch out until its author has merged the game', async () => {
  for (const [at, what] of [[fox, 'main'], [seat(4), 'four']]) { edit(join(at, 'fox.blood'), 'namespace fox\n', `namespace fox\n// ${what}\n`); await commit(at, what) } let r = await join_(h); assert.match(r.said.join('\n'), /fox-team\/4 stays out: both changed the same lines of fox\.blood/); assert.ok(!existsSync(join(fox, '.git/MERGE_HEAD')))
  await git(seat(4), 'reset', '-q', '--hard', 'HEAD~1')
  for (const [at, f] of [[fox, 'a'], [seat(4), 'b']]) { writeFileSync(join(at, f + '.blood'), 'namespace fox\n\npub fn wage(n: u32) -> u32 { n }\n// g.k.sound("quiet", "coin")\nfn Game.ring(mut g: Game) { g.k.sound("bell", "coin") }\n'); writeFileSync(join(at, `assets/${f}.scene`), `scene ${f}\nentity well at=1,0,0\n  mesh box\n`); await commit(at, f) }
  const { same } = await clashes(h, 'fox-team/4'); assert.deepEqual(same.map(s => s.what).sort(), ['entity well', 'fn fox.Game.ring', 'fn fox.wage', 'sound bell']); r = await join_(h); assert.deepEqual(r.out, ['fox-team/4'])
  assert.ok(!(await names(h, 'HEAD')).has('sound quiet'))
})
test('checkouts go when their work is joined, and the others stay', async () => {
  const said = await ok(fox, 'team', '--remove'); for (const i of [1, 2, 3]) assert.ok(said.includes(`fox-team/${i} is gone`) && !existsSync(seat(i)), said); assert.match(said, /fox-team\/4 stays: its work is not joined/); assert.ok(existsSync(seat(4)))
  assert.equal(await git(fox, 'branch', '--format=%(refname:short)'), 'fox-team/4\nmain')
})
