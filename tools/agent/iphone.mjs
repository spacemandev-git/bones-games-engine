// A real iPhone or iPad on the cable, for ios.mjs: which one, what it still lacks, a signed app on it, its start and end, real fingers on its glass and pictures of its screen. Xcode's `devicectl` does
// what it can; fingers and pictures take a test of the user interface, tools/ios/touch.m; the link goes through cable.mjs. Nothing here signs in anywhere, and only `register` changes the maker's account.
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ROOT, Refusal, exec, rel, lock } from './core.mjs'
import { called, hide } from './phone.mjs'
import { split } from './script.mjs'
import { steps } from './android.mjs'

/// What to do on the phone itself, from the words with which it or Xcode refuses. Nobody but its owner can: null when the fault lies elsewhere.
export function onPhone(t) {
  if (/Developer Mode is disabled/i.test(t)) return 'on the phone: Settings, Privacy & Security, Developer Mode, on, Restart; then unlock it and choose Turn On'
  if (/must be paired|not paired|unpaired/i.test(t)) return 'unlock the phone and choose Trust when it asks about this computer'
  if (/explicitly trusted|invalid code signature/i.test(t)) return 'on the phone, once for your developer account, and with internet: Settings, General, VPN & Device Management, your name under Developer App, Trust'
  if (/automation mode|UI Automation|not authorized for performing UI testing/i.test(t)) return 'on the phone: Settings, Developer, Enable UI Automation, on. If it asks for the passcode, type it and run this again'
  if (/\bLocked\b|could not be, unlocked|is locked|passcode/i.test(t)) return 'unlock the phone, and leave it unlocked while you try things'
  if (/RSD device|took longer than|connection was (interrupted|invalidated)/i.test(t)) return 'Xcode has lost the phone, as it does now and then, most often right after a game was stopped: wait half a minute and run this again. Only if that does not help, pull the cable, plug it in again, unlock the phone and run this again'
  return null
}
/// Runs one of Xcode's programs. One that never comes back is stopped, and what helps then is said.
const ran = async (cmd, args, o) => { try { return await exec(cmd, args, o) } catch (e) { const todo = e.refusal && onPhone(e.message); throw todo ? new Refusal('the phone does not answer Xcode', todo) : e } }
const devicectl = async (x, args, o = {}) => { // its words are for people; what it says for programs goes into a file
  const dir = mkdtempSync(join(tmpdir(), 'bones-')), f = join(dir, 'a.json'), long = args.includes('install'), slow = setTimeout(() => o.ctx?.progress?.(`the phone has not answered Xcode yet: ${long ? 'this waits up to three minutes' : 'right after a stop it often takes half a minute, so this waits up to a minute'}`), long ? 60000 : 10000)
  try { const r = await ran('/usr/bin/xcrun', ['devicectl', '--quiet', '--json-output', f, ...args], { timeout: long ? 180000 : 60000, signal: o.ctx?.signal, env: x.env }); if (r.code && !o.may) throw new Refusal(`the phone: ${args.slice(0, 3).join(' ')} failed\n${r.all.trim().split('\n').slice(0, 6).join('\n')}`, onPhone(r.all) ?? 'look whether it is on the cable, unlocked and on: tools/bones phone check GAME --system ios'); try { return JSON.parse(readFileSync(f, 'utf8')).result } catch { return null } } finally { clearTimeout(slow); rmSync(dir, { recursive: true, force: true }) }
}
/// The phones in what `devicectl list devices` tells, those that are there: { udid, own (what its owner calls it), name (what we call it), model, os, paired, developer }.
export const read = l => (l?.devices ?? []).filter(d => /^(iOS|iPadOS)$/.test(d.hardwareProperties?.platform) && d.hardwareProperties.reality !== 'virtual' && d.connectionProperties?.transportType === 'wired').map(({ hardwareProperties: h, deviceProperties: p, connectionProperties: c }) => ({ udid: h.udid, own: p.name, model: h.marketingName ?? h.productType, os: p.osVersionNumber, paired: c.pairingState === 'paired', developer: p.developerModeStatus === 'enabled' })).map((d, i, all) => ({ ...d, name: hide(called(d.udid, all), d.udid, d.own) }))
export const phones = async (x, ctx) => read(await devicectl(x, ['list', 'devices'], { ctx, may: true }))
/// The phone that `name` means: our name for it, its own one or its number, or "phone" for the only one. Not its model, for a simulator is called so. Undefined when it is none, so that a simulator may be meant.
export function pick(all, name) {
  if (name !== 'phone') return all.find(d => [d.udid, d.own, d.name].some(n => n?.toLowerCase() === name.toLowerCase()))
  if (all.length > 1) throw new Refusal(`more than one phone is on the cable: ${all.map(d => `${d.name} (${d.model})`).join(', ')}`, `add --device ${all[0].name}`)
  if (!all.length) throw new Refusal('no iPhone is on the cable', 'plug it in, unlock it, and choose Trust when it asks'); return all[0]
}
/// What still stands between this phone and a game of ours, as the next thing to do, or null.
export const lacking = d => !d.paired ? onPhone('not paired') : !d.developer ? onPhone('Developer Mode is disabled') : null
export const fit = d => { const todo = lacking(d); if (todo) throw new Refusal(`${d.name} (${d.model}) is not ready for apps to try`, todo); return d }

