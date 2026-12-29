// What a game says about itself for a phone: games/NAME/phone.txt.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { read, about, builtOn, cOf, digests, gather, lacks, spent, step, PHONE } from '../phone.mjs'
import { Link } from '../link.mjs'

test('a phone.txt is read line by line, and a wrong line is named', () => {
  assert.deepEqual(read('# mine\nname Lantern Walk\nid com.example.lantern   # as in the store\nversion 1.2\nbuild 7\norientation any\nstart #0B0b10\n\n'), { name: 'Lantern Walk', id: 'com.example.lantern', version: '1.2', build: '7', orientation: 'any', start: '#0B0b10' })
  for (const [t, why] of [['bild 3', /line 1: there is no word "bild"/], ['name A\nname B', /line 2: "name" stands there twice/], ['id com.my_game.x', /id cannot be/], ['id lantern', /id cannot be/], ['icon ../../x.png', /icon cannot be/], ['build 0', /build cannot be/], ['name A & B', /name cannot be/], ['orientation up', /landscape, portrait, any/]]) assert.throws(() => read(t), why)
})
test('a game without the file gets a name, an id both stores can read, and landscape', () => {
  const a = about('start_third'); assert.equal(a.name, 'Start Third'); assert.equal(a.id, 'bones.startthird'); assert.equal(a.orientation, 'landscape'); assert.equal(a.build, 1); assert.equal(a.given.size, 0)
})
test('a game with rooms is known by what it is built on', () => { assert.ok(builtOn('start_coop').has('net')); assert.ok(!builtOn('start_third').has('net')) })
test('a picture of the simulator is asked for once, by the path it goes to', async () => {
  // Its `phone` is a name, not a record as on Android, and every text has a method `at`.
  const sent = [], s = { on() {}, write: t => sent.push(t) }, l = new Link({ game: 'x', phone: 'iPhone 17', log: '/nowhere', sock: '/nowhere', dir: '/nowhere' }, s, () => {})
  const p = l.ask('shot /tmp/a.png'); l.take(JSON.stringify({ id: 1, ok: true })); assert.ok((await p).ok); assert.deepEqual(sent, ['1 shot /tmp/a.png\n']); clearInterval(l.ticker)
})
const room = f => { const d = mkdtempSync(join(tmpdir(), 'bones-test-')); try { return f(d) } finally { rmSync(d, { recursive: true, force: true }) } }
test('after an edit only what changed goes to a phone, and a file that is new or gone makes a new app', () => {
  const was = { shell: 's', program: 'p', files: { 'a.scene': '1', 'b.txt': '2' } }
  assert.deepEqual(lacks(was, { ...was }), { program: false, files: [] }); assert.deepEqual(lacks(was, { ...was, program: 'q' }), { program: true, files: [] }); assert.deepEqual(lacks(was, { ...was, files: { 'b.txt': '3', 'a.scene': '1' } }), { program: false, files: ['b.txt'] })
  for (const now of [{ ...was, shell: 't' }, { ...was, files: { 'a.scene': '1' } }, { ...was, files: { ...was.files, 'c.txt': '4' } }]) assert.equal(lacks(was, now), null); assert.equal(lacks(null, was), null)
})
test('files are known by what they hold, and those to send are gathered alone', () => room(d => {
  mkdirSync(join(d, 'in/deep'), { recursive: true }); writeFileSync(join(d, 'in/deep/a'), 'x'); writeFileSync(join(d, 'in/b'), 'x'); const one = digests(join(d, 'in')); assert.deepEqual(Object.keys(one).sort(), ['b', 'deep/a']); assert.equal(one.b, one['deep/a'])
  writeFileSync(join(d, 'in/b'), 'y'); assert.notEqual(digests(join(d, 'in')).b, one.b); gather(join(d, 'in'), ['deep/a'], join(d, 'out')); assert.deepEqual(Object.keys(digests(join(d, 'out'))), ['deep/a']); assert.deepEqual(digests(join(d, 'nowhere')), {})
}))
test('C of a game comes from the word of its package that stands for the system, and nothing else', () => room(d => {
  const f = join(d, 'package.blood'); writeFileSync(f, 'Package {\n    name: "x"\n    ffi: Ffi {\n        common: Link { c_sources: ["both.c"] }\n        // linux: Link { c_sources: ["old.c"] }\n        linux: Link {\n            c_sources: ["native/one.c", "two.c"]\n            include_dirs: ["native"]\n            c_flags: ["-O2", "-DA=1"]\n            libs: ["m", "z"]\n        }\n        macos: Link { c_sources: ["one.m"] }\n    }\n}\n')
  const flags = ['-O2', '-DA=1', '-I' + join(d, 'native')]; assert.deepEqual(cOf([f], 'linux'), { files: [[join(d, 'native/one.c'), flags], [join(d, 'two.c'), flags]], libs: ['m', 'z'] }); assert.deepEqual(cOf([f], 'macos').files, [[join(d, 'one.m'), []]]); assert.deepEqual(cOf([f], 'windows'), { files: [], libs: [] })
}))
test('every step is timed, also one that fails, and what no step covers is named', async () => {
  const c = { steps: [], began: performance.now() - 5000 }; await step(c, 'build', async () => 1); await assert.rejects(step(c, 'send', async () => { throw Error('no') })); assert.deepEqual(c.steps.map(s => s[0]), ['build', 'send']); c.steps[0][1] = 3; assert.match(spent(c), /^5\.\d s: build 3\.0, all else 2\.\d$/)
})
test('words for a page are refused where there is none', async () => {
  const run = a => PHONE.phone.run({}, { game: 'start_third', ...a }); await assert.rejects(run({ do: 'start', system: 'android', follow: true }), /add --web/); await assert.rejects(run({ do: 'start', system: 'android', web: true, safari: true }), /on the iPhone only/); await assert.rejects(run({ do: 'store', system: 'android', web: true }), /does not work for a page/)
})
