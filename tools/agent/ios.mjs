// `bones phone … --system ios`: a game as an app for iPhone and iPad. docs/PHONES.md tells the whole way. Blood makes the game a static library, and an Xcode project that is written
// anew each time joins it with tools/ios/main.c, the C of engine/plat and engine/rhi, SDL and wgpu: nobody edits it, but Xcode opens it for whoever wants to sign or to look inside.
import { copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { join, dirname, basename } from 'node:path'
import { ROOT, Refusal, exec, rel, hasAgent, lock, sleep } from './core.mjs'
import * as blood from './build.mjs'
import { load, save, suspicious } from './png.mjs'
import { start, reason, Runs, Link, readLog, teller } from './link.mjs'
import * as iphone from './iphone.mjs'
import { usb } from './cable.mjs'
import { cOf, cPackages, digest, digests, gather, hide, lacks as lacking, noted, packed, rgb, shotFile, square, step } from './phone.mjs'
import { unread } from './tells.mjs'
import { PORT } from './phone-web.mjs'

/// Blood's threads wait with a call that iOS has since 17.4: every iPhone from the XS on runs it. Uploads need the SDK of iOS 26 or newer since 28 April 2026.
export const MIN = '17.4', SDK = 26
const HOW = 'docs/PHONES.md says how to install and set it'
const SHOWN = '~/.config/bones/apple-team', SETTING = join(homedir(), '.config/bones/apple-team')
const KINDS = { sim: { sdk: 'iphonesimulator', target: 'ios-sim-arm64', env: 'BLOOD_IOS_SIMULATOR_SDK', to: 'generic/platform=iOS Simulator' }, phone: { sdk: 'iphoneos', target: 'ios-arm64', env: 'BLOOD_IOS_SDK', to: 'generic/platform=iOS' } }

// ---- what must be installed
/// The folder of Xcode's tools: what DEVELOPER_DIR or xcode-select names, else an Xcode in /Applications. The Command Line Tools alone know nothing of iOS.
let known; const xcode = () => known ??= find().catch(e => { known = null; throw e })
async function find() {
  if (process.platform !== 'darwin') throw new Refusal('apps for iPhone are made on a Mac only', 'take --system android here')
  const chosen = process.env.DEVELOPER_DIR || (await exec('/usr/bin/xcode-select', ['-p'])).out.trim(), apps = existsSync('/Applications') ? readdirSync('/Applications').filter(f => /^Xcode.*\.app$/.test(f)).sort().map(f => join('/Applications', f, 'Contents/Developer')) : []
  for (const dir of [chosen, ...apps]) if (existsSync(join(dir, 'Platforms/iPhoneOS.platform'))) {
    // It takes a second or two to say its version, which stays until there is another Xcode.
    const env = { DEVELOPER_DIR: dir }, f = join(ROOT, 'build/phone/ios/xcode.json'), mark = join(dir, '../version.plist'), key = existsSync(mark) && `${dir} ${statSync(mark).mtimeMs}`; if (key && existsSync(f)) { const was = JSON.parse(readFileSync(f, 'utf8')); if (was.key === key) return { env, version: was.version, sdk: was.sdk } }
    const r = await exec('/usr/bin/xcodebuild', ['-version'], { env }), v = /Xcode ([\d.]+)/.exec(r.out)?.[1]
    if (!v) throw new Refusal('Xcode is there, but does not work yet', /license/i.test(r.all) ? 'read and accept its licence once: sudo xcodebuild -license' : `it says: ${r.all.trim().slice(0, 300)}`)
    const sdk = (await exec('/usr/bin/xcrun', ['--sdk', 'iphoneos', '--show-sdk-version'], { env })).out.trim(); if (key && sdk) { mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, JSON.stringify({ key, version: v, sdk })) } return { env, version: v, sdk }
  }
  throw new Refusal('Xcode is not installed. The Command Line Tools alone have no iOS', HOW)
}
const LIBS = kind => [['plat/third_party/sdl3', 'libSDL3.a'], ['rhi/third_party/wgpu', 'libwgpu_native.a']].map(([d, f]) => { const at = join(ROOT, 'engine', d, KINDS[kind].target, 'lib'); return [at, join(at, f)] }), natives = kind => LIBS(kind).every(([, f]) => existsSync(f))
/// The ten signs of the team that signs: BONES_APPLE_TEAM, or the first line of ~/.config/bones/apple-team. Never in the repository.
export function team() { const t = (process.env.BONES_APPLE_TEAM ?? (existsSync(SETTING) ? readFileSync(SETTING, 'utf8') : '')).trim(); if (t && !/^[A-Z0-9]{10}$/.test(t)) throw new Refusal(`"${t}" is not a team id`, `ten capital letters and digits, as developer.apple.com/account shows them under Membership; it stands in ${SHOWN}`); hide('your team', t); return t || null }
async function tool(ctx, x, cmd, args, o = {}) { const r = await exec(cmd, args, { signal: ctx.signal, limit: 4 << 20, ...o, env: { ...x.env, ...o.env } }); if (r.code && !o.may) throw new Refusal(`${o.what ?? basename(cmd)} failed\n${faults(r.all)}`, o.next?.(r.all) ?? o.todo); return r }
const simctl = (ctx, x, args, o) => tool(ctx, x, '/usr/bin/xcrun', ['simctl', ...args], { what: `the simulator (${args[0]})`, ...o })
/// The next step of docs/PHONES.md, from the words with which Xcode refuses to sign. Bones looks into no keychain and no account. `ipa`: the archive stands, and only the file for the store is missing.
export function nextStep(t, ipa = false) {
  const step = (n, w) => `docs/PHONES.md, "On your own iPhone, and signing", step ${n}: ${w}`
  if (/No Accounts?\b|No account for team|Unable to log in|session has expired|add (a new|your) account/i.test(t)) return step(1, 'sign in to your account in Xcode (Settings, Accounts)')
  if (/requires a development team|No Team Found|is not a member of|does not have access to/i.test(t)) return step(3, `the ten signs of your own team in ${SHOWN}`)
  if (/no devices from which|not registered|isn't registered|doesn't include the (currently )?selected device/i.test(t)) return `your account does not know this phone yet. Let Xcode enter it, once: the same command with --register. That sends its number to Apple and takes one of the places for phones that your membership has in a year`
  if (/No signing certificate|No certificate for team|signing certificate .* not found|revoked/i.test(t)) return step(2, `make the certificate "Apple ${ipa || /distribution/i.test(t) ? 'Distribution' : 'Development'}" (Manage Certificates)`)
  if (ipa) return 'docs/PHONES.md, "For the App Store": the first time let Xcode make the profile for the store (Window, Organizer, your archive, Distribute App, App Store Connect, Export)'
  if (/No profiles? for|provisioning profile|register(ed)? .*(bundle|app) id|devices? .*(registered|provision)/i.test(t)) return step(4, 'open the project once and look at "Signing & Capabilities". No fault there: Xcode has registered the id of the game. A red line names the step before: no account is step 1, no certificate step 2, a team that is not yours step 3')
  return `docs/PHONES.md, "On your own iPhone, and signing": go through its steps once`
}
/// What Xcode complains of, without the thousand lines round it.
export const faults = t => { const l = [...new Set(t.split('\n').filter(x => /\berror: |^\s*ld: |Undefined symbols|referenced from|^The following build commands failed/.test(x)).map(x => x.trim().replaceAll(ROOT + '/', '')))]; return (l.length ? l : t.trim().split('\n').slice(-12)).slice(0, 14).join('\n') }

