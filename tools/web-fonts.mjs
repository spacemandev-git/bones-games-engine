// tools/web-fonts.mjs GAME OUT: puts the font packs a game's texts need into OUT/fonts, with their licence, and their names into OUT/host.js if
// that is there: `tools/build-web.sh` calls it for a page, `tools/pack.sh` for the folder of a native game.
// The faces it names, `letters: "comic"`, `wear("comic")` or `face("pixel5")`, go along: engine/ui/faces.blood says which face belongs to which theme and art style.
// So does the face of the theme a game with the kit wears; one that names no theme gets those of all, for its theme is picked when it starts. The page fetches the one it wears.
// A game that never calls `speak` gets no packs. BONES_FONTS=all or "arabic thai" adds packs for what players may type; without them
// letters no text of the game has are drawn with the browser's own fonts. A font of the game's own stays, and its licence, when a pack has the same name.
import { readdirSync, readFileSync, writeFileSync, mkdirSync, copyFileSync, existsSync, statSync } from 'node:fs'
const [game, out] = process.argv.slice(2), packs = 'engine/ui/packs'
const RANGES = { arabic: [[0x600, 0x6ff], [0x750, 0x77f]], hebrew: [[0x591, 0x5f4]], devanagari: [[0x900, 0x963], [0x966, 0x97f]], bengali: [[0x980, 0x9ff]], gurmukhi: [[0xa00, 0xa7f]], gujarati: [[0xa80, 0xaff]], tamil: [[0xb80, 0xbff]], telugu: [[0xc00, 0xc7f]], kannada: [[0xc80, 0xcff]], malayalam: [[0xd00, 0xd7f]], sinhala: [[0xd80, 0xdff]], thai: [[0xe00, 0xe7f]], lao: [[0xe80, 0xeff]], myanmar: [[0x1000, 0x109f]], georgian: [[0x10a0, 0x10ff], [0x1c90, 0x1cbf]], ethiopic: [[0x1200, 0x139f]], khmer: [[0x1780, 0x17ff]], armenian: [[0x530, 0x58f]], latin: [[0x180, 0x24f], [0x250, 0x2ff], [0x300, 0x36f], [0x1e00, 0x1eff]], cyrillic: [[0x460, 0x48f], [0x492, 0x52f]] }
const files = d => existsSync(d) ? readdirSync(d, { recursive: true }).map(f => `${d}/${f}`).filter(f => statSync(f).isFile()) : []
const texts = files(`games/${game}`).filter(f => /\.(blood|txt|json|md|scene|strings|csv)$/.test(f) && statSync(f).size < 4e6).map(f => readFileSync(f, 'utf8'))
const need = new Set((process.env.BONES_FONTS ?? '').split(/[ ,]+/).filter(Boolean))
if (need.delete('all')) for (const k in RANGES) need.add(k)
for (const k of need) if (!RANGES[k]) { console.error(`BONES_FONTS: no pack "${k}"; there are ${Object.keys(RANGES).join(', ')}, or all`); process.exit(2) }
if (texts.some(t => /\.speak\(\)/.test(t))) for (const t of texts) for (const c of t) { const u = c.codePointAt(0); if (u >= 0x180) for (const k in RANGES) if (!need.has(k) && RANGES[k].some(([a, b]) => u >= a && u <= b)) need.add(k) }
// The danda ends sentences in most scripts of India. Behind a Latin name alone, in a game with none of them, it needs a font too.
if (texts.some(t => /\.speak\(\)/.test(t)) && texts.some(t => /[\u0964\u0965]/.test(t)) && !['devanagari', 'bengali', 'gurmukhi', 'gujarati', 'tamil', 'telugu', 'kannada', 'malayalam', 'sinhala'].some(k => need.has(k))) need.add('devanagari')
// Display faces.
const FACES = readFileSync('engine/ui/faces.blood', 'utf8').match(/FACES: str = """\n([^"]*)/)[1].trim().split('\n').map(l => l.split(' '))
// Drawn for Bones, under its licence.
const OWN = ['pixel5', 'pixel8', 'terminal', 'typewriter', 'seven', 'fourteen']
const worn = new Set(texts.flatMap(t => [...t.matchAll(/(?:\bletters:\s*|\.(?:wear|face)\()"([^"]+)"/g)]).map(m => FACES.find(f => f.includes(m[1]))?.[0]).filter(Boolean))
const themes = Object.fromEntries(readFileSync('engine/ui/theme.blood', 'utf8').match(/THEMES: str = """\n([^"]*)/)[1].split('\n\n').map(t => [/^theme (.+)$/m.exec(t)?.[1], /^letters (\S+)$/m.exec(t)?.[1]]).filter(t => t[0] && t[1]))
// Only `letters:` takes the place of the theme's face; a face named for one clock or sign stands beside it.
if (!texts.some(t => /\bletters:\s*"[^"]+"/.test(t)) && texts.some(t => /\bKit\.open\(|\.wear\(""\)/.test(t))) {
  const named = texts.flatMap(t => [...t.matchAll(/\btheme:\s*"([^"]+)"/g)]).map(m => m[1])
  for (const k of named.length ? named.map(n => themes[n] ?? /(?:^|\\n)letters (\w+)/.exec(n)?.[1]) : Object.values(themes)) { const f = FACES.find(f => f.includes(k))?.[0]; if (f) worn.add(f) }
}
// A file that is no font, or is cut off, is said and left out; the pack of its name takes its place.
const sound = b => b.length > 12 && [0x00010000, 0x4f54544f, 0x74727565, 0x74746366].includes(b.readUInt32BE(0)) && (b.readUInt32BE(0) === 0x74746366 || Array.from({ length: b.readUInt16BE(4) }, (_, i) => 12 + i * 16).every(r => r + 16 <= b.length && b.readUInt32BE(r + 8) + b.readUInt32BE(r + 12) <= b.length))
const own = files(`${out}/fonts`).map(f => f.slice(out.length + 7)).filter(f => /\.(ttf|otf)$/.test(f)).filter(f => { if (sound(readFileSync(`${out}/fonts/${f}`))) return true; const k = f.slice(0, -4), pack = f.endsWith('.ttf') && RANGES[k]; console.error(`games/${game}/assets/fonts/${f} is no font, or cut off: ${pack ? "the engine's pack takes its place" : 'it is left out'}`); if (pack) need.add(k); return false })
if (need.size) mkdirSync(`${out}/fonts`, { recursive: true })
const taken = [...need].filter(k => !own.includes(k + '.ttf'))
for (const k of taken) copyFileSync(`${packs}/${k}.ttf`, `${out}/fonts/${k}.ttf`)
const theirs = `${out}/fonts/OFL.txt`, text = readFileSync(`${packs}/OFL.txt`)
if (taken.length) copyFileSync(`${packs}/OFL.txt`, existsSync(theirs) && !readFileSync(theirs).equals(text) ? `${out}/fonts/OFL-packs.txt` : theirs)
// The engine's own letters with serifs and its heavy ones, where the build left them out (tools/wasm/held.mjs): the game fetches them when they are first drawn.
const kept = ['serif', 'heavy'].filter(k => (process.env.BONES_WITHOUT ?? '').split(/\s+/).includes(k)).map(k => { mkdirSync(`${out}/fonts`, { recursive: true })
  writeFileSync(`${out}/fonts/bones-${k}.ttf`, Buffer.from(/: str = "([^"]+)"/.exec(readFileSync(`engine/ui/font_${k}.blood`, 'utf8'))[1], 'base64')); copyFileSync('engine/ui/fonts/OFL.txt', `${out}/fonts/OFL-bones.txt`); return `bones-${k}.ttf` })
const faces = [...worn].filter(k => !own.includes(k + '.ttf'))
if (faces.length) { mkdirSync(`${out}/fonts`, { recursive: true }); for (const k of faces) copyFileSync(`${packs}/${k}.ttf`, `${out}/fonts/${k}.ttf`); if (faces.some(k => !OWN.includes(k))) copyFileSync(`${packs}/OFL-faces.txt`, `${out}/fonts/OFL-faces.txt`) }
const list = [...new Set([...own, ...[...need, ...faces].map(k => k + '.ttf'), ...kept])].sort()
if (list.length) { if (existsSync(`${out}/host.js`)) writeFileSync(`${out}/host.js`, readFileSync(`${out}/host.js`, 'utf8').replace('const FONTS = []', `const FONTS = ${JSON.stringify(list)}`)); console.log(`fonts, each loaded when a text first needs it: ${list.join(' ')}`) }
