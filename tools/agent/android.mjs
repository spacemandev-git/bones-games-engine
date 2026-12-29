// `bones phone … --system android`: a game as an Android app. docs/PHONES_ANDROID.md tells the whole way and why there is no Gradle: SDL's own activity runs the game, so nothing of Java
// is compiled, and an app is a manifest, a few resources, three files of code and the assets in one ZIP. Google's tools make the resources (aapt2), turn SDL's classes
// into Android's form (d8), and sign (apksigner); the rest is ours.
import { chmodSync, copyFileSync, existsSync, linkSync, mkdirSync, mkdtempSync, openSync, closeSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { dirname, join, delimiter } from 'node:path'
import { spawn } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { ROOT, Refusal, exec, rel, hasAgent, lock, sleep } from './core.mjs'
import * as blood from './build.mjs'
import { compile, split, EV, PADS, KEYS } from './script.mjs'
import { load, save, suspicious } from './png.mjs'
import { Runs, using } from './link.mjs'
import { zip, unzip } from './zip.mjs'
import { cOf, cPackages, called, digest, gather, hide, lacks, noted, packed, rgb, shotFile, square, step } from './phone.mjs'
import { unread } from './tells.mjs'
import { PORT } from './phone-web.mjs'

/// Android 9 has Vulkan 1.1 on every 64-bit phone that came with it, and Blood needs its C library. 36 is what Google Play asks of new apps and updates since 31 August 2026.
export const MIN = 28, TARGET = 36, PAGE = 16384
const ACTIVITY = 'bones.GameActivity', ABI = 'arm64-v8a', MAC = process.platform === 'darwin', WIN = process.platform === 'win32'
const HOW = 'docs/PHONES_ANDROID.md says what to install and how to name its folder'

// ---- what must be installed
const newest = (dir, ok = () => true) => existsSync(dir) ? readdirSync(dir).filter(f => /^[\d.]+$|^android-\d+$/.test(f) && ok(f)).sort((a, b) => a.localeCompare(b, 'en', { numeric: true })).at(-1) : undefined
/// Where the tools of Google and Java are, or null for each that is missing.
export function kit() {
  const sdk = [process.env.ANDROID_HOME, process.env.ANDROID_SDK_ROOT, join(homedir(), 'Library/Android/sdk'), join(homedir(), 'Android/Sdk')].find(d => d && existsSync(join(d, 'platform-tools'))) ?? null, in_ = (...p) => { const f = sdk && join(sdk, ...p); return f && existsSync(f) ? f : null }
  const tools = sdk && newest(join(sdk, 'build-tools'), v => +v.split('.')[0] >= 35), platform = sdk && newest(join(sdk, 'platforms'), v => +v.split('-')[1] >= TARGET), ndk = process.env.ANDROID_NDK_HOME && existsSync(process.env.ANDROID_NDK_HOME) ? process.env.ANDROID_NDK_HOME : sdk && in_('ndk', newest(join(sdk, 'ndk'), v => +v.split('.')[0] >= 27) ?? '-')
  const homes = [process.env.JAVA_HOME, ...['', '@25', '@21', '@17'].map(v => `/opt/homebrew/opt/openjdk${v}/libexec/openjdk.jdk/Contents/Home`), '/Applications/Android Studio.app/Contents/jbr/Contents/Home', ...(process.env.PATH ?? '').split(delimiter).map(d => join(d, '..'))]
  const java = homes.find(h => h && existsSync(join(h, 'bin', WIN ? 'keytool.exe' : 'keytool')) && existsSync(join(h, 'bin', WIN ? 'jarsigner.exe' : 'jarsigner')) && !(MAC && join(h, 'bin') === '/usr/bin')) ?? null
  return { sdk, tools: tools ? in_('build-tools', tools) : null, platform: platform ? in_('platforms', platform, 'android.jar') : null, ndk: ndk || null, java, adb: in_('platform-tools', WIN ? 'adb.exe' : 'adb'), emulator: in_('emulator', WIN ? 'emulator.exe' : 'emulator') }
}
const natives = () => existsSync(join(ROOT, 'engine/plat/third_party/sdl3/android-arm64/lib/classes.jar')) && existsSync(join(ROOT, 'engine/rhi/third_party/wgpu/android-arm64/lib/libwgpu_native.a'))
const missing = k => [[k.sdk, 'the Android SDK (platform-tools): set ANDROID_HOME to its folder'], [k.tools, 'build-tools 35 or newer'], [k.platform, `platforms;android-${TARGET}`], [k.ndk, 'the NDK, 27 or newer'], [k.java, 'a Java development kit, 17 or newer: set JAVA_HOME'], [natives(), 'SDL and wgpu for Android: run tools/fetch-native.sh android']].filter(([x]) => !x).map(([, t]) => t)
function need(only) { const k = kit(), m = only ? (k[only] ? [] : [only === 'adb' ? 'the Android SDK (platform-tools): set ANDROID_HOME to its folder' : only]) : missing(k); if (m.length) throw new Refusal(`missing: ${m.join('; ')}`, HOW); return k }
const javaEnv = k => ({ JAVA_HOME: k.java, PATH: join(k.java, 'bin') + delimiter + process.env.PATH })
async function run(ctx, cmd, args, o = {}) { const r = await exec(cmd, args, { signal: ctx.signal, ...o }); if (r.code) throw new Refusal(`${o.what ?? cmd.split('/').pop()} failed\n${(r.err || r.out).trim().split('\n').slice(-12).join('\n')}`); return r }

// ---- the parts of an app
const home = (g, ...p) => { const f = join(ROOT, 'build/phone/android', g, ...p); mkdirSync(join(f, '..'), { recursive: true }); return f }
const fresh = (g, d) => { const f = home(g, d); rmSync(f, { recursive: true, force: true }); mkdirSync(f, { recursive: true }); return f }
const walk = (d, at = '') => existsSync(d) ? readdirSync(join(d, at), { withFileTypes: true }).sort((a, b) => a.name < b.name ? -1 : 1).flatMap(e => e.isDirectory() ? walk(d, at + e.name + '/') : [{ name: at + e.name, data: readFileSync(join(d, at, e.name)) }]) : []
const xml = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]), label = s => xml(s.replace(/^[@?]/, '\\$&'))
/// The alignment of the parts of a library that are loaded: phones with pages of 16 KB start only what has 16384 or more.
export function alignment(b) { if (b.readUInt32BE(0) !== 0x7f454c46) return 0; let least = Infinity; const at = Number(b.readBigUInt64LE(32)), size = b.readUInt16LE(54), n = b.readUInt16LE(56); for (let i = 0; i < n; i++) if (b.readUInt32LE(at + i * size) === 1) least = Math.min(least, Number(b.readBigUInt64LE(at + i * size + 48))); return least }

