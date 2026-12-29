// node --test tools/agent/test/runner.test.mjs: tools/test.mjs itself, in a small checkout with a stand-in for `blood`: what is kept, what never is, and what gets a second try.
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { spawn, spawnSync } from 'node:child_process'
import { existsSync, cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, utimesSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'; import { dirname, join } from 'node:path'
import { ROOT } from '../core.mjs'
import { results, spare } from '../../test/rules.mjs'; import { suites } from '../../test/suite.mjs'

const at = mkdtempSync(join(tmpdir(), 'bones-runner-')), put = (f, text, mode = 0o644) => { mkdirSync(dirname(join(at, f)), { recursive: true }); writeFileSync(join(at, f), text, { mode }) }
// The stand-in answers as Blood 0.0.22 does. `say/TEST` holds what happens to a test: fail, timeout, or edit, which changes a file while it runs. `slow` heals after one timeout.
const BLOOD = `#!/usr/bin/env node
const fs = require('fs'), a = process.argv.slice(2), all = fs.readdirSync('.', { recursive: true }).filter(f => /\\.blood$/.test(f) && !/package|node_modules/.test(f)).flatMap(f => { const s = fs.readFileSync(f, 'utf8'); return [...s.matchAll(/^test "(.*?)"/gm)].map(m => /namespace (\\w+)/.exec(s)[1] + '.' + m[1]) })
if (a[0] === '--version') { console.log(process.env.FAKE_VERSION || 'blood 9.9.9 (#1, store)'); process.exit() }
if (a.includes('--list')) { for (const n of all) console.log(n + ' (depth 0, Direct)'); process.exit() }
const want = a.flatMap((x, i) => x === '-k' ? [a[i + 1]] : []), how = n => { try { return fs.readFileSync('say/' + n, 'utf8').trim() } catch { return '' } }; let failed = 0
fs.appendFileSync('ran', want.join('\\n') + '\\n')
for (const n of want) { const h = how(n); if (h === 'edit') fs.appendFileSync('engine/low/low.blood', '// a word more\\n'); if (h === 'slow') fs.rmSync('say/' + n)
  if (h === 'fail') console.log(n + ' (depth 0, Direct) release\\n  fail cases=1: blood failure: assert failed'); if (h === 'timeout' || h === 'slow') console.log(n + ' (depth 0, Direct) release\\n  timeout cases=1: case timed out after 5 ms'); if (/fail|timeout|slow/.test(h)) failed++ }
console.log((failed ? '' : 'ok ') + 'listed=0 picked=' + want.length + ' executed=' + want.length + ' passed=' + (want.length - failed) + ' failed=' + failed + ' skipped=0 refused=0\\nslowest tests ' + want.length + ':'); for (const n of want) console.log('  1 ms  ' + n); process.exit(failed ? 1 : 0)
`
const pack = (name, deps, text, dir = `engine/${name}`) => { put(`${dir}/package.blood`, `Package { name: "${name}", deps: [${deps.map(d => `Dep { name: "${d}" }`).join(', ')}] }`); put(`${dir}/${name}.blood`, `namespace ${name}\n${text}`) }
const git = (...a) => spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...a], { cwd: at, encoding: 'utf8' }), ran = () => { try { return readFileSync(join(at, 'ran'), 'utf8').split('\n').filter(Boolean).sort() } catch { return [] } finally { rmSync(join(at, 'ran'), { force: true }) } }
const run = (args = [], env = {}) => { const r = spawnSync(process.execPath, ['tools/test.mjs', '--jobs=1', ...args], { cwd: at, encoding: 'utf8', env: { PATH: process.env.PATH, HOME: at, BONES_TEST_STORE: join(at, 'store'), ...env } }); return { code: r.status, out: r.stdout + r.stderr, ran: ran() } }
const say = (t, how) => put(`say/${t}`, how), quiet = () => rmSync(join(at, 'say'), { recursive: true, force: true }), ALL = ['high.up', 'low.disk', 'low.pure', 'other.alone', 'other.reads']

