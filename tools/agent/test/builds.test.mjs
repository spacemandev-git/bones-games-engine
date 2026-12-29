// Builds beside each other, and a checkout that is new. Nothing here fetches from the network or draws.
import { test } from 'node:test'; import assert from 'node:assert/strict'
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, truncateSync, writeFileSync } from 'node:fs'
import { spawn, spawnSync } from 'node:child_process'; import { tmpdir } from 'node:os'; import { join, dirname } from 'node:path'
import { ROOT, sleep } from '../core.mjs'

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
  put(d, { '.blood/bin/blood': `#!/bin/sh\nslot=null; k=own; [ "$1" != --slot ] || { slot="\\"$2\\""; k=$2; shift 2; }\ns="${ws}/$(basename "$PWD")-$k"; mkdir -p "$s/f9/k2-cache"; echo '{"slot":'$slot',"physical_path":"'"$(pwd -P)"'"}' > "$s/origin"; [ -f "$s/f9/k2-cache/checkout-root.main" ] || echo own > "$s/f9/k2-cache/checkout-root.main"\n[ "$1" = load ] || echo "$@"\n` })
  const git = (dir, ...a) => assert.equal(spawnSync('git', ['-C', dir, '-c', 'user.name=t', '-c', 'user.email=t@t', ...a], { env, encoding: 'utf8' }).status, 0)
  const make = (n, changed) => { const at = join(d, n); put(at, { 'workspace.blood': 'Workspace {}\n' }); for (let i = 0; i < 40; i++) put(at, { [`engine/a/f${i}.blood`]: i < changed ? n : 'same' }); for (const f of ['blood', 'seed-store.sh']) cpSync(join(ROOT, 'tools', f), join(at, 'tools', f), { recursive: true }); git(at, 'init', '-q'); git(at, 'add', '-A'); git(at, 'commit', '-qm', 'x'); return at }
  const real = spawnSync('pwd', ['-P'], { cwd: d, encoding: 'utf8' }).stdout.trim()
  const store = (n, slot, memo) => { const k = key(n, slot); put(k, { origin: JSON.stringify({ slot: slot ?? null, physical_path: `${real}/${n}` }), 'f9/k2-cache/checkout-root.main': n, 'f9/k2-cache/from': n, 'f9/k2-tests/a': 'old tests', 'f9/.prune.lock': '', 'f9/k2-cache/memo.a': '' }); truncateSync(`${k}/f9/k2-cache/memo.a`, memo * 1e6) }
  const ask = (at, slot = '') => { const r = spawnSync(join(at, 'tools/blood'), ['check', 'x'], { cwd: at, env: { ...env, BONES_STORE: slot }, encoding: 'utf8' }); assert.equal(r.status, 0, r.stderr); assert.equal(r.stdout, 'check x\n'); return r.stderr }, got = (n, slot) => { try { return readFileSync(`${key(n, slot)}/f9/k2-cache/from`, 'utf8') } catch { return '' } }
  // Nobody has built anything: as without all this.
  assert.equal(ask(make('first', 0)), ''); assert.equal(got('first'), '')
  make('far', 30); store('far', null, 220); make('part', 3); store('part', null, 40); make('near', 2); store('near', null, 210); rmSync(key('first'), { recursive: true })
  const one = make('one', 1); assert.match(ask(one), /begun from that of \S*\/near \(\d+ MB, 2 files/); assert.equal(got('one'), 'near'); assert.equal(readFileSync(`${key('one')}/f9/k2-cache/checkout-root.main`, 'utf8').trim(), 'own'); assert.ok(!existsSync(`${key('one')}/f9/k2-tests`)); assert.equal(ask(one), '')
  // A second store of one checkout, and one that somebody uses is left alone.
  rmSync(key('one'), { recursive: true }); const lock = spawnSync('sh', ['-c', 'command -v lockf || command -v flock'], { encoding: 'utf8' }).stdout.trim().split('/').pop(); if (!lock) return
  const busy = spawn(lock, lock === 'lockf' ? ['-k', `${key('near')}/f9/.prune.lock`, 'sh', '-c', 'echo held; exec sleep 20'] : ['-s', `${key('near')}/f9/.prune.lock`, 'sh', '-c', 'echo held; exec sleep 20'], { detached: true, stdio: ['ignore', 'pipe', 'ignore'] })
  return new Promise(ok => busy.stdout.once('data', ok)).then(() => { assert.match(ask(one, 'web'), /\/part /); assert.equal(got('one', 'web'), 'part')
    // A store for tests goes on only from one for the same tests: what another kind of question left would stay in its way.
    assert.equal(ask(one, 'tests-tiny'), ''); store('part', 'tests-tiny', 40); rmSync(key('one', 'tests-tiny'), { recursive: true }); assert.match(ask(one, 'tests-tiny'), /\/part /)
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
    const mine = []; for (let i = 0; i < 64 && !mine.at(-1)?.err; i++) { const p = start('greedy', `g${i}`); mine.push(p); await until(() => p.err || begun().includes(`g${i}`)) }
    const n = begun().length; assert.ok(n >= 2 && n < 64); assert.match(mine.at(-1).err, new RegExp(`^tools/blood: waiting\\. Running now, at most (${2 * n}|${2 * n - 1}) together and ${n} for one session:\\n( {2}greedy: check, for \\d+ s \\(process \\d+\\)\\n){${n}}$`))
    start('modest', 'm'); await until(() => begun().includes('m')); assert.ok(!begun().includes(`g${n}`))
    // A number of slots that somebody set holds for all together.
    const p = start('other', 'o', { BONES_SLOTS: '1' }); await until(() => p.err); assert.match(p.err, /at most 1 together/)
  } finally { writeFileSync(`${d}/end`, ''); await Promise.all(all) }
  assert.ok(begun().includes('o'))
}))