/// The manifest. Sizes and turns of the screen are left to SDL, which would be started anew otherwise. A release does not take settings from other apps, and nobody can look into it.
export function manifest(a, { debug }) {
  const turn = { landscape: 'userLandscape', portrait: 'userPortrait', any: 'fullUser' }[a.orientation], turns = { landscape: 'LandscapeLeft LandscapeRight', portrait: 'Portrait PortraitUpsideDown', any: 'LandscapeLeft LandscapeRight Portrait PortraitUpsideDown' }[a.orientation]
  return `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android" package="${a.id}" android:versionCode="${a.build}" android:versionName="${a.version}" android:installLocation="auto">
  <uses-sdk android:minSdkVersion="${MIN}" android:targetSdkVersion="${TARGET}"/>
  <uses-feature android:name="android.hardware.vulkan.version" android:version="0x401000" android:required="true"/>
  <uses-feature android:name="android.hardware.touchscreen" android:required="false"/>
  <uses-feature android:name="android.hardware.gamepad" android:required="false"/>
${a.online || a.asks || a.tells || a.unread?.length ? '  <uses-permission android:name="android.permission.INTERNET"/>\n' : ''}  <application android:label="${label(a.name)}" android:icon="@mipmap/icon" android:theme="@style/Game" android:appCategory="game" android:isGame="true" android:allowBackup="true" android:hasCode="true" android:extractNativeLibs="false" android:enableOnBackInvokedCallback="false"${debug ? ' android:debuggable="true" android:networkSecurityConfig="@xml/net"' : ''}>
    <meta-data android:name="SDL_ENV.SDL_ANDROID_TRAP_BACK_BUTTON" android:value="1"/>
    <meta-data android:name="SDL_ENV.SDL_ORIENTATIONS" android:value="${turns}"/>
    <activity android:name="${ACTIVITY}" android:label="${label(a.name)}" android:exported="true" android:launchMode="singleInstance" android:alwaysRetainTaskState="true" android:screenOrientation="${turn}" android:preferMinimalPostProcessing="true"
      android:configChanges="layoutDirection|locale|grammaticalGender|fontScale|fontWeightAdjustment|orientation|uiMode|screenLayout|screenSize|smallestScreenSize|density|keyboard|keyboardHidden|navigation">
      <intent-filter><action android:name="android.intent.action.MAIN"/><category android:name="android.intent.category.LAUNCHER"/></intent-filter>
    </activity>
  </application>
</manifest>
`
}
/// The icon of the game: its own, else a picture of it, made once. To take one the game is built for this computer, which a quick try does not wait for: it has a plain colour until then.
async function iconOf(ctx, a, full = true) {
  if (a.icon) return load(a.icon); const f = home(a.game, 'picture.png')
  if (!existsSync(f) && full) try { const exe = await blood.build(ctx, a.game, false), assets = join(a.dir, 'assets'); await exec(exe, [], { signal: ctx.signal, timeout: 120000, env: { BONES_HEADLESS: '1', BONES_FRAMES: '60', BONES_SIZE: '512x512', BONES_SHOT: f, ...(existsSync(assets) ? { BONES_ASSETS: assets } : {}) } }) } catch (e) { if (ctx.signal?.aborted) throw e }
  return existsSync(f) ? load(f) : null
}
async function resources(ctx, a, full, store) {
  const d = fresh(a.game, 'res'), put = (f, t) => { mkdirSync(join(d, f, '..'), { recursive: true }); typeof t === 'string' ? writeFileSync(join(d, f), t) : save(join(d, f), t) }, icon = await iconOf(ctx, a, full), head = '<?xml version="1.0" encoding="utf-8"?>\n', ns = 'xmlns:android="http://schemas.android.com/apk/res/android"'
  // The system cuts a circle or a rounded square out of the middle two thirds.
  put('mipmap-xxxhdpi/front.png', square(icon, 432, rgb(a.start), 2 / 3))
  put('mipmap-anydpi/icon.xml', `${head}<adaptive-icon ${ns}><background android:drawable="@color/start"/><foreground android:drawable="@mipmap/front"/></adaptive-icon>\n`)
  put('values/colors.xml', `${head}<resources><color name="start">${a.start}</color></resources>\n`)
  if (a.start_picture) put('drawable-nodpi/start_picture.png', load(a.start_picture))
  put('drawable/start.xml', `${head}<layer-list ${ns}><item android:drawable="@color/start"/>${a.start_picture ? '<item><bitmap android:gravity="center" android:src="@drawable/start_picture"/></item>' : ''}</layer-list>\n`)
  const theme = (cut, more = '') => `${head}<resources><style name="Game" parent="@android:style/Theme.DeviceDefault.NoActionBar.Fullscreen"><item name="android:windowBackground">@drawable/start</item><item name="android:windowLayoutInDisplayCutoutMode">${cut}</item>${more}</style></resources>\n`
  // Android refuses plain http everywhere. What is only tried may talk to this machine so, as plat.Ask allows (a Collector behind `adb reverse`); what goes to a store may not.
  if (!store) put('xml/net.xml', `${head}<network-security-config><domain-config cleartextTrafficPermitted="true"><domain>127.0.0.1</domain><domain>localhost</domain></domain-config></network-security-config>\n`)
  put('values/styles.xml', theme('shortEdges')); put('values-v30/styles.xml', theme('always')); put('values-v31/styles.xml', theme('always', '<item name="android:windowSplashScreenBackground">@color/start</item>'))
  return d
}
// The Java half of SDL and ours: the start picture (engine/plat/native/GameActivity.java), and SDLInputConnection.java in place of SDL's own, which says why. It never changes with a game, so it is made into Android's form once.
async function dex(ctx, k) {
  const jar = join(ROOT, 'engine/plat/third_party/sdl3/android-arm64/lib/classes.jar'), ours = ['SDLInputConnection.java', 'GameActivity.java'].map(f => join(ROOT, 'engine/plat/native', f)), key = digest(readFileSync(jar), ...ours.map(f => readFileSync(f)), k.tools), d = home('shared', `dex-${key}`), f = join(d, 'classes.dex')
  if (!existsSync(f)) {
    const cut = join(d, 'sdl.jar'), made = join(d, 'ours.jar'); rmSync(d, { recursive: true, force: true }); mkdirSync(d); writeFileSync(cut, zip(unzip(readFileSync(jar)).filter(e => !/\/SDLInputConnection\.class$/.test(e.name))))
    await run(ctx, join(k.java, 'bin/javac'), ['--release', '11', '-Xlint:-options', '-encoding', 'UTF-8', '-cp', [k.platform, cut].join(delimiter), '-d', join(d, 'made'), ...ours], { what: 'our two classes' }); writeFileSync(made, zip(walk(join(d, 'made'))))
    await run(ctx, join(k.tools, WIN ? 'd8.bat' : 'd8'), ['--release', '--min-api', String(MIN), '--lib', k.platform, '--output', d, cut, made], { env: javaEnv(k), what: 'turning SDL\'s classes into Android\'s form' })
  }
  return readFileSync(f)
}
async function program(ctx, k, g, full_) {
  if (/\s/.test(ROOT)) throw new Refusal('the path of this copy has a space, and the linker cannot take one', 'move the folder'); const full = home(g, 'full', 'libmain.so'), f = home(g, 'libmain.so'); mkdirSync(join(full, '..'), { recursive: true })
  const c = cOf(cPackages(g), 'linux'), list = home(g, 'c.txt'), lines = c.files.map(([f, flags]) => `${f} ${flags.join(' ')}\n`).join(''); if (!existsSync(list) || readFileSync(list, 'utf8') !== lines) writeFileSync(list, lines)
  const r = await exec(join(ROOT, 'tools/blood'), ['build', `${g}.main`, '--target', 'android-arm64', ...(full_ ? [] : blood.QUICK), '-o', full], { signal: ctx.signal, timeout: 1800000, env: { ANDROID_NDK_HOME: k.ndk, BONES_ANDROID_OBJECTS: home('shared', 'objects'), BONES_ANDROID_C: list, BONES_ANDROID_LIBS: c.libs.filter(l => !['SDL3', 'm', 'dl', 'pthread'].includes(l)).map(l => '-l' + l).join(' '), BLOOD_CC: join(ROOT, 'tools/android-cc.sh') } })
  if (r.code) throw new Refusal(`${g} does not build for Android\n${blood.refusals(r.all).slice(0, 8).join('\n') || r.all.trim().split('\n').slice(-8).join('\n')}`)
  await strip(ctx, k, full, f); return readFileSync(f)
}
const strip = (ctx, k, from, to) => { const pre = join(k.ndk, 'toolchains/llvm/prebuilt'); return run(ctx, join(pre, readdirSync(pre)[0], 'bin/llvm-strip'), ['--strip-unneeded', '-o', to, from]) }
// SDL comes with 9 MB of notes for a debugger, which no player needs.
async function sdl(ctx, k) { const from = join(ROOT, 'engine/plat/third_party/sdl3/android-arm64/lib/libSDL3.so'), f = home('shared', `libSDL3-${digest(readFileSync(from))}.so`); if (!existsSync(f)) await strip(ctx, k, from, f); return readFileSync(f) }
/// All files of an app, as they lie in it. For a store the resources have another form.
async function parts(ctx, k, a, { store, full }) {
  const code = await step(ctx, 'build', () => program(ctx, k, a.game, full)), { dir, files } = await packed(ctx, a.game, full), man = manifest(a, { debug: !store }), aapt = join(k.tools, 'aapt2'), pic = home(a.game, 'picture.png')
  return step(ctx, 'resources', async () => {
    const own = f => f && existsSync(f) ? readFileSync(f) : '', key = () => digest(man, a.start, own(a.icon ?? pic), own(a.start_picture), k.tools, k.platform, resources + square), at = home(a.game, 'made', store ? 'store.apk' : 'try.apk'), mark = at + '.key'
    if (full && !own(a.icon ?? pic) || !existsSync(at) || String(own(mark)) !== key()) {
      rmSync(mark, { force: true }); const res = await resources(ctx, a, full, store), f = home(a.game, 'AndroidManifest.xml'), flat = home(a.game, 'res.zip'); writeFileSync(f, man); await run(ctx, aapt, ['compile', '--dir', res, '-o', flat], { what: 'the resources' })
      await run(ctx, aapt, ['link', '-o', at, '-I', k.platform, '--manifest', f, ...(store ? ['--proto-format'] : []), flat], { what: 'the manifest' }); writeFileSync(mark, key())
    }
    return { meta: unzip(readFileSync(at)), dex: await dex(ctx, k), libs: [['libSDL3.so', await sdl(ctx, k)], ['libmain.so', code]], dir, files, assets: Object.keys(files).map(name => ({ name, data: readFileSync(join(dir, name)) })) }
  })
}
/// The key that signs what is only tried: one for all checkouts of this computer, or none could replace the app of another, and it would go with the folder of a build. The first checkout to come brings the one it has.
const KEY = join(homedir(), '.config/bones/android-debug.keystore')
export async function debugKey(ctx, k, f = KEY, old = home('shared', 'debug.keystore')) {
  if (existsSync(f)) return f; mkdirSync(dirname(f), { recursive: true }); const made = `${f}.${process.pid}`
  if (existsSync(old)) copyFileSync(old, made); else await run(ctx, join(k.java, 'bin/keytool'), ['-genkeypair', '-keystore', made, '-storepass', 'android', '-keypass', 'android', '-alias', 'androiddebugkey', '-keyalg', 'RSA', '-keysize', '2048', '-validity', '10000', '-dname', 'CN=Android Debug,O=Android,C=US'], { what: 'the key for trying' })
  chmodSync(made, 0o600); try { linkSync(made, f) } catch (e) { if (e.code !== 'EEXIST') throw e } finally { rmSync(made, { force: true }) } return f // who came first keeps the place
}
const mb = n => `${(n / 1048576).toFixed(1)} MB`
const pages = libs => libs.filter(([, b]) => alignment(b) < PAGE).map(([n]) => n)