/// Refuses while the phone is locked with a passcode: iOS then starts no app, and a build before that would be waited for in vain. Asleep without a passcode it may be: a start wakes it.
export async function open(ctx, x, d) { if ((await devicectl(x, ['device', 'info', 'lockState', '--device', d.udid], { ctx, may: true }))?.passcodeRequired) throw new Refusal(`${d.name} is locked`, `${onPhone('is locked')}. Between two starts it locks itself again. A phone for trying only may do without a passcode: then it may sleep, and a start wakes it`) }
/// Brings a game that runs to the front as it is. This wakes a phone that sleeps, and takes it past a lock screen without a passcode.
export const wake = (ctx, x, d, id) => devicectl(x, ['device', 'process', 'launch', '--device', d.udid, id], { ctx })
/// Puts an app on the phone and gives its place there (`at`).
export const install = async (ctx, x, d, app, id) => place((await devicectl(x, ['device', 'install', 'app', '--device', d.udid, app], { ctx }))?.installedApplications?.find(p => p.bundleID === id)?.installationURL) ?? at(ctx, x, d, id)
/// Copies a folder into the own folder of an app that is there to be tried.
export const copy = (ctx, x, d, id, from, to) => devicectl(x, ['device', 'copy', 'to', '--device', d.udid, '--domain-type', 'appDataContainer', '--domain-identifier', id, '--source', from, '--destination', to], { ctx })
/// The number of the running game on the phone, or undefined.
export async function pid(ctx, x, d, app) { const l = await devicectl(x, ['device', 'info', 'processes', '--device', d.udid], { ctx }); return l?.runningProcesses?.find(p => p.executable?.includes(`/${app}.app/${app}`))?.processIdentifier }
export async function end(ctx, x, d, app) { const n = await pid(ctx, x, d, app); if (n) await devicectl(x, ['device', 'process', 'terminate', '--kill', '--device', d.udid, '--pid', String(n)], { ctx, may: true }); return !!n }