before(() => {
  put('tools/blood', BLOOD, 0o755); for (const f of ['test.mjs', 'windows.mjs', 'test/rules.mjs', 'test/store.mjs', 'test/suite.mjs']) { mkdirSync(join(at, 'tools/test'), { recursive: true }); cpSync(join(ROOT, 'tools', f), join(at, 'tools', f)) }
  put('tools/test/suites/words.mjs', `export default { run: ['sh', '-c', 'echo words >> ran; exit $(cat say/words 2>/dev/null || echo 0)'], of: ['docs/'], reads: [], guess: 1 }\n`)
  pack('low', [], 'test "pure" { assert 1 == 1 }\n\ntest "disk" {\n    provide { std.sys.Host } { }\n}\n'); pack('high', ['low'], 'test "up" { }\n'); pack('other', [], 'test "alone" { }\n\ntest "reads" { provide { std.sys.Host } { open("docs/table.txt") } }\n')
  put('docs/table.txt', '1'); put('docs/word.txt', '1'); put('engine/low/README.md', 'low'); put('package.lock', ''); put('workspace.blood', ''); put('.gitignore', 'ran\nsay/\nstore/\nbuild/\n.blood/\n.cache/\n*.passes\n'); git('init', '-q'); git('add', '-A'); git('commit', '-qm', 'one')
})
after(() => rmSync(at, { recursive: true, force: true }))