/// The .apk to try. It takes settings and can be looked into, so it is not for players.
const apk = (ctx, k, a, p, full) => step(ctx, 'sign', async () => {
  const f = home(a.game, `${a.game}.apk`), raw = f + '.raw', bad = pages(p.libs); if (bad.length) throw new Refusal(`${bad.join(', ')} cannot start on phones with memory pages of 16 KB`, 'link with -Wl,-z,max-page-size=16384')
  writeFileSync(raw, zip([...p.meta, { name: 'classes.dex', data: p.dex }, ...p.libs.map(([n, data]) => ({ name: `lib/${ABI}/${n}`, data, stored: true })), ...p.assets.map(e => ({ ...e, name: 'assets/' + e.name }))], PAGE))
  await run(ctx, join(k.tools, 'zipalign'), ['-c', '-P', '16', '4', raw], { what: 'zipalign -c -P 16 4' })
  await run(ctx, join(k.tools, WIN ? 'apksigner.bat' : 'apksigner'), ['sign', '--ks', await debugKey(ctx, k), '--ks-pass', 'pass:android', '--out', f, raw], { env: javaEnv(k), what: 'signing' }); rmSync(raw, { force: true }); rmSync(f + '.idsig', { force: true })
  return { file: f, text: `${rel(f)}: ${mb(statSync(f).size)}, ${a.name} ${a.version} (${a.build}), ${a.id}, signed with a key for trying${full ? '' : QUICK}` }
})
const QUICK = '\na QUICK build: it plays the same and is slower than what players get. For a judgement of speed: --full', whole = (ctx, a, f) => lock(`android-${a.game}`, f, { signal: ctx.signal })

// ---- the file for the store
const field = (n, v) => { const b = typeof v === 'number' ? Buffer.from([v]) : Buffer.isBuffer(v) ? v : Buffer.from(v); return typeof v === 'number' ? Buffer.from([n << 3, v]) : Buffer.concat([Buffer.from([n << 3 | 2, b.length]), b]) }
/// How Google Play shall make the packages: libraries unpacked and at pages of 16 KB. Fields of config.proto and files.proto of bundletool 1.18.3.
const bundleConfig = () => Buffer.concat([field(1, field(2, '1.18.3')), field(2, field(2, Buffer.concat([field(1, 1), field(2, 2)])))]), nativeTable = () => field(1, Buffer.concat([field(1, `lib/${ABI}`), field(2, field(1, field(1, 3)))]))
async function bundle(ctx, a) {
  const k = need(); return whole(ctx, a, async () => {
    const p = await parts(ctx, k, a, { store: true, full: true }), bad = pages(p.libs); if (bad.length) throw new Refusal(`${bad.join(', ')} cannot start on phones with memory pages of 16 KB`, 'link with -Wl,-z,max-page-size=16384')
    const own = process.env.BONES_UPLOAD_KEY, f = home(a.game, `${a.game}-${a.version}-${a.build}${own ? '' : '-debugkey'}.aab`)
    const files = [{ name: 'BundleConfig.pb', data: bundleConfig() }, ...p.meta.map(e => ({ ...e, stored: false, name: 'base/' + (e.name === 'AndroidManifest.xml' ? 'manifest/' : '') + e.name })), { name: 'base/dex/classes.dex', data: p.dex }, { name: 'base/native.pb', data: nativeTable() }, ...p.libs.map(([n, data]) => ({ name: `base/lib/${ABI}/${n}`, data })), ...p.assets.map(e => ({ ...e, name: 'base/assets/' + e.name }))]
    writeFileSync(f, zip(files, 1))
    if (own && !existsSync(own)) throw new Refusal('BONES_UPLOAD_KEY names a file that is not there', 'docs/PHONES_ANDROID.md, "Your key", has the command that makes one'); if (own && !process.env.BONES_UPLOAD_PASSWORD) throw new Refusal('the upload key needs its password', 'set BONES_UPLOAD_PASSWORD for this one command; it is written nowhere')
    const s = await exec(join(k.java, 'bin/jarsigner'), ['-keystore', own ?? await debugKey(ctx, k), '-storepass:env', 'KEYPASS', '-sigalg', 'SHA256withRSA', '-digestalg', 'SHA-256', f, own ? process.env.BONES_UPLOAD_ALIAS ?? 'upload' : 'androiddebugkey'], { env: { KEYPASS: own ? process.env.BONES_UPLOAD_PASSWORD : 'android' }, signal: ctx.signal }); if (s.code) { rmSync(f, { force: true }); throw new Refusal(`the file could not be signed\n${s.all.trim().split('\n').slice(-4).join('\n')}`, 'check BONES_UPLOAD_KEY, BONES_UPLOAD_ALIAS (else "upload") and BONES_UPLOAD_PASSWORD') }
    const icon = home(a.game, 'store-icon-512.png'); save(icon, square(await iconOf(ctx, a), 512, rgb(a.start))); return { file: f, icon, size: statSync(f).size, own: !!own }
  })
}

