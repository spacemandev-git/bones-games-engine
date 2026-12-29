// What of `bones phone … --system android` needs neither an SDK nor a phone: archives, the manifest, input, and what a store asks.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { zip, unzip } from '../zip.mjs'
import { about } from '../phone.mjs'
import { MIN, TARGET, alignment, manifest, steps, gadgets, judge, beside, intact, Device, debugKey, front } from '../android.mjs'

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
  assert.doesNotMatch(m, /uses-permission|debuggable|networkSecurity/); assert.match(manifest(a, { debug: true }), /networkSecurityConfig="@xml\/net"/); assert.match(manifest(a, { debug: true }), /debuggable="true"/); assert.match(manifest({ ...a, online: true }, { debug: false }), /permission\.INTERNET/)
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
test('a game that asks a site gets the permission, and the store hears why', () => {
  const a = { ...about('start_third'), asks: true }; assert.equal(about('start_third').asks, false); assert.match(manifest(a, { debug: false }), /permission\.INTERNET/); assert.ok(judge(a, { own: true, icon: null }).some(([, t]) => /asks a site/.test(t)))
})
test('a game with an address in its TELLS may send, and says so to the player and the store', () => {
  const a = { ...about('start_third'), tells: true }, l = judge(a, { own: true, icon: null }).map(([, t]) => t); assert.equal(about('start_third').tells, false); assert.match(manifest(a, { debug: false }), /permission\.INTERNET/); assert.ok(l.some(t => /INTERNET.*TELLS/.test(t))); assert.ok(l.some(t => /Crash logs, Diagnostics and App interactions: collected, not shared.*optional/.test(t)))
  assert.ok(!l.some(t => !t || /no data is collected/.test(t))); assert.ok(judge(about('start_third'), { own: true, icon: null }).some(([, t]) => /Bones sends nothing unless you give an address and the player says yes/.test(t))); assert.ok(judge({ ...a, online: true }, { own: true, icon: null }).filter(([, t]) => /^data safety/.test(t)).length === 2)
})
// A phone made of a folder: this adb runs in it what the shell and `run-as` of a phone are told.
test('a new program and changed files are laid beside the app, by its own user, and taken away when they are as installed again', { skip: process.platform === 'win32' }, async () => {
  const d = mkdtempSync(join(tmpdir(), 'bones-test-')), adb = join(d, 'adb'), own = join(d, 'data'), pack = join(d, 'pack'), bin = join(d, 'bin'), run = (f, t) => { writeFileSync(f, `#!/bin/sh\n${t}\n`); chmodSync(f, 0o755) }, cache = f => join(own, 'code_cache', f)
  try {
    for (const f of [own, pack, bin, join(d, 'tmp')]) mkdirSync(f); run(join(bin, 'run-as'), `shift; [ ! -e ${join(d, 'refuses')} ] || { echo "run-as: package not debuggable" >&2; exit 1; }; cd ${own} && exec "$@"`)
    run(adb, `shift 2; at() { printf %s "$1" | sed "s#/data/local/tmp#${join(d, 'tmp')}#g"; }; case $1 in shell) PATH=${bin}:$PATH exec sh -c "$(at "$2")" ;; push) cp -R "$2" "$(at "$3")" ;; esac`)
    writeFileSync(join(pack, 'a.scene'), 'new'); writeFileSync(join(pack, 'b.txt'), 'same'); const phone = new Device({ adb }, 'X'), a = { id: 'bones.test', game: 'test_beside_1' }, p = { dir: pack, libs: [['libSDL3.so', Buffer.from('sdl')], ['libmain.so', Buffer.from('two')]] }, base = { program: '1', files: { 'a.scene': 'A', 'b.txt': 'B' } }
    const go = (less, now, was = { base }) => beside({}, phone, a, p, less, was, now)
    assert.ok(await go({ program: true, files: ['a.scene'] }, { program: '2', files: { 'a.scene': 'A2', 'b.txt': 'B' } })); assert.equal(readFileSync(cache('libmain.so'), 'utf8'), 'two'); assert.equal(statSync(cache('libmain.so')).mode & 0o222, 0); assert.equal(readFileSync(cache('fresh/a.scene'), 'utf8'), 'new'); assert.ok(!existsSync(cache('fresh/b.txt'))); assert.deepEqual(readdirSync(join(d, 'tmp')), [])
    assert.ok(await go({ program: true, files: ['a.scene'] }, base)); assert.ok(!existsSync(cache('libmain.so'))); assert.ok(!existsSync(cache('fresh')))
    // Our note holds as long as the app is the same install and has all that was laid beside it.
    run(join(bin, 'pm'), `cat ${join(d, 'path')}`); writeFileSync(join(d, 'path'), 'package:/data/app/one/base.apk\n'); const was = { base, there: 'package:/data/app/one/base.apk', ...base }, both = { ...was, program: '2', files: { ...base.files, 'a.scene': 'A2' } }
    assert.ok(await intact(phone, a, was)); assert.equal(await intact(phone, a, both), false); await go({ program: true, files: ['a.scene'] }, both, was); assert.ok(await intact(phone, a, both)); assert.equal(await intact(phone, a, was), false)
    rmSync(join(own, 'code_cache'), { recursive: true }); assert.equal(await intact(phone, a, both), false, 'the data were cleared'); assert.ok(await intact(phone, a, was)); writeFileSync(join(d, 'path'), 'package:/data/app/two/base.apk\n'); assert.equal(await intact(phone, a, was), false)
    writeFileSync(join(d, 'refuses'), ''); assert.equal(await go({ program: true, files: [] }, { ...base, program: '3' }), false)
  } finally { rmSync(d, { recursive: true, force: true }); rmSync(join(import.meta.dirname, '../../../build/phone/android/test_beside_1'), { recursive: true, force: true }) }
})
test('a game has the screen only when the window in front is its own', async () => {
  const on = t => front({ sh: async () => t }, { id: 'bones.test' }), w = n => `  mCurrentFocus=Window{1a2b u0 ${n}}`; assert.ok(await on(w('bones.test/bones.GameActivity'))); assert.ok(await on('  mCurrentFocus=null\n' + w('bones.test/bones.GameActivity')))
  for (const t of ['', '  mCurrentFocus=null', w('NotificationShade'), w('bones.test2/bones.GameActivity'), w('com.example.mail/com.example.mail.Inbox')]) assert.equal(await on(t), false, t)
})
test('one key signs what is tried from every checkout, and the first brings the one it has', async () => {
  const d = mkdtempSync(join(tmpdir(), 'bones-test-')), key = join(d, 'config/key'), a = join(d, 'a'), b = join(d, 'b'); try {
    writeFileSync(a, 'A'); writeFileSync(b, 'B'); assert.equal(await debugKey({}, {}, key, a), key); assert.equal(readFileSync(key, 'utf8'), 'A'); await debugKey({}, {}, key, b); assert.equal(readFileSync(key, 'utf8'), 'A'); assert.deepEqual(readdirSync(join(d, 'config')), ['key']); if (process.platform !== 'win32') assert.equal(statSync(key).mode & 0o777, 0o600)
  } finally { rmSync(d, { recursive: true, force: true }) }
})
test('only an app to be tried looks beside itself for a program', () => {
  const j = readFileSync(join(import.meta.dirname, '../../../engine/plat/native/GameActivity.java'), 'utf8'), at = j.slice(j.indexOf('attachBaseContext')); assert.ok(at.indexOf('FLAG_DEBUGGABLE') > 0 && at.indexOf('FLAG_DEBUGGABLE') < at.indexOf('getCodeCacheDir')); assert.equal(j.split('getCodeCacheDir').length, 3)
})
test('Android waits with taking the window until the game has let go of it', () => {
  const of = f => readFileSync(join(import.meta.dirname, '../../..', f), 'utf8'), j = of('engine/plat/native/GameActivity.java'), c = of('engine/plat/native/android.c'), g = of('engine/rhi/native/gpu.c')
  assert.match(j, /surfaceDestroyed\(SurfaceHolder h\) \{ windowHere\(false\); super\.surfaceDestroyed\(h\); \}/); assert.match(j, /surfaceCreated\(SurfaceHolder h\) \{ super\.surfaceCreated\(h\); windowHere\(true\); \}/)
  assert.match(c, /Java_bones_GameActivity_windowHere/); assert.match(of('tools/android-cc.sh'), /global: SDL_main; Java_bones_\*;/) // the linker hides every other name
  // wgpu ends the program at a window that is gone: it is set up in one place, and asked for pictures in one, both held.
  assert.equal(g.split('wgpuSurfaceConfigure(').length, 2); assert.equal(g.split('wgpuSurfaceGetCurrentTexture(').length, 2); assert.match(g, /static int show\(void\) \{ if \(!hold\(\)\) return 0; const int shown = show_held\(\); let\(\);/); assert.match(g, /if \(hold\(\)\) \{ config_surface\(\); let\(\); \}/)
})
test('a TELLS that cannot be read is named, gets the permission, and is never said to collect nothing', () => {
  const a = { ...about('start_third'), unread: ['games/start_third/main.blood:7'] }, l = judge(a, { own: true, icon: null }).map(([, t]) => t); assert.match(manifest(a, { debug: false }), /permission\.INTERNET/)
  assert.ok(l.some(t => /^data safety: games\/start_third\/main\.blood:7 hands over a TELLS that cannot be read here/.test(t))); assert.ok(l.some(t => /INTERNET.*may have an address/.test(t))); assert.ok(!l.some(t => /no data is collected|no permissions/.test(t)))
})
