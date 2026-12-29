// Builds beside each other, and a checkout that is new. Nothing here fetches from the network or draws.
import { test } from 'node:test'; import assert from 'node:assert/strict'
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, statSync, truncateSync, writeFileSync } from 'node:fs'
import { spawn, spawnSync } from 'node:child_process'; import { tmpdir } from 'node:os'; import { join, dirname } from 'node:path'
import { pathToFileURL } from 'node:url'; import { ROOT, exec, here, sleep } from '../core.mjs'; import { madeOf } from '../build.mjs'; import { ALONE, about, linked, members, needed, others } from '../alone.mjs'

const temp = f => async () => { const d = mkdtempSync(join(tmpdir(), 'bones-builds-')); try { await f(d) } finally { rmSync(d, { recursive: true, force: true }) } }
const put = (d, files) => { for (const [n, t] of Object.entries(files)) { mkdirSync(dirname(join(d, n)), { recursive: true }); writeFileSync(join(d, n), t); if (t.startsWith('#!')) chmodSync(join(d, n), 0o755) } }

test('the libraries are fetched once for a machine, and every other checkout copies them', { skip: process.platform === 'win32' }, temp(d => {
  // The parts for Windows, for they are only unpacked. `curl` says when it is asked; `unzip` makes what the archives hold.
  put(d, { 'bin/curl': `#!/bin/sh\necho x >> "${d}/asked"\nwhile [ $# -gt 1 ]; do [ "$1" != -o ] || : > "$2"; shift; done\n`, 'bin/sha256sum': '#!/bin/sh\ncat >/dev/null\n', 'bin/shasum': '#!/bin/sh\ncat >/dev/null\n',
    'bin/unzip': `#!/bin/sh\nd=$4; [ ! -e "${d}/broken" ] || exit 1\nfor f in include/webgpu/webgpu.h lib/wgpu.lib SDL3-3.4.14/include/SDL.h SDL3-3.4.14/lib/x64/SDL3.dll SDL3-3.4.14/lib/x64/SDL3.lib; do mkdir -p "$d/$(dirname $f)"; echo $f > "$d/$f"; done\n` })
  const make = n => { for (const f of ['fetch-native.sh', 'build-player.sh']) cpSync(join(ROOT, 'tools', f), join(d, n, 'tools', f), { recursive: true }); return n }
  const run = n => spawnSync('sh', [join(d, n, 'tools/fetch-native.sh'), 'windows'], { encoding: 'utf8', env: { ...process.env, PATH: `${d}/bin:${process.env.PATH}`, BONES_NATIVE: `${d}/store` } })
  const asked = () => existsSync(`${d}/asked`) ? readFileSync(`${d}/asked`, 'utf8').length / 2 : 0, lib = n => readFileSync(join(d, n, 'engine/rhi/third_party/wgpu/windows/lib/wgpu.lib'), 'utf8')
  // A fetch that fails leaves nothing behind that the next one would take for whole.
  writeFileSync(`${d}/broken`, ''); assert.notEqual(run(make('one')).status, 0); assert.deepEqual(readdirSync(`${d}/store`), []); rmSync(`${d}/broken`); rmSync(`${d}/asked`)
  let r = run('one'); assert.equal(r.status, 0, r.stderr); assert.equal(asked(), 2); assert.equal(lib('one'), 'lib/wgpu.lib\n')
  // What a checkout does to its own copy stays there, and libraries for other systems stay beside the new ones.
  writeFileSync(join(d, 'one/engine/rhi/third_party/wgpu/windows/lib/wgpu.lib'), 'mine'); put(d, { 'two/engine/rhi/third_party/wgpu/linux/lib/a': 'a' })
  r = run(make('two')); assert.equal(r.status, 0, r.stderr); assert.match(r.stdout, /copied from/); assert.equal(asked(), 2); assert.equal(lib('two'), 'lib/wgpu.lib\n')
  assert.ok(existsSync(join(d, 'two/engine/plat/third_party/sdl3/windows/lib/SDL3.dll'))); assert.ok(existsSync(join(d, 'two/engine/rhi/third_party/wgpu/linux/lib/a')))
  assert.equal(run('one').status, 0); assert.equal(lib('one'), 'lib/wgpu.lib\n')
}))