// ---- phones and emulators
const deviceHome = () => process.env.ANDROID_AVD_HOME ?? join(ROOT, 'build/phone/android/avd')
/// A phone or emulator as one asks it: `sh` runs a line in its shell and gives the text.
export class Device {
  constructor(k, serial, name = 'the phone') { this.k = k; this.serial = serial; this.name = name }
  adb(args, o = {}) { return exec(this.k.adb, ['-s', this.serial, ...args], { timeout: 60000, ...o }) }
  async sh(line, o) { const r = await this.adb(['shell', line], o); if (/device .*(offline|not found)|no devices/.test(r.err)) throw new Refusal(`${this.name} does not answer: ${r.err.trim()}`, 'look at: adb devices'); return r.all.trim() }
  async pid(id) { return +(await this.sh(`pidof ${id}`)).split(' ')[0] || 0 }
}
async function online(k) { return (await exec(k.adb, ['devices'], { timeout: 30000 })).out.split('\n').slice(1).map(l => l.trim().split(/\s+/)).filter(([s, how]) => s && how === 'device').map(([s]) => s) }
const emulated = s => s.startsWith('emulator-')
/// The device a command means: the named one, else the one that is connected, else an emulator of ours, which is made and started. An emulator keeps its name; that of a phone is its number, which nobody gets to read.
async function device(ctx, a) {
  const k = need('adb'), there = await online(k), phones = there.filter(s => !emulated(s)), want = a.device, names = new Map(there.map(s => [s, emulated(s) ? s : hide(called(s, phones), s)])), is = s => new Device(k, s, names.get(s)), one = there.find(s => want === s || want === names.get(s) || want === 'phone' && phones.length === 1 && s === phones[0]); if (one) return is(one)
  if (want && !/^[\w.-]+$/.test(want)) throw new Refusal(`"${want}" is no name of a device`); if (!want && there.length === 1) return is(there[0])
  if (!want && there.length) { const all = await Promise.all(there.map(async s => `${names.get(s)} (${(await is(s).sh('getprop ro.product.model')) || '?'})`)), other = names.get(there[0]); throw new Refusal(`more than one device is connected: ${all.join(', ')}`, `add --device ${other === 'the phone' ? 'phone' : other}`) }
  if (want === 'phone') throw new Refusal(phones.length ? `more than one phone is connected: ${phones.map(s => names.get(s)).join(', ')}` : 'no phone is connected', phones.length ? 'name one with --device' : 'plug it in, with USB debugging on')
  // An emulator that runs answers to its name, too.
  if (want) for (const s of there) if (emulated(s) && (await exec(k.adb, ['-s', s, 'emu', 'avd', 'name'], { timeout: 20000 })).out.split(/\r?\n/)[0] === want) return is(s)
  const s = await wake(ctx, k, want ?? 'bones'); return new Device(k, s, s)
}
/// Makes the emulator `name`, unless it is there, and starts it without a window. It goes on running until: adb emu kill
async function wake(ctx, k, name) {
  if (!k.emulator) throw new Refusal('no phone is connected, and there is no emulator', `connect a phone with USB debugging, or install the emulator. ${HOW}`); const avds = deviceHome(), ini = join(avds, `${name}.ini`), env = { ANDROID_HOME: k.sdk, ANDROID_SDK_ROOT: k.sdk, ANDROID_AVD_HOME: avds }
  if (!existsSync(ini)) {
    const im = join(k.sdk, 'system-images'), of = existsSync(im) ? readdirSync(im).sort((x, y) => y.localeCompare(x, 'en', { numeric: true })).flatMap(v => readdirSync(join(im, v)).map(t => join('system-images', v, t, ABI))).find(p => existsSync(join(k.sdk, p))) : null
    if (!of) throw new Refusal(`there is no emulator called ${name} and no system image to make one`, `install system-images;android-${TARGET};default;${ABI}. ${HOW}`); const d = join(avds, `${name}.avd`); mkdirSync(d, { recursive: true })
    writeFileSync(join(d, 'config.ini'), Object.entries({ 'AvdId': name, 'avd.ini.displayname': name, 'abi.type': ABI, 'hw.cpu.arch': 'arm64', 'hw.cpu.ncore': 4, 'hw.ramSize': 4096, 'hw.lcd.width': 1080, 'hw.lcd.height': 2400, 'hw.lcd.density': 420, 'hw.gpu.enabled': 'yes', 'hw.gpu.mode': 'host', 'hw.keyboard': 'no', 'hw.mainKeys': 'no', 'hw.initialOrientation': 'portrait', 'hw.audioOutput': 'yes', 'hw.camera.back': 'none', 'hw.camera.front': 'none', 'disk.dataPartition.size': '6G', 'image.sysdir.1': of + '/', 'tag.id': of.split(/[\\/]/)[2], 'PlayStore.enabled': 'no', 'fastboot.forceColdBoot': 'yes' }).map(([x, y]) => `${x}=${y}`).join('\n') + '\n'); writeFileSync(ini, `avd.ini.encoding=UTF-8\npath=${d}\ntarget=android-${TARGET}\n`)
  }
  const port = 5580 + 2 * (Math.random() * 40 | 0), log = join(avds, `${name}.log`), fd = openSync(log, 'w'), p = spawn(k.emulator, ['-avd', name, '-no-window', '-no-audio', '-no-boot-anim', '-no-metrics', '-no-snapshot', '-gpu', 'host', '-port', String(port)], { env: { ...process.env, ...env }, detached: true, stdio: ['ignore', fd, fd] }); closeSync(fd); p.unref(); let over = false; p.on('exit', () => { over = true }); p.on('error', () => { over = true })
  const s = `emulator-${port}`; for (let t0 = Date.now(); Date.now() - t0 < 300000;) { ctx.progress?.(`the emulator starts: ${Math.round((Date.now() - t0) / 1000)} s`); if (ctx.signal?.aborted) throw new Refusal('cancelled'); if ((await exec(k.adb, ['-s', s, 'shell', 'getprop sys.boot_completed'], { timeout: 20000 }).catch(() => ({ out: '' }))).out.trim() === '1') return s; if (over) break; await sleep(1000) }
  throw new Refusal(`the emulator ${name} did not start`, `its log:\n${readFileSync(log, 'utf8').trim().split('\n').slice(-6).join('\n')}`)
}
/// Puts the game on the phone. Where the app is there already and only its program or some of its files changed, just these are laid beside it: nothing is packed, signed or installed, and what the phone has compiled of its
/// shaders stays. `anew`: the whole app all the same. With --full nothing is ever laid beside it.
async function put(ctx, a, args, anew) {
  const k = need(), d = await step(ctx, 'phone', () => device(ctx, args)), note = noted('android', a.game, d.serial); return whole(ctx, a, async () => {
    const p = await parts(ctx, k, a, { full: args.full }), now = { shell: digest(...p.meta.flatMap(e => [e.name, e.data]), p.dex, p.libs[0][1]), program: digest(p.libs[1][1]), files: p.files }, was = !anew && note.get(), less = was && lacks(was, now), more = args.full && less && (less.program || less.files.length || laidOf(was)), kind = args.full ? '' : QUICK
    if (less && !more && await intact(d, a, was) && await step(ctx, 'send', () => beside(ctx, d, a, p, less, was, now))) { note.set({ ...now, there: was.there, base: was.base }); const l = [less.program && 'its program', ...less.files].filter(Boolean); return { d, laid: now.program !== was.base.program, text: `${a.name} is on ${d.name}; ${l.length ? `sent only ${l.slice(0, 5).join(', ')}${l.length > 5 ? ` and ${l.length - 5} more` : ''}` : 'nothing had changed'}${kind}` } }
    const b = await apk(ctx, k, a, p, args.full), r = await step(ctx, 'install', () => d.adb(['install', '-r', '-d', b.file], { timeout: 300000, signal: ctx.signal })); note.set(null)
    if (/INSTALL_FAILED_UPDATE_INCOMPATIBLE/.test(r.all)) throw new Refusal(`${a.id} is on ${d.name} already, signed with another key: by another computer, or by a checkout from before all shared one`, `take it off, with all it has saved: adb ${d.name === 'the phone' ? '-d' : `-s ${emulated(d.serial) ? d.serial : 'ITS_NUMBER'}`} uninstall ${a.id}. Or put the key it was signed with, build/phone/android/shared/debug.keystore of that checkout, in the place of ${KEY.replace(homedir(), '~')}`)
    if (r.code || /Failure/.test(r.all)) throw new Refusal(`${d.name} did not take the app\n${r.all.trim().split('\n').slice(-3).join('\n')}`); note.set({ ...now, there: await d.sh(`pm path ${a.id}`), base: { program: now.program, files: now.files } }); return { d, text: b.text }
  })
}
// What lies beside an app that was installed as `was.base` and is `was` by now, as `ls` names it.
const laidOf = was => [Object.keys(was.files).some(f => was.files[f] !== was.base.files[f]) && 'code_cache/fresh', was.program !== was.base.program && 'code_cache/libmain.so'].filter(Boolean).join('\n')
/// Whether the phone still has what our note says: the same install, and what was laid beside it. That goes when somebody clears the app's data, and the app is as it was installed again.
export async function intact(d, a, was) {
  const l = await d.sh(`pm path ${a.id}; run-as ${a.id} ls -d code_cache/fresh code_cache/libmain.so 2>/dev/null`), of = (t, w) => t.split('\n').map(s => s.trim()).filter(s => s.startsWith(w)).sort().join('\n')
  return of(l, 'package:') === of(was.there, 'package:') && of(l, 'code_cache/') === laidOf(was)
}
/// Lays a new program and changed files beside the app (GameActivity.java looks there), as the app's own user. The system empties that folder at every install. False when the phone does not allow it.
export async function beside(ctx, d, a, p, less, was, now) {
  if (!less.program && !less.files.length) return true; const from = home(a.game, 'beside'), to = `/data/local/tmp/bones-${a.game}`, own = Object.keys(now.files).filter(f => now.files[f] !== was.base.files[f]), back = now.program === was.base.program
  gather(p.dir, less.files.length ? own : [], join(from, 'fresh')); rmSync(join(from, 'libmain.so'), { force: true }); if (less.program && !back) writeFileSync(join(from, 'libmain.so'), p.libs[1][1])
  await d.sh(`rm -rf ${to}`); await run(ctx, d.k.adb, ['-s', d.serial, 'push', from, to])
  // Android loads a program from there only when nobody may write to it.
  const act = [less.program && (back ? 'rm -f code_cache/libmain.so' : `cp ${to}/libmain.so code_cache/new.so && chmod 500 code_cache/new.so && mv -f code_cache/new.so code_cache/libmain.so`), less.files.length && `rm -rf code_cache/fresh${own.length ? ` && cp -R ${to}/fresh code_cache/fresh` : ''}`].filter(Boolean).join(' && ')
  const r = await d.sh(`run-as ${a.id} sh -c ${quoted(`mkdir -p code_cache && ${act} && echo laid`)}; rm -rf ${to}`, { timeout: 120000 }); return /^laid$/m.test(r)
}
const quoted = s => `'${String(s).replaceAll("'", `'\\''`)}'`
const inFiles = (id, f) => `/data/user/0/${id}/files/${f}`
/// Starts the app anew. A game with an agent opens its link, and is then a running game like any other: `bones state`, `look`, `play` and `log` speak to it.
async function begin(ctx, a, args, anew) {
  const { d, laid, text } = await put(ctx, a, args, anew), linked = hasAgent(a.game), id = `${a.game}-${randomBytes(3).toString('hex')}`, token = randomBytes(24).toString('hex'), set = { ...(args.env ?? {}), ...(linked ? { BONES_LINK: `@${id}`, BONES_LINK_TOKEN: token } : {}) }; for (const r of Runs.list(ctx.session)) if (r.phone && r.game === a.game) Runs.stop(ctx.session, r)
  if (Object.entries(set).some(([k, v]) => /[\n=]/.test(k) || /\n/.test(v))) throw new Refusal('a setting may not hold a line break'); await d.sh(`input keyevent KEYCODE_WAKEUP; wm dismiss-keyguard${emulated(d.serial) ? '; settings put secure immersive_mode_confirmations confirmed; settings put system screen_off_timeout 1800000' : ''}`) // the hint of the system about full screens would lie over the game
  writeFileSync(home(a.game, 'since'), await d.sh('date "+%m-%d %H:%M:%S.000"'))
  const r = await step(ctx, 'start', () => d.sh(`am start -S -W -n ${a.id}/${ACTIVITY} --es bones ${quoted(Object.entries(set).map(([k, v]) => `${k}=${v}`).join('\n'))}`)), ms = /TotalTime: (\d+)/.exec(r)?.[1]; if (/Error/.test(r)) throw new Refusal(`${a.id} did not start\n${r}`)
  if (laid && /the program beside the app: /.test(await said(d, a, 200))) { ctx.say?.('the phone takes no new program beside the app, so it is installed whole'); return begin(ctx, a, args, true) }
  let pid = 0; for (let i = 0; i < 20 && !(pid = await d.pid(a.id)); i++) await sleep(100); if (!pid) throw new Refusal(`${a.name} ended at once`, `its log:\n${await said(d, a, 30)}`)
  if (linked) {
    // The program that hears the log is the run's process: it ends with the app.
    const dir = mkdtempSync(join(tmpdir(), 'bones-')), sock = join(dir, 's'), log = ctx.session.path('logs', id + '.log'), save = ctx.session.path('save', id, 'x').slice(0, -2); mkdirSync(save, { recursive: true }); await run(ctx, d.k.adb, ['-s', d.serial, 'forward', `localfilesystem:${sock}`, `localabstract:${id}`])
    const fd = openSync(log, 'w', 0o600), p = spawn(d.k.adb, ['-s', d.serial, 'shell', `logcat -v raw -s bones --pid=${pid} & L=$!; while [ -d /proc/${pid} ]; do sleep 1; done; sleep 1; kill $L`], { stdio: ['ignore', fd, fd], detached: true }); closeSync(fd); p.unref()
    Runs.keep(ctx.session, { id, game: a.game, pid: p.pid, sock, token, log, dir, save, web: false, blind: false, window: true, linked: true, started: Date.now(), env: set, phone: { adb: d.k.adb, serial: d.serial, id: a.id, at: inFiles(a.id, 'shot.png') } })
    // The first start after an install compiles every shader; a picture taken before that would show nothing.
    await step(ctx, 'load', async () => { for (const t0 = Date.now(); ;) {
      // Before the game listens, adb takes a call and drops it.
      try { const r = Runs.find(ctx.session, id); if (!r) throw new Refusal(`${a.name} ended while it loaded`, `its log:\n${await said(d, a, 30)}`); await using(r, async l => { for (let n = 0; n < 200 && !((await l.ask('state', { timeout: 300000 })).tick > 30); n++) await sleep(50) }); break } catch (e) { if (!e.gone && !/before it could be reached/.test(e.message) || !await d.pid(a.id) || Date.now() - t0 > 300000 || ctx.signal?.aborted) throw e; await sleep(100) }
    } })
  }
  return { d, linked, text: `${text}\nstarted on ${d.name}${ms ? `, its window stood after ${ms} ms` : ''}${linked ? `; bones state, look, play and log speak to it, too` : ''}` }
}
/// What the game and the system said about it since it was started last.
async function said(d, a, lines) {
  const f = home(a.game, 'since'), t = await d.sh(`logcat -d -v tag ${existsSync(f) ? `-T '${readFileSync(f, 'utf8').trim()}' ` : ''}-s bones:V SDL:W AndroidRuntime:E DEBUG:F libc:F`, { timeout: 60000 }), all = t.split('\n').filter(l => !/^-+ beginning|s_glBindAttribLocation|ANDROID: Parsing APK/.test(l)); return all.slice(-lines).map(l => l.replace(/^I\/bones\s*: ?/, '')).join('\n')
}
/// Whether the game has the screen: no other app, no lock screen and no window of the system lies in front.
export const front = async (d, a) => [...(await d.sh('dumpsys window | grep mCurrentFocus')).matchAll(/mCurrentFocus=Window\{[^}]*\s([^\s/]+)\/[^}]*\}/g)].some(m => m[1] === a.id)
/// Refuses unless the game is in front. `bring`: brings it there first, as it is.
async function facing(d, a, bring) {
  if (bring && !await front(d, a)) { await d.sh(`input keyevent KEYCODE_WAKEUP; wm dismiss-keyguard; am start -n ${a.id}/${ACTIVITY}`); for (let i = 0; i < 30 && !await front(d, a); i++) await sleep(100) }
  if (!await front(d, a)) { const up = await d.pid(a.id); throw new Refusal(`${a.name} ${up ? 'is not in front' : 'does not run'} on ${d.name}, so nothing is touched or filmed`, up ? 'unlock the phone and open the game there, or start it again' : `tools/bones phone start ${a.game} --system android; why it ended: tools/bones phone log ${a.game} --system android`) }
}
/// What the screen shows, with everything of the system that lies over the game. Nothing of a phone is kept that was taken while something else was in front.
async function film(ctx, d, a, out) {
  await facing(d, a); const f = shotFile(ctx, a, out, 'android'), p = await new Promise((ok, no) => { const c = spawn(d.k.adb, ['-s', d.serial, 'exec-out', 'screencap', '-p'], { stdio: ['ignore', 'pipe', 'ignore'] }), l = []; c.stdout.on('data', x => l.push(x)); c.on('error', no); c.on('close', () => ok(Buffer.concat(l))) })
  const at = p.indexOf(Buffer.from([137, 80, 78, 71])); if (at < 0) throw new Refusal(`${d.name} gave no picture`); await facing(d, a); writeFileSync(f, p.subarray(at)); return f
}
const seen = async (ctx, d, a, out, text = '') => { const f = await film(ctx, d, a, out), im = load(f), s = suspicious(im); return { ok: !s, images: [f], text: `${text ? text + '\n' : ''}${rel(f)}: ${im.w}x${im.h}${s ? `\n${s}` : ''}` } }

// ---- input, as the system gives it to an app: fingers on the glass, keys, a gamepad
const CODES = { 40: 'ENTER', 41: 'ESCAPE', 42: 'DEL', 43: 'TAB', 44: 'SPACE', 45: 'MINUS', 46: 'EQUALS', 54: 'COMMA', 55: 'PERIOD', 56: 'SLASH', 73: 'INSERT', 74: 'MOVE_HOME', 75: 'PAGE_UP', 76: 'FORWARD_DEL', 77: 'MOVE_END', 78: 'PAGE_DOWN', 79: 'DPAD_RIGHT', 80: 'DPAD_LEFT', 81: 'DPAD_DOWN', 82: 'DPAD_UP', 224: 'CTRL_LEFT', 225: 'SHIFT_LEFT', 226: 'ALT_LEFT', 227: 'META_LEFT', 228: 'CTRL_RIGHT', 229: 'SHIFT_RIGHT', 230: 'ALT_RIGHT', 231: 'META_RIGHT' }
for (const [n, c] of Object.entries(KEYS)) if (/^([a-z0-9]|f\d+)$/.test(n)) CODES[c] = n.toUpperCase()
const BUTTONS = ['BTN_SOUTH', 'BTN_EAST', 'BTN_WEST', 'BTN_NORTH', 'BTN_SELECT', 'BTN_MODE', 'BTN_START', 'BTN_THUMBL', 'BTN_THUMBR', 'BTN_TL', 'BTN_TR', null, null, null, null], AXES = ['ABS_X', 'ABS_Y', 'ABS_Z', 'ABS_RZ', 'ABS_BRAKE', 'ABS_GAS']
export const MORE = `On a phone also: swipe x y x2 y2 [0.5s] | finger 1 down x y ... finger 1 to x y [0.5s] ... finger 1 up (several at once) | back | away 3s (another app in front, then back) | turn left, turn right, turn upright`
/// Steps as [{ at (ms), sh | finger | pad }], and how long they take. Without a device, so that a test can read it. iphone.mjs reads the same words: beside `sh` stands what it needs of a step.
export function steps(text) {
  const out = []; let t = 0; const at = {}, ms = (w, d) => compile(`wait ${w ?? d}`).frames * 1000 / 60, num = w => { if (!/^-?\d+(\.\d+)?$/.test(w ?? '')) throw new Refusal(`"${w ?? ''}" is not a number`, MORE); return Math.round(+w) }
  const add = (o, d = 0) => { out.push({ at: Math.round(t + d), ...o }) }
  for (const s of split(text)) {
    const w = s.split(/\s+/), v = w[0].toLowerCase()
    if (v === 'swipe') { const n = ms(w[5], '0.3s'); const at = [1, 2, 3, 4].map(i => num(w[i])); add({ sh: `input swipe ${at.join(' ')} ${Math.round(n)}`, swipe: [...at, Math.round(n)] }); t += n + 100 }
    else if (v === 'back') { add({ sh: 'input keyevent BACK' }); t += 200 }
    else if (v === 'away') { const n = ms(w[1], '3s'); add({ sh: 'input keyevent HOME', away: n }); add({ sh: 'BRING' }, n); t += n + 1000 }
    else if (v === 'turn') { const r = { upright: 0, left: 1, right: 3 }[w[1]]; if (r === undefined) throw new Refusal(`"${s}" is no turn`, MORE); add({ sh: `settings put system accelerometer_rotation 0; settings put system user_rotation ${r}`, turn: r, way: w[1] }); t += 1500 }
    else if (v === 'finger') {
      const i = num(w[1]), how = w[2]; if (i < 1 || i > 10) throw new Refusal('fingers are 1 to 10'); if (how === 'down') { at[i] = [num(w[3]), num(w[4])]; add({ finger: i, x: at[i][0], y: at[i][1], new: true }); t += 34 }
      else if (!at[i]) throw new Refusal(`finger ${i} is not down`, MORE)
      else if (how === 'to') { const n = ms(w[5], '0.2s'), [x, y] = at[i], X = num(w[3]), Y = num(w[4]), k = Math.max(1, Math.round(n / 16)); for (let j = 1; j <= k; j++) add({ finger: i, x: Math.round(x + (X - x) * j / k), y: Math.round(y + (Y - y) * j / k) }, n * j / k); at[i] = [X, Y]; t += n }
      else if (how === 'up') { delete at[i]; add({ finger: i, up: true }); t += 34 } else throw new Refusal(`"${s}" is not a step`, MORE)
    } else {
      const { events, frames } = compile(s), down = new Map(); let text = ''; const when = e => e.t * 1000 / 60
      for (const e of events) {
        if (e.kind === EV.text) { text += String.fromCodePoint(e.code); continue }
        if (e.kind === EV.down) down.set(e.code, e); else if (e.kind === EV.up) { const b = down.get(e.code), c = CODES[e.code]; if (!b) throw new Refusal('on a phone "down" and "up" must stand in one step', 'write: hold W+Shift 2s'); if (!c) throw new Refusal('an Android keyboard has no such key'); add({ sh: `input keyevent --duration ${Math.max(20, Math.round(when(e) - when(b)))} ${c}` }, when(b)); down.delete(e.code) }
        else if (e.kind === EV.touch || e.kind === EV.press) add({ sh: `input tap ${Math.round(e.x)} ${Math.round(e.y)}`, tap: [Math.round(e.x), Math.round(e.y)] }, when(e))
        else if (e.kind === EV.pad) add({ pad: [e.code, e.x] }, when(e)); else if (e.kind === EV.axis) add({ axis: [e.code, e.x] }, when(e))
        else if (e.kind === EV.delta || e.kind === EV.wheel) throw new Refusal(`"${s}" needs a mouse, which a phone does not have`, 'write a swipe')
      }
      if (v === 'move') throw new Refusal(`"${s}" needs a mouse, which a phone does not have`, 'write a swipe'); if (down.size) throw new Refusal('on a phone "down" and "up" must stand in one step', 'write: hold W+Shift 2s'); if (/[^\x20-\x7e]/.test(text)) throw new Refusal('the system types only letters of a plain keyboard', 'tap the keys on the screen for others'); if (text) add({ sh: `input text ${quoted(text.replaceAll('%', '\\%').replaceAll(' ', '%s'))}`, text })
      t += frames * 1000 / 60
    }
  }
  if (Object.keys(at).length) throw new Refusal(`finger ${Object.keys(at)[0]} is still down at the end`, 'write: finger 1 up'); return { list: out, ms: Math.round(t) }
}
/// Fingers and gamepads as lines for `uinput`, the program of Android that plays a device: [text, true when it is needed].
export function gadgets(list, { w, h, turned = 0 }) {
  const touch = list.some(e => e.finger), pad = list.some(e => e.pad || e.axis), out = [], say = o => out.push(JSON.stringify(o)); if (!touch && !pad) return ['', false]; const LEAD = 1500
  const abs = (code, max, min = 0) => ({ code, info: { value: 0, minimum: min, maximum: max, fuzz: 0, flat: 0, resolution: 0 } })
  if (touch) say({ id: 1, command: 'register', name: 'Bones fingers', vid: 1, pid: 1, bus: 'usb', configuration: [{ type: 'UI_SET_EVBIT', data: ['EV_KEY', 'EV_ABS'] }, { type: 'UI_SET_KEYBIT', data: ['BTN_TOUCH'] }, { type: 'UI_SET_ABSBIT', data: ['ABS_MT_SLOT', 'ABS_MT_POSITION_X', 'ABS_MT_POSITION_Y', 'ABS_MT_TRACKING_ID'] }, { type: 'UI_SET_PROPBIT', data: ['INPUT_PROP_DIRECT'] }], abs_info: [abs('ABS_MT_SLOT', 10), abs('ABS_MT_POSITION_X', w - 1), abs('ABS_MT_POSITION_Y', h - 1), abs('ABS_MT_TRACKING_ID', 65535)] })
  // An Xbox pad: every Android has its layout.
  if (pad) say({ id: 2, command: 'register', name: 'Xbox Wireless Controller', vid: 0x045e, pid: 0x02fd, bus: 'bluetooth', configuration: [{ type: 'UI_SET_EVBIT', data: ['EV_KEY', 'EV_ABS'] }, { type: 'UI_SET_KEYBIT', data: BUTTONS.filter(Boolean) }, { type: 'UI_SET_ABSBIT', data: [...AXES, 'ABS_HAT0X', 'ABS_HAT0Y'] }], abs_info: [...AXES.map((c, i) => i < 4 ? abs(c, 32767, -32768) : abs(c, 1023)), abs('ABS_HAT0X', 1, -1), abs('ABS_HAT0Y', 1, -1)] })
  for (const id of [touch && 1, pad && 2].filter(Boolean)) say({ id, command: 'delay', duration: LEAD }); const now = { 1: 0, 2: 0 }, on = new Set(); let turn = turned, serial = 1
  for (const e of [...list].sort((a, b) => a.at - b.at)) {
    if (e.turn !== undefined) turn = e.turn; if (!e.finger && !e.pad && !e.axis) continue; const id = e.finger ? 1 : 2, ev = []; if (e.at > now[id]) { say({ id, command: 'delay', duration: e.at - now[id] }); now[id] = e.at }
    if (e.finger) { ev.push('EV_ABS', 'ABS_MT_SLOT', e.finger - 1); if (e.up) { ev.push('EV_ABS', 'ABS_MT_TRACKING_ID', -1); on.delete(e.finger); if (!on.size) ev.push('EV_KEY', 'BTN_TOUCH', 0) } else { const [x, y] = turn === 1 ? [w - 1 - e.y, e.x] : turn === 3 ? [e.y, h - 1 - e.x] : turn === 2 ? [w - 1 - e.x, h - 1 - e.y] : [e.x, e.y]; if (e.new) { ev.push('EV_ABS', 'ABS_MT_TRACKING_ID', serial++); if (!on.size) ev.push('EV_KEY', 'BTN_TOUCH', 1); on.add(e.finger) } ev.push('EV_ABS', 'ABS_MT_POSITION_X', x, 'EV_ABS', 'ABS_MT_POSITION_Y', y) } }
    else if (e.pad) { const [b, v] = e.pad; if (b >= PADS.length) throw new Refusal('on a phone one gamepad can be played'); if (BUTTONS[b]) ev.push('EV_KEY', BUTTONS[b], v); else ev.push('EV_ABS', b < 13 ? 'ABS_HAT0Y' : 'ABS_HAT0X', v ? (b === 11 || b === 13 ? -1 : 1) : 0) }
    else { const [c, v] = e.axis; if (c >= AXES.length) throw new Refusal('on a phone one gamepad can be played'); ev.push('EV_ABS', AXES[c], Math.round(v * (c < 4 ? 32767 : 1023))) }
    say({ id, command: 'inject', events: [...ev, 'EV_SYN', 'SYN_REPORT', 0] })
  }
  for (const id of [touch && 1, pad && 2].filter(Boolean)) say({ id, command: 'delay', duration: 300 }); return [out.join('\n') + '\n', true]
}
async function act(ctx, d, a, text, front = `${a.id}/${ACTIVITY}`) {
  const { list, ms } = steps(text), size = /(?:Override|Physical) size: (\d+)x(\d+)(?!.*size)/s.exec(await d.sh('wm size')), turned = +(/mCurrentRotation=ROTATION_(\d+)/.exec(await d.sh('dumpsys window displays | grep -m1 mCurrentRotation'))?.[1] ?? 0) / 90, [lines, wanted] = gadgets(list, { w: +size[1], h: +size[2], turned }), lead = wanted ? 1500 : 0
  // One line for the shell of the phone: every step waits for its own time.
  const sh = [...(wanted ? [`uinput /data/local/tmp/bones.json &`] : []), ...list.filter(e => e.sh).map(e => `(sleep ${((e.at + lead) / 1000).toFixed(3)}; ${e.sh === 'BRING' ? `am start -n ${front} >/dev/null` : e.sh}) &`), `sleep ${((ms + lead) / 1000).toFixed(3)}; wait`].join('\n')
  if (wanted) { const f = home(a.game, 'input.json'); writeFileSync(f, lines); await run(ctx, d.k.adb, ['-s', d.serial, 'push', f, '/data/local/tmp/bones.json']) }
  const r = await d.sh(sh, { timeout: ms + 60000, signal: ctx.signal }); if (/Exception|Error/.test(r)) throw new Refusal(`the phone did not take the input\n${r.split('\n').slice(0, 4).join('\n')}`)
}

// ---- a page in Chrome (phone-web.mjs)
const CHROME = 'com.android.chrome/com.google.android.apps.chrome.Main'
/// Speaks to Chrome on the phone as its own tools for makers do. Only the one page that we opened is ever named: which others are open is not asked.
async function chrome(ctx, d, f) {
  const port = +(await run(ctx, d.k.adb, ['-s', d.serial, 'forward', 'tcp:0', 'localabstract:chrome_devtools_remote'])).out.trim(), there = () => fetch(`http://127.0.0.1:${port}/json/version`, { signal: AbortSignal.timeout(5000) }).then(r => r.json()).catch(() => null); let ws
  try {
    let v = await there(); if (!v) { await d.sh(`am start -n ${CHROME}`); for (let i = 0; i < 50 && !(v = await there()); i++) await sleep(200) } if (!v) throw new Refusal('Chrome on the phone does not answer', 'open Chrome there once and go past its first questions')
    const waits = new Map(); let id = 0; ws = new WebSocket(v.webSocketDebuggerUrl); await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = () => no(new Refusal('Chrome on the phone took no connection', 'the same command again')) })
    ws.onmessage = e => { const m = JSON.parse(e.data), w = waits.get(m.id); if (!w) return; waits.delete(m.id); m.error ? w[1](new Refusal(`Chrome on the phone: ${m.error.message}`)) : w[0](m.result) }; ws.onclose = () => { for (const w of waits.values()) w[1](new Refusal('Chrome on the phone hung up', 'the same command again')) }
    const ask = (method, params = {}, sessionId) => new Promise((ok, no) => { waits.set(++id, [ok, no]); ws.send(JSON.stringify({ id, method, params, sessionId })) })
    return await f(ask, async tab => { const { sessionId: s } = await ask('Target.attachToTarget', { targetId: tab, flatten: true }); return (m, p) => ask(m, p, s) })
  } finally { ws?.close(); await d.adb(['forward', '--remove', `tcp:${port}`]) }
}
/// A page may take the whole screen and lie on its side only after a finger has touched it, so it is told as if one had. Each new page forgets it.
const wide = (tab, a) => a.orientation === 'any' ? null : tab('Runtime.evaluate', { userGesture: true, awaitPromise: true, expression: `(async()=>{if(!document.fullscreenElement)await document.documentElement.requestFullscreen({navigationUI:'hide'});await screen.orientation.lock('${a.orientation}')})().catch(e=>console.warn('the screen stays as it is: '+e.message))` })
const awake = d => d.sh('input keyevent KEYCODE_WAKEUP; wm dismiss-keyguard')
export const page = {
  async open(ctx, a, args, note, { path, port }) {
    const d = await device(ctx, args); await run(ctx, d.k.adb, ['-s', d.serial, 'reverse', `tcp:${PORT}`, `tcp:${port}`]); await awake(d); await d.sh(`am start -n ${CHROME}`)
    return chrome(ctx, d, async (ask, to) => {
      if (note.tab) await ask('Target.closeTarget', { targetId: note.tab }).catch(() => {}); const { targetId: tab } = await ask('Target.createTarget', { url: 'about:blank' }), t = await to(tab)
      await t('Page.enable'); await t('Page.bringToFront'); await t('Page.navigate', { url: `http://localhost:${PORT}${path}` }); await wide(t, a); return { tab }
    })
  },
  read: steps,
  /// Brings our page to the front as it is.
  async show(ctx, a, args, note) { const d = await device(ctx, args); await awake(d); await d.sh(`am start -n ${CHROME}`); await chrome(ctx, d, async (ask, to) => (await to(note.tab))('Page.bringToFront')) },
  async again(ctx, a, args, note, there) { for (let i = 0; i < 200 && !await there(); i++) await sleep(50); const d = await device(ctx, args); await awake(d); await chrome(ctx, d, async (ask, to) => wide(await to(note.tab), a)) },
  async film(ctx, a, args, note, file, todo) {
    const d = await device(ctx, args); await awake(d); await chrome(ctx, d, async (ask, to) => {
      // The page still calls itself seen when the home screen lies over Chrome, so the phone is asked, too.
      const t = await to(note.tab), seen = async () => await front(d, { id: CHROME.split('/')[0] }) && (await t('Runtime.evaluate', { expression: 'document.visibilityState==="visible"&&document.hasFocus()' })).result.value, sure = async () => { if (!await seen()) throw new Refusal('our page is not in front on the phone, so nothing is touched or filmed', 'look at the phone, or give the start again') }
      await t('Page.bringToFront'); if (!await seen()) await d.sh(`am start -n ${CHROME}`); for (let i = 0; i < 40 && !await seen(); i++) await sleep(50); await sure()
      if (todo) { await act(ctx, d, a, todo, CHROME); await sleep(200) } const { data } = await t('Page.captureScreenshot', { format: 'png' }); await sure(); writeFileSync(file, Buffer.from(data, 'base64')) // the page alone, and nothing of the phone that lies over it
    })
  },
  async close(ctx, args, note) { const d = await device(ctx, args); if (note.tab) await chrome(ctx, d, ask => ask('Target.closeTarget', { targetId: note.tab }).catch(() => {})); await d.adb(['reverse', '--remove', `tcp:${PORT}`]) }
}

