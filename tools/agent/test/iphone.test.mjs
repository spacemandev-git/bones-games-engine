// What a real iPhone is asked and told, on any machine. The phone itself is tried by hand (docs/PHONES.md).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { onPhone, read, pick, lacking, glass, touches } from '../iphone.mjs'
import { question, swapped, numberOf, plugged } from '../cable.mjs'
import { clean } from '../phone.mjs'
import { nextStep } from '../ios.mjs'
import { ROOT } from '../core.mjs'

const phone = (name, more = {}) => ({ hardwareProperties: { udid: `U-${name}`, platform: 'iOS', marketingName: 'iPhone 15', reality: 'physical' }, deviceProperties: { name, osVersionNumber: '26.5', developerModeStatus: 'enabled' }, connectionProperties: { pairingState: 'paired', transportType: 'wired' }, ...more })
test('the phones on the cable are told from those that are only known, and from simulators', () => {
  const l = read({ devices: [phone('A'), phone('B', { connectionProperties: { pairingState: 'paired', transportType: 'localNetwork' } }), phone('C', { hardwareProperties: { udid: 'U-C', platform: 'iOS', reality: 'virtual' } })] })
  assert.deepEqual(l, [{ udid: 'U-A', own: 'A', name: 'the phone', model: 'iPhone 15', os: '26.5', paired: true, developer: true }]); assert.deepEqual(read(null), [])
})
test('--device means a phone by its name or number, "phone" the only one, and any other name a simulator', () => {
  const l = read({ devices: [phone('A'), phone('B')] }); assert.equal(pick(l, 'b').udid, 'U-B'); assert.equal(pick(l, 'U-A').own, 'A'); assert.match(l[0].name, /^phone-[0-9a-f]{4}$/); assert.equal(pick(l, l[1].name), l[1]); assert.equal(pick(l, 'iPhone 15'), undefined)
  assert.throws(() => pick(l, 'phone'), e => /more than one phone/.test(e.message) && !/U-A|U-B/.test(e.message)); const [d] = read({ devices: [phone('Somebody\'s phone')] }); assert.equal(clean(`no ${d.udid} here, "${d.own}"`), 'no the phone here, "the phone"'); assert.throws(() => pick([], 'phone'), /no iPhone is on the cable/); assert.equal(pick(l.slice(0, 1), 'phone').own, 'A')
})
test('what a phone lacks, and what it answers, becomes the place where to tap', () => {
  assert.match(lacking({ paired: false }), /Trust/); assert.match(lacking({ paired: true, developer: false }), /Developer Mode/); assert.equal(lacking({ paired: true, developer: true }), null)
  // As Xcode 26.6 and iOS 26.5 said it.
  assert.match(onPhone('Unable to launch x because it has an invalid code signature, inadequate entitlements or its profile has not been explicitly trusted by the user.'), /VPN & Device Management/)
  assert.match(onPhone('Failed to initialize for UI testing: "Timed out while enabling automation mode."'), /Enable UI Automation/); assert.match(onPhone('The operation failed because Developer Mode is disabled.'), /Privacy & Security/); assert.match(onPhone('ERROR: Failed to allocate RSD device. (com.apple.mobiledevice error -402653181)'), /pull the cable/); assert.match(onPhone('xcrun took longer than 60 s and was stopped'), /wait half a minute and run this again\. Only if .* pull the cable/); assert.equal(onPhone('ld: symbol not found'), null)
  assert.match(nextStep('Communication with Apple failed: Your team has no devices from which to generate a provisioning profile.'), /--register/)
})
test('the words of a play become fingers at their times, several at once', () => {
  const [tap, rest] = touches('tap 10 20, wait 1s'); assert.deepEqual(tap, { fingers: [[[0, 10, 20], [60]]] }); assert.ok(rest.wait >= 940)
  const [two] = touches('finger 1 down 10 10, finger 2 down 50 50, finger 2 to 90 50 0.1s, finger 2 up, finger 1 up'); assert.equal(two.fingers.length, 2); assert.equal(two.fingers[0].length, 2); assert.deepEqual(two.fingers[1].at(-2).slice(1), [90, 50]); assert.ok(two.fingers[0].at(-1)[0] > two.fingers[1].at(-1)[0])
  assert.deepEqual(touches('tap 1 1, wait 1s, tap 2 2').map(s => s.fingers?.length ?? 'wait').slice(0, 3), [1, 'wait', 1])
  const s = touches('swipe 0 0 100 0 0.5s')[0].fingers[0]; assert.deepEqual(s.at(-2), [500, 100, 0]); for (let i = 1; i < s.length; i++) assert.ok(s[i][0] > s[i - 1][0])
  assert.deepEqual(touches('away 2s, turn left, type "hi", Enter').filter(s => !s.wait), [{ away: 2000 }, { turn: 'left' }, { text: 'hi' }, { text: '\n' }])
  for (const [t, why] of [['back', /no "back"/], ['hold W 1s, tap 1 2', /do not go with fingers/], ['finger 1 down 1 1, away 1s, finger 1 up', /still down/]]) assert.throws(() => touches(t), why)
})
test('a simulator keeps its link for what the link knows', () => { assert.ok(!glass('tap 1 2, hold W 1s')); assert.ok(glass('wait 1s, finger 1 down 1 2, finger 1 up')); assert.ok(glass('away 1s')) })
test('usbmuxd is asked in its own form, and only a phone on the cable has a number there', () => {
  const q = question({ MessageType: 'Connect', DeviceID: 2, PortNumber: swapped(62078) }); assert.equal(q.readUInt32LE(0), q.length); assert.equal(q.readUInt32LE(8), 8); assert.match(q.toString(), /<key>PortNumber<\/key><integer>32498<\/integer>/); assert.equal(swapped(swapped(20001)), 20001)
  const d = (n, how, id) => `<dict><key>DeviceID</key><integer>${n}</integer><key>Properties</key> <dict><key>ConnectionType</key><string>${how}</string><key>DeviceID</key> <integer>${n}</integer><key>SerialNumber</key><string>${id}</string></dict></dict>`
  assert.equal(numberOf(d(1, 'Network', 'X') + d(3, 'USB', 'X') + d(4, 'USB', 'Y'), 'X'), 3); assert.equal(numberOf(d(1, 'Network', 'X'), 'X'), undefined)
})
test('all phones on the cable are known by their numbers at once', () => {
  const one = (id, how) => `<dict><key>DeviceID</key><integer>4</integer><key>Properties</key><dict><key>ConnectionType</key><string>${how}</string><key>SerialNumber</key><string>${id}</string></dict></dict>`; assert.deepEqual(plugged(one('A-1', 'USB') + one('B-2', 'Network') + one('C-3', 'USB')), ['A-1', 'C-3']); assert.deepEqual(plugged(''), [])
})
test('keys on a page of an iPhone are refused with what does work there', () => { assert.throws(() => touches('hold W 1s', true), /fingers alone[^]*without --web/); assert.throws(() => touches('hold W 1s'), /play them alone/); touches('finger 1 down 300 900, finger 1 to 300 700 0.2s, wait 1s, finger 1 up', true) })
test('of Safari only the page is filmed, and only while it is ours', () => {
  const m = readFileSync(join(ROOT, 'tools/ios/touch.m'), 'utf8'), ios = readFileSync(join(ROOT, 'tools/agent/ios.mjs'), 'utf8'), film = ios.slice(ios.indexOf('async film(')); assert.match(m, /safari \? part\.size : im\.size/); assert.ok(film.indexOf('await mine(); copyFileSync') > film.indexOf('iphone.touch('))
})
test('a game listens for the cable only when it is built to be tried, and never beyond the phone', () => {
  const link = readFileSync(join(ROOT, 'engine/plat/native/link.c'), 'utf8'), at = link.slice(link.indexOf('#ifdef BONES_CABLE'), link.indexOf('#endif', link.indexOf('#ifdef BONES_CABLE'))); assert.match(at, /INADDR_LOOPBACK/); assert.equal(link.split('cable:').length, 2); assert.ok(at.includes('cable:'))
  for (const [i] of link.matchAll(/SO_REUSEADDR|void bones_link_again/g)) assert.ok(link.lastIndexOf('#ifdef BONES_CABLE', link.indexOf(i)) > link.lastIndexOf('#endif', link.indexOf(i)), i)
  const ios = readFileSync(join(ROOT, 'tools/agent/ios.mjs'), 'utf8'); assert.equal(ios.split('BONES_CABLE=1').length, 2); assert.ok(!ios.slice(ios.indexOf('async function store(')).includes('BONES_CABLE'))
})
test('the glass is touched and filmed only when the lock screen is gone and the screen lit', () => {
  const m = readFileSync(join(ROOT, 'tools/ios/touch.m'), 'utf8'), loop = m.slice(m.indexOf('for (NSDictionary *s in steps)')); assert.ok(loop.indexOf('XCTAssertTrue(seen()') > 0 && loop.indexOf('XCTAssertTrue(seen()') < loop.indexOf('s[@"wait"]')); assert.match(m, /lockstate/); assert.match(m, /displayStatus/)
})
test('what shows a page listens on the phone alone, and takes connections of this Mac only with the secret', () => {
  const m = readFileSync(join(ROOT, 'tools/ios/page.m'), 'utf8'), p = readFileSync(join(ROOT, 'tools/ios/page.plist'), 'utf8'); assert.ok(!/INADDR_ANY|in6addr_any/.test(m)); assert.equal(m.match(/\bbind\(/g).length, 1); assert.match(m, /memcmp\(b, secret/); assert.ok(m.indexOf('memcmp(b, secret') < m.indexOf('[waiting addObject'))
  assert.match(p, /NSAllowsLocalNetworking/); assert.ok(!/NSAllowsArbitraryLoads|UsageDescription/.test(p))
})
