// node --test tools/agent/test/place.test.mjs: games in folders of their own, beside an engine that nobody may write to (tools/agent/place.mjs). Every verb is called from there, as somebody would who made
// such a game; at the end the engine is as it was. It builds the engine once in a store of its own: five minutes on a quiet machine. And the taking away of worktrees, which needs no compiler.
import '../../windows.mjs'; import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'; import { appendFileSync, chmodSync, cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'; import { join } from 'node:path'
import { ROOT, exec } from '../core.mjs'; import { noHeaders } from '../build.mjs'

const T = realpathSync(mkdtempSync(join(tmpdir(), 'bones-place-'))), engine = join(T, 'engine'), games = join(T, 'my games'), fox = join(games, 'fox'), crab = join(T, 'else', 'crab'), env = { BONES_CACHE: join(T, 'cache'), BONES_SESSION: 'place-test' }
const all = d => readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? [join(d, e.name), ...all(join(d, e.name))] : [join(d, e.name)])
const access = how => { for (const f of [engine, ...all(engine)]) { const s = lstatSync(f); if (!s.isSymbolicLink()) chmodSync(f, how ? s.mode | 0o200 : s.mode & 0o555) } }
const state = () => all(engine).map(f => `${f} ${lstatSync(f).mtimeMs}`).join('\n'), bones = (cwd, ...a) => exec(join(engine, 'tools/bones'), a, { cwd, env, timeout: 1200000 })
const ok = async (cwd, ...a) => { const r = await bones(cwd, ...a); assert.equal(r.code, 0, `bones ${a.join(' ')}\n${r.all}`); return r.all }, no = async (re, cwd, ...a) => { const r = await bones(cwd, ...a); assert.notEqual(r.code, 0, `bones ${a.join(' ')} was not refused\n${r.all}`); assert.match(r.all, re) }
/// `tools/test.sh --no-gpu` says so, for machines that have none: then nothing is opened, and what is checked, tested, taken and packed there is looked at all the same.
const card = !process.env.BONES_NO_CARD
/// What is new, gone or written anew in the folder of the engine: thousands of lines side by side would tell nobody.
const untouched = () => { const now = state().split('\n'), then = was.split('\n'), a = new Set(now), b = new Set(then); assert.deepEqual([...now.filter(l => !b.has(l)).map(l => '+ ' + l), ...then.filter(l => !a.has(l)).map(l => '- ' + l)].slice(0, 40), []) }
let was
before(() => {
  mkdirSync(engine); for (const n of readdirSync(ROOT)) if (!/^(build|\.git|bones-worktrees)$/.test(n)) cpSync(join(ROOT, n), join(engine, n), { recursive: true, verbatimSymlinks: true, filter: f => !/[\\/](\.blood|build)$/.test(f) })
  writeFileSync(join(engine, '.git'), lstatSync(join(ROOT, '.git')).isFile() ? readFileSync(join(ROOT, '.git')) : `gitdir: ${join(ROOT, '.git')}\n`) // a new store begins with what the nearest one has built
  mkdirSync(games); mkdirSync(join(T, 'else')); access(false); was = state()
})
after(async () => {
  if (existsSync(fox)) await bones(fox, 'stop'); if (existsSync(engine)) access(true); rmSync(T, { recursive: true, force: true })
  const ws = join(process.env.BLOOD_CACHE_DIR || join(homedir(), '.cache/blood'), 'v1/ws'); for (const n of existsSync(ws) ? readdirSync(ws) : []) try { if (readFileSync(join(ws, n, 'origin'), 'utf8').includes(JSON.stringify(T).slice(1, -1))) rmSync(join(ws, n), { recursive: true, force: true }) } catch (e) { if (e.code !== 'ENOENT') throw e }
})