// ---- fingers and pictures
/// Whether a play needs the glass: the link of a simulator knows a tap and keys, but none of these.
export const glass = text => split(text ?? '').some(s => /^(swipe|finger|away|turn|back)\b/i.test(s))
/// The words of `play` as what touch.m does: a stretch of fingers in one piece, each at its time, and between such stretches what the phone itself does.
export function touches(text, page) {
  const { list, ms } = steps(text), out = [], on = new Map(); let paths = [], from = 0, now = 0
  const wait = t => { if (t > now) out.push({ wait: t - now }); now = Math.max(now, t) }
  const flush = why => { if (on.size) throw new Refusal(`finger ${[...on.keys()][0]} is still down when it comes to "${why}"`, 'lift it before'); if (!paths.length) return; wait(from); out.push({ fingers: paths.map(p => p.map(([t, ...r]) => [t - from, ...r])) }); now = Math.max(...paths.map(p => p.at(-1)[0])); paths = [] }
  // XCTest leaves out a finger that comes when all before it are gone: only those that lie on the glass together go in one piece.
  const begin = (t, x, y) => { if (!on.size && paths.every(p => p.at(-1)[0] <= t)) flush(); if (!paths.length) from = t; const p = [[t, x, y]]; paths.push(p); return p }
  for (const e of [...list].sort((a, b) => a.at - b.at)) {
    if (e.finger) { if (e.new) on.set(e.finger, begin(e.at, e.x, e.y)); else if (e.up) { on.get(e.finger).push([e.at]); on.delete(e.finger) } else on.get(e.finger).push([e.at, e.x, e.y]) }
    else if (e.tap) begin(e.at, ...e.tap).push([e.at + 60])
    else if (e.swipe) { const [x, y, X, Y, n] = e.swipe, p = begin(e.at, x, y), k = Math.max(1, Math.round(n / 16)); for (let j = 1; j <= k; j++) p.push([Math.round(e.at + n * j / k), Math.round(x + (X - x) * j / k), Math.round(y + (Y - y) * j / k)]); p.push([e.at + n + 1]) }
    else if (e.text) { flush('type'); wait(e.at); out.push({ text: e.text }) }
    else if (/ENTER$/.test(e.sh ?? '')) { flush('Enter'); wait(e.at); out.push({ text: '\n' }) } // the Return of the keyboard on the screen
    else if (e.away) { flush('away'); wait(e.at); out.push({ away: e.away }); now = e.at + e.away }
    else if (e.way) { flush('turn'); wait(e.at); out.push({ turn: e.way }); now = e.at + 1500 }
    else if (e.sh !== 'BRING') throw new Refusal(/BACK/.test(e.sh ?? '') ? 'an iPhone has no "back"' : 'on an iPhone keys and gamepads do not go with fingers', /BACK/.test(e.sh ?? '') ? 'tap the button of the game' : page ? 'a page there takes fingers alone. The stick for a second forward, such as: finger 1 down 300 900, finger 1 to 300 700 0.2s, wait 1s, finger 1 up (pixels of the picture). Keys go to the app: the same without --web' : 'play them alone: they go through the link of a game that has one')
  }
  flush('the end'); wait(ms); return out
}
/// Our two programs for the phone beside a game: a test, so that it can play each game, and what shows a page. Each is one file and made once for a phone or a simulator. `sign`: what xcodebuild needs to sign it.
const OWN = {
  touch: { name: 'Touch', file: 'touch.m', wrapper: 'wrapper.cfbundle', product: 'Touch.xctest', type: 'com.apple.product-type.bundle.ui-testing', settings: 'GENERATE_INFOPLIST_FILE = YES;', does: 'build-for-testing', made: '*.xctestrun', say: 'building what touches and films the screen' },
  page: { name: 'Page', file: 'page.m', wrapper: 'wrapper.application', product: 'Page.app', type: 'com.apple.product-type.application', settings: `INFOPLIST_FILE = "${join(ROOT, 'tools/ios/page.plist')}"; GENERATE_INFOPLIST_FILE = NO;`, does: 'build', made: 'Page.app', say: 'building what shows a page on the phone' }
}
const project = o => `// !$*UTF8*$!
{ archiveVersion = 1; classes = {}; objectVersion = 56; objects = {
  A1 = { isa = PBXFileReference; lastKnownFileType = sourcecode.c.objc; path = "${join(ROOT, 'tools/ios', o.file)}"; sourceTree = "<absolute>"; }; A2 = { isa = PBXBuildFile; fileRef = A1; };
  A3 = { isa = PBXFileReference; explicitFileType = ${o.wrapper}; path = ${o.product}; sourceTree = BUILT_PRODUCTS_DIR; }; A4 = { isa = PBXGroup; children = (A1, A3); sourceTree = "<group>"; };
  A5 = { isa = PBXSourcesBuildPhase; buildActionMask = 2147483647; files = (A2); runOnlyForDeploymentPostprocessing = 0; };
  B1 = { isa = XCBuildConfiguration; name = Release; buildSettings = { SDKROOT = iphoneos; SUPPORTED_PLATFORMS = "iphoneos iphonesimulator"; IPHONEOS_DEPLOYMENT_TARGET = 17.4; TARGETED_DEVICE_FAMILY = "1,2"; PRODUCT_NAME = ${o.name}; PRODUCT_BUNDLE_IDENTIFIER = bones.${o.name.toLowerCase()}; ${o.settings} CODE_SIGN_STYLE = Automatic; CLANG_ENABLE_OBJC_ARC = YES; CLANG_ENABLE_MODULES = YES; }; };
  B2 = { isa = XCConfigurationList; buildConfigurations = (B1); defaultConfigurationName = Release; }; B3 = { isa = XCBuildConfiguration; name = Release; buildSettings = {}; }; B4 = { isa = XCConfigurationList; buildConfigurations = (B3); defaultConfigurationName = Release; };
  C1 = { isa = PBXNativeTarget; name = ${o.name}; productName = ${o.name}; productReference = A3; productType = "${o.type}"; buildConfigurationList = B2; buildPhases = (A5); buildRules = (); dependencies = (); };
  C2 = { isa = PBXProject; attributes = { LastUpgradeCheck = 2600; }; buildConfigurationList = B4; compatibilityVersion = "Xcode 14.0"; developmentRegion = en; knownRegions = (en, Base); mainGroup = A4; projectDirPath = ""; projectRoot = ""; targets = (C1); };
}; rootObject = C2; }
`
// XCTest would film the whole screen from before the game is in front, home screen and all: it is told to keep nothing of its own.
const scheme = o => { const ref = `<BuildableReference BuildableIdentifier="primary" BlueprintIdentifier="C1" BuildableName="${o.product}" BlueprintName="${o.name}" ReferencedContainer="container:own.xcodeproj"/>`
  return `<?xml version="1.0" encoding="UTF-8"?>\n<Scheme LastUpgradeVersion="2600" version="1.7"><BuildAction><BuildActionEntries><BuildActionEntry buildForTesting="YES" buildForRunning="YES" buildForProfiling="NO" buildForArchiving="NO" buildForAnalyzing="NO">${ref}</BuildActionEntry></BuildActionEntries></BuildAction>${o === OWN.touch ? `<TestAction buildConfiguration="Release" preferredScreenCaptureFormat="screenshots" systemAttachmentLifetime="keepNever"><Testables><TestableReference skipped="NO">${ref}</TestableReference></Testables></TestAction>` : `<LaunchAction buildConfiguration="Release"/>`}</Scheme>\n` }