// ---- what a store asks
/// Lines of [mark, text]: '+' is well, '-' stands in the way of a store, '?' is a question only the maker can answer.
export function judge(a, { own = !!process.env.BONES_UPLOAD_KEY, icon = a.icon && load(a.icon) } = {}) {
  const l = [], say = (ok, yes, no) => l.push(ok ? ['+', yes] : ['-', no]), has = w => a.given.has(w), f = rel(a.file)
  say(has('id'), `id ${a.id}: it can never change once the game is in the store`, `id: ${f} names none, and ${a.id} is only for trying. Write: id com.yourname.${a.game.replaceAll('_', '')}`)
  say(has('name'), `name ${a.name}`, `name: ${f} names none, and "${a.name}" is made from the folder`)
  say(has('version') && has('build'), `version ${a.version}, build ${a.build}: every file for the store needs a higher build`, `version and build: write "version 1.0" and "build 1" in ${f}; the build must grow with every file for the store`)
  say(icon && icon.w === icon.h && icon.w >= 512, 'icon', icon ? `icon: ${icon.w}x${icon.h}; the store needs a square of 512 or more` : `icon: there is no games/${a.game}/icon.png; until then a picture of the game stands in`)
  say(own, 'your upload key signs it', 'key: a key for trying signs it, which the store refuses. Your own: docs/PHONES_ANDROID.md, "Your key"')
  l.push(['+', `Android ${MIN} (9) and newer, made for ${TARGET} (16), which the store asks since 31 August 2026; 64 bit only; libraries for memory pages of 16 KB`], ['+', a.online || a.asks || a.tells || a.unread?.length ? `permission: INTERNET, because the game ${a.online ? 'builds on net' : a.asks ? 'asks a site (plat.Ask)' : a.tells ? 'has an address in its TELLS' : 'may have an address in its TELLS'}` : 'no permissions'])
  if (a.unread?.length) l.push(['?', `data safety: ${unread(a)}. If there is an address in it, declare Crash logs, Diagnostics and App interactions: collected, not shared, for Analytics, optional, encrypted on the way`])
  if (a.tells) l.push(['?', 'data safety: the game has an address in its TELLS, so declare Crash logs, Diagnostics and App interactions: collected, not shared, for Analytics, optional (the player is asked), encrypted on the way. More, if your own events tell more or you keep addresses'])
  l.push(['?', a.online || a.asks ? 'data safety: the game speaks to others over the network. Say in the store what your servers keep: names, texts, addresses' : a.tells || a.unread?.length ? '' : 'data safety: no data is collected or shared, unless you added something. Bones sends nothing unless you give an address and the player says yes'], ['?', 'in the Play Console by hand: privacy policy (an address on the web), age rating, target audience, description, two or more pictures, a banner of 1024x500'])
  return l.filter(x => x[1])
}
const report = (a, l) => l.map(([m, t]) => `${{ '+': 'ok  ', '-': 'todo', '?': 'you ' }[m]} ${t}`).join('\n')

