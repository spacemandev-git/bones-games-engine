// What tools/agent/ios.mjs writes and decides, on any machine: Xcode itself is tried by hand on a Mac (docs/PHONES.md).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { info, plist, project, choose, unsaid, threaded, rounded, upright, lacks, nextStep, PRIVACY, privacy, answers, faults } from '../ios.mjs'
import { about, square } from '../phone.mjs'

const lantern = more => ({ game: 'lantern', name: 'Lantern Walk', id: 'com.example.lantern', version: '1.2', build: 7, orientation: 'landscape', start: '#102030', start_picture: null, icon: null, online: false, given: new Set(['name', 'id', 'version']), ...more })
test('the app names a scene, or it would not start with the SDK after iOS 26', () => {
  const s = info(lantern()).UIApplicationSceneManifest; assert.equal(s.UISceneConfigurations.UIWindowSceneSessionRoleApplication[0].UISceneDelegateClassName, 'SDLUIKitSceneDelegate')
  assert.match(plist(info(lantern())), /<key>UILaunchScreen<\/key>/)
})
test('a game for one way up says so to an iPad too, and one for all turns takes all four there', () => {
  const wide = info(lantern()), any = info(lantern({ orientation: 'any' })); assert.equal(wide.UIRequiresFullScreen, true); assert.equal(wide.UISupportedInterfaceOrientations.length, 2)
  assert.equal(any.UIRequiresFullScreen, undefined); assert.equal(any['UISupportedInterfaceOrientations~ipad'].length, 4)
})
test('nobody is told that a game with rooms has no encryption', () => {
  assert.equal(info(lantern()).ITSAppUsesNonExemptEncryption, false); assert.equal(info(lantern({ online: true })).ITSAppUsesNonExemptEncryption, undefined); assert.equal(info(lantern({ online: true, encryption: 'standard' })).ITSAppUsesNonExemptEncryption, true)
  assert.ok(lacks(lantern({ online: true })).some(([w]) => /encrypts/.test(w)))
})
test('a call that wants a reason, and a guarded part of the phone, are found by their names', () => {
  assert.deepEqual(unsaid(['_stat', '_mach_absolute_time', '_malloc']), []); assert.match(unsaid(['_statfs'])[0], /DiskSpace/); assert.match(unsaid(['_OBJC_CLASS_$_CBCentralManager'])[0], /NSBluetoothAlwaysUsageDescription/)
  assert.deepEqual(unsaid(['_OBJC_CLASS_$_AVCaptureDevice'], { NSCameraUsageDescription: 'x' }), []); assert.equal(unsaid(['_stat'], {}, { ...PRIVACY, NSPrivacyAccessedAPITypes: [] }).length, 1)
})
test('a game that may send says to Apple what, tied to nobody, and another says nothing', () => {
  assert.deepEqual(privacy(lantern()), PRIVACY); const p = privacy(lantern({ tells: true })), l = p.NSPrivacyCollectedDataTypes; assert.deepEqual(l.map(t => t.NSPrivacyCollectedDataType), ['CrashData', 'PerformanceData', 'ProductInteraction'].map(t => 'NSPrivacyCollectedDataType' + t)); assert.equal(p.NSPrivacyTracking, false)
  for (const t of l) assert.deepEqual([t.NSPrivacyCollectedDataTypeLinked, t.NSPrivacyCollectedDataTypeTracking, t.NSPrivacyCollectedDataTypePurposes], [false, false, ['NSPrivacyCollectedDataTypePurposeAnalytics']]); assert.match(plist(p), /<key>NSPrivacyCollectedDataTypeLinked<\/key>\s*<false\/>/)
  assert.match(answers(lantern()), /Data Not Collected/); assert.match(answers(lantern({ tells: true })), /Crash Data, Performance Data, Product Interaction/)
  const u = lantern({ unread: ['games/lantern/main.blood:7'] }); assert.equal(privacy(u).NSPrivacyCollectedDataTypes.length, 3); assert.match(answers(u), /main\.blood:7 hands over a TELLS that cannot be read here/); assert.doesNotMatch(answers(u), /Not Collected/)
})
test('a game whose main has threads gets them on the phone, and another stays as it is', () => {
  const web = '@export("bones_start") pub fn web_start() -> u64 { provide { rhi.Host, plat.Plat, par.Web } { std.hot.box_new(init()) } }\n@export("bones_frame") pub fn web_frame(h: u64) {\n    provide { rhi.Host, plat.Plat, par.Web } {\n        let g: Game = std.hot.box_take(h)\n        frame(mut g)\n        std.hot.box_put(h, move g)\n    }\n}\n'
  const t = threaded('lantern', [web]); assert.equal(t.name, 'lantern_phone'); assert.match(t.source, /std\.tasks\.PoolTasks/); assert.doesNotMatch(t.source, /par\.Web/); assert.match(t.source, /let g: lantern\.Game/); assert.equal(threaded('lantern', [web.replaceAll(', par.Web', '')]), null)
})
test('the simulator: the one that runs, else the newest iPhone, and none that is too old', () => {
  const at = (os, ...l) => [`com.apple.CoreSimulator.SimRuntime.iOS-${os}`, l.map(([name, state = 'Shutdown']) => ({ name, state, udid: `${name} ${os}`, isAvailable: true }))], list = (...e) => ({ devices: Object.fromEntries(e) })
  assert.equal(choose(list(at('17-5', ['iPhone 15']), at('26-5', ['iPad Air'], ['iPhone 16'], ['iPhone 17']))).udid, 'iPhone 17 26-5'); assert.equal(choose(list(at('17-5', ['iPhone 15', 'Booted']), at('26-5', ['iPhone 17']))).name, 'iPhone 15')
  assert.equal(choose(list(at('17-2', ['iPhone 15']))), undefined); assert.equal(choose(list(at('26-5', ['iPhone 17'], ['iPad Air'])), 'ipad air').name, 'iPad Air')
})
test('a picture of a game on its side is turned with its top up', () => { const px = Buffer.alloc(24); for (let i = 0; i < 6; i++) px[i * 4] = i; const o = upright({ w: 2, h: 3, px }); assert.deepEqual([o.w, o.h, ...[0, 1, 2, 3, 4, 5].map(i => o.px[i * 4])], [3, 2, 1, 3, 5, 0, 2, 4]) })
test('the start shows the icon with round corners on its colour', () => { const im = { w: 1, h: 1, px: Buffer.from([200, 200, 200, 255]) }, s = rounded(im, 40, [10, 20, 30]); assert.deepEqual([...s.px.subarray(0, 3)], [10, 20, 30]); assert.deepEqual([...s.px.subarray((20 * 40 + 20) * 4, (20 * 40 + 20) * 4 + 3)], [200, 200, 200]) })
test('the icon is cut square and lets nothing through', () => { const im = { w: 4, h: 2, px: Buffer.alloc(32, 0) }, s = square(im, 2, [10, 20, 30]); assert.deepEqual([...s.px.subarray(0, 4)], [10, 20, 30, 255]) })
test('the project joins every C file of the engine and holds together', () => {
  const { pbx } = project(lantern(), 'ABCDE12345'); for (const f of ['main.c', 'platform.c', 'pads.c', 'link.c', 'net.c', 'ios.m', 'gpu.c']) assert.ok(pbx.includes(f), f); assert.match(pbx, /DEVELOPMENT_TEAM = ABCDE12345/); assert.match(pbx, /com\.example\.lantern/)
  const ids = new Set([...pbx.matchAll(/^    ([0-9A-F]{24}) = /gm)].map(m => m[1])); for (const [r] of pbx.matchAll(/\b[0-9A-F]{24}\b/g)) assert.ok(ids.has(r), r)
})
test('a game that says nothing of itself is not sent to a store', () => { const l = lacks(about('start_third'), { sdk: '26.5', team: null }).map(([w]) => w).join('\n'); for (const w of [/no id/, /no icon/, /no version/, /nobody signs/]) assert.match(l, w); assert.ok(!/SDK/.test(l)); assert.ok(lacks(lantern(), { sdk: '18.5' }).some(([w]) => /SDK here is iOS 18.5/.test(w))) })
test('what Xcode says when it cannot sign becomes the next step of the guide', () => {
  const real = "error: No profiles for 'com.example.windmill' were found: Xcode couldn't find any iOS App Development provisioning profiles matching 'com.example.windmill'. Automatic signing is disabled and unable to generate a profile." // Xcode 26.6, with a team and no account
  assert.match(nextStep(real), /step 4: open the project/); assert.match(nextStep(real, true), /"For the App Store"/)
  assert.match(nextStep('error: No Accounts: Add a new account in Accounts settings.'), /step 1/); assert.match(nextStep('error: No signing certificate "iOS Distribution" found', true), /step 2: make the certificate "Apple Distribution"/); assert.match(nextStep('Signing for "x" requires a development team.'), /step 3/); assert.match(nextStep('what is this'), /go through its steps/)
})
test('of what Xcode prints the faults stay', () => assert.equal(faults('note: x\n/a/b.c:3:1: error: no such thing\nCompileC …\n/a/b.c:3:1: error: no such thing'), '/a/b.c:3:1: error: no such thing'))