// ---- the parts of an app
const home = (g, ...p) => { const f = join(ROOT, 'build/phone/ios', g, ...p); mkdirSync(dirname(f), { recursive: true }); return f }
const text = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
/// A property list from plain values: text, whole numbers, yes and no, lists and tables.
export function plist(v) {
  const one = (x, at) => typeof x === 'boolean' ? `<${x}/>` : typeof x === 'number' ? `<integer>${x}</integer>` : Array.isArray(x) ? `<array>${x.map(y => `\n${at}\t${one(y, at + '\t')}`).join('')}\n${at}</array>` : typeof x === 'object' ? `<dict>${Object.entries(x).filter(([, y]) => y !== undefined).map(([k, y]) => `\n${at}\t<key>${text(k)}</key>\n${at}\t${one(y, at + '\t')}`).join('')}\n${at}</dict>` : `<string>${text(String(x))}</string>`
  return `<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">\n<plist version="1.0">\n${one(v, '')}\n</plist>\n`
}
const UPRIGHT = ['UIInterfaceOrientationPortrait', 'UIInterfaceOrientationPortraitUpsideDown'], WIDE = ['UIInterfaceOrientationLandscapeLeft', 'UIInterfaceOrientationLandscapeRight']
/// What the app says of itself to the system. The scene stands there because apps made with the SDK after iOS 26 do not start without one; SDL brings its class.
export function info(a) {
  const turns = { landscape: WIDE, portrait: [UPRIGHT[0]], any: [UPRIGHT[0], ...WIDE] }[a.orientation], all = a.orientation === 'any'
  return {
    CFBundleDevelopmentRegion: 'en', CFBundleInfoDictionaryVersion: '6.0', CFBundlePackageType: 'APPL', CFBundleExecutable: '$(EXECUTABLE_NAME)', CFBundleIdentifier: '$(PRODUCT_BUNDLE_IDENTIFIER)', CFBundleName: a.name.slice(0, 15), CFBundleDisplayName: a.name,
    CFBundleShortVersionString: a.version, CFBundleVersion: String(a.build), LSRequiresIPhoneOS: true, LSApplicationCategoryType: 'public.app-category.games', UIRequiredDeviceCapabilities: ['arm64', 'metal'],
    UILaunchScreen: { UIColorName: 'Start', UIImageName: 'StartPicture', UIImageRespectsSafeAreaInsets: false }, UIStatusBarHidden: true, UIViewControllerBasedStatusBarAppearance: true,
    UISupportedInterfaceOrientations: turns, 'UISupportedInterfaceOrientations~ipad': all ? [...UPRIGHT, ...WIDE] : a.orientation === 'portrait' ? UPRIGHT : WIDE, ...(all ? {} : { UIRequiresFullScreen: true }), // an iPad would otherwise ask for all four
    UIApplicationSceneManifest: { UIApplicationSupportsMultipleScenes: false, UISceneConfigurations: { UIWindowSceneSessionRoleApplication: [{ UISceneConfigurationName: 'Game', UISceneDelegateClassName: 'SDLUIKitSceneDelegate' }] } },
    CADisableMinimumFrameDurationOnPhone: true, UIApplicationSupportsIndirectInputEvents: true, GCSupportsControllerUserInteraction: true, GCSupportedGameControllers: [{ ProfileName: 'ExtendedGamepad' }],
    ...(a.online ? { NSLocalNetworkUsageDescription: `${a.name} finds games of friends in the same network.` } : {}), ...(!a.online || a.encryption === 'none' ? { ITSAppUsesNonExemptEncryption: false } : a.encryption === 'standard' ? { ITSAppUsesNonExemptEncryption: true } : {})
  }
}
/// Apple wants a reason for calls that could also tell phones apart. Bones, SDL and wgpu look at files of the game itself (C617.1) and count time while it runs (35F9.1). Bones sends nothing unless you give an address and the player says yes.
export const PRIVACY = { NSPrivacyTracking: false, NSPrivacyTrackingDomains: [], NSPrivacyCollectedDataTypes: [], NSPrivacyAccessedAPITypes: [{ NSPrivacyAccessedAPIType: 'NSPrivacyAccessedAPICategoryFileTimestamp', NSPrivacyAccessedAPITypeReasons: ['C617.1'] }, { NSPrivacyAccessedAPIType: 'NSPrivacyAccessedAPICategorySystemBootTime', NSPrivacyAccessedAPITypeReasons: ['35F9.1'] }] }
/// The list for one game. With an address in its TELLS it names what may be sent: how it broke off, how fast it runs and how it is played, none of it tied to a player, to find out how the game does. Apple lets off only who keeps
/// every condition of its programs for improving a product, which is for the maker to judge, so all is declared.
export const privacy = a => ({ ...PRIVACY, NSPrivacyCollectedDataTypes: a.tells || a.unread?.length ? TOLD.map(([type]) => ({ NSPrivacyCollectedDataType: `NSPrivacyCollectedDataType${type}`, NSPrivacyCollectedDataTypeLinked: false, NSPrivacyCollectedDataTypeTracking: false, NSPrivacyCollectedDataTypePurposes: ['NSPrivacyCollectedDataTypePurposeAnalytics'] })) : [] })
const TOLD = [['CrashData', 'Crash Data'], ['PerformanceData', 'Performance Data'], ['ProductInteraction', 'Product Interaction']]
/// What to answer in App Store Connect under App Privacy.
export const answers = a => a.tells ? `under App Privacy: ${TOLD.map(t => t[1]).join(', ')}, each for Analytics, not linked to the player, not for tracking; and more, if your own events tell more or you keep addresses`
  : a.unread?.length ? `under App Privacy: ${unread(a)}. If there is an address in it, name ${TOLD.map(t => t[1]).join(', ')}, each for Analytics, not linked to the player, not for tracking. The list inside the app names them already` : '"Data Not Collected" if your game sends nothing'
/// Which of those calls a program makes that PRIVACY does not name, and which guarded parts of a phone it names without telling the player what for: both are found by a machine at Apple's.
const REASONS = [['NSPrivacyAccessedAPICategoryFileTimestamp', /^_(f?stat|lstat|fstatat|getattrlist|fgetattrlist|getattrlistat|getattrlistbulk)$/], ['NSPrivacyAccessedAPICategorySystemBootTime', /^_(mach_absolute_time)$/], ['NSPrivacyAccessedAPICategoryDiskSpace', /^_(f?statfs|f?statvfs)$/], ['NSPrivacyAccessedAPICategoryUserDefaults', /^_OBJC_CLASS_\$_NSUserDefaults$/], ['NSPrivacyAccessedAPICategoryActiveKeyboards', /^_OBJC_CLASS_\$_UITextInputMode$/]]
const GUARDED = [['NSBluetoothAlwaysUsageDescription', /^_OBJC_CLASS_\$_CB(Central|Peripheral)Manager$/], ['NSCameraUsageDescription', /^_OBJC_CLASS_\$_AVCaptureDevice$/], ['NSMotionUsageDescription', /^_OBJC_CLASS_\$_CM\w+$/], ['NSLocationWhenInUseUsageDescription', /^_OBJC_CLASS_\$_CLLocationManager$/], ['NSUserTrackingUsageDescription', /^_OBJC_CLASS_\$_ATTrackingManager$/], ['NSPhotoLibraryUsageDescription', /^_OBJC_CLASS_\$_PHPhotoLibrary$/]]
export function unsaid(symbols, told = {}, privacy = PRIVACY) {
  const named = new Set(privacy.NSPrivacyAccessedAPITypes.map(t => t.NSPrivacyAccessedAPIType)), hit = re => symbols.filter(s => re.test(s))
  return [...REASONS.filter(([k, re]) => !named.has(k) && hit(re).length).map(([k, re]) => `it calls ${hit(re).join(', ').replaceAll('_OBJC_CLASS_$_', '')}, and the privacy manifest gives no reason for ${k}`), ...GUARDED.filter(([k, re]) => !told[k] && hit(re).length).map(([k, re]) => `it names ${hit(re).join(', ').replaceAll('_OBJC_CLASS_$_', '')}, and a store wants ${k} for that`)]
}

