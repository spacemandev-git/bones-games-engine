// node --test tools/agent/test/measure.test.mjs: who measures has the machine for itself, and says how far the number can be trusted. Stand-ins for compiler and command, a home of its own for each test.
import { test } from 'node:test'; import assert from 'node:assert/strict'
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, utimesSync, writeFileSync } from 'node:fs'
import { spawn, spawnSync } from 'node:child_process'; import { tmpdir } from 'node:os'; import { join } from 'node:path'
import { ROOT, sleep } from '../core.mjs'; import { difference, found, parse, report, summary } from '../measure.mjs'; import { digest, report as profiled } from '../profile.mjs'; import { READ, read, worse } from '../../test/numbers.mjs'
const nix = { skip: process.platform === 'win32' }, slots = { skip: process.platform === 'win32' || spawnSync('sh', ['-c', 'command -v lockf || command -v flock']).status !== 0 }

/// A home with a compiler that says that it began and goes on until the file `end` is there. `go` starts a program; what it says is in `.said`, its end in `.over`.
const home = f => async () => {
  const d = mkdtempSync(join(tmpdir(), 'bones-measure-')), place = join(d, '.cache/bones/measuring'), all = []; mkdirSync(join(d, '.blood/bin'), { recursive: true }); mkdirSync(join(d, 'tmp'))
  writeFileSync(join(d, '.blood/bin/blood'), `#!/bin/sh\necho "$*" >> "${d}/begun"\nwhile [ ! -e "${d}/end" ]; do sleep 0.02; done\n`); chmodSync(join(d, '.blood/bin/blood'), 0o755)
  const env = { ...process.env, HOME: d, TMPDIR: join(d, 'tmp'), BLOOD_DB: join(d, 'db'), BONES_SESSION: `measure-test-${process.pid}`, BONES_CARD_LOCK: '', BONES_MEASURING: '', BONES_IN_SLOT: '', BONES_SLOTS: '4', BONES_QUALITY: '', BONES_ALONE: '1' }
  const go = (cmd, args, more = {}) => { const p = spawn(cmd, args, { cwd: d, env: { ...env, ...more } }); p.said = ''; for (const s of [p.stdout, p.stderr]) s.setEncoding('utf8').on('data', t => { p.said += t }); p.over = new Promise(ok => p.on('close', ok)); all.push(p); return p }
  const until = async (f, what) => { for (let i = 0; !f(); i++) { assert.ok(i < 1500, `${what}: ${all.map(p => p.said).join('\n--\n')}`); await sleep(20) } }, begun = () => existsSync(join(d, 'begun')) ? readFileSync(join(d, 'begun'), 'utf8').trim().split('\n') : [], end = () => writeFileSync(join(d, 'end'), '')
  const measure = (...a) => go(process.execPath, [join(ROOT, 'tools/bones'), 'measure', ...a]), blood = (args, more) => go(join(ROOT, 'tools/blood'), args, more)
  try { await f({ d, place, go, until, begun, end, measure, blood }) } finally { end(); for (const p of all) p.kill('SIGTERM'); await Promise.all(all.map(p => p.over)); rmSync(d, { recursive: true, force: true }); rmSync(join(ROOT, 'build/agent', env.BONES_SESSION), { recursive: true, force: true }) }
}
/// A command that goes on until a file is there.
const till = f => ['sh', '-c', `while [ ! -e "${f}" ]; do sleep 0.02; done; echo "took 5 ms, quality $BONES_QUALITY"`]