test('what has passed is run again when something it depends on changes, and only then', () => {
  let r = run(); assert.equal(r.code, 0, r.out); assert.deepEqual(r.ran, [...ALL, 'words'])
  r = run(); assert.equal(r.code, 0, r.out); assert.deepEqual(r.ran, []); assert.match(r.out, /^ok: nothing to run; not run again: 5 tests and 2 suites that passed/)
  const change = (f, text, want, env) => { const was = readFileSync(join(at, f), 'utf8'); put(f, was + text, f === 'tools/blood' ? 0o755 : 0o644); const r = run([], env); assert.equal(r.code, 0, r.out); assert.deepEqual(r.ran, want, f); put(f, was, f === 'tools/blood' ? 0o755 : 0o644); assert.deepEqual(run().ran, [], `${f} as it was`) }
  change('engine/low/low.blood', '\n', ['high.up', 'low.disk', 'low.pure']); change('engine/high/high.blood', '\n', ['high.up']); change('engine/low/README.md', 'x', [])
  change('docs/table.txt', '2', ['other.alone', 'other.reads', 'words']); change('docs/word.txt', '2', ['words']); change('package.lock', '\n', [...ALL, 'words']); change('tools/blood', '\n', [...ALL, 'words']); change('tools/test/rules.mjs', '\n', [...ALL, 'words'])
  assert.deepEqual(run([], { BONES_GPU: 'low' }).ran, [...ALL, 'words']); assert.deepEqual(run([], { FAKE_VERSION: 'blood 9.9.10' }).ran, [...ALL, 'words']); assert.deepEqual(run([], { BONES_SLOTS: '2' }).ran, [])
  assert.deepEqual(run(['--fresh']).ran, [...ALL, 'words']); assert.deepEqual(run(['low']).ran, [])
})
test('who asks is not part of a pass: another session has it too, and no suite hears the name', () => {
  run(); assert.deepEqual(run([], { BONES_SESSION: 'somebody' }).ran, []); put('tools/test/suites/words.mjs', readFileSync(join(at, 'tools/test/suites/words.mjs'), 'utf8').replace('echo words', 'echo words$BONES_SESSION'))
  assert.ok(run([], { BONES_SESSION: 'somebody' }).ran.includes('words'))
})
test('a failure is never kept, and what passed beside it is', () => {
  put('engine/low/low.blood', readFileSync(join(at, 'engine/low/low.blood'), 'utf8') + '// two\n'); say('low.disk', 'fail'); let r = run(); assert.equal(r.code, 1); assert.match(r.out, /FAIL cpu1[^]*low\.disk\n +fail cases=1/); assert.match(r.out, /^FAILED \(1\)/m)
  r = run(); assert.equal(r.code, 1); assert.deepEqual(r.ran, ['low.disk']); quiet(); r = run(); assert.equal(r.code, 0); assert.deepEqual(r.ran, ['low.disk']); assert.deepEqual(run().ran, [])
  put('docs/word.txt', 'three'); say('words', '1'); r = run(); assert.equal(r.code, 1); assert.match(r.out, /FAIL words[^]*exit code 1 and said nothing/); r = run(); assert.equal(r.code, 1); assert.deepEqual(r.ran, ['words']); quiet(); assert.equal(run().code, 0)
})
test('a suite that opens a card waits while somebody measures, and everything runs all the same', { skip: process.platform === 'win32' }, () => {
  const lock = join(at, 'build/measuring'), other = spawn('sleep', ['600']); cpSync(join(ROOT, 'tools/card-free.sh'), join(at, 'tools/card-free.sh')); put('tools/test/suites/cards.mjs', `export default { run: ['sh', '-c', '[ ! -e build/measuring ] && echo cards >> ran'], of: ['docs/'], reads: [], guess: 1, card: true }\n`)
  mkdirSync(lock, { recursive: true }); writeFileSync(join(lock, `me-too.${other.pid}`), ''); // Between two looks at the lock the script calls `sleep`, having said that it waits: this one ends the measurement.
  put('build/bin/sleep', `#!/bin/sh\nrm -rf '${lock}'\n`, 0o755)
  try { const r = run(['--fresh'], { BONES_CARD_LOCK: lock, PATH: `${join(at, 'build/bin')}:${process.env.PATH}` }); assert.equal(r.code, 0, r.out); assert.deepEqual(r.ran, ['cards', ...ALL, 'words']); assert.match(r.out, /waiting: me-too\.\d+ measures/) } finally { other.kill(); rmSync(join(at, 'build/bin'), { recursive: true }); rmSync(join(at, 'tools/test/suites/cards.mjs')); rmSync(join(at, 'tools/card-free.sh')); run() }
})
test('too slow is not wrong: one more try, alone, and the last line says so', () => {
  say('low.pure', 'slow'); let r = run(['--fresh']); assert.equal(r.code, 0, r.out); assert.equal(r.ran.filter(t => t === 'low.pure').length, 2); assert.match(r.out, /too slow beside the others, passed alone: low\.pure/)
  say('low.pure', 'timeout'); r = run(['--fresh', 'low']); assert.equal(r.code, 1); assert.match(r.out, /FAIL cpu1-again, also alone[^]*low\.pure/); quiet()
  say('words', '75'); r = run(['--fresh', 'words']); assert.equal(r.code, 1); assert.equal(r.ran.length, 2); assert.match(r.out, /FAIL words-again, also alone/); quiet()
})
test('a suite in parts: each is kept alone, by its own name or all by that of the file, and what one took is known in another checkout', () => {
  const part = n => `{ run: ['sh', '-c', 'echo ${n} >> ran; exit $(cat say/${n} 2>/dev/null || echo 0)'] }`; put('tools/test/suites/two.mjs', `export default { parts: { left: ${part('left')}, right: ${part('right')} }, of: ['docs/'], reads: [], guess: 1 }\n`)
  try {
    say('right', '1'); let r = run(['two']); assert.equal(r.code, 1); assert.deepEqual(r.ran, ['left', 'right']); assert.match(r.out, /FAIL two:right \(all of it in build\/test\/two-right\.log/); quiet()
    r = run(['two']); assert.equal(r.code, 0, r.out); assert.deepEqual(r.ran, ['right']); assert.deepEqual(run(['two:left', '--fresh']).ran, ['left']); assert.ok(JSON.parse(readFileSync(join(at, 'store/times.json'), 'utf8'))['suite two:right'] > 0)
    assert.match(readFileSync(join(at, 'build/test/jobs.json'), 'utf8'), /^\{"job":"two:left","from":\d+,"to":[\d.]+,"code":0\}$/m)
  } finally { rmSync(join(at, 'tools/test/suites/two.mjs')); quiet() }
})
test('--changed after a line in one game: a suite does that game alone or nothing, and all of it once something else has changed too', () => {
  const suite = (n, how) => put(`tools/test/suites/${n}.mjs`, `const run = ['sh', '-c', 'echo ${n} $* >> ran', 'sh']\nexport default { run, of: ['*'], reads: ['games/'], guess: 1${how} }\n`), files = ['sizes', 'papers', 'plain']
  suite('sizes', ", games: l => [...run, ...l]"); suite('papers', ', games: () => null'); suite('plain', '')
  pack('one', [], 'test "rolls" { }\n', 'games/one'); pack('two', ['one'], 'test "turns" { }\n', 'games/two'); pack('three', [], 'test "stands" { }\n', 'games/three'); git('add', '.'); git('commit', '-qm', 'games')
  try {
    const was = readFileSync(join(at, 'games/one/one.blood'), 'utf8'), low = readFileSync(join(at, 'engine/low/low.blood'), 'utf8'); put('games/one/one.blood', was + '// a word\n')
    let r = run(['--changed=HEAD']); assert.equal(r.code, 0, r.out); assert.deepEqual(r.ran, ['one.rolls', 'plain', 'sizes one two', 'two.turns']); assert.match(r.out, /\(sizes of one two plain\)|\(plain sizes of one two\)/)
    assert.deepEqual(run(['--changed=HEAD']).ran, []); assert.deepEqual(run(['sizes']).ran, ['sizes'], 'one game is not all of them')
    put('engine/low/low.blood', low + '// a word\n'); r = run(['--changed=HEAD', '--fresh']); assert.deepEqual(r.ran.filter(l => /^(sizes|papers|plain)/.test(l)), ['papers', 'plain', 'sizes']); put('engine/low/low.blood', low)
  } finally { for (const f of files) rmSync(join(at, `tools/test/suites/${f}.mjs`)); rmSync(join(at, 'games'), { recursive: true }); git('add', '-A'); git('commit', '-qm', 'without them') }
})
test('a suite of another system does not run, by its name neither, and the last line says why; a note of one that passed stands there too', () => {
  const f = 'tools/test/suites/far.mjs'; put(f, `export default { run: ['sh', '-c', 'echo far >> ran; exit 1'], of: ['*'], reads: [], guess: 1, system: ['nowhere', 'only nowhere has it'] }\n`)
  try {
    let r = run(['far']); assert.equal(r.code, 0, r.out); assert.deepEqual(r.ran, []); assert.match(r.out, /NOT RUN on \w+: far \(only nowhere has it\)/)
    r = run(['--fresh', 'far', 'words']); assert.equal(r.code, 0, r.out); assert.deepEqual(r.ran, ['words']); assert.match(r.out.trim().split('\n').at(-1), /NOT RUN on \w+: far/)
    put(f, `export default { run: ['sh', '-c', 'echo NOTE far: twice'], of: ['*'], reads: [], guess: 1, system: ['${process.platform}', ''] }\n`); r = run(['--fresh', 'far']); assert.equal(r.code, 0, r.out); assert.match(r.out.trim().split('\n').at(-1), /^ok: .*far: twice/)
  } finally { rmSync(join(at, f)) }
})
test('--quick: the tests of what was edited and the suites marked so, not of what uses it', () => {
  put('tools/test/suites/fast.mjs', `export default { run: ['sh', '-c', 'echo fast >> ran'], of: ['*'], reads: ['engine/'], guess: 1, quick: true }\n`); git('add', '.'); git('commit', '-qm', 'fast'); const f = 'engine/low/low.blood', was = readFileSync(join(at, f), 'utf8')
  try { put(f, was + '// quick\n'); const r = run(['--quick']); assert.equal(r.code, 0, r.out); assert.deepEqual(r.ran, ['fast', 'low.disk', 'low.pure']); put(f, was); assert.match(run(['--quick']).out, /^nothing to test/) }
  finally { put(f, was); rmSync(join(at, 'tools/test/suites/fast.mjs')); git('add', '-A'); git('commit', '-qm', 'without it') }
})
test('a game that another test took away while the compiler read it is no fault: the job has another turn, but not for ever', () => {
  const says = "echo '[load] rejected store_error: cannot read this file (games/test_empty_change_4711/a.blood)'", suite = left => put('tools/test/suites/reads.mjs', `export default { run: ['sh', '-c', "echo reads >> ran; [ $(wc -l < ran) -gt ${left} ] || { ${says}; exit 1; }"], of: ['docs/'], reads: [], guess: 1 }\n`)
  try { suite(2); let r = run(['reads']); assert.equal(r.code, 0, r.out); assert.equal(r.ran.length, 3); suite(99); r = run(['reads']); assert.equal(r.code, 1); assert.equal(r.ran.length, 6); assert.match(r.out, /FAIL reads[^]*cannot read this file/) } finally { rmSync(join(at, 'tools/test/suites/reads.mjs')) }
})
test('what was edited while it ran is not kept', () => {
  put('engine/low/low.blood', readFileSync(join(at, 'engine/low/low.blood'), 'utf8') + '// three\n'); say('high.up', 'edit'); let r = run(); assert.equal(r.code, 0, r.out); assert.match(r.out, /not kept, for files changed meanwhile: [^;]*engine\/low/); quiet()
  r = run(); assert.deepEqual(r.ran, ['high.up', 'low.disk', 'low.pure'])
})
// A test file that no suite names is run by nobody: two were red for days and no run said so.
test('every test file of the tools is named by a suite, and every file a suite names is there', async () => {
  const walk = d => readdirSync(join(ROOT, d), { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(`${d}/${e.name}`) : e.name.endsWith('.test.mjs') ? [`${d}/${e.name}`] : [])
  const named = new Set(); for (const s of Object.values(await suites())) { for (const a of [...s.run ?? [], ...s.bare ?? []]) if (typeof a === 'string' && a.endsWith('.test.mjs')) named.add(a) }
  const files = walk('tools/agent'); assert.ok(files.length > 30); for (const f of files) assert.ok(named.has(f), `${f} is in no suite of tools/test/suites: put it into the one whose \`of\` names what it tests`)
  for (const f of named) assert.ok(existsSync(join(ROOT, f)), `a suite names ${f}, which is not there`)
})
test('passes go to another machine: all to one of the same kind, to others only what is bit-exact', () => {
  assert.equal(run(['--export', 'mine.passes']).code, 0); const there = { BONES_TEST_STORE: join(at, 'store/there') }; let r = run(['--import', 'mine.passes'], there); assert.equal(r.code, 0, r.out); assert.deepEqual(r.ran, [])
  r = run([], there); assert.deepEqual(r.ran, [], r.out); assert.match(r.out, new RegExp(`of them on ${process.platform}-${process.arch}`))
  // The same file, as a machine of another kind would have written it.
  const code = `import * as s from './tools/test/store.mjs'; import { sha } from './tools/test/rules.mjs'; import { readFileSync, writeFileSync } from 'node:fs'; const t = readFileSync('mine.passes', 'utf8').replace(/^.*\\n/, '').replace(/^kind .*/, 'kind moon-z80').replace(/^key ./gm, 'key 0'); writeFileSync('far.passes', 'bones-kept 1 ' + sha(t) + '\\n' + t)`
  assert.equal(spawnSync(process.execPath, ['--input-type=module', '-e', code], { cwd: at, encoding: 'utf8' }).stderr, ''); const far = { BONES_TEST_STORE: join(at, 'store/far') }; r = run(['--import=far.passes'], far); assert.match(r.out, /^3 passes taken in from moon-z80; 3 count only on moon-z80/)
  assert.deepEqual(run([], far).ran, ['low.disk', 'other.reads', 'words'])
  put('bad.passes', readFileSync(join(at, 'mine.passes'), 'utf8').replace('low.pure', 'low.poor')); r = run(['--import', 'bad.passes'], there); assert.equal(r.code, 2); assert.match(r.out, /damaged/); assert.equal(run(['--import', 'none.passes'], there).code, 2)
})
test('a damaged file in the store counts as none', () => {
  assert.deepEqual(run().ran, []); for (const f of readdirSync(join(at, 'store'))) if (/^[0-9a-f]{64}\.txt$/.test(f)) { const t = readFileSync(join(at, 'store', f), 'utf8'); writeFileSync(join(at, 'store', f), t.slice(0, -3)) }
  assert.deepEqual(run().ran, [...ALL, 'words'])
})
test('a pass counts only when Blood counted as many failures as were found in its words', () => {
  const one = 'a.x (depth 0, Direct) release\n  fail cases=1: no\n', end = (n, bad) => `listed=0 picked=${n} executed=${n} passed=${n - bad} failed=${bad} skipped=0 refused=0\nslowest tests ${n}:\n  1 ms  a.x\n  2 ms  a.y\n`
  const good = results(one + end(2, 1)); assert.ok(good.sure); assert.deepEqual([...good.bad.keys()], ['a.x']); assert.ok(!results(one + end(2, 2)).sure); assert.ok(!results(end(2, 1)).sure); assert.ok(!results(one).sure); assert.ok(results('ok ' + end(2, 0)).ok)
})
test('the sample of cast: a ranger in everything, a witch and a fox without the closest look', () => {
  const out = ['knight stays in bounds on foot', 'witch keeps inside the clothes near the camera in moves', 'fox stays under the clothes in more moves', 'knight keeps the steel under the cloth in moves'], sample = ['ranger keeps inside the clothes near the camera in more moves', 'witch stays in bounds in moves', 'fox keeps inside the clothes on foot', 'dragon stays in shape', 'the same recipe gives the same bits']
  for (const t of out) assert.ok(spare('cast.' + t), t); for (const t of sample) assert.ok(!spare('cast.' + t), t); assert.ok(!spare('kit.knight stays in bounds on foot'))
})
test('a package whose libraries were never fetched is not begun, and one that needs none is', () => {
  const own = { darwin: 'macos-arm64', win32: 'windows' }[process.platform] ?? 'linux', lib = `engine/low/third_party/glass/${own}`, was = readFileSync(join(at, 'engine/low/package.blood'), 'utf8')
  put('engine/low/package.blood', was.replace(/ }$/, `, ffi: Ffi { ${own.split('-')[0]}: Link { include_dirs: ["native", "third_party/glass/${own}/include"], lib_dirs: ["third_party/glass/${own}/lib"] } } }`))
  // `high` only uses what is linked with it.
  for (const names of [['high'], ['low', 'other'], []]) { const r = run([...names, '--fresh']); assert.equal(r.code, 2, r.out); assert.deepEqual(r.ran, []); assert.match(r.out, new RegExp(`^run tools/fetch-native\\.sh first: ${lib} is missing, and `)) }
  assert.match(run(['low', 'high', 'other', '--fresh']).out, /missing, and low high cannot be built without\. What needs none of it: tools\/test\.sh other$/m)
  let r = run(['other', '--fresh']); assert.equal(r.code, 0, r.out); assert.deepEqual(r.ran, ['other.alone', 'other.reads']); assert.equal(run(['high', '--fresh', '--list']).code, 0)
  put(`${lib}/lib/libglass.a`, ''); r = run(['high', '--fresh']); assert.equal(r.code, 0, r.out); assert.deepEqual(r.ran, ['high.up'])
  rmSync(join(at, 'engine/low/third_party'), { recursive: true }); put('engine/low/package.blood', was)
})
test('tests that draw wait while somebody measures, and nothing else does', { skip: process.platform === 'win32' }, async () => {
  const lock = join(at, 'measuring'), env = { PATH: process.env.PATH, HOME: join(at, 'home'), BONES_CARD_LOOK: '0.05', BONES_CARD_LOCK: lock, BONES_IN_SLOT: '1' }, other = spawn('sleep', ['600']), away = spawnSync('true').pid; put('home/.blood/bin/blood', '#!/bin/sh\necho "blood $*"\n', 0o755)
  mkdirSync(join(at, 'draw/games/pic'), { recursive: true }); put('draw/games/pic/a_tests.blood', 'test "a" { provide { rhi.Host, plat.Plat } { } }\n'); put('draw/games/sum/a_tests.blood', 'test "a" { }\n'); for (const f of ['blood', 'card-free.sh']) cpSync(join(ROOT, 'tools', f), join(at, 'draw/tools', f))
  // The lock goes as soon as somebody says that it waits, never before: whoever does not wait ends with the lock still there, however slow the machine is.
  const tries = (args, more = {}) => new Promise(done => { let out = ''; const p = spawn('sh', args, { cwd: join(at, 'draw'), env: { ...env, ...more } }); for (const s of [p.stdout, p.stderr]) s.on('data', d => { out += d; if (/^waiting: .*\n/m.test(out)) rmSync(lock, { recursive: true, force: true }) }); p.on('close', () => { const waited = !existsSync(lock); rmSync(lock, { recursive: true, force: true }); done([waited, out.trim()]) }) })
  const held = f => { mkdirSync(lock); if (f) writeFileSync(join(lock, f), '') }, free = ['tools/card-free.sh']; try {
    held(`me-too.${other.pid}`); let [waited, out] = await tries(free); assert.ok(waited); assert.match(out, /^waiting: me-too\.\d+ measures on the graphics card \([^\n]*$/)
    held(); assert.match((await tries(free)).join(), /^true,waiting: somebody without a name/)
    held(); utimesSync(lock, new Date(Date.now() - 1500000), new Date(Date.now() - 1500000)); assert.deepEqual(await tries(free), [false, ''], 'an old lock without a name')
    held(`me.${process.pid}`); assert.deepEqual(await tries(free), [false, ''], 'its own turn'); held(`gone.${away}`); assert.deepEqual(await tries(free), [false, ''], 'who measured is gone')
    held(`a.${other.pid}`); assert.deepEqual(await tries(free, { BONES_CARD_LOCK: '' }), [false, ''], 'off')
    for (const [args, waits] of [[['test', 'games/pic'], true], [['test', 'games/sum'], false], [['test'], true], [['--json', 'test', 'games/pic', '-k', 'a'], true], [['test', '--list'], false], [['check'], false], [['build', 'test'], false]]) { held(`a.${other.pid}`); [waited, out] = await tries(['tools/blood', ...args]); assert.equal(waited, waits, args.join(' ')); assert.ok(out.endsWith(`blood ${args.join(' ')}`), out) }
  } finally { other.kill() }
})