const FRAMES = ['UIKit', 'Foundation', 'CoreFoundation', 'CoreGraphics', 'CoreText', 'QuartzCore', 'Metal', 'AVFoundation', 'AudioToolbox', 'CoreAudio', 'CoreMedia', 'CoreVideo', 'GameController', 'CoreHaptics', 'ImageIO', 'UniformTypeIdentifiers', 'OpenGLES']
const SOURCES = ['tools/ios/main.c', ...['platform.c', 'pads.c', 'link.c', 'net.c', 'ask.c', 'ask.m', 'ios.m'].map(f => `engine/plat/native/${f}`), 'engine/rhi/native/gpu.c', 'engine/rhi/native/film.c', 'engine/rhi/native/film_apple.m']
const LINK = ['-ObjC', '-lgame', '-lSDL3', '-lwgpu_native', '-lobjc', '-liconv', ...FRAMES.flatMap(f => ['-framework', f])]
/// The project of Xcode, whole: one target, whose library lies in lib-iphoneos and lib-iphonesimulator beside it.
export function project(a, signer) {
  let n = 0; const objects = {}, add = o => { const id = (++n).toString(16).toUpperCase().padStart(24, '0'); objects[id] = o; return id }, say = v => Array.isArray(v) ? `(${v.map(say).join(', ')})` : typeof v === 'object' ? `{${Object.entries(v).map(([k, x]) => `${say(k)} = ${say(x)};`).join(' ')}}` : /^[A-Za-z0-9_./]+$/.test(v) ? String(v) : `"${String(v).replace(/[\\"]/g, '\\$&').replaceAll('\n', '\\n')}"`
  const file = (path, type) => add({ isa: 'PBXFileReference', lastKnownFileType: type, name: basename(path), path, sourceTree: path[0] === '/' ? '<absolute>' : '<group>' }), built = f => add({ isa: 'PBXBuildFile', fileRef: f })
  const type = f => f.endsWith('.m') ? 'sourcecode.c.objc' : 'sourcecode.c.c', more = cOf(cPackages(a.game), 'macos').files.map(([f, flags]) => [file(f, type(f)), flags]), sources = [...SOURCES.map(f => file(join(ROOT, f), type(f))), ...more.map(([f]) => f)], art = file('Assets.xcassets', 'folder.assetcatalog'), privacy = file('PrivacyInfo.xcprivacy', 'text.xml'), product = add({ isa: 'PBXFileReference', explicitFileType: 'wrapper.application', includeInIndex: 0, path: `${a.game}.app`, sourceTree: 'BUILT_PRODUCTS_DIR' })
  const products = add({ isa: 'PBXGroup', children: [product], name: 'Products', sourceTree: '<group>' }), main = add({ isa: 'PBXGroup', children: [...sources, art, privacy, file('Info.plist', 'text.plist.xml'), products], sourceTree: '<group>' })
  const phase = (isa, files, more = {}) => add({ isa, buildActionMask: 2147483647, files, runOnlyForDeploymentPostprocessing: 0, ...more })
  const phases = [phase('PBXSourcesBuildPhase', sources.map(f => { const flags = more.find(m => m[0] === f)?.[1]; return flags ? add({ isa: 'PBXBuildFile', fileRef: f, settings: { COMPILER_FLAGS: flags.map(x => `'${x}'`).join(' ') } }) : built(f) })), phase('PBXFrameworksBuildPhase', []), phase('PBXResourcesBuildPhase', [built(art), built(privacy)]),
    // The game asks for its files at the top of the app, where a folder of Xcode's would not lay them.
    phase('PBXShellScriptBuildPhase', [], { name: 'Files of the game', alwaysOutOfDate: 1, inputPaths: [], outputPaths: [], shellPath: '/bin/sh', shellScript: 'set -e\nditto "$SRCROOT/assets" "$TARGET_BUILD_DIR/$UNLOCALIZED_RESOURCES_FOLDER_PATH"\n' })]
  const both = f => ['ios-arm64', 'ios-sim-arm64'].map((t, i) => [`[sdk=${['iphoneos', 'iphonesimulator'][i]}*]`, join(ROOT, f, t)])
  const settings = {
    SDKROOT: 'iphoneos', SUPPORTED_PLATFORMS: 'iphoneos iphonesimulator', ARCHS: 'arm64', IPHONEOS_DEPLOYMENT_TARGET: MIN, TARGETED_DEVICE_FAMILY: '1,2', SUPPORTS_MACCATALYST: 'NO', PRODUCT_NAME: a.game, PRODUCT_BUNDLE_IDENTIFIER: a.id, INFOPLIST_FILE: 'Info.plist', GENERATE_INFOPLIST_FILE: 'NO', MARKETING_VERSION: a.version, CURRENT_PROJECT_VERSION: a.build, ASSETCATALOG_COMPILER_APPICON_NAME: 'AppIcon',
    ALWAYS_SEARCH_USER_PATHS: 'NO', CODE_SIGN_STYLE: 'Automatic', DEVELOPMENT_TEAM: signer ?? '', GCC_C_LANGUAGE_STANDARD: 'gnu17', GCC_OPTIMIZATION_LEVEL: '2', CLANG_ENABLE_MODULES: 'NO', CLANG_ENABLE_OBJC_ARC: 'YES', DEAD_CODE_STRIPPING: 'YES', DEBUG_INFORMATION_FORMAT: 'dwarf-with-dsym', ENABLE_BITCODE: 'NO', ENABLE_USER_SCRIPT_SANDBOXING: 'NO', ONLY_ACTIVE_ARCH: 'NO', COPY_PHASE_STRIP: 'NO', STRIP_INSTALLED_PRODUCT: 'YES', STRIP_STYLE: 'non-global', OTHER_CFLAGS: ['-Wno-unused-parameter'],
    OTHER_LDFLAGS: LINK
  }
  both('engine/plat/third_party/sdl3').forEach(([k, d], i) => { const w = both('engine/rhi/third_party/wgpu')[i][1]; settings[`HEADER_SEARCH_PATHS${k}`] = [join(ROOT, 'engine/plat/native'), join(ROOT, 'engine/rhi/native'), join(d, 'include'), join(w, 'include')].map(p => `"${p}"`); settings[`LIBRARY_SEARCH_PATHS${k}`] = [`"$(SRCROOT)/lib-${['iphoneos', 'iphonesimulator'][i]}"`, `"${join(d, 'lib')}"`, `"${join(w, 'lib')}"`] })
  const list = s => add({ isa: 'XCConfigurationList', buildConfigurations: [add({ isa: 'XCBuildConfiguration', name: 'Release', buildSettings: s })], defaultConfigurationIsVisible: 0, defaultConfigurationName: 'Release' })
  const target = add({ isa: 'PBXNativeTarget', name: a.game, productName: a.game, productReference: product, productType: 'com.apple.product-type.application', buildConfigurationList: list(settings), buildPhases: phases, buildRules: [], dependencies: [] })
  const root = add({ isa: 'PBXProject', attributes: { BuildIndependentTargetsInParallel: 1, LastUpgradeCheck: 2600 }, buildConfigurationList: list({}), compatibilityVersion: 'Xcode 14.0', developmentRegion: 'en', hasScannedForEncodings: 0, knownRegions: ['en', 'Base'], mainGroup: main, productRefGroup: products, projectDirPath: '', projectRoot: '', targets: [target] })
  const ref = `<BuildableReference BuildableIdentifier="primary" BlueprintIdentifier="${target}" BuildableName="${a.game}.app" BlueprintName="${a.game}" ReferencedContainer="container:${a.game}.xcodeproj"/>`, run = `buildConfiguration="Release"`
  return { pbx: `// !$*UTF8*$!\n{\n  archiveVersion = 1;\n  classes = {};\n  objectVersion = 56;\n  objects = {\n${Object.entries(objects).map(([k, o]) => `    ${k} = ${say(o)};`).join('\n')}\n  };\n  rootObject = ${root};\n}\n`,
    scheme: `<?xml version="1.0" encoding="UTF-8"?>\n<Scheme LastUpgradeVersion="2600" version="1.7"><BuildAction parallelizeBuildables="YES" buildImplicitDependencies="YES"><BuildActionEntries><BuildActionEntry buildForTesting="YES" buildForRunning="YES" buildForProfiling="YES" buildForArchiving="YES" buildForAnalyzing="YES">${ref}</BuildActionEntry></BuildActionEntries></BuildAction><LaunchAction ${run}><BuildableProductRunnable runnableDebuggingMode="0">${ref}</BuildableProductRunnable></LaunchAction><ProfileAction ${run}><BuildableProductRunnable runnableDebuggingMode="0">${ref}</BuildableProductRunnable></ProfileAction><AnalyzeAction ${run}/><ArchiveAction ${run} revealArchiveInOrganizer="YES"/></Scheme>\n` }
}
/// A simulator films its screen as the phone is held upright. A game that lies on its side is turned, so that its top is up. An iPad held upright shows such a game small in the middle, and upright already.
export function upright({ w, h, px }) { const o = Buffer.alloc(px.length); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) px.copy(o, ((w - 1 - x) * h + y) * 4, (y * w + x) * 4, (y * w + x) * 4 + 4); return { w: h, h: w, px: o } }
/// The icon with the round corners that the system gives it, on the colour of the start: without a picture of its own a game begins with it.
export function rounded(im, n, on) {
  const s = square(im, n, on), r = n * 0.225; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const dx = Math.max(r - x - 0.5, x + 0.5 - (n - r), 0), dy = Math.max(r - y - 0.5, y + 0.5 - (n - r), 0), k = Math.min(1, Math.max(0, r - Math.hypot(dx, dy) + 0.5)), o = (y * n + x) * 4; if (k < 1) for (let j = 0; j < 3; j++) s.px[o + j] = Math.round(s.px[o + j] * k + on[j] * (1 - k)) }
  return s
}
/// Icon, colour and picture of the start, as a catalogue of Xcode.
function art(a, dir, icon) {
  const put = (d, files) => { const at = join(dir, d); mkdirSync(at, { recursive: true }); writeFileSync(join(at, 'Contents.json'), JSON.stringify({ ...files, info: { author: 'xcode', version: 1 } }, null, 2)); return at }, c = rgb(a.start)
  put('.', {}); save(join(put('AppIcon.appiconset', { images: [{ filename: 'icon.png', idiom: 'universal', platform: 'ios', size: '1024x1024' }] }), 'icon.png'), square(icon, 1024, c))
  put('Start.colorset', { colors: [{ idiom: 'universal', color: { 'color-space': 'srgb', components: { red: String(c[0] / 255), green: String(c[1] / 255), blue: String(c[2] / 255), alpha: '1.000' } } }] })
  // 160 points across, drawn for the finest screens. The view over the game (engine/plat/native/ios.m) shows the same one.
  if (a.start_picture) writeFileSync(join(put('StartPicture.imageset', { images: [{ filename: 'start.png', idiom: 'universal' }] }), 'start.png'), readFileSync(a.start_picture))
  else { const at = put('StartPicture.imageset', { images: [2, 3].map(k => ({ filename: `start@${k}x.png`, idiom: 'universal', scale: `${k}x` })) }); for (const k of [2, 3]) save(join(at, `start@${k}x.png`), rounded(icon, 160 * k, c)) }
}
/// The entry points for browsers give a game one thread. Where its own `main` gives it all of them, so does this small package beside it, which is there only while the library is built.
export function threaded(g, sources) {
  const s = sources.join('\n'), a = /@export\("bones_start"\) pub fn \w+\(\) -> u64 \{\s*provide \{([^}]*)\} \{ std\.hot\.box_new\(init\(\)\) \} \}/.exec(s), b = /@export\("bones_frame"\) pub fn \w+\(h: u64\) \{\s*provide \{([^}]*)\} \{\s*let g: (\w+) = std\.hot\.box_take\(h\)\s*frame\(mut g\)\s*std\.hot\.box_put\(h, move g\)\s*\}\s*\}/.exec(s)
  if (!a || !b || !/par\.Web/.test(a[1] + b[1])) return null; const all = t => [...new Set([...t.split(',').map(x => x.trim()).filter(x => x && x !== 'par.Web'), 'std.tasks.PoolTasks'])].join(', '), n = `${g}_phone`
  return { name: n, source: `namespace ${n}\n@export("bones_start") pub fn start() -> u64 { provide { ${all(a[1])} } { std.hot.box_new(${g}.init()) } }\n@export("bones_frame") pub fn step(h: u64) {\n    provide { ${all(b[1])} } {\n        let g: ${g}.${b[2]} = std.hot.box_take(h)\n        ${g}.frame(mut g)\n        std.hot.box_put(h, move g)\n    }\n}\n`,
    manifest: `Package {\n    name: "${n}"\n    caps: [.Scheduler]\n    deps: [Dep { name: "${g}", allow_ffi: true, caps: [.Scheduler] }, Dep { name: "plat", allow_ffi: true }, Dep { name: "rhi", allow_ffi: true }]\n    ffi: Ffi { symbols: ["bones_start", "bones_frame"] }\n}\n` }
}
async function library(ctx, x, g, kind, full) {
  const k = KINDS[kind], out = home(g, `lib-${k.sdk}`, 'libgame.a'), sdk = (await tool(ctx, x, '/usr/bin/xcrun', ['--sdk', k.sdk, '--show-sdk-path'])).out.trim(), env = { ...x.env, [k.env]: sdk, BONES_STORE: 'ios', ZERO_AR_DATE: '1' } // the same program gives the same bytes
  const dir = join(ROOT, 'games', g), own = threaded(g, readdirSync(dir).filter(f => f.endsWith('.blood') && f !== 'package.blood').map(f => readFileSync(join(dir, f), 'utf8'))), at = own && join(ROOT, 'games', own.name), mine = own && !existsSync(at)
  if (own && !mine && !readFileSync(join(at, 'package.blood'), 'utf8').startsWith('Package {\n    name: "' + own.name)) throw new Refusal(`games/${own.name} is in the way`, 'the build of an app needs that name for a moment: rename yours')
  try {
    if (own) { mkdirSync(at, { recursive: true }); writeFileSync(join(at, 'package.blood'), own.manifest); writeFileSync(join(at, `${own.name}.blood`), own.source) }
    const r = await blood.turn(() => exec(join(ROOT, 'tools/blood'), ['build', own ? own.name : `${g}.main`, '--target', k.target, '--emit', 'staticlib', ...(full ? [] : blood.QUICK), '-o', out], { env, signal: ctx.signal }), ctx.signal)
    if (r.code) throw new Refusal(`${g} does not build for ${k.target}\n${blood.refusals(r.all).slice(0, 8).join('\n')}`)
  } finally { if (own) rmSync(at, { recursive: true, force: true }) }
}
/// Writes a file only when it says something else now: Xcode does again all that hangs on a file that was touched.
const write = (f, t) => { if (!existsSync(f) || readFileSync(f, 'utf8') !== t) writeFileSync(f, t) }
/// Everything of an app but what Xcode makes of it: { dir, proj, now }, `now` being what `lacking` compares.
async function lay(ctx, x, a, kind, full) {
  const dir = home(a.game, 'Info.plist').slice(0, -11), p = project(a, team())
  await step(ctx, 'build', () => library(ctx, x, a.game, kind, full)); const pack = await packed(ctx, a.game, full), to = join(dir, 'assets'); rmSync(to, { recursive: true, force: true }); cpSync(pack.dir, to, { recursive: true, preserveTimestamps: true })
  // Without an icon of its own a game shows a picture of itself, as in tools/pack.sh, and a plain colour when none can be taken, or for a quick try, which does not wait for the build that this takes: a store takes neither, and says so before.
  const own = join(dir, 'icon-of-the-game.png'); let im = a.icon && load(a.icon)
  if (!im && !existsSync(own) && full) { ctx.progress?.(`taking a picture of ${a.game} for its icon`); const exe = await blood.build(ctx, a.game, false); await exec(exe, [], { signal: ctx.signal, timeout: 600000, env: { BONES_HEADLESS: '1', BONES_FRAMES: '60', BONES_SIZE: '1024x1024', BONES_SHOT: own, BONES_ASSETS: join(ROOT, 'games', a.game, 'assets') } }).catch(e => { if (!e.refusal || ctx.signal?.aborted) throw e }) }
  im ??= existsSync(own) ? load(own) : { w: 1, h: 1, px: Buffer.from([...rgb(a.start), 255]) }
  const cat = join(dir, 'Assets.xcassets'), look = digest(im.px, a.start, a.start_picture ? readFileSync(a.start_picture) : '', art + square + rounded), mark = join(dir, 'art.key')
  if (!existsSync(cat) || !existsSync(mark) || readFileSync(mark, 'utf8') !== look) { rmSync(cat, { recursive: true, force: true }); art(a, cat, im); writeFileSync(mark, look) }
  write(join(dir, 'Info.plist'), plist(info(a))); write(join(dir, 'PrivacyInfo.xcprivacy'), plist(privacy(a)))
  const proj = join(dir, `${a.game}.xcodeproj`), schemes = join(proj, 'xcshareddata/xcschemes'); mkdirSync(schemes, { recursive: true }); write(join(proj, 'project.pbxproj'), p.pbx); write(join(schemes, `${a.game}.xcscheme`), p.scheme)
  const c = [...new Set([...SOURCES, ...cOf(cPackages(a.game), 'macos').files.map(([f]) => rel(f))].map(f => dirname(f)))].map(d => Object.entries(digests(join(ROOT, d))).filter(([f]) => /\.[chm]$/.test(f))), libs = LIBS(kind).map(([, l]) => { const s = statSync(l); return [s.size, s.mtimeMs] })
  return { dir, proj, now: { shell: digest(p.pbx, p.scheme, plist(info(a)), plist(privacy(a)), look, c, libs, x.version), program: digest(readFileSync(join(dir, `lib-${KINDS[kind].sdk}`, 'libgame.a'))), files: pack.files } }
}
/// What is missing before anything can be built for `kind`.
async function ready(kind) { const x = await xcode(); if (!natives(kind)) throw new Refusal('SDL and wgpu for iOS are not in this checkout yet', 'sh tools/fetch-native.sh ios   (once for a checkout; some minutes)'); return x }
/// What Apple would find in a finished program: see `unsaid`, and libraries that belong to the system alone.
async function gapsOf(ctx, x, app, a) {
  const l = await tool(ctx, x, '/usr/bin/xcrun', ['otool', '-L', join(app, basename(app, '.app'))], { may: true }), own = l.out.split('\n').map(t => t.trim().split(' ')[0]).filter(t => /\/PrivateFrameworks\//.test(t))
  return [...own.map(t => `it uses ${t}, which belongs to the system alone`), ...unsaid(await taken(ctx, x, app), info(a))]
}
/// The names it takes from the system.
async function taken(ctx, x, app) { const r = await tool(ctx, x, '/usr/bin/xcrun', ['nm', '-u', join(app, basename(app, '.app'))], { may: true }); return r.out.split('\n').map(l => l.trim().split(/\s+/).at(-1)).filter(Boolean) }
/// What xcodebuild needs to sign an app to try. It changes nothing in the account unless the maker said so.
const signing = o => { const t = team(); if (!t) throw new Refusal('nobody signs apps for a real phone yet', nextStep('requires a development team')); return [`DEVELOPMENT_TEAM=${t}`, ...(o.register ? ['-allowProvisioningUpdates', '-allowProvisioningDeviceRegistration'] : [])] }
/// The app as Xcode makes it. `d`: the real phone it is signed for. Without one an app for phones stays unsigned.
async function make(ctx, x, a, kind, d, o, { dir, proj, now }) {
  const k = KINDS[kind], app = join(dir, 'made/Build/Products', `Release-${k.sdk}`, `${a.game}.app`), mark = join(dir, 'made', `${k.sdk}.json`), was = existsSync(mark) && JSON.parse(readFileSync(mark, 'utf8')), sign = d && signing(o), key = { ...now, shell: digest(now.shell, sign ?? '', d?.udid ?? '') }
  if (d && existsSync(app) && lacking(was, key) && await step(ctx, 'link and sign', () => joined(ctx, x, a, dir, app))) { writeFileSync(mark, JSON.stringify(key)); return { app, own: true } }
  rmSync(mark, { force: true }); if (was && !lacking(was, { ...now, shell: was.shell })) rmSync(app, { recursive: true, force: true }) // nothing else takes away what an older one held
  await step(ctx, 'Xcode', () => tool(ctx, x, '/usr/bin/xcodebuild', ['-project', proj, '-scheme', a.game, '-configuration', 'Release', '-destination', d ? `id=${d.udid}` : k.to, '-derivedDataPath', join(dir, 'made'), '-quiet', 'build', ...(kind === 'sim' ? ['CODE_SIGN_IDENTITY=-', 'CODE_SIGNING_REQUIRED=NO'] : d ? [...sign, 'GCC_PREPROCESSOR_DEFINITIONS=BONES_CABLE=1'] : ['CODE_SIGNING_ALLOWED=NO'])], { what: d ? 'signing or building the app' : 'Xcode', timeout: 1200000, next: d && (t => iphone.onPhone(t) ?? nextStep(t)) }))
  if (!existsSync(app)) throw new Refusal('Xcode made no app', `look into ${rel(dir)}`); writeFileSync(mark, JSON.stringify(key)); return { app }
}
/// Only the program or some files changed: they go into the app that Xcode made, and it is signed again as it was. Xcode alone takes several seconds to begin. False when anything is not as it should be; then Xcode does it all.
async function joined(ctx, x, a, dir, app) {
  const may = { may: true }, objects = join(dir, `made/Build/Intermediates.noindex/${a.game}.build/Release-iphoneos/${a.game}.build/Objects-normal/arm64`), rights = join(dir, 'made/rights.plist'), all = existsSync(objects) ? readdirSync(objects).filter(f => f.endsWith('.o')).map(f => join(objects, f)) : []; if (!all.length) return false
  try {
    const by = /^Authority=(.+)$/m.exec((await tool(ctx, x, '/usr/bin/codesign', ['-dvv', app], may)).all)?.[1]; if (!by || (await tool(ctx, x, '/usr/bin/codesign', ['-d', '--entitlements', rights, '--xml', app], may)).code || !existsSync(rights)) return false
    for (const [cmd, args] of [['/usr/bin/xcrun', ['--sdk', 'iphoneos', 'clang', '-arch', 'arm64', `-miphoneos-version-min=${MIN}`, '-fobjc-arc', '-fobjc-link-runtime', '-dead_strip', ...all, `-L${join(dir, 'lib-iphoneos')}`, ...LIBS('phone').map(([d]) => '-L' + d), ...LINK, '-o', join(app, a.game)]], ['/usr/bin/ditto', [join(dir, 'assets'), app]], ['/usr/bin/codesign', ['-f', '-s', by, '--entitlements', rights, '--generate-entitlement-der', app]]]) if ((await tool(ctx, x, cmd, args, may)).code) return false
    return true
  } finally { rmSync(rights, { force: true }) } // it names the team
}
async function build(ctx, a, kind = 'sim', d, o = {}, full = o.full) {
  const x = await ready(kind); if (d) signing(o); return lock(`phone-ios-${a.game}`, async () => { const l = await lay(ctx, x, a, kind, full); return { x, ...l, ...await make(ctx, x, a, kind, d, o, l) } }, { signal: ctx.signal, wait: 1200000 })
}

// ---- the simulator
/// The simulator that is meant: by name or number, else one that runs, else the newest iPhone. What it needs at least is MIN.
export function choose(list, name) {
  const all = Object.entries(list.devices).flatMap(([os, l]) => { const v = /iOS-(\d+)-(\d+)/.exec(os); return v ? l.filter(d => d.isAvailable !== false).map(d => ({ ...d, os: `${v[1]}.${v[2]}`, rank: +v[1] * 100 + +v[2] })) : [] }), fit = all.filter(d => d.rank >= 1704)
  if (name) return fit.find(d => d.udid === name) ?? fit.filter(d => d.name.toLowerCase() === name.toLowerCase()).sort((a, b) => (b.state === 'Booted') - (a.state === 'Booted') || b.rank - a.rank)[0]
  const phones = fit.filter(d => /^iPhone/.test(d.name)), made = d => +(/\d+/.exec(d.name)?.[0] ?? 0); return phones.find(d => d.state === 'Booted') ?? phones.sort((a, b) => b.rank - a.rank || made(b) - made(a) || a.name.length - b.name.length)[0]
}
async function device(ctx, x, name, boot = true) {
  const list = JSON.parse((await simctl(ctx, x, ['list', 'devices', '-j'])).out), d = choose(list, name)
  if (!d) throw new Refusal(name ? `there is no simulator "${name}" with iOS ${MIN} or newer` : 'there is no simulator of an iPhone', name ? `it has: ${[...new Set(Object.values(list.devices).flat().map(q => q.name))].join(', ') || 'none'}` : 'xcodebuild -downloadPlatform iOS   (several GB)')
  if (boot && d.state !== 'Booted') { ctx.progress?.(`starting ${d.name}`); await simctl(ctx, x, ['bootstatus', d.udid, '-b'], { timeout: 600000 }) } return d
}
/// The real phone a command means, or null for a simulator: the one that is named, else the one where the game runs. Without a name a game starts in the simulator, as before there were phones here:
/// whoever only has one plugged in to load it does not want apps on it.
async function real(ctx, x, a, name, fresh) {
  const on = !fresh && !name && running(ctx, a.game)?.phone, all = name || on?.udid ? await iphone.phones(x, ctx) : [], d = name ? iphone.pick(all, name) : on?.udid && all.find(p => p.udid === on.udid)
  if (on?.udid && !d) throw new Refusal(`${on.name} is not on the cable any more`, 'plug it in again'); return d ? { ...iphone.fit(d), real: true } : null
}
const running = (ctx, g) => Runs.list(ctx.session).filter(r => r.game === g && r.part === undefined && r.phone).at(-1)
async function halt(ctx, x, a, d) { unheard(ctx, a); await simctl(ctx, x, ['terminate', d.udid, a.id], { may: true }) }
/// Brings a real phone to the game as it is now. When the app is there and only files changed, these are copied into its own folder, where the game looks first when it is started with BONES_FRESH: nothing is signed or
/// installed. `phone`: the promise of the phone, for each question to it takes seconds: it is asked while the game is built, and a build is given up when the phone refuses. Gives { x, d, env, text }.
async function place(ctx, a, phone, o) {
  phone.catch(() => {}); const x = await ready('phone'); signing(o); const kind = o.full ? '' : QUICK, over = new AbortController(), all = { ...ctx, signal: ctx.signal ? AbortSignal.any([ctx.signal, over.signal]) : over.signal }
  // Where only one hangs on the cable its number is known at once, and the questions go together.
  const one = usb().then(l => l.length === 1 ? { udid: l[0], name: 'the phone' } : phone), asked = Promise.all([phone, one.then(d => iphone.open(ctx, x, d)), one.then(d => iphone.at(ctx, x, d, a.id)), one]).then(async ([d, , there, was]) => was.udid === d.udid ? [d, there] : (await iphone.open(ctx, x, d), [d, await iphone.at(ctx, x, d, a.id)]))
  let why; asked.catch(e => { why = e; over.abort() }); return lock(`phone-ios-${a.game}`, async () => {
    const l = await lay(all, x, a, 'phone', o.full).catch(e => { throw why ?? e }), [d, there] = await step(ctx, 'phone', () => asked), note = noted('ios', a.game, d.udid), now = { ...l.now, shell: digest(l.now.shell, signing({}), d.udid) }, was = note.get(), less = was && lacking(was, now)
    if (less && !less.program && there && there === was.there) {
      const sent = [...new Set([...was.sent, ...less.files])], fresh = `fresh-${digest(there).slice(0, 8)}`, from = home(a.game, 'beside'); if (less.files.length) { gather(join(l.dir, 'assets'), sent, from); await step(ctx, 'send', () => iphone.copy(ctx, x, d, a.id, from, `tmp/${fresh}`)) }
      note.set({ ...now, there, sent }); return { x, d, env: sent.length ? { BONES_FRESH: fresh } : {}, text: `${less.files.length ? `sent only ${less.files.slice(0, 5).join(', ')}${less.files.length > 5 ? ` and ${less.files.length - 5} more` : ''}` : 'nothing had changed'}${kind}` }
    }
    note.set(null); let b = await make(ctx, x, a, 'phone', d, o, l); const put = () => step(ctx, 'install', () => iphone.install(ctx, x, d, b.app, a.id)); let at
    try { at = await put() } catch (e) { if (!b.own || ctx.signal?.aborted) throw e; rmSync(join(l.dir, 'made/iphoneos.json'), { force: true }); b = await make(ctx, x, a, 'phone', d, o, l); at = await put() } // what we signed was refused: once more as Xcode does it
    note.set({ ...now, there: at, sent: [] }); return { x, d, env: {}, text: `installed${kind}` }
  }, { signal: ctx.signal, wait: 1200000 })
}
const QUICK = '\na QUICK build: it plays the same and is slower than what players get. For a judgement of speed: --full'
/// The game on a real phone, started there. Its process here is cable.mjs, which ends with it, and which ends the one that ran.
async function begin(ctx, a, phone, o) {
  const { x, d, env, text } = await place(ctx, a, phone, o); unheard(ctx, a)
  const p = start(ctx.session, a.game, { child: { cmd: process.execPath, args: [join(ROOT, 'tools/agent/cable.mjs'), d.udid, a.id], env: x.env }, headless: false, idle: 0, env: { ...o.env, ...env } }); p.r.phone = { udid: d.udid, name: d.name, id: a.id, at: 'bones-shot.png', env: x.env }; Runs.keep(ctx.session, p.r); return { p, d, text }
}
const unheard = (ctx, a) => { for (const r of Runs.list(ctx.session).filter(r => r.game === a.game && r.phone)) Runs.stop(ctx.session, r) }
async function finish(ctx, x, a, d) { unheard(ctx, a); return iphone.end(ctx, x, d, a.game) }
/// What Xcode says of our own programs for the phone, in short and with what to do.
const told = f => f().catch(e => { throw e.said ? new Refusal(`${e.message}\n${faults(e.said)}`, iphone.onPhone(e.said) ?? nextStep(e.said)) : e })
/// A page on a real phone (phone-web.mjs): in an app of ours over the whole screen, or in Safari.
const phoneOf = (ctx, args) => ctx.kept.phone ??= (async () => { const x = await xcode(), d = iphone.pick(await iphone.phones(x, ctx), args.device ?? 'phone'); if (!d) throw new Refusal(`no phone called ${args.device} is on the cable`, 'leave --device out where only one is plugged in'); return [x, { ...iphone.fit(d), real: true }] })().catch(e => { ctx.kept.phone = null; throw e })
export const page = {
  cable: async (ctx, args) => (await phoneOf(ctx, args))[1].udid,
  async open(ctx, a, args, note, { path, secret }) { const [x, d] = await phoneOf(ctx, args), safari = !!args.safari; await told(() => iphone.show(ctx, x, d, { url: `http://localhost:${PORT}${path}`, port: PORT, secret, turn: a.orientation, safari }, signing({}))); return { safari } },
  read: t => iphone.touches(t, true),
  async show(ctx, a, args, note) { const [x, d] = await phoneOf(ctx, args); await iphone.open(ctx, x, d); await iphone.wake(ctx, x, d, note.safari ? iphone.SAFARI : iphone.PAGES) },
  // Safari may show another page than ours: only while ours is seen is anything touched, and only the page itself is filmed. What came while it was not seen is thrown away.
  async film(ctx, a, args, note, file, todo, inFront) {
    const [x, d] = await phoneOf(ctx, args), mine = async () => { for (let i = 0; note.safari && !await inFront(); i++) { if (i > 5) throw new Refusal('our page is not in front in Safari, so nothing is touched or kept of the phone', 'open its tab there, or give the start again'); await sleep(300) } }; if (note.safari) await page.show(ctx, a, args, note); await mine()
    const raw = join(mkdtempSync(join(tmpdir(), 'bones-')), 'a.png'); try { await told(() => iphone.touch(ctx, x, d, note.safari ? iphone.SAFARI : iphone.PAGES, todo ? page.read(todo) : [], raw, signing({}))); await mine(); copyFileSync(raw, file) } finally { rmSync(dirname(raw), { recursive: true, force: true }) }
  },
  async close(ctx, args) { const [x, d] = await phoneOf(ctx, args); await iphone.end(ctx, x, d, 'Page') }
}
/// The screen of a real phone after `todo`. The game has to run: nothing else is filmed.
async function filmed(ctx, x, a, d, out, todo = []) {
  if (d.real && !await iphone.pid(ctx, x, d, a.game)) throw new Refusal(`${a.game} does not run on ${d.name}`, `tools/bones phone start ${a.game} --system ios --device phone`)
  const f = shotFile(ctx, a, out, 'ios'); await told(() => iphone.touch(ctx, x, d, a.id, todo, f, d.real ? signing({}) : []))
  const im = load(f), bad = suspicious(im); return { ok: !bad, text: `${rel(f)}: ${im.w}x${im.h}, ${d.name} with iOS ${d.os}${bad ? `\nPROBLEM ${bad}` : ''}`, images: [f] }
}
async function install(ctx, a, o) { const b = await build(ctx, a, 'sim', null, o), d = await device(ctx, b.x, o.device); await halt(ctx, b.x, a, d); await simctl(ctx, b.x, ['install', d.udid, b.app]); return { ...b, d } }
async function shot(ctx, x, a, d, out) { const f = shotFile(ctx, a, out, 'ios'); await simctl(ctx, x, ['io', d.udid, 'screenshot', '--type=png', f]); const im = load(f); if (a.orientation === 'landscape' && im.w < im.h && /^iPhone/.test(d.name)) save(f, upright(im)); const bad = suspicious(load(f)); return { ok: !bad, text: `${rel(f)}, ${d.name} with iOS ${d.os}${bad ? `\nPROBLEM ${bad}` : ''}`, images: [f] } }

// ---- the store
/// What a store would send back, as far as a game says it itself: [what, what to do].
export function lacks(a, x = {}) {
  const out = [], no = (w, d) => out.push([w, d]), icon = a.icon && load(a.icon)
  if (!a.given.has('id')) no('it has no id of its own', 'a line "id com.example.lantern" in phone.txt, with a domain of yours. It stays for ever: Apple knows the game by it')
  if (!a.given.has('name')) no(`its name is only a guess ("${a.name}")`, 'a line "name …" in phone.txt')
  if (!icon) no('it has no icon', `a PNG of 1024x1024 at games/${a.game}/icon.png`); else if (icon.w !== icon.h || icon.w < 1024) no(`its icon measures ${icon.w}x${icon.h}`, 'a square of 1024 pixels or more; the corners are rounded by the system')
  if (!a.given.has('version')) no('it has no version', 'lines "version 1.0" and "build 1" in phone.txt; the build has to grow with every upload')
  if (a.online && !a.encryption) no('it can play over the network, and Bones encrypts that by itself (ChaCha20-Poly1305 and X25519, which are standard, but not Apple\'s)', '"encryption standard" in phone.txt; for sale in France App Store Connect then asks for a French declaration. "encryption none" is only right for a game that never opens a room or a server')
  if (x.sdk !== undefined && !(parseFloat(x.sdk) >= SDK)) no(`the SDK here is iOS ${x.sdk || '?'}`, `Apple takes uploads made with the SDK of iOS ${SDK} or newer: a newer Xcode`)
  if (x.team === null) no('nobody signs it yet', `docs/PHONES.md, "On your own iPhone, and signing", steps 1 to 3: sign in to Xcode, make both certificates, and put the ten signs of your team into ${SHOWN} (or BONES_APPLE_TEAM)`)
  return out
}
async function check(ctx, a) {
  const here = [], tell = (ok, what, todo) => { here.push(`${ok ? 'ok     ' : 'missing'} ${what}${ok || !todo ? '' : `\n        ${todo}`}`); return ok }; let x, good = true
  try { x = await xcode(); tell(true, `Xcode ${x.version}, SDK of iOS ${x.sdk}`) } catch (e) { if (!e.refusal) throw e; const [w, t] = e.message.split('\nDo: '); good = tell(false, w, t) }
  for (const k of ['sim', 'phone']) good = tell(natives(k), `SDL and wgpu for ${KINDS[k].target}`, 'sh tools/fetch-native.sh ios') && good
  if (x) try { const d = await device(ctx, x, undefined, false); tell(true, `simulator: ${d.name}, iOS ${d.os}`) } catch (e) { if (!e.refusal) throw e; const [w, t] = e.message.split('\nDo: '); good = tell(false, w, t) }
  if (x) for (const d of await iphone.phones(x, ctx)) tell(!iphone.lacking(d), `on the cable: ${d.name}, ${d.model}, iOS ${d.os}`, iphone.lacking(d))
  const l = lacks(a, { sdk: x?.sdk, team: team() }), app = home(a.game, 'made/Build/Products/Release-iphoneos', `${a.game}.app`), gaps = x && existsSync(app) ? await gapsOf(ctx, x, app, a) : []
  return { ok: good, text: `${a.name}, ${a.id}, version ${a.version} (${a.build}), ${a.orientation}, iOS ${MIN} or newer, iPhone and iPad\nhere\n  ${here.join('\n  ')}\nfor the App Store\n  ${[...l.map(([w, d]) => `missing ${w}\n        ${d}`), ...gaps.map(g => `missing ${g}`)].join('\n  ') || 'ok      as far as the game itself goes'}\n  yours   in App Store Connect: pictures of the game (6.9 inch iPhone and 13 inch iPad), a text, an address for support and one for privacy, the age rating, and ${answers(a)}` }
}
async function store(ctx, a) {
  const x = await ready('phone'), l = lacks(a, { sdk: x.sdk, team: team() }); if (l.length) throw new Refusal(`${a.game} is not ready for the App Store\n${l.map(([w, d]) => `  ${w}\n      ${d}`).join('\n')}`, `mend that, then: tools/bones phone store ${a.game} --system ios`)
  return lock(`phone-ios-${a.game}`, async () => {
    const { dir, proj } = await lay(ctx, x, a, 'phone', true), arch = join(dir, `${a.game}.xcarchive`), out = join(dir, 'store'); for (const d of [arch, out]) rmSync(d, { recursive: true, force: true })
    // Without -allowProvisioningUpdates Xcode changes nothing in the account: what it needs was made there once by its owner.
    const again = `, then again: tools/bones phone store ${a.game} --system ios`
    await tool(ctx, x, '/usr/bin/xcodebuild', ['-project', proj, '-scheme', a.game, '-configuration', 'Release', '-destination', KINDS.phone.to, '-derivedDataPath', join(dir, 'made'), '-archivePath', arch, '-quiet', 'archive'], { what: 'signing or making the archive', next: t => `${nextStep(t)}\n    the project is ${rel(proj)}${again}`, timeout: 1200000 })
    const app = join(arch, 'Products/Applications', `${a.game}.app`), gaps = await gapsOf(ctx, x, app, a); if (gaps.length) throw new Refusal(`Apple would send it back\n  ${gaps.join('\n  ')}`, 'this is a fault of Bones: docs/PHONES.md, "The privacy manifest"')
    const opt = join(dir, 'export.plist'); writeFileSync(opt, plist({ method: 'app-store-connect', destination: 'export', signingStyle: 'automatic', teamID: team(), uploadSymbols: true, manageAppVersionAndBuildNumber: false }))
    await tool(ctx, x, '/usr/bin/xcodebuild', ['-exportArchive', '-archivePath', arch, '-exportPath', out, '-exportOptionsPlist', opt], { what: 'making the file for the store', next: t => `${nextStep(t, true)}\n    the archive is ${rel(arch)}${again}`, timeout: 1200000 })
    const ipa = readdirSync(out).find(f => f.endsWith('.ipa')); if (!ipa) throw new Refusal('Xcode made no .ipa', `look into ${rel(out)}`)
    return { text: `${rel(join(out, ipa))}\n${rel(arch)}\nnothing was uploaded. You do that: Apple's app Transporter takes the .ipa, or in Xcode Window, Organizer, "Distribute App"` }
  }, { signal: ctx.signal, wait: 1200000 })
}

export const does = {
  check, store,
  build: async (ctx, a, o) => {
    // Without a phone or a team an app for phones is built all the same, unsigned: that proves the code, and Xcode can sign it.
    const x = await xcode(), phone = o.device && (o.device !== 'phone' || team() && (await iphone.phones(x, ctx)).length) ? await real(ctx, x, a, o.device, true) : null, b = await build(ctx, a, phone || o.device === 'phone' ? 'phone' : 'sim', phone, o, true), gaps = await gapsOf(ctx, x, b.app, a)
    return { ok: !gaps.length, text: `${rel(b.app)}\n${rel(b.proj)}   Xcode opens it; it is written anew by the next build${phone ? `\nsigned for trying, for ${phone.name}` : o.device === 'phone' ? `\nit is not signed: ${team() ? 'no iPhone is on the cable' : 'no team is set, see docs/PHONES.md'}. Or choose your phone at the top of Xcode and press its play button` : ''}${gaps.map(g => `\nPROBLEM ${g}`).join('')}` }
  },
  install: async (ctx, a, o) => {
    const x = await xcode(), phone = await real(ctx, x, a, o.device, true); if (phone) return { text: `${a.name} is on ${phone.name}: ${(await place(ctx, a, Promise.resolve(phone), o)).text}` }
    const { d } = await install(ctx, a, o); return { text: `${a.name} is on ${d.name}` }
  },
  start: async (ctx, a, o) => {
    const x = await xcode(), meant = real(ctx, x, a, o.device, true), phone = o.device === 'phone' || await meant; let d, p, text = ''
    if (phone) ({ d, p, text } = await begin(ctx, a, meant, o)); else {
      const b = await install(ctx, a, o), child = { cmd: '/usr/bin/xcrun', args: ['simctl', 'launch', '--console-pty', '--terminate-running-process', b.d.udid, a.id], env: b.x.env }
      d = b.d; p = start(ctx.session, a.game, { child, headless: false, idle: 0, env: o.env }); p.r.phone = d.udid; Runs.keep(ctx.session, p.r)
    }
    try { await step(ctx, 'load', async () => { if (p.r.linked) { const l = await Link.open(p.r, { dead: () => p.code !== undefined, say: teller(ctx) }); for (let n = 0; n < 100 && !((await l.ask('state')).tick > 30); n++) await sleep(100); l.close() } else await Promise.race([p.exited, sleep(4000)]) }); if (p.code !== undefined) throw new Refusal(`${a.game} stopped at once`, `read what it said:\n${reason(p.r)}`) } catch (e) { const said = existsSync(p.r.log) ? readFileSync(p.r.log, 'utf8') : '', todo = phone && iphone.onPhone(said); Runs.stop(ctx.session, p.r); throw todo ? new Refusal(`${d.name} does not start ${a.game}`, todo) : e }
    const on = phone ? ' --system ios' : ''; return { text: `${p.r.id} runs on ${d.name}, iOS ${d.os}${phone ? `: ${text}${drew(p.r)}` : o.full ? '' : QUICK}\nnext: ${hasAgent(a.game) ? `bones play ${a.game} "tap 320 180", bones state, ` : ''}bones phone picture ${a.game}${on}, bones log ${a.game}, bones phone stop ${a.game}${on}` }
  },
  stop: async (ctx, a, o) => {
    const x = await xcode(), phone = await real(ctx, x, a, o.device); if (phone) { await finish(ctx, x, a, phone); return { text: `${a.game} is stopped on ${phone.name}` } }
    const d = await device(ctx, x, o.device ?? running(ctx, a.game)?.phone, false); await halt(ctx, x, a, d); return { text: `${a.game} is stopped on ${d.name}` }
  },
  picture: async (ctx, a, o) => { const x = await xcode(), phone = await real(ctx, x, a, o.device); return phone ? filmed(ctx, x, a, phone, o.out) : shot(ctx, x, a, await device(ctx, x, o.device ?? running(ctx, a.game)?.phone, false), o.out) },
  play: async (ctx, a, o) => {
    const x = await xcode(), real_ = await real(ctx, x, a, o.device), todo = iphone.glass(o.play) || real_ && !hasAgent(a.game) ? iphone.touches(o.play) : real_ ? fingers(o.play) : null, glass = !!todo; if (!running(ctx, a.game) && !(real_ && glass && await iphone.pid(ctx, x, real_, a.game))) await does.start(ctx, a, o) // with fingers it may have been started from its icon
    const r = running(ctx, a.game), sim = real_ ? null : await device(ctx, x, r.phone, false); if (glass) return filmed(ctx, x, a, real_ ?? sim, o.out, todo)
    if (real_) { await iphone.open(ctx, x, real_); await iphone.wake(ctx, x, real_, a.id) } // asleep a game draws nothing and answers nobody
    const { OPS } = await import('./ops.mjs'), p = await OPS.play.run(ctx, { game: r.id, input: o.play }), s = real_ ? await filmed(ctx, x, a, real_, o.out) : await shot(ctx, x, a, sim, o.out)
    return { ok: p.ok !== false && s.ok, text: `${p.text}\n${s.text}`, images: s.images }
  },
  log: async (ctx, a, o) => { const r = running(ctx, a.game); if (!r) throw new Refusal(`${a.game} runs neither in a simulator nor on a phone`, `tools/bones phone start ${a.game} --system ios`); return { text: readLog(r, Math.min(Math.max(Math.round(o.lines ?? 40), 1), 2000)) || '(it is empty)' } }
}
/// When a game had its first picture by its own clock: what is left of `load` went by before the phone started it.
const drew = r => { const s = /first picture after ([\d.]+) s/.exec(existsSync(r.log) ? readFileSync(r.log, 'utf8') : '')?.[1]; return s ? `\nits first picture came ${s} s after the phone had started it` : '' }
/// The words as fingers, or null when some of them are keys or a gamepad, which a phone in the hand does not have: then the link plays them all.
const fingers = t => { try { return iphone.touches(t) } catch (e) { if (e.refusal) return null; throw e } }
