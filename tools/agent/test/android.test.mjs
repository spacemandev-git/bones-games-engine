// What of `bones phone … --system android` needs neither an SDK nor a phone: archives, the manifest, input, and what a store asks.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { zip, unzip } from '../zip.mjs'
import { about } from '../phone.mjs'
import { MIN, TARGET, alignment, manifest, steps, gadgets, judge } from '../android.mjs'

test('an archive gives back what went in, and libraries begin at a page', () => {
  const in_ = [{ name: 'a.txt', data: Buffer.from('a'.repeat(999)) }, { name: 'b.bin', data: Buffer.from([1, 2, 3]) }, { name: 'lib/arm64-v8a/libmain.so', data: Buffer.alloc(5000, 7), stored: true }, { name: 'ä.txt', data: Buffer.alloc(0) }]
  const b = zip(in_), out = unzip(b); assert.deepEqual(out.map(e => [e.name, e.data.toString('hex')]), in_.map(e => [e.name, e.data.toString('hex')])); assert.ok(b.length < 25000)
  assert.equal(out[2].at % 16384, 0); assert.equal(out[1].at % 4, 0); assert.ok(out[2].stored && !out[0].stored); assert.deepEqual(zip(in_), b); assert.throws(() => unzip(Buffer.alloc(40)), /not a ZIP/)
})
test('a library tells for which pages it was linked', () => {
  const so = page => { const b = Buffer.alloc(64 + 56 * 2); b.writeUInt32BE(0x7f454c46, 0); b.writeBigUInt64LE(64n, 32); b.writeUInt16LE(56, 54); b.writeUInt16LE(2, 56); b.writeUInt32LE(6, 64); b.writeBigUInt64LE(8n, 64 + 48); b.writeUInt32LE(1, 120); b.writeBigUInt64LE(BigInt(page), 120 + 48); return b }
  assert.equal(alignment(so(16384)), 16384); assert.equal(alignment(so(4096)), 4096); assert.equal(alignment(Buffer.alloc(99)), 0)
})
test('the manifest says what the game says, asks for no more than it uses, and a release takes no settings', () => {
  const a = { ...about('start_third'), name: 'Salt & <Sea>', id: 'com.example.salt', version: '1.2', build: 7, orientation: 'portrait' }, m = manifest(a, { debug: false })
  for (const w of ['package="com.example.salt"', 'versionCode="7"', 'versionName="1.2"', 'label="Salt &amp; &lt;Sea&gt;"', 'screenOrientation="userPortrait"', `minSdkVersion="${MIN}"`, `targetSdkVersion="${TARGET}"`]) assert.ok(m.includes(w), w)
  assert.doesNotMatch(m, /uses-permission|debuggable/); assert.match(manifest(a, { debug: true }), /debuggable="true"/); assert.match(manifest({ ...a, online: true }, { debug: false }), /permission\.INTERNET/)
  assert.match(manifest({ ...a, name: '@home' }, { debug: false }), /label="\\@home"/)
})
test('steps become input of the system, each at its time', () => {
  const { list, ms } = steps('tap 10 20, wait 1s, swipe 1 2 3 4 0.5s, back, away 2s'); assert.deepEqual(list.map(e => e.sh), ['input tap 10 20', 'input swipe 1 2 3 4 500', 'input keyevent BACK', 'input keyevent HOME', 'BRING'])
  assert.ok(list[1].at >= 1000); assert.equal(list[4].at - list[3].at, 2000); assert.ok(ms > list[4].at)
  for (const [t, why] of [['turn over', /no turn/], ['finger 1 to 3 4', /not down/], ['finger 1 down 3 4', /still down/], ['move 3 4', /mouse/], ['swipe 1 2', /not a number/], ['type "é"', /plain keyboard/]]) assert.throws(() => steps(t), why)
})
test('two fingers at once, also on a screen that is turned, and a gamepad', () => {
  const lines = (t, turned) => gadgets(steps(t).list, { w: 1080, h: 2400, turned })[0].trim().split('\n').map(l => JSON.parse(l)), downs = l => l.filter(e => e.command === 'inject').map(e => e.events)
  const of = (ev, k) => ev[ev.indexOf(k) + 1], two = downs(lines('finger 1 down 100 200, finger 2 down 2000 900, finger 1 up, finger 2 up', 1))
  assert.deepEqual([of(two[0], 'ABS_MT_POSITION_X'), of(two[0], 'ABS_MT_POSITION_Y')], [879, 100]); assert.equal(of(two[1], 'ABS_MT_SLOT'), 1); assert.ok(!two[1].includes('BTN_TOUCH')); assert.ok(!two[2].includes('BTN_TOUCH')); assert.equal(of(two[3], 'BTN_TOUCH'), 0)
  const up = downs(lines('finger 1 down 100 200, finger 1 up', 0)); assert.equal(of(up[0], 'ABS_MT_POSITION_X'), 100)
  const pad = lines('pad A, stick left 0,1 1s', 0); assert.ok(pad.some(e => e.command === 'register' && /Xbox/.test(e.name))); assert.ok(downs(pad).some(e => of(e, 'BTN_SOUTH') === 1)); assert.ok(downs(pad).some(e => Math.abs(of(e, 'ABS_Y')) === 32767))
  assert.equal(gadgets(steps('tap 1 2').list, { w: 9, h: 9 })[1], false)
})
test('the check for the store names what is missing, and nothing once all is there', () => {
  const a = about('start_third'), todo = l => l.filter(([m]) => m === '-').map(([, t]) => t.split(' ')[0]); assert.deepEqual(todo(judge(a, { own: false, icon: null })), ['id:', 'name:', 'version', 'icon:', 'key:'])
  const full = { ...a, given: new Set(['id', 'name', 'version', 'build']) }; assert.deepEqual(todo(judge(full, { own: true, icon: { w: 1024, h: 1024 } })), []); assert.deepEqual(todo(judge(full, { own: true, icon: { w: 256, h: 256 } })), ['icon:'])
  assert.ok(judge({ ...full, online: true }, { own: true }).some(([, t]) => /what your servers keep/.test(t)))
})
