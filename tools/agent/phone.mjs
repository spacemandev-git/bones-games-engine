// `bones phone DO GAME --system ios|android`: a game as an app. What it says about itself stands in games/NAME/phone.txt, for both systems; each system has a file of its own
// (ios.mjs, android.mjs) that exports `does`: one function (ctx, about, args) for each word of DO, answering { text, images?, ok? } like any operation.
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { dirname, join } from 'node:path'
import { ROOT, Refusal, exec, game, output, rel } from './core.mjs'
import { sending } from './tells.mjs'
import { madeOf } from './build.mjs'
import { HELP } from './script.mjs'

export const DO = ['check', 'build', 'install', 'start', 'stop', 'picture', 'play', 'log', 'store'], SYSTEMS = ['ios', 'android'], TURNS = ['landscape', 'portrait', 'any']
const WORDS = {
  name: [/^[^\x00-\x1f<>&"\\]{1,30}$/, 'at most 30 signs, without < > & " and \\'],
  id: [/^[a-zA-Z][a-zA-Z0-9]*(\.[a-zA-Z][a-zA-Z0-9]*)+$/, 'words of letters and digits with dots between, such as com.example.lantern: both stores take only these'],
  version: [/^\d{1,4}(\.\d{1,4}){0,2}$/, 'up to three numbers with dots between, such as 1.0'],
  build: [/^[1-9]\d{0,8}$/, 'a whole number, one more for every file that goes to a store'],
  orientation: [/^(landscape|portrait|any)$/, TURNS.join(', ')],
  icon: [/^[\w./ -]+\.png$/, 'a PNG file in the folder of the game'],
  start: [/^#[0-9a-fA-F]{6}$/, 'a colour, such as #0b0b10'],
  start_picture: [/^[\w./ -]+\.png$/, 'a PNG file in the folder of the game'],
  encryption: [/^(none|standard)$/, 'none, or standard for a game with rooms or servers (package net): docs/PHONES.md says what a store asks then']
}
const at = n => ['games', 'engine', 'organs', 'grafts'].map(d => join(ROOT, d, n, 'package.blood')).find(f => existsSync(f))
/// The packages a game builds on, near and far.
export function builtOn(g) {
  const seen = new Set()
  const go = n => { const f = !seen.has(n) && at(n); if (!f) return; seen.add(n); for (const [, d] of readFileSync(f, 'utf8').replace(/^\s*\/\/.*$/gm, '').matchAll(/Dep\s*\{\s*name:\s*"(\w+)"/g)) go(d) }
  go(g); seen.delete(g); return seen
}
/// The C that a game and its packages bring for `system`, a word of `Ffi` in package.blood: { files: [[path, flags]], libs }. A phone has no word of its own there, so Android takes what stands for Linux and iOS that for
/// macOS. What stands in `common` the compiler takes itself, and the C of `plat` and `rhi` the makers of apps know.
export function cOf(packages, system) {
  const files = [], libs = new Set(); for (const f of packages) {
    const t = readFileSync(f, 'utf8').replace(/^\s*\/\/.*$/gm, ''), block = new RegExp(`\\b${system}:\\s*Link\\s*\\{([^}]*)\\}`).exec(t)?.[1]; if (!block) continue
    const list = w => [...(new RegExp(`\\b${w}:\\s*\\[([^\\]]*)\\]`).exec(block)?.[1] ?? '').matchAll(/"([^"]*)"/g)].map(m => m[1]), flags = [...list('c_flags'), ...list('include_dirs').map(d => '-I' + join(dirname(f), d))]
    for (const c of list('c_sources')) files.push([join(dirname(f), c), flags]); for (const l of list('libs')) libs.add(l)
  }
  return { files, libs: [...libs] }
}
export const cPackages = g => [g, ...builtOn(g)].filter(n => !['plat', 'rhi'].includes(n)).map(at).filter(Boolean)
/// Whether a game asks sites over HTTPS (`plat.Ask`), itself or in a package it is built on. What `telemetry` asks counts only for a game that has an address in its TELLS: `tells`.
const asks = g => [g, ...builtOn(g)].filter(n => n !== 'plat' && n !== 'telemetry').map(at).some(f => f && readdirSync(dirname(f)).some(n => n.endsWith('.blood') && !n.endsWith('_tests.blood') && /\bAsk\.start\(/.test(readFileSync(join(dirname(f), n), 'utf8'))))
/// The lines of a phone.txt as { word: value }. A wrong one is refused with its number.
export function read(text, file = 'phone.txt') {
  const out = {}; for (const [i, l] of text.split(/\r?\n/).entries()) {
    const line = l.replace(/^#.*|\s#\s.*$/, '').trim(); if (!line) continue; const [, k, v] = /^(\S+)\s*(.*)$/.exec(line), rule = Object.hasOwn(WORDS, k) && WORDS[k]
    if (!rule) throw new Refusal(`${file}, line ${i + 1}: there is no word "${k}"`, `the words are ${Object.keys(WORDS).join(', ')}`)
    if (out[k] !== undefined) throw new Refusal(`${file}, line ${i + 1}: "${k}" stands there twice`, 'keep one of them')
    if (!rule[0].test(v) || k === 'icon' && v.includes('..') || k === 'start_picture' && v.includes('..')) throw new Refusal(`${file}, line ${i + 1}: ${k} cannot be "${v}"`, rule[1]); out[k] = v
  }
  return out
}
/// What an app needs to know of a game. `given` holds the words that stand in the file; all others are guesses that a store may refuse. `icon` and `start_picture` are full paths or null.
export function about(g) {
  game(g); const dir = join(ROOT, 'games', g), file = join(dir, 'phone.txt'), t = existsSync(file) ? read(readFileSync(file, 'utf8'), rel(file)) : {}
  const folders = [...builtOn(g)].map(at).filter(f => f && !f.startsWith(join(ROOT, 'engine'))).map(dirname)
  const picture = k => { if (!t[k]) return null; const f = join(dir, t[k]); if (!existsSync(f)) throw new Refusal(`${rel(file)}: there is no ${rel(f)}`, `put the picture there, or take the line "${k}" away`); return f }
  return { game: g, dir, file, given: new Set(Object.keys(t)), name: t.name ?? g.split('_').filter(Boolean).map(w => w[0].toUpperCase() + w.slice(1)).join(' ').slice(0, 30).trim(), id: t.id ?? `bones.${g.replaceAll('_', '')}`, version: t.version ?? '1.0', build: +(t.build ?? 1),
    orientation: t.orientation ?? 'landscape', icon: picture('icon') ?? (existsSync(join(dir, 'icon.png')) ? join(dir, 'icon.png') : null), start: (t.start ?? '#0b0b10').toLowerCase(), start_picture: picture('start_picture'), encryption: t.encryption, online: builtOn(g).has('net'), asks: asks(g), ...sending(g, folders) }
}
/// A phone as everybody may read of it. Its number, and the name its owner gave it, stand in no answer, no line to copy and no log: with one phone it is "the phone", with several each has a short name of ours, which `--device` takes.
const hidden = new Map()
export const called = (id, all) => all.length > 1 ? `phone-${digest(id).slice(0, 4)}` : 'the phone'
export const hide = (name, ...words) => { for (const w of words) if (w?.length > 3 && !/^(iPhone|iPad)$/i.test(w)) hidden.set(w, name); return name }
/// What a program of others said, without those words.
export const clean = t => { for (const [w, name] of [...hidden].sort((a, b) => b[0].length - a[0].length)) t = t.replaceAll(w, name); return t }
/// One step of the way to the phone, timed. What the whole way took stands under every answer, for a slow step is only mended when it is seen.
export async function step(ctx, name, f) { const t = performance.now(); ctx.progress?.(name); try { return await f() } finally { const s = (performance.now() - t) / 1000, l = ctx.steps, old = l?.find(x => x[0] === name); if (old) old[1] += s; else l?.push([name, s]) } }
export const spent = ctx => { const all = (performance.now() - ctx.began) / 1000, t = s => s.toFixed(1); return `${t(all)} s: ${[...ctx.steps, ['all else', all - ctx.steps.reduce((n, x) => n + x[1], 0)]].filter(([, s]) => s >= 0.05).map(([n, s]) => `${n} ${t(s)}`).join(', ')}` }
// ---- what lies in an app, for both systems, and what of it has to go to a phone after an edit
export const digest = (...l) => { const h = createHash('sha256'); for (const x of l) h.update(typeof x === 'string' || Buffer.isBuffer(x) ? x : JSON.stringify(x) ?? '').update('\0'); return h.digest('hex').slice(0, 24) }
/// What every file below a folder holds: { name: digest }.
export const digests = (d, at = '') => existsSync(join(d, at)) ? Object.fromEntries(readdirSync(join(d, at), { withFileTypes: true }).filter(e => e.name !== 'third_party').sort((a, b) => a.name < b.name ? -1 : 1).flatMap(e => e.isDirectory() ? Object.entries(digests(d, at + e.name + '/')) : [[at + e.name, digest(readFileSync(join(d, at, e.name)))]])) : {}
/// The files of a game as they lie in an app, licences among them: { dir, files }. Levels worked out beforehand are made again when their recipes or the program that makes them changed; for a quick try the old ones do, for a
/// level that finds its recipe changed works it out by itself.
export const packed = (ctx, g, full) => step(ctx, 'files', async () => {
  const home = join(ROOT, 'build/phone/pack', g), out = join(home, 'pack'), baked = join(home, 'baked'), mark = join(home, 'baked.key'), src = join(ROOT, 'games', g, 'assets'), dir = join(out, 'assets'), lic = join(dir, 'licences')
  const run = async (f, ...args) => { const r = await exec(join(ROOT, 'tools', f), args, { signal: ctx.signal }); if (r.code) throw new Refusal(`tools/${f} failed\n${r.all.trim().split('\n').slice(-12).join('\n')}`) }
  rmSync(out, { recursive: true, force: true }); mkdirSync(baked, { recursive: true }); await run('pack-assets.sh', g, out)
  const old = existsSync(mark) && readFileSync(mark, 'utf8'), rough = !full && !['gear.txt', 'voices'].some(f => existsSync(join(src, f))) // things to wear and voices are not made again by the game
  const key = old && rough ? old : digest(digests(src), digests(join(ROOT, 'library/models')), madeOf('studio').map(d => digests(join(ROOT, d))), readFileSync(join(ROOT, 'tools/bake.sh')), process.env.BONES_BAKE ?? '')
  if (old !== key) { rmSync(mark, { force: true }); rmSync(baked, { recursive: true, force: true }); mkdirSync(baked); await run('bake.sh', src, baked); writeFileSync(mark, key) } cpSync(baked, dir, { recursive: true })
  mkdirSync(lic, { recursive: true }); if (existsSync(join(out, 'licences'))) cpSync(join(out, 'licences'), lic, { recursive: true }); for (const [f, t] of [['LICENSE', 'bones.txt'], ['THIRD_PARTY.md', 'third-party.txt'], ['engine/ui/fonts/OFL.txt', 'fonts-ofl.txt']]) cpSync(join(ROOT, f), join(lic, t))
  for (const f of readdirSync(dir, { recursive: true })) if (/(^|[\\/])\.[^\\/]*$/.test(f)) rmSync(join(dir, f), { recursive: true, force: true }); return { dir, files: digests(dir) }
})
/// What a phone still lacks of an app: { program, files }, or null when it has to be installed whole. `was` and `now` are { shell, program, files }: all that the system wants to see in an install, the program, and the files.
/// A file that is new or gone makes a new app, too: a game may ask what lies in a folder.
export function lacks(was, now) {
  const names = o => Object.keys(o.files).sort().join('\n'); if (!was || was.shell !== now.shell || names(was) !== names(now)) return null
  return { program: was.program !== now.program, files: Object.keys(now.files).filter(f => was.files[f] !== now.files[f]) }
}
/// Copies `names` from `dir` into a new folder `to`: what is sent.
export function gather(dir, names, to) { rmSync(to, { recursive: true, force: true }); mkdirSync(to, { recursive: true }); for (const f of names) cpSync(join(dir, f), join(to, f)) }
/// What we know of a game on one phone, by a number that says nothing of the phone.
export const noted = (system, g, phone) => { const f = join(ROOT, 'build/phone', system, g, `on-${digest(phone)}.json`); return { get: () => { try { return JSON.parse(readFileSync(f, 'utf8')) } catch { return null } }, set: o => o ? (mkdirSync(dirname(f), { recursive: true }), writeFileSync(f, JSON.stringify(o))) : rmSync(f, { force: true }) } }
/// Where a picture goes that somebody asked for.
export const shotFile = (ctx, a, out, kind) => out ? output(out, '.png') : ctx.session.path('shots', `${a.game}-${kind}-${Date.now().toString(36)}-${process.pid.toString(36)}.png`)
export const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16))
/// The middle of a picture as a square of `n` pixels on a colour, `share` of its width wide: no store takes an icon that lets something through. Without a picture the colour alone.
export function square(im, n, under = [0, 0, 0], share = 1) {
  const px = Buffer.alloc(n * n * 4, 255); for (let i = 0; i < n * n; i++) for (let j = 0; j < 3; j++) px[i * 4 + j] = under[j]; if (!im) return { w: n, h: n, px }
  const w = Math.max(1, Math.round(n * share)), o = (n - w) >> 1, side = Math.min(im.w, im.h), ox = (im.w - side) >> 1, oy = (im.h - side) >> 1, from = i => Math.floor(i * side / w)
  for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) {
    const x0 = from(x), x1 = Math.max(x0 + 1, from(x + 1)), y0 = from(y), y1 = Math.max(y0 + 1, from(y + 1)), c = [0, 0, 0]
    for (let v = y0; v < y1; v++) for (let u = x0; u < x1; u++) { const i = ((v + oy) * im.w + u + ox) * 4, k = im.px[i + 3] / 255; for (let j = 0; j < 3; j++) c[j] += im.px[i + j] * k + under[j] * (1 - k) }
    for (let j = 0; j < 3; j++) px[((y + o) * n + x + o) * 4 + j] = Math.round(c[j] / ((x1 - x0) * (y1 - y0)))
  }
  return { w: n, h: n, px }
}
/// The systems whose file is there.
const known = () => SYSTEMS.filter(s => readdirSync(join(ROOT, 'tools/agent')).includes(`${s}.mjs`))
export const PHONE = {
  phone: {
    about: 'A game as an app for iPhone and iPad or for Android, in a simulator, an emulator or on a phone, and as the file for the store. Name, icon, version and the like stand in games/NAME/phone.txt. docs/PHONES.md.',
    args: {
      do: { type: 'string', pos: 0, required: true, choices: DO, about: 'check: what is missing, here and for a store. build, install, start, stop: each does what comes before it. picture: what the screen shows. play: input to the running game, then a picture. log: what it printed. store: the file for the store; nothing is uploaded' },
      game: { type: 'string', pos: 1, required: true, about: 'a game in games/' }, system: { type: 'string', choices: SYSTEMS, about: 'ios or android; may be left out where only one can be built' },
      device: { type: 'string', about: 'name or number of the simulator, emulator or phone, "phone" for the one on the cable; default the one that runs, else a simulator (ios) or what is connected (android)' }, web: { type: 'boolean', about: 'on a real phone: in its browser, not as an app. The same start again builds what changed' }, follow: { type: 'boolean', about: 'start --web: again after every save' }, safari: { type: 'boolean', about: 'web on ios: in Safari itself' }, full: { type: 'boolean', about: 'the build that players get, not the quick one' }, register: { type: 'boolean', about: 'for a real iPhone, once: Xcode may enter it in your developer account and make what signs an app to try' }, play: { type: 'string', about: `for play. ${HELP}` }, out: { type: 'string', about: 'a PNG under build/' }, lines: { type: 'number', about: 'log: how many from the end, default 40' }, env: { type: 'object', about: 'start, play: settings the game reads with app.env' }
    },
    run: async (ctx, a) => {
      const can = known(), s = a.system ?? (can.length === 1 ? can[0] : process.platform !== 'darwin' && can.includes('android') ? 'android' : null)
      if (!s) throw new Refusal('for which system?', `add --system ${SYSTEMS.join(' or --system ')}`); if (!can.includes(s)) throw new Refusal(`this copy cannot make apps for ${s}`, `there is no tools/agent/${s}.mjs`)
      if ((a.follow || a.safari) && !a.web) throw new Refusal('--follow and --safari are for a page', 'add --web'); if (a.safari && s !== 'ios') throw new Refusal('Safari is on the iPhone only', 'add --system ios')
      if (a.do === 'play' && a.play === undefined) throw new Refusal('play what?', 'add --play "tap 320 180, wait 1s"')
      const { does, page } = await import(`./${s}.mjs`), all = a.web ? (await import('./phone-web.mjs')).web : does, f = all[a.do]; if (!f) throw new Refusal(`"${a.do}" does not work for ${a.web ? 'a page' : s}`, `it has ${Object.keys(all).join(', ')}`)
      const say = w => ctx[w] && (t => ctx[w](clean(t))), loud = say('say'), c = { ...ctx, say: loud, progress: ctx.say === ctx.progress ? loud : say('progress'), kept: {}, steps: [], began: performance.now() }
      try { const r = await f(c, about(a.game), a, s, page), t = clean(r.text); return { ...r, text: c.steps.length ? `${t}\n${spent(c)}`.trim() : t } } catch (e) { e.message = clean(e.message); throw e }
    }
  }
}