export const does = {
  async check(ctx, a) { const k = kit(), m = missing(k); return { ok: !m.length, text: `${m.length ? m.map(t => `missing: ${t}`).join('\n') + `\nDo: ${HOW}` : `ok   everything to build is there (${k.sdk.split('/').pop()}, build-tools ${k.tools.split('/').pop()}, NDK ${k.ndk.split('/').pop()})`}${k.emulator || !k.sdk ? '' : '\nno emulator: a phone with USB debugging does, too'}\n\nFor Google Play:\n${report(a, judge(a))}` } },
  async build(ctx, a) { const k = need(); return whole(ctx, a, async () => ({ text: (await apk(ctx, k, a, await parts(ctx, k, a, { full: true }), true)).text })) },
  async install(ctx, a, args) { const { d, text } = await put(ctx, a, args); return { text: `${text}\ninstalled on ${d.name}` } },
  async start(ctx, a, args) { return { text: (await begin(ctx, a, args)).text } },
  async stop(ctx, a, args) { const d = await device(ctx, args); await d.sh(`am force-stop ${a.id}`); for (const r of Runs.list(ctx.session)) if (r.phone && r.game === a.game) { await d.adb(['forward', '--remove', `localfilesystem:${r.sock}`]); Runs.stop(ctx.session, r) } return { text: `${a.name} is stopped on ${d.name}` } },
  async picture(ctx, a, args) { return seen(ctx, await device(ctx, args), a, args.out) },
  // A game without a link cannot be asked whether it plays yet.
  async play(ctx, a, args) { steps(args.play); let d = await device(ctx, args), text = ''; if (!await d.pid(a.id)) { let linked; ({ d, linked, text } = await begin(ctx, a, args)); if (!linked) await sleep(3000) } await facing(d, a, true); await act(ctx, d, a, args.play); await sleep(200); return seen(ctx, d, a, args.out, text) },
  async log(ctx, a, args) { const d = await device(ctx, args); return { text: await said(d, a, args.lines ?? 40) || 'the log is empty' } },
  async store(ctx, a) {
    const b = await bundle(ctx, a), l = judge(a, { own: b.own }), todo = l.filter(([m]) => m === '-').length; if (b.size > 200 * 1048576) l.unshift(['-', `size: ${mb(b.size)}, and the store takes 200 MB`])
    return { ok: !todo, text: `${rel(b.file)}: ${mb(b.size)}${b.own ? '' : ', signed with a key for trying'}\n${rel(b.icon)}: the icon for the page in the store\n${report(a, l)}\n${todo ? `${todo} thing${todo > 1 ? 's' : ''} to do before the store takes it. ` : ''}Nothing was uploaded.` }
  }
}