test('a new game in an empty folder is complete, and names that nobody could tell apart are refused', async () => {
  await ok(games, 'new', 'fox', '--empty', '--idea', 'a fox looks for berries'); for (const f of ['package.blood', 'workspace.blood', 'AGENTS.md', '.gitignore', 'fox.blood']) assert.ok(existsSync(join(fox, f)), f)
  assert.ok(readFileSync(join(fox, 'workspace.blood'), 'utf8').startsWith(`// Engine: ${engine}\n`)); await ok(T, 'new', 'else/crab', '--empty', '--idea', 'a crab gathers shells')
  await no(/so is .*starter of the engine/, games, 'new', 'starter'); await no(/cannot be a game name/, games, 'new', 'Bad-Name'); await no(/inside the game/, fox, 'new', 'other'); assert.deepEqual(readdirSync(games), ['fox'])
})
test('no path leads a verb out of the folder of the game', async () => {
  symlinkSync(T, join(fox, 'assets/out'), 'junction')
  for (const to of ['../evil.txt', join(T, 'evil.txt'), 'assets/out/evil.txt', join(engine, 'library/models/evil.txt'), 'library/models/evil.txt', 'games/starter/assets/evil.txt']) await no(/outside|belongs to the engine|use a path under/, fox, 'level', 'new', 'crypt', '--save', to.replace(/txt$/, 'level'))
  await no(/belongs to the engine/, fox, 'assets', 'use', 'barrel', 'start_third'); await no(/belongs to the engine/, fox, 'ui', 'add', 'start_third', 'wardrobe'); await no(/belongs to the engine/, fox, 'feature', 'add', 'start_third', 'evil')
  if (!noHeaders()) await no(/engine/, fox, 'organ', 'new', 'evil') // its helper has to be linked
  rmSync(join(fox, 'assets/out')); assert.ok(![T, games, fox].some(d => readdirSync(d).some(n => /evil/.test(n)))); untouched()
})
test('from the folder of a game it is checked, tested, played by itself and shown, natively and in a browser', { timeout: 2400000 }, async () => {
  if (card) { const went = await ok(fox, 'go'); assert.match(went, /^PASS fox/m); assert.doesNotMatch(went, /my build/, 'a full path is left whole'); assert.match(await ok(fox, 'go', '--web'), /^PASS fox/m) }
  await Promise.all([ok(fox, 'test'), ok(fox, 'lint'), ok(games, 'check', 'fox'), ok(T, 'check', './my games/fox'), ...card ? [ok(fox, 'screenshot'), ok(fox, 'playtest')] : []])
})
test('a game is played there, takes models and figures, and is packed; what is written lies in it', { timeout: 1800000 }, async () => {
  if (card) { await ok(fox, 'run'); assert.match(await ok(fox, 'play', 'fox', 'hold W 1s'), /^tick \d+ \(1\.0 s\)/); await ok(fox, 'look'); await ok(fox, 'state'); await ok(fox, 'stop') }
  await ok(fox, 'assets', 'use', 'barrel', 'fox'); await ok(fox, 'character', 'export', 'ranger', '--out', 'ranger.glb')
  await Promise.all([...card ? [ok(fox, 'character', 'adopt', 'build/ranger.glb', '--save', 'assets/ranger.map'), ok(fox, 'model', 'look', 'assets/barrel.txt'), ok(fox, 'sculpt', 'look', 'ram')] : [], ok(fox, 'level', 'new', 'crypt', '--game', 'fox')])
  for (const f of [...card ? ['assets/ranger.map'] : [], 'assets/barrel.txt', 'assets/crypt.level', 'build/ranger.glb']) assert.ok(existsSync(join(fox, f)), f)
  await ok(fox, 'pack'); assert.ok(existsSync(join(fox, 'build/release/fox/web/game.wasm'))); if (card) { await ok(games, 'character', 'new', 'hare'); assert.ok(existsSync(join(games, 'hare/workspace.blood'))) }
})
/// Calls these tools, one after the other, at a server that began in `cwd`, and gives what they said.
async function served(cwd, calls, root = engine) {
  const p = spawn(join(root, 'tools/bones'), ['mcp'], { cwd, env: { ...process.env, ...env }, stdio: ['pipe', 'pipe', 'inherit'] }), wait = new Map(); let b = '', fail; const over = new Promise((_, no) => { fail = no }); p.on('close', () => fail(Error('it ended'))); over.catch(() => {})
  p.stdout.setEncoding('utf8').on('data', d => { b += d; const l = b.split('\n'); b = l.pop(); for (const m of l.map(x => JSON.parse(x))) wait.get(m.id)?.(m) })
  const ask = (id, method, params) => { p.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n'); return Promise.race([over, new Promise(yes => wait.set(id, yes))]) }
  try { await ask(1, 'initialize', { protocolVersion: '2025-03-26', capabilities: {}, clientInfo: { name: 'test', version: '1' } }); const said = []; for (const [i, [name, args]] of calls.entries()) said.push((await ask(i + 2, 'tools/call', { name, arguments: args })).result.content[0].text); return said } finally { p.kill() }
}
test('over MCP the folder in which the server began is the game, or the one where games are made', { timeout: 600000 }, async () => {
  assert.match((await served(fox, [['check', {}]]))[0], /^ok: fox type checks/)
  // Also beside an engine that one may write to: this checkout.
  const at = join(T, 'work'), before = readdirSync(join(ROOT, 'games')); mkdirSync(at); const [, checked] = await served(at, [['new', { name: 'newt', empty: true, idea: 'a newt climbs' }], ['check', { game: 'newt' }]], ROOT)
  assert.match(checked, /^ok: newt type checks/); assert.ok(existsSync(join(at, 'newt/workspace.blood'))); assert.deepEqual(readdirSync(join(ROOT, 'games')), before)
})
test('two games build at once in one build of the engine; a broken one and one of the same name stop nobody', { timeout: 1200000 }, async () => {
  for (const d of [fox, crab]) appendFileSync(join(d, `${d.split(/[\\/]/).pop()}.blood`), '// edited\n'); for (const r of await Promise.all([ok(fox, 'build'), ok(crab, 'build'), ok(crab, 'check')])) assert.doesNotMatch(r, /left out/)
  // The case over MCP has worked with this checkout as an engine too, and that one has a build of its own.
  const place = join(T, 'cache/place'), held = readdirSync(place).filter(n => /^engine-[\w-]+$/.test(n)).map(n => Object.keys(JSON.parse(readFileSync(join(place, n, 'owners'), 'utf8'))).sort()); assert.deepEqual(held.filter(l => l.includes('games/fox') || l.includes('games/crab')), [['games/crab', 'games/fox']])
  appendFileSync(join(crab, 'crab.blood'), 'fn broken( {\n'); await no(/crab\.blood:\d+.*syntax_error/, crab, 'check'); appendFileSync(join(fox, 'fox.blood'), '// again\n'); assert.match(await ok(fox, 'check'), /games\/crab does not load .* left out/)
  const twin = join(T, 'else/fox'); await ok(join(T, 'else'), 'new', 'fox', '--empty', '--idea', 'another fox'); await ok(twin, 'check'); assert.ok(!existsSync(join(twin, 'assets/barrel.txt')))
})
test('the engine is as it was', untouched)

test('a worktree goes only when nothing is lost with it', { skip: process.platform === 'win32' && 'needs a shell' }, async t => {
  const d = realpathSync(mkdtempSync(join(tmpdir(), 'bones-worktree-'))), main = join(d, 'main'), w = join(d, 'bones-worktrees/one'), git = async (cwd, ...a) => { const r = await exec('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', ...a], { cwd }); assert.equal(r.code, 0, r.all); return r.out }
  t.after(() => rmSync(d, { recursive: true, force: true })); mkdirSync(join(main, 'tools'), { recursive: true }); cpSync(join(ROOT, 'tools/worktree.sh'), join(main, 'tools/worktree.sh')); writeFileSync(join(main, '.gitignore'), 'build/\nnotes/\n')
  await git(main, 'init', '-q', '-b', 'main'); await git(main, 'add', '-A'); await git(main, 'commit', '-qm', 'one'); await git(main, 'worktree', 'add', '-q', '-b', 'one', w)
  const remove = () => exec('sh', [join(main, 'tools/worktree.sh'), '--remove', 'one'], { cwd: main, env: { BLOOD_CACHE_DIR: join(d, 'cache') } }), stays = async re => { const r = await remove(); assert.equal(r.code, 1, r.all); assert.match(r.all, re); assert.ok(existsSync(w)) }
  mkdirSync(join(d, 'cache/v1/ws/a'), { recursive: true }); mkdirSync(join(d, 'cache/v1/ws/b')); writeFileSync(join(d, 'cache/v1/ws/a/origin'), JSON.stringify({ physical_path: w })); writeFileSync(join(d, 'cache/v1/ws/b/origin'), JSON.stringify({ physical_path: w + '-two' }))
  mkdirSync(join(w, 'build')); writeFileSync(join(w, 'build/x'), ''); mkdirSync(join(w, 'notes')); writeFileSync(join(w, 'notes/x'), ''); await stays(/not committed:\n.*notes/); rmSync(join(w, 'notes'), { recursive: true })
  writeFileSync(join(w, 'new.txt'), ''); await stays(/not committed:\n.*new\.txt/); await git(w, 'add', '-A'); await git(w, 'commit', '-qm', 'two'); await stays(/neither in main nor on a remote:\n\w+ two/)
  await git(main, 'merge', '-q', 'one'); const r = await remove(); assert.equal(r.code, 0, r.all); assert.ok(!existsSync(w)); assert.doesNotMatch(await git(main, 'branch'), /one/); assert.deepEqual(readdirSync(join(d, 'cache/v1/ws')), ['b'])
})
