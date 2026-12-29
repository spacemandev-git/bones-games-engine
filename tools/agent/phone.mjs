// `bones phone DO GAME --system ios|android`: a game as an app. What it says about itself stands in games/NAME/phone.txt, for both systems; each system has a file of its own
// (ios.mjs, android.mjs) that exports `does`: one function (ctx, about, args) for each word of DO, answering { text, images?, ok? } like any operation.
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT, Refusal, game, output, rel } from './core.mjs'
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
/// The packages a game builds on, near and far.
export function builtOn(g) {
  const seen = new Set(), at = n => ['games', 'engine', 'organs', 'grafts'].map(d => join(ROOT, d, n, 'package.blood')).find(f => existsSync(f))
  const go = n => { const f = !seen.has(n) && at(n); if (!f) return; seen.add(n); for (const [, d] of readFileSync(f, 'utf8').replace(/^\s*\/\/.*$/gm, '').matchAll(/Dep\s*\{\s*name:\s*"(\w+)"/g)) go(d) }
  go(g); seen.delete(g); return seen
}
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
  const picture = k => { if (!t[k]) return null; const f = join(dir, t[k]); if (!existsSync(f)) throw new Refusal(`${rel(file)}: there is no ${rel(f)}`, `put the picture there, or take the line "${k}" away`); return f }
  return { game: g, dir, file, given: new Set(Object.keys(t)), name: t.name ?? g.split('_').filter(Boolean).map(w => w[0].toUpperCase() + w.slice(1)).join(' ').slice(0, 30).trim(), id: t.id ?? `bones.${g.replaceAll('_', '')}`, version: t.version ?? '1.0', build: +(t.build ?? 1),
    orientation: t.orientation ?? 'landscape', icon: picture('icon') ?? (existsSync(join(dir, 'icon.png')) ? join(dir, 'icon.png') : null), start: (t.start ?? '#0b0b10').toLowerCase(), start_picture: picture('start_picture'), encryption: t.encryption, online: builtOn(g).has('net') }
}
/// One step of the way to the phone, timed. What the whole way took stands under every answer, for a slow step is only mended when it is seen.
export async function step(ctx, name, f) { const t = performance.now(); ctx.progress?.(name); try { return await f() } finally { const s = (performance.now() - t) / 1000, l = ctx.steps, old = l?.find(x => x[0] === name); if (old) old[1] += s; else l?.push([name, s]) } }
export const spent = ctx => { const all = (performance.now() - ctx.began) / 1000, t = s => s.toFixed(1); return `${t(all)} s: ${[...ctx.steps, ['all else', all - ctx.steps.reduce((n, x) => n + x[1], 0)]].filter(([, s]) => s >= 0.05).map(([n, s]) => `${n} ${t(s)}`).join(', ')}` }
/// Where a picture goes that somebody asked for.
export const shotFile = (ctx, a, out, kind) => out ? output(out, '.png') : ctx.session.path('shots', `${a.game}-${kind}-${Date.now().toString(36)}-${process.pid.toString(36)}.png`)
/// The systems whose file is there.
const known = () => SYSTEMS.filter(s => readdirSync(join(ROOT, 'tools/agent')).includes(`${s}.mjs`))
export const PHONE = {
  phone: {
    about: 'A game as an app for iPhone and iPad or for Android: checks what is missing, builds it, starts it in a simulator or emulator, films it, plays input and makes the file for the store. Name, icon, version and the like stand in games/NAME/phone.txt. docs/PHONES.md.',
    args: {
      do: { type: 'string', pos: 0, required: true, choices: DO, about: 'check: what is missing, here and for a store. build, install, start, stop: each does what comes before it. picture: what the screen shows. play: input to the running game, then a picture. log: what it printed. store: the file for the store; nothing is uploaded' },
      game: { type: 'string', pos: 1, required: true, about: 'a game in games/' }, system: { type: 'string', choices: SYSTEMS, about: 'ios or android; may be left out where only one can be built' },
      device: { type: 'string', about: 'name or number of the simulator, emulator or phone; default the one that runs, else on ios a simulator, on android what is connected. On ios \"phone\" is the iPhone on the cable' }, web: { type: 'boolean', about: 'on a real phone, for start, picture, play, log and stop: the game in its browser instead of an app. The same start after an edit builds what changed and loads the page again' }, follow: { type: 'boolean', about: 'with start --web, in a terminal: does that by itself after every save, and prints what the page says' }, safari: { type: 'boolean', about: 'with --web on ios: in Safari itself, not in an app that shows the page over the whole screen' }, full: { type: 'boolean', about: 'for install, start and play: the build that players get, not the quick one' }, register: { type: 'boolean', about: 'for a real iPhone, once: Xcode may enter it in your developer account and make what signs an app to try' }, play: { type: 'string', about: `for play. ${HELP}` }, out: { type: 'string', about: 'PNG under build/ to write' }, lines: { type: 'number', about: 'for log: how many from the end, default 40' }, env: { type: 'object', about: 'for start and play: settings the game reads with app.env' }
    },
    run: async (ctx, a) => {
      const can = known(), s = a.system ?? (can.length === 1 ? can[0] : process.platform !== 'darwin' && can.includes('android') ? 'android' : null)
      if (!s) throw new Refusal('for which system?', `add --system ${SYSTEMS.join(' or --system ')}`); if (!can.includes(s)) throw new Refusal(`this copy cannot make apps for ${s}`, `there is no tools/agent/${s}.mjs`)
      if ((a.follow || a.safari) && !a.web) throw new Refusal('--follow and --safari are for a page', 'add --web'); if (a.safari && s !== 'ios') throw new Refusal('Safari is on the iPhone only', 'add --system ios')
      if (a.do === 'play' && a.play === undefined) throw new Refusal('play what?', 'add --play "tap 320 180, wait 1s"')
      const { does, page } = await import(`./${s}.mjs`), all = a.web ? (await import('./phone-web.mjs')).web : does, f = all[a.do]; if (!f) throw new Refusal(`"${a.do}" does not work for ${a.web ? 'a page' : s}`, `it has ${Object.keys(all).join(', ')}`)
      const c = { ...ctx, steps: [], began: performance.now() }, r = await f(c, about(a.game), a, s, page); return { ...r, text: c.steps.length ? `${r.text}\n${spent(c)}`.trim() : r.text }
    }
  }
}