test('no compiler begins while somebody measures, and whoever waits is told who, what and how long', slots, home(async ({ d, place, until, begun, end, measure, blood }) => {
  end(); const m = measure('--times', '1', '--for', '5m', '--label', 'a turn', '--read', 'took', '--', ...till(`${d}/through`)); await until(() => existsSync(place), 'the turn')
  const b = blood(['check', 'x']); await until(() => b.said, 'told'); assert.match(b.said, /^waiting: measure-test-\d+ measures a turn, for \d+ min more at most\./); assert.deepEqual(begun(), [])
  assert.equal(await blood(['--version']).over, 0); assert.deepEqual(begun(), ['--version'], 'what is no build does not wait')
  assert.equal(await blood(['check', 'y'], { BONES_MEASURING: '1' }).over, 0); assert.equal(begun().length, 2)
  writeFileSync(`${d}/through`, ''); assert.equal(await m.over, 0, m.said); assert.equal(await b.over, 0); assert.equal(begun().at(-1), 'check x'); assert.ok(!existsSync(place)); assert.match(m.said, /^5 \(one run: .*\n[^]*quality of games held at 2/m)
}))
test('it waits for the compilers that run already, and says which', slots, home(async ({ d, until, begun, end, measure, blood }) => {
  blood(['build', 'long']); await until(() => begun().length, 'the build'); const m = measure('--times', '1', '--', 'sh', '-c', `echo > "${d}/ran"`); await until(() => m.said, 'told')
  assert.match(m.said, /^waiting for the compilers that run already; no new one begins:\n {2}measure-test-\d+: build(, for \d+ s)? \(process \d+\)/); assert.ok(!existsSync(`${d}/ran`)); end(); assert.equal(await m.over, 0, m.said); assert.ok(existsSync(`${d}/ran`))
}))
test('a build that has waited long enough goes on with two cores, a test does not', slots, home(async ({ d, place, until, begun, end, measure, blood }) => {
  end(); const m = measure('--times', '1', '--', ...till(`${d}/through`)); await until(() => existsSync(place), 'the turn'); const t = blood(['test', 'x'], { BONES_PATIENCE: '0' }), b = blood(['build', 'x'], { BONES_PATIENCE: '0' })
  assert.equal(await b.over, 0); assert.match(b.said, /goes on beside the measurement, with two cores/); await until(() => t.said, 'told'); assert.deepEqual(begun(), ['build x']); writeFileSync(`${d}/through`, ''); assert.equal(await m.over, 0); assert.equal(await t.over, 0)
}))
test('a turn ends with its process, whose number alone fools nobody, and with its time', nix, home(async ({ place, until, go, measure }) => {
  const quiet = join(ROOT, 'tools/quiet.mjs'), look = () => go(process.execPath, [quiet, '0']).over
  const m = measure('--', 'sleep', '0.8'); await until(() => existsSync(place), 'the turn'); assert.equal(await look(), 75); m.kill('SIGKILL'); await m.over; assert.equal(await look(), 0); assert.ok(!existsSync(place))
  // This process lives, but it is not the one that began then; and once it is, but its time is over.
  const other = go('sleep', ['60']), put = is => { mkdirSync(place, { recursive: true }); writeFileSync(join(place, `me.${other.pid}`), JSON.stringify(is)) }, { born } = await import('../../quiet.mjs'), start = born(other.pid), until1 = Date.now() + 60000
  put({ start: 'long ago', what: 'x', until: until1 }); assert.equal(await look(), 0); put({ start, what: 'x', until: until1 }); assert.equal(await look(), 75); put({ start, what: 'x', until: Date.now() - 60000 }); assert.equal(await look(), 0)
  const late = measure('--for', '0.3s', '--', 'sleep', '30'); assert.equal(await late.over, 1); assert.match(late.said, /was stopped: the turn of 1 s was over/); assert.ok(!existsSync(place))
}))
test('a folder made by hand counts both ways', nix, home(async ({ d, place, until, go, measure }) => {
  const hand = join(d, 'hand'), by = { BONES_CARD_LOCK: hand }, look = () => go(process.execPath, [join(ROOT, 'tools/quiet.mjs'), '0'], by).over, other = go('sleep', ['60'])
  mkdirSync(hand); assert.equal(await look(), 75, 'somebody who has not written a name yet'); utimesSync(hand, new Date(Date.now() - 1500000), new Date(Date.now() - 1500000)); assert.equal(await look(), 0, 'an old one without a name')
  mkdirSync(hand, { recursive: true }); writeFileSync(join(hand, `me.${process.pid}`), ''); assert.equal(await look(), 76, 'its own turn'); rmSync(join(hand, `me.${process.pid}`)); writeFileSync(join(hand, `she.${other.pid}`), ''); assert.equal(await look(), 75)
  const m = go(process.execPath, [join(ROOT, 'tools/bones'), 'measure', '--times', '1', '--', 'ls', hand, place], by); await until(() => m.said, 'told'); assert.match(m.said, /^waiting: she measures \(.*hand\) and has not said for how long/)
  other.kill(); assert.equal(await m.over, 0, m.said); assert.ok(!existsSync(hand) && !existsSync(place)); assert.equal(readFileSync(join(ROOT, 'build/agent', readdirSync(join(ROOT, 'build/agent')).find(n => n === `measure-test-${process.pid}`), 'measure.log'), 'utf8').match(/measure-test-\d+\.\d+/g).length, 2)
}))
test('what is asked', () => {
  const o = parse(['--pair', '--times=2', '--for', '90s', '--read', 'fps', 'a', '--x', '--', 'b', '--', 'c']); assert.deepEqual(o.commands, [['a', '--x'], ['b', '--', 'c']]); assert.equal(o.times, 2); assert.equal(o.ms, 90000); assert.deepEqual(parse(['--', 'a', '--help']).commands, [['a', '--help']]); assert.equal(parse(['a']).times, 3)
  for (const [w, why] of [[[], 'measure what'], [['--pair', 'a'], 'two commands'], [['--for', '2h', '--', 'a'], '--for 2h'], [['--for', '40m', '--', 'a'], '30m at most'], [['--times', '0', '--', 'a'], '--times 0'], [['--loud', '--', 'a'], '--loud'], [['--read', '(', '--', 'a'], '--read']]) assert.throws(() => parse(w), e => e.refusal && e.message.includes(why))
  const t = '  GPU total   4.10   3.90\nstart_third webgpu  1.2 s  59.9'; assert.equal(found(t, /GPU total/), 4.1); assert.equal(found(t, /webgpu +\S+ s +([\d.]+)/), 59.9); assert.equal(found(t, /nothing/), undefined)
})
test('a pair differs only by more than it scatters', () => {
  const s = summary([3, 1, 2]); assert.deepEqual([s.mid, s.low, s.high, s.n, s.spread], [2, 1, 3, 3, 100])
  // The machine gets slower all the while: turns side by side still tell the two apart, or show that they are alike.
  let d = difference([100, 110, 121], [105, 115.5, 127]); assert.ok(d.sure && Math.abs(d.mean - 5) < 0.1 && d.half < 0.2); d = difference([100, 110, 100, 108], [104, 103, 107, 101]); assert.ok(!d.sure); assert.equal(difference([1], [2]).half, Infinity)
})
test('the answer says when a number is not to be trusted', () => {
  const run = (s, mhz) => ({ s, others: 0, whole: false, cards: [{ mhz, busy: 90 }] }), o = { pair: true, commands: [['low'], ['high']], times: 2, read: /ms/ }, m = (a, b, more) => ({ runs: [[run(1, a), run(1, a)], [run(1, b), run(1, b)]], before: 0, after: 0, card: 0, quality: '2', ...more })
  const low = report(m(1200, 2400), [[13, 13], [14, 14]], o); assert.match(low, /^A 13 \(.*card at 1200 MHz.*: low$/m); assert.match(low, /^note: the card ran at different clocks/m); assert.doesNotMatch(low, /not quiet/)
  const same = report(m(2400, 2400, { after: 1000, short: true }), [[13, 14], [14, 13]], o); assert.match(same, /no difference that this can show/); assert.doesNotMatch(same, /different clocks/); assert.match(same, /^note: the machine was not quiet/m); assert.match(same, /^note: the turn was over after 2 of 2 runs/m)
})
test('the guard names what got worse and by how much', () => {
  const was = { 'a: draws': [100, 0], 'a: ms of the processor': [4, 6], 'a: passes': [0, 0] }, now = (d, t, p = 0) => ({ 'a: draws': [d, 0], 'a: ms of the processor': [t, 1], 'a: passes': [p, 0] })
  assert.deepEqual(worse(was, now(105, 4.7)), []); assert.deepEqual(worse(was, now(50, 1)), []); const [b, ...more] = worse(was, now(120, 4)); assert.deepEqual([b.name, b.was, b.now, b.by, b.more, more.length], ['a: draws', 100, 120, 20, 5, 0]); assert.deepEqual(worse(was, now(100, 5, 1)).map(b => b.name), ['a: ms of the processor', 'a: passes'])
  // Every number stands in what the profiler really says.
  const frame = [0, 0, 5, 12345, 2500000, 9, 3, 40, [1.5, 2], [[0, 0, 4000, 0]]], raw = { frames: [frame, frame], names: ['step'], slots: { 0: 'scene', 1: 'post' }, rss: 1e8 }, text = profiled(digest(raw), 'x', raw), got = Object.fromEntries(Object.entries(READ).map(([n, r]) => [n, read(text, r)]))
  assert.deepEqual(got, { draws: 12000, triangles: 2500000, passes: 9, 'heap allocations': 40, 'ms of the processor': 5, 'ms of the graphics card': 3.5 }, text)
  assert.deepEqual(Object.values(JSON.parse(readFileSync(join(ROOT, 'tools/test/numbers.json'), 'utf8'))).filter(k => Object.keys(k).length > 12), [])
})