test('a new store of the compiler begins with what the nearest checkout has built', { skip: process.platform === 'win32' }, temp(d => {
  const ws = `${d}/cache/v1/ws`, env = { ...process.env, HOME: d, BLOOD_CACHE_DIR: `${d}/cache`, TMPDIR: `${d}/tmp`, BONES_STORE: '', BLOOD_DB: '', BONES_CARD_LOCK: '', GIT_CONFIG_GLOBAL: '/dev/null' }; mkdirSync(`${d}/tmp`)
  // A compiler that makes its store and says what it was asked.
  const key = (dir, slot) => `${ws}/${dir.split('/').at(-1)}-${slot ?? 'own'}`
  put(d, { '.blood/bin/blood': `#!/bin/sh\nslot=null; k=own; [ "$1" != --slot ] || { slot="\\"$2\\""; k=$2; shift 2; }\ns="${ws}/$(basename "$PWD")-$k"; mkdir -p "$s/f9/k2-cache"; echo '{"slot":'$slot',"physical_path":"'"$(pwd -P)"'","file_id":{"low":'$(ls -di . | awk '{ print $1 }')'}}' > "$s/origin"; [ -f "$s/f9/k2-cache/checkout-root.main" ] || echo own > "$s/f9/k2-cache/checkout-root.main"\n[ "$1" = load ] || echo "$@"\n` })
  const git = (dir, ...a) => assert.equal(spawnSync('git', ['-C', dir, '-c', 'user.name=t', '-c', 'user.email=t@t', ...a], { env, encoding: 'utf8' }).status, 0)
  const make = (n, changed) => { const at = join(d, n); put(at, { 'workspace.blood': 'Workspace {}\n' }); for (let i = 0; i < 40; i++) put(at, { [`engine/a/f${i}.blood`]: i < changed ? n : 'same' }); for (const f of ['blood', 'seed-store.sh']) cpSync(join(ROOT, 'tools', f), join(at, 'tools', f), { recursive: true }); git(at, 'init', '-q'); git(at, 'add', '-A'); git(at, 'commit', '-qm', 'x'); return at }
  const real = spawnSync('pwd', ['-P'], { cwd: d, encoding: 'utf8' }).stdout.trim()
  const store = (n, slot, memo) => { const k = key(n, slot); put(k, { origin: JSON.stringify({ slot: slot ?? null, physical_path: `${real}/${n}`, file_id: { low: statSync(join(d, n)).ino } }), 'f9/k2-cache/checkout-root.main': n, 'f9/k2-cache/from': n, 'f9/k2-tests/a': 'old tests', 'f9/.prune.lock': '', 'f9/k2-cache/memo.a': '' }); truncateSync(`${k}/f9/k2-cache/memo.a`, memo * 1e6) }
  const ask = (at, slot = '') => { const r = spawnSync(join(at, 'tools/blood'), ['check', 'x'], { cwd: at, env: { ...env, BONES_STORE: slot }, encoding: 'utf8' }); assert.equal(r.status, 0, r.stderr); assert.equal(r.stdout, 'check x\n'); return r.stderr }, got = (n, slot) => { try { return readFileSync(`${key(n, slot)}/f9/k2-cache/from`, 'utf8') } catch { return '' } }
  // Nobody has built anything: as without all this.
  assert.equal(ask(make('first', 0)), ''); assert.equal(got('first'), '')
  make('far', 30); store('far', null, 220); make('part', 3); store('part', null, 40); make('near', 2); store('near', null, 210); rmSync(key('first'), { recursive: true })
  const one = make('one', 1); assert.match(ask(one), /begun from that of \S*\/near \(\d+ MB, 2 files/); assert.equal(got('one'), 'near'); assert.equal(readFileSync(`${key('one')}/f9/k2-cache/checkout-root.main`, 'utf8').trim(), 'own'); assert.ok(!existsSync(`${key('one')}/f9/k2-tests`)); assert.equal(ask(one), '')
  // A folder made again at the same place begins again, too: its store would be emptied.
  renameSync(one, `${d}/away`); make('one', 0); rmSync(`${key('one')}/f9/k2-cache/from`); assert.match(ask(one), /\/near /); assert.equal(got('one'), 'near')
  // A second store of one checkout, and one that somebody uses is left alone.
  rmSync(key('one'), { recursive: true }); const lock = spawnSync('sh', ['-c', 'command -v lockf || command -v flock'], { encoding: 'utf8' }).stdout.trim().split('/').pop(); if (!lock) return
  const busy = spawn(lock, lock === 'lockf' ? ['-k', `${key('near')}/f9/.prune.lock`, 'sh', '-c', 'echo held; exec sleep 20'] : ['-s', `${key('near')}/f9/.prune.lock`, 'sh', '-c', 'echo held; exec sleep 20'], { detached: true, stdio: ['ignore', 'pipe', 'ignore'] })
  return new Promise(ok => busy.stdout.once('data', ok)).then(() => { assert.match(ask(one, 'web'), /\/part /); assert.equal(got('one', 'web'), 'part')
    // Stores for checks and tests are not copied, not even from their own kind: they would stay slow for ever.
    for (const kind of ['checks', 'tests-tiny', 'mine-checks']) { store('part', kind, 40); assert.equal(ask(one, kind), '') }
    // With an option before the verb, too.
    const r = spawnSync(join(one, 'tools/blood'), ['--json', 'check'], { cwd: one, env: { ...env, BONES_STORE: 'json' }, encoding: 'utf8' }); assert.equal(r.stdout, '--json check\n'); assert.ok(existsSync(key('one', 'json'))) }).finally(() => process.kill(-busy.pid, 'SIGKILL'))
}))

test('one session leaves half of the slots to others, and who waits is told who is running', { skip: process.platform === 'win32' || spawnSync('sh', ['-c', 'command -v lockf || command -v flock']).status !== 0 }, temp(async d => {
  // A compiler that says when it begins and goes on until it may end.
  mkdirSync(`${d}/tmp`); put(d, { '.blood/bin/blood': `#!/bin/sh\necho "$2" >> "${d}/begun"\nwhile [ ! -e "${d}/end" ]; do sleep 0.05; done\n` }); cpSync(join(ROOT, 'tools/blood'), join(d, 'tools/blood'), { recursive: true })
  const env = { ...process.env, HOME: d, TMPDIR: `${d}/tmp`, BONES_STORE: '', BLOOD_DB: `${d}/db`, BONES_CARD_LOCK: '', BONES_SLOTS: '', BONES_IN_SLOT: '' }, all = []
  const start = (session, name, more = {}) => { const p = spawn(join(d, 'tools/blood'), ['check', name], { env: { ...env, BONES_SESSION: session, ...more }, stdio: ['ignore', 'ignore', 'pipe'] }); p.err = ''; p.stderr.setEncoding('utf8').on('data', t => { p.err += t }); all.push(new Promise(ok => p.on('close', ok))); return p }
  const begun = () => existsSync(`${d}/begun`) ? readFileSync(`${d}/begun`, 'utf8').split('\n').filter(Boolean) : [], until = async f => { for (let i = 0; !f(); i++) { assert.ok(i < 600, `begun: ${begun()}`); await sleep(50) } }
  try {
    const mine = []; for (let i = 0; i < 64 && !mine.at(-1)?.err; i++) { const p = start('greedy', `g${i}`); mine.push(p); await until(() => p.err.split('\n').length > begun().length + 1 || begun().includes(`g${i}`)) }
    const n = begun().length; assert.ok(n >= 2 && n < 64); assert.match(mine.at(-1).err, new RegExp(`^tools/blood: waiting\\. Running now, at most (${2 * n}|${2 * n - 1}) together and ${n} for one session:\\n( {2}greedy: check, for \\d+ s \\(process \\d+\\)\\n){${n}}$`))
    start('modest', 'm'); await until(() => begun().includes('m')); assert.ok(!begun().includes(`g${n}`))
    // A number of slots that somebody set holds for all together.
    const p = start('other', 'o', { BONES_SLOTS: '1' }); await until(() => p.err); assert.match(p.err, /at most 1 together/)
  } finally { writeFileSync(`${d}/end`, ''); await Promise.all(all) }
  assert.ok(begun().includes('o'))
}))

test('a slot that becomes free goes first to a short build that somebody waits for', { skip: process.platform === 'win32' || spawnSync('sh', ['-c', 'command -v lockf || command -v flock']).status !== 0 }, temp(async d => {
  mkdirSync(`${d}/tmp`); put(d, { '.blood/bin/blood': `#!/bin/sh\necho "$2" >> "${d}/begun"\nwhile [ ! -e "${d}/end" ] && [ ! -e "${d}/end-$2" ]; do sleep 0.02; done\n` }); cpSync(join(ROOT, 'tools/blood'), join(d, 'tools/blood'), { recursive: true })
  const env = { ...process.env, HOME: d, TMPDIR: `${d}/tmp`, BONES_STORE: '', BLOOD_DB: `${d}/db`, BONES_CARD_LOCK: '', BONES_SLOTS: '1', BONES_IN_SLOT: '' }, all = [], slots = join(d, 'tmp', `bones-slots-${process.getuid()}`)
  const start = (...a) => { const p = spawn(join(d, 'tools/blood'), a, { env, stdio: ['ignore', 'ignore', 'pipe'] }); p.err = ''; p.stderr.setEncoding('utf8').on('data', t => { p.err += t }); all.push(new Promise(ok => p.on('close', ok))); return p }
  const begun = () => existsSync(`${d}/begun`) ? readFileSync(`${d}/begun`, 'utf8').split('\n').filter(Boolean) : [], until = async f => { for (let i = 0; !f(); i++) { assert.ok(i < 600, `begun: ${begun()}`); await sleep(20) } }, end = n => writeFileSync(`${d}/end-${n}`, '')
  try {
    start('build', 'first'); await until(() => begun().length)
    const long = [1, 2, 3, 4, 5, 6].map(i => start('build', `long${i}`)); await until(() => long.every(p => p.err))
    // Two short ones come last. Beside them lies what a killed one left behind.
    const gone = spawnSync('true').pid; writeFileSync(join(slots, `first-${gone}`), ''); start('build', 'short', '--dev'); start('--json', 'check'); const said = () => readdirSync(slots).filter(f => f.startsWith('first-')).length
    await until(() => said() === 2); end('first'); await until(() => begun().length === 2); assert.match(begun()[1], /^(short|check)$/)
    end(begun()[1]); await until(() => begun().length === 3); assert.deepEqual(begun().slice(1).sort(), ['check', 'short'])
    end(begun()[2]); await until(() => begun().length === 4); assert.match(begun()[3], /^long/); assert.equal(said(), 0)
  } finally { writeFileSync(`${d}/end`, ''); await Promise.all(all) }
}))

const small = d => { put(d, { 'workspace.blood': 'Workspace { toolchain: "0.0.26", members: ["engine/*", "games/*", "tools/files"] }\n',
  'package.lock': 'Lock {\n  deps: [\n    LockedDep {\n      name: "math"\n    }\n    LockedDep {\n      name: "kv"\n      caps: [.Fs]\n    }\n    LockedDep {\n      name: "deeper"\n    }\n  ]\n}\n',
  'engine/kit/package.blood': 'Package { name: "kit", deps: [Dep { name: "math", source: .Blood }] }\n', 'engine/kit/kit.blood': 'kit', 'engine/realm/package.blood': 'Package { name: "realm", deps: [Dep { name: "kv", source: .Blood }] }\n', 'engine/realm/realm.blood': 'realm',
  'tools/files/package.blood': 'Package { name: "model_files" }\n', 'games/mine/package.blood': 'Package {\n    name: "mine"\n    deps: [Dep { name: "kit" }, Dep { name: "parts" }]\n}\n', 'games/mine/mine.blood': 'one', 'games/mine/assets/world.scene': 'sky',
  'games/parts/package.blood': 'Package { deps: [Dep { name: "model_files" }] }\n', 'games/zz_bad/package.blood': 'Package { name: "zz_bad", src: ', 'games/zz_bad/zz_bad.blood': 'fn f( {\n', 'games/mine_too/package.blood': 'Package { name: "mine_too", deps: [Dep { name: "mine" }] }\n', 'games/mine_too/a.blood': 'x' }); return members(d) }
test('a fault that stops the compiler in a package that is not needed is told apart from one that is', temp(d => {
  const all = small(d), mine = all.find(p => p.name === 'mine'), whose = (...l) => others(all, mine, l.join('\n'), d), at = (code, f, line) => `[load] rejected ${code}: x (${f}) at ${f}:${line}:3\n --> ${f}:${line}:3\n  |\n${line} | x`
  assert.deepEqual(needed(all, mine).map(p => p.dir), ['games/mine', 'engine/kit', 'games/parts', 'tools/files'])
  for (const a of [['build', 'mine.main', '-o', 'build/x'], ['--json', 'check', '--all-errors', 'games/mine'], ['test', 'games/mine/a_tests.blood', '-k', 'kit'], ['build', 'mine', '--target', 'wasm32-unknown-unknown'], ['build', '-o', 'kit', './games/mine/']]) assert.equal(about(all, a), mine, a.join(' '))
  for (const a of [['check'], ['test', '-k', 'mine'], ['check', 'mine.step'], ['check', 'games/mine', 'engine/kit']]) assert.equal(about(all, a), null, a.join(' '))
  assert.equal(whose(at('syntax_error', 'games/zz_bad/zz_bad.blood', 88)), 'games/zz_bad does not load (games/zz_bad/zz_bad.blood:88)'); assert.equal(whose(`error: ${d}/games/zz_bad/package.blood: 1:32: expected x`), 'games/zz_bad does not load (games/zz_bad/package.blood:1)')
  assert.match(whose(at('unbound_name', 'games/mine_too/a.blood', 6), at('syntax_error', 'engine/realm/realm.blood', 3)), /^engine\/realm does not load \(engine\/realm\/realm\.blood:3\), games\/mine_too does not load/)
  assert.equal(whose('`mine.main` becomes one when no workspace member lists its package in `deps` at games/mine/mine.blood:3:33'), 'games/mine_too names mine in deps, and what others depend on is no program for the compiler')
  // Its own, that of the engine it uses, one among others, and what names no file.
  for (const l of [[at('syntax_error', 'games/mine/mine.blood', 2)], [at('syntax_error', 'engine/kit/kit.blood', 2)], [at('syntax_error', 'games/zz_bad/zz_bad.blood', 1), at('type_mismatch', 'games/parts/package.blood', 1)], ['error: link failed']]) assert.equal(whose(...l), '')
}))
test('a program is built again for edits in every package it is made of, in games/ and tools/ too, and natively for no others', temp(d => {
  small(d); assert.deepEqual(madeOf('mine', false, d), ['engine/kit', 'games/mine', 'games/parts', 'tools/files']); assert.deepEqual(madeOf('mine', true, d), ['engine', 'games/mine', 'games/parts', 'organs', 'tools/files']); assert.deepEqual(madeOf('gone', false, d), ['engine', 'games/gone', 'organs'])
}))
test('the copy with only the needed packages is what the checkout is at this moment', temp(d => {
  const all = small(d), own = needed(all, all.find(p => p.name === 'mine')), at = f => join(d, ALONE, f), ino = f => statSync(f).ino, files = ['engine/kit/kit.blood', 'games/mine/mine.blood', 'games/mine/assets/world.scene', 'games/parts/package.blood', 'tools/files/package.blood']
  assert.equal(linked(own, all, d), 7); const folder = ino(join(d, ALONE)); for (const f of files) assert.equal(ino(at(f)), ino(join(d, f)), `${f} is a link, not a copy`)
  for (const f of ['games/zz_bad', 'games/mine_too', 'engine/realm']) assert.ok(!existsSync(at(f)), f)
  assert.equal(readFileSync(at('workspace.blood'), 'utf8'), 'Workspace { toolchain: "0.0.26", members: ["games/mine", "engine/kit", "games/parts", "tools/files"] }\n')
  // What the compiler may write is a file of the copy's own: without a library that only others ask for, with one that no package names.
  assert.deepEqual([...readFileSync(at('package.lock'), 'utf8').matchAll(/name: "(\w+)"/g)].map(m => m[1]), ['math', 'deeper']); assert.match(readFileSync(join(d, 'package.lock'), 'utf8'), /"kv"/)
  // An editor replaces a file, a file is deleted, one is added, something old lies in the copy, and a package is no longer needed. The folder stays, or the compiler would begin anew.
  put(d, { 'games/mine/mine.tmp': 'two', 'games/mine/more.blood': 'more', [`${ALONE}/games/mine/stale.blood`]: 'old', [`${ALONE}/games/zz_bad/a`]: 'old' }); renameSync(join(d, 'games/mine/mine.tmp'), join(d, 'games/mine/mine.blood')); rmSync(join(d, 'games/mine/assets/world.scene'))
  assert.equal(linked(own.filter(p => p.name !== 'model_files'), all, d), 6); assert.equal(ino(join(d, ALONE)), folder); assert.equal(readFileSync(at('games/mine/mine.blood'), 'utf8'), 'two'); assert.equal(ino(at('games/mine/more.blood')), ino(join(d, 'games/mine/more.blood')))
  for (const f of ['games/mine/assets/world.scene', 'games/mine/stale.blood', 'games/zz_bad', 'tools']) assert.ok(!existsSync(at(f)), f)
  // Taking the copy away takes nothing of the checkout.
  rmSync(join(d, ALONE), { recursive: true }); assert.equal(readFileSync(join(d, 'engine/kit/kit.blood'), 'utf8'), 'kit')
}))
test('a build stopped by a package it does not need is done without that one, any other failure stays as it was said', { skip: process.platform === 'win32' }, temp(d => {
  small(d); mkdirSync(`${d}/tmp`); for (const f of ['tools/blood', 'tools/agent', 'tools/windows.mjs', 'tools/quiet.mjs', 'tools/files.mjs', 'package.json']) cpSync(join(ROOT, f), join(d, f), { recursive: true })
  // Reads all that lies there before it builds, as the real one does.
  put(d, { '.blood/bin/blood': '#!/bin/sh\necho "$PWD" >> "$HOME/ran"\nfor f in games/zz_bad games/mine; do ! grep -qs "fn f( {" $f/*.blood || { echo "[load] rejected syntax_error: x at $f/$(basename $f).blood:1:7" >&2; exit 3; }; done\nfor a; do [ "$p" != -o ] || echo built > "$a"; p=$a; done; echo "ok: $*"\necho "$BLOOD_CACHE_MAX_GB" > "$HOME/most"\n' })
  const run = (...a) => { rmSync(`${d}/ran`, { force: true }); const r = spawnSync(join(d, 'tools/blood'), a, { cwd: d, env: { ...process.env, HOME: d, TMPDIR: `${d}/tmp`, BONES_STORE: '', BLOOD_DB: `${d}/db`, BONES_CARD_LOCK: '', BONES_IN_SLOT: '', BONES_ALONE: '', BLOOD_CACHE_MAX_GB: '' }, encoding: 'utf8' }); return { ...r, ran: readFileSync(`${d}/ran`, 'utf8').trim().split('\n').length } }
  let r = run('build', 'mine.main', '-o', 'out'); assert.equal(r.status, 0, r.stderr); assert.equal(r.ran, 2); assert.equal(readFileSync(join(d, 'out'), 'utf8'), 'built\n'); assert.match(r.stdout, /^ok: build mine\.main -o \/\S+\/out\n$/)
  assert.match(r.stderr, /^tools\/blood: games\/zz_bad does not load \(games\/zz_bad\/zz_bad\.blood:1\)\. Not needed for games\/mine: left out, and done in a copy with only the packages it is made of, 4 of 7 \(build\/agent\/alone\)\n$/)
  // All of it, the broken one itself, and one with a fault of its own: once, with the words and the code of the compiler.
  for (const a of [['check'], ['check', 'games/zz_bad']]) { r = run(...a); assert.equal(r.status, 3); assert.equal(r.ran, 1); assert.equal(r.stderr, '[load] rejected syntax_error: x at games/zz_bad/zz_bad.blood:1:7\n') }
  put(d, { 'games/mine/mine.blood': 'fn f( {\n' }); r = run('build', 'mine.main', '-o', 'out'); assert.equal(r.status, 3); assert.match(r.stderr, /games\/mine\/mine\.blood:1:7\n[^]*out was from before this error and is gone/); assert.ok(!existsSync(join(d, 'out')))
  // What the compiler said is told also when the helper itself cannot run.
  put(d, { 'games/mine/mine.blood': 'one' }); renameSync(join(d, 'package.json'), join(d, 'away')); r = run('check', 'games/mine'); assert.equal(r.status, 3); assert.match(r.stderr, /rejected syntax_error: x at games\/zz_bad/); renameSync(join(d, 'away'), join(d, 'package.json'))
  rmSync(join(d, 'games/zz_bad'), { recursive: true }); r = run('build', 'mine.main'); assert.equal(r.status, 0); assert.equal(r.ran, 1); assert.equal(r.stderr, ''); const most = +readFileSync(`${d}/most`, 'utf8'); assert.ok(most >= 40 && most <= 200, `${most} GB of cache`); assert.deepEqual(readdirSync(`${d}/tmp`).flatMap(n => readdirSync(`${d}/tmp/${n}`)).filter(n => n.startsWith('told')), [])
}))

test('a session is still there when the shell forgot its name, and two assistants in one are told', temp(d => {
  const said = [], T = 1e12, as = (id, name, t = T) => { said.length = 0; return here({ CLAUDE_CODE_SESSION_ID: id, BONES_SESSION: name }, d, x => said.push(x), t) }
  assert.equal(as('a'), 'main'); assert.equal(as('a', 'lamps'), 'lamps'); assert.equal(as('a'), 'lamps'); assert.deepEqual(said, [])
  // Another one is not led into it, and both hear of it when they meet, by name or in main.
  assert.equal(as('b'), 'main'); assert.match(said[0], /^note: another assistant works in session main of this checkout too \(1 min ago\)/); as('b'); assert.deepEqual(said, [], 'said once'); assert.equal(as('b', 'lamps', T + 6e5), 'lamps'); assert.match(said[0], /session lamps .*\(10 min ago\).*BONES_SESSION=NAME/)
  // Who has several is not guessed for, and what was hours ago does not count.
  assert.equal(as('a', 'props'), 'props'); assert.deepEqual(said, []); assert.equal(as('a'), 'main'); assert.match(said[0], /^note: BONES_SESSION is not set, and you have used lamps, props here: this is session main/)
  assert.equal(as('a', '', T + 9e6), 'main'); assert.deepEqual(said, []); assert.equal(as('c', '../x'), '../x'); assert.ok(!existsSync(join(d, '../x'))); assert.ok(!readFileSync(join(d, 'main/by.json'), 'utf8').includes('"a"'))
  // A note that cannot be put in its place, as on Windows when two commands start at once, stops nobody and leaves nothing.
  mkdirSync(join(d, 'full/by.json/x'), { recursive: true }); assert.equal(as('a', 'full'), 'full'); assert.deepEqual(readdirSync(join(d, 'full')), ['by.json'])
}))
test('commands that begin at once in one session do not stop each other', temp(async d => {
  const src = `import { here } from ${JSON.stringify(pathToFileURL(join(ROOT, 'tools/agent/core.mjs')).href)}; while (Date.now() < +process.argv[1]); for (let i = 0; i < 40; i++) here({ BONES_SESSION: 's' }, process.argv[2], () => {})`, at = Date.now() + 1500
  const all = await Promise.all(Array.from({ length: 6 }, () => exec(process.execPath, ['--input-type=module', '-e', src, String(at), d]))); for (const r of all) assert.equal(r.code, 0, r.all)
  assert.deepEqual(readdirSync(join(d, 's')), ['by.json']); assert.equal(Object.keys(JSON.parse(readFileSync(join(d, 's/by.json'), 'utf8'))).length, 1)
}))
test('a build of wasm at -O3 refuses a Clang or a linker that makes wrong code, says which it found, and takes every other', temp(d => {
  const at = f => join(d, f).replaceAll('\\', '/'), run = (cwd, args, clang, ld) => { put(d, { clang: `#!/bin/sh\necho '${clang}'\n`, 'wasm-ld': `#!/bin/sh\necho '${ld}'\n` }); return spawnSync('sh', args, { cwd, encoding: 'utf8', env: { ...process.env, BLOOD_CC: at('clang'), BONES_WASM_LD: at('wasm-ld') } }) }
  const good = ['clang version 23.1.8 (https://github.com/llvm/llvm-project 0a)', 'LLD 23.1.8 (https://github.com/llvm/llvm-project 0a)'], bad = 'clang version 23.1.7 (https://github.com/llvm/llvm-project 0a)', check = (c, l) => run(ROOT, ['tools/wasm/clang.sh'], c, l)
  for (const [c, n] of [[bad, '23.1.7'], ['Ubuntu clang version 23.1.0', '23.1.0']]) { const r = check(c, good[1]); assert.equal(r.status, 1); assert.match(r.stderr, new RegExp(`clang is version ${n}, .* 23\\.1\\.8 or newer: `)) }
  assert.match(check(good[0], 'Homebrew LLD 23.1.2 (compatible with GNU linkers)').stderr, /wasm-ld is version 23\.1\.2, /)
  for (const v of ['18.1.3', '19.1.7', '9.0']) { const r = check(good[0], `Ubuntu LLD ${v} (compatible with GNU linkers)`); assert.equal(r.status, 1); assert.match(r.stderr, new RegExp(`^\\S+wasm-ld is version ${v.replaceAll('.', '\\.')}, too old for browser builds\\. .* 23\\.1\\.8 or newer: [^\n]*\n$`)) }
  for (const [c, l] of [good, [good[0], 'Ubuntu LLD 20.1.8 (compatible with GNU linkers)'], ['clang version 22.1.7', 'LLD 24.1.0'], ['clang version 23.1.10', 'LLD 23.1.10'], ['Apple clang version 23.1.5 (clang-2315)', good[1]]]) { const r = check(c, l); assert.equal(r.status, 0, r.stderr); assert.equal(r.stderr, '') }
  // All who build so ask, before they begin: a copy of the scripts alone would come no further.
  for (const f of ['build-web.sh', 'wgsl-wasm.sh', 'node/build.sh', 'wasm/clang.sh']) put(d, { ['tools/' + f]: readFileSync(join(ROOT, 'tools', f), 'utf8') })
  for (const args of [['tools/build-web.sh', 'x'], ['tools/wgsl-wasm.sh'], ['tools/node/build.sh', 'x', 'x.wasm']]) { const r = run(d, args, bad, good[1]); assert.equal(r.status, 1); assert.match(r.stderr, /^\S+clang is version 23\.1\.7, [^\n]*\n$/) }
}))