async function own(ctx, x, d, what, sign) {
  const o = OWN[what], kind = d.real ? 'iphoneos' : 'iphonesimulator', dir = join(ROOT, 'build/phone/ios', what, kind), made = join(dir, 'made'), stamp = join(dir, 'stamp'), key = createHash('sha256').update(readFileSync(join(ROOT, 'tools/ios', o.file))).update(what === 'page' ? readFileSync(join(ROOT, 'tools/ios/page.plist')) : '').update(project(o) + scheme(o) + x.version + (d.real ? d.udid : '') + sign.join()).digest('hex')
  const of = async () => (await exec('/usr/bin/find', [join(made, 'Build/Products'), '-name', o.made])).out.trim().split('\n')[0]
  return lock(`phone-ios-${what}-${kind}`, async () => {
    if (existsSync(stamp) && readFileSync(stamp, 'utf8') === key) { const f = await of(); if (f) return { file: f, key } }
    ctx.progress?.(o.say); rmSync(dir, { recursive: true, force: true }); const proj = join(dir, 'own.xcodeproj'), schemes = join(proj, 'xcshareddata/xcschemes'); mkdirSync(schemes, { recursive: true }); writeFileSync(join(proj, 'project.pbxproj'), project(o)); writeFileSync(join(schemes, `${o.name}.xcscheme`), scheme(o))
    const r = await exec('/usr/bin/xcodebuild', ['-project', proj, '-scheme', o.name, '-destination', d.real ? `id=${d.udid}` : 'generic/platform=iOS Simulator', '-derivedDataPath', made, '-quiet', o.does, ...sign], { env: x.env, signal: ctx.signal, limit: 4 << 20 }); if (r.code) throw Object.assign(new Refusal(`tools/ios/${o.file} does not build`), { said: r.all })
    writeFileSync(stamp, key); const f = await of(); if (!f) throw new Refusal('Xcode made nothing', `look into ${rel(dir)}`); return { file: f, key }
  }, { signal: ctx.signal })
}
/// Shows a page on the phone, in an app of ours or in Safari, and carries its connections: tools/ios/page.m. The app goes on the phone once for each state of it.
export async function show(ctx, x, d, { url, port, secret, turn, safari }, sign) {
  await open(ctx, x, d); const { file, key } = await own(ctx, x, d, 'page', sign), there = await at(ctx, x, d, PAGES), mark = join(file, '../on-the-phone'), now = `${key} ${there}`
  if (!there || !existsSync(mark) || readFileSync(mark, 'utf8') !== now) { writeFileSync(mark, `${key} ${await install(ctx, x, d, file, PAGES)}`) }
  const set = { BONES_PAGE: safari ? '' : url, BONES_PAGE_PORT: port, BONES_PAGE_SECRET: secret, BONES_PAGE_TURN: turn }, env = { ...x.env, ...Object.fromEntries(Object.entries(set).map(([k, v]) => ['DEVICECTL_CHILD_' + k, String(v)])) }
  await devicectl({ env }, ['device', 'process', 'launch', '--terminate-existing', '--device', d.udid, PAGES], { ctx }); if (safari) await devicectl(x, ['device', 'process', 'launch', '--device', d.udid, '--payload-url', url, SAFARI], { ctx })
}
export const PAGES = 'bones.page', SAFARI = 'com.apple.mobilesafari'
/// Where an app lies on the phone, another place after every install; undefined when it is not there.
export const at = async (ctx, x, d, id) => place((await devicectl(x, ['device', 'info', 'apps', '--device', d.udid, '--bundle-id', id], { ctx, may: true }))?.apps?.find(p => p.bundleIdentifier === id)?.url)
const place = url => /\/([0-9A-F-]{36})\/[^/]+\.app/i.exec(url ?? '')?.[1] ?? url
/// Plays `todo` (see `touches`) on the glass of `d` with `id` in front, then takes one picture into `file`. Every call starts the test anew, which takes some seconds.
export async function touch(ctx, x, d, id, todo, file, sign = []) {
  if (d.real) await open(ctx, x, d); const { file: test } = await own(ctx, x, d, 'touch', sign), dir = mkdtempSync(join(tmpdir(), 'bones-')), box = join(dir, 'r.xcresult'), out = join(dir, 'out'), ms = todo.reduce((n, s) => n + (s.wait ?? s.away ?? (s.fingers ? Math.max(...s.fingers.map(p => p.at(-1)[0])) : 2000)), 0)
  try {
    const r = await ran('/usr/bin/xcodebuild', ['test-without-building', '-xctestrun', test, '-destination', `id=${d.udid}`, '-resultBundlePath', box, '-derivedDataPath', join(dir, 'xcode'), '-collect-test-diagnostics', 'never'], { env: { ...x.env, TEST_RUNNER_BONES_APP: id, TEST_RUNNER_BONES_STEPS: JSON.stringify([...todo, { shot: 'end' }]) }, signal: ctx.signal, timeout: ms + 90000, limit: 4 << 20 })
    if (r.code) throw new Refusal(`the screen of ${d.name} could not be touched or filmed\n${r.all.split('\n').filter(l => /error:|Error Domain|Reason|failed:/.test(l)).slice(0, 5).join('\n') || r.all.trim().split('\n').slice(-6).join('\n')}`, onPhone(r.all) ?? 'unlock the phone and run it again')
    await exec('/usr/bin/xcrun', ['xcresulttool', 'export', 'attachments', '--path', box, '--output-path', out], { env: x.env, signal: ctx.signal }); const all = existsSync(join(out, 'manifest.json')) ? JSON.parse(readFileSync(join(out, 'manifest.json'), 'utf8')).flatMap(t => t.attachments) : [], a = all.find(t => t.suggestedHumanReadableName.startsWith('end'))
    if (!a) throw new Refusal('the test gave no picture'); writeFileSync(file, readFileSync(join(out, a.exportedFileName)))
  } finally { rmSync(dir, { recursive: true, force: true }) }
}
