// What a game says about itself for a phone: games/NAME/phone.txt.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { read, about, builtOn } from '../phone.mjs'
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
