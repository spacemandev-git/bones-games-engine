// People from recipes: make one, look at it from all sides, film a move, let the engine look for faults, list the words. The recipe is
// read by a program that is built already, so an edit shows after a second or two.
import { existsSync, readFileSync, writeFileSync, mkdirSync, rmSync, readdirSync, statSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { ROOT, Refusal, inside, output, rel, games, game } from './core.mjs'
import { program, saving } from './make.mjs'
import { load, save, sheet, shrink } from './png.mjs'
import { brief } from './told.mjs'
import { advised, elsewhere, lookOf, told as wearing } from './wear.mjs'

const LOOKS = ['facet', 'painted', 'real'], STUDIO = 'character', DRAWN = { BONES_HEADLESS: '1', BONES_LAZY: '1', BONES_FRAMES: '100000' }, BLIND = { BONES_HEADLESS: '1', BONES_DRAW: '0', BONES_FRAMES: '100000' }
const shot = (ctx, name, out) => out ? output(out, '.png') : ctx.session.path('shots', `character-${name}-${Date.now().toString(36)}-${process.pid.toString(36)}.png`)

/// The recipes of a file: all of a .txt, with `=== name` before each when there are several, or the text between """ in a .blood file.
export function recipes(text, name) {
  const q = text.indexOf('"""'), body = q < 0 ? text : text.slice(q + 3, text.indexOf('"""', q + 3) < 0 ? undefined : text.indexOf('"""', q + 3)), out = []; let at = { name, lines: [] }
  for (const l of body.split('\n')) { const m = /^\s*===\s*(\S.*?)\s*$/.exec(l); if (m) { if (at.lines.join('').trim()) out.push(at); at = { name: m[1], lines: [] } } else at.lines.push(l) }
  if (at.lines.join('').trim()) out.push(at); return out.map(r => ({ name: r.name, text: r.lines.join('\n') }))
}
/// Where the recipe of a game is: hero.blood, as `character new` writes it, or the only file with a recipe between """.
function ofGame(g) {
  const d = join(ROOT, 'games', g), f = join(d, 'hero.blood'); if (existsSync(f)) return f
  const l = readdirSync(d).filter(f => f.endsWith('.blood') && /"""\s*\n\s*(look (facet|painted|real)|body\b)/.test(readFileSync(join(d, f), 'utf8'))).map(f => join(d, f))
  if (l.length === 1) return l[0]; throw new Refusal(`games/${g} has ${l.length ? `${l.length} files with a recipe` : 'no recipe'}`, l.length ? `name one of ${l.map(rel).join(', ')}` : 'write one: bones character new NAME')
}
/// The first word of the recipe of an animal or another creature: they have skeletons, views and moves of their own.
/// What a person does by itself while a game runs, and so has no clip of.
const STEPS = ['walk', 'run', 'stand', 'idle', 'jog', 'sprint', 'strafe', 'turn']
const WILD = /^[ \t]*(beast|crawler|fledgling|spirit|brute|plant)\b/m
export const wild = c => WILD.test(c.text ?? '')
/// What somebody means by a character: recipe text, a file, a game, one of the ready names, or plain words ("red fox"). Several, with commas.
async function who(ctx, what, a = {}) {
  const w = named(ctx, what), ask = w.list.filter(c => c.ready); if (!ask.length) return w
  // The engine knows who is a person and who an animal, and what words mean: from here on everybody is a recipe.
  const r = await studio(ctx, null, { ASK: 'who', WHO: ask.map(c => c.name).join('|'), SEED: String(Math.round(a.seed ?? 1)), ...(a.look ? { LOOK: a.look } : {}) }, false)
  const lost = [...r.text.matchAll(/^told\t(.*?)\t(.+)$/gm)].map(m => `not used in "${m[1]}": ${m[2]}`).concat([...r.text.matchAll(/^both\t(.+)$/gm)].map(m => `"${m[1]}" is a person here; the animal: "a ${m[1]}"`)), got = recipes(r.text.replace(/^(told|both)\t.*$/gm, ''), 'it'); ask.forEach((c, i) => { c.text = got[i].text; delete c.ready })
  return { ...w, lost }
}
/// Figures that come from a file: a model with a skeleton, or what `keep` wrote.
const MODEL = /\.(glb|gltf|fbx|cast)$/i
function named(ctx, what) {
  if (!what?.trim()) throw new Refusal('say which character', 'a game (bones character new NAME makes one), a recipe file, a ready name such as ranger, or the recipe itself')
  // Lines of a recipe on one line, with ";" between: `hair bob color=red; boots color=black`. Plain words have no key=value, a person by chance has (person:12:woman age=60).
  if (!/^\s*person:|[\\/]/.test(what) && /;|(^|\s)[a-z_]+=\S/.test(what)) what = what.split(';').map(l => l.trim()).filter(Boolean).join('\n') + '\n'
  if (/\n|^\s*look\s/.test(what) || WILD.test(what) && what.includes('=')) return { list: recipes(what, 'it'), from: 'the text' }
  const files = what.split(',').map(s => s.trim()).filter(Boolean), of = files.filter(f => MODEL.test(f))
  if (of.length) { if (of.length < files.length) throw new Refusal('models from files and characters from text cannot be mixed', `look at ${of.join(',')} alone`); const all = of.map(foreign); return { list: all.flatMap(f => f.list), from: all.map(f => f.from).join(', ') } }
  const list = [], from = []
  for (const w of what.split(',').map(s => s.trim()).filter(Boolean)) {
    if (/^person:/.test(w) || /\s/.test(w) && !/[\\/]|\.\w+$/.test(w)) { list.push({ name: w, ready: true }); from.push(w); continue }
    if (/^[a-z][a-z0-9_]*(-\d+)?$/.test(w)) {
      if (!games().includes(w)) { list.push({ name: w, ready: true }); from.push(w); continue }
      const f = ofGame(w); list.push(...recipes(readFileSync(f, 'utf8'), w)); from.push(rel(f)); continue
    }
    const f = inside(w, ROOT, 'recipe'); if (!existsSync(f) || !statSync(f).isFile()) throw new Refusal(`there is no file ${w}`, 'the path counts from the workspace')
    const l = recipes(readFileSync(f, 'utf8'), rel(f).split('/').at(-1).replace(/\.\w+$/, '')); if (!l.length) throw new Refusal(`${rel(f)} holds no recipe`, 'a .blood file keeps it between """, a .txt file is one'); list.push(...l); from.push(rel(f))
  }
  return { list, from: from.join(', ') }
}
/// A rigged model from elsewhere. The table that says which joint is which lies beside it: hero.glb, hero.map.
function foreign(what) {
  const f = inside(what, ROOT, 'model'); if (!existsSync(f)) throw new Refusal(`there is no file ${what}`, 'the path counts from the workspace')
  const map = f.replace(/\.\w+$/, '.map'); return { list: [{ name: rel(f).split('/').at(-1), file: f, map: existsSync(map) ? map : '' }], from: rel(f) }
}
/// Runs the studio on some characters. Its complaints become refusals.
async function studio(ctx, chars, env, draw = true) {
  const set = { ...(draw ? DRAWN : BLIND), ...env }; let f
  if (chars?.[0]?.file) { set.FILE = chars.map(c => c.file).join('|'); if (chars.some(c => c.map)) set.MAP = chars.map(c => c.map).join('|'); if (chars[0].height) set.HEIGHT = String(chars[0].height) }
  else if (chars) {
    if (chars.some(c => c.ready)) { const names = chars.filter(c => c.ready).map(c => c.name); if (names.length !== chars.length) throw new Refusal('ready characters and recipes cannot be mixed', `leave out ${names.join(', ')}, or put the recipes into one file`); set.WHO = names.join(',') }
    else { f = ctx.session.path('scripts', `cast-${process.pid}-${Math.random().toString(36).slice(2, 8)}.txt`); writeFileSync(f, chars.map(c => `=== ${c.name}\n${c.text}`).join('\n') + '\n'); set.RECIPE = f }
  }
  const r = await program(ctx, STUDIO, [], set, 600000); if (f) rmSync(f, { force: true })
  const wrong = [...r.text.matchAll(/^wrong\t(.*)$/gm)].map(m => m[1])
  // The recipe a complaint begins with the name of says which look it is.
  if (wrong.length) { const c = chars?.find(c => c.text && wrong[0].startsWith(c.name + ':')), better = advised(wrong[0], c && lookOf(c.text)); if (better !== wrong[0]) throw new Refusal(better, 'every word: bones character words'); throw new Refusal(brief(wrong[0]), /built-in move/.test(wrong[0]) ? 'every clip there is: bones character list moves' : /called "|has no "|there are|did you mean/.test(wrong[0]) ? 'mend that line; every word: bones character words, every name: bones character list' : /found no joint for/.test(wrong[0]) ? 'write such lines into a file NAME.map beside the model, or let it keep its own skeleton with --own' : /has no skeleton|not built like a person/.test(wrong[0]) ? 'try it with --own' : /export (it|the file)/.test(wrong[0]) ? 'export it again as that says' : 'mend that line') }
  if (r.sig || r.code || /\[bones gpu\]|^blood (trap|failure)/m.test(r.text)) throw new Refusal(`the studio failed${r.sig ? ` (${r.sig})` : ''}`, `it said:\n${r.text.slice(-1500)}`)
  return r
}
/// Cuts a picture of equal cells apart.
function cells(im, w, h, n) {
  const cols = Math.round(im.w / w); return Array.from({ length: n }, (_, i) => { const x = i % cols * w, y = Math.floor(i / cols) * h, px = Buffer.alloc(w * h * 4); for (let v = 0; v < h; v++) im.px.copy(px, v * w * 4, ((y + v) * im.w + x) * 4, ((y + v) * im.w + x + w) * 4); return { w, h, px } })
}
/// A picture as a game shows it from afar, every pixel enlarged, and that small picture itself in the corner.
function far(im, n) {
  const k = Math.max(im.w, im.h) / Math.max(im.w / im.h, 1) / 1.1 / n, s = shrink(im, Math.max(8, Math.round(im.w / k))), px = Buffer.alloc(im.w * im.h * 4, 255)
  for (let y = 0; y < im.h; y++) for (let x = 0; x < im.w; x++) { const u = Math.min(s.w - 1, Math.floor(x * s.w / im.w)), v = Math.min(s.h - 1, Math.floor(y * s.h / im.h)); s.px.copy(px, (y * im.w + x) * 4, (v * s.w + u) * 4, (v * s.w + u) * 4 + 4) }
  for (let y = 0; y < s.h; y++) s.px.copy(px, ((im.h - s.h + y) * im.w + im.w - s.w) * 4, y * s.w * 4, (y + 1) * s.w * 4); return { w: im.w, h: im.h, px }
}
/// Draws cells `[{ cell, label, small }]` into one picture with captions.
async function draw(ctx, chars, list, out, w, h, cols, env = {}, bare = false) {
  const raw = ctx.session.path('scripts', `raw-${process.pid}-${Math.random().toString(36).slice(2, 8)}.png`)
  try {
    const r = await studio(ctx, chars, { OUT: raw, CELLS: list.map(c => c.cell).join(','), BONES_SIZE: `${w}x${h}`, COLS: String(cols), ...env })
    // Bare: the pictures as they were drawn, edge to edge, for whoever cuts them apart or must not read a name.
    save(out, bare ? load(raw) : sheet(cells(load(raw), w, h, list.length).map((im, i) => list[i].small ? far(im, list[i].small) : im), list.map(c => typeof c.label === 'function' ? c.label(r.text) : c.label), w, cols)); return r
  } finally { rmSync(raw, { force: true }) }
}
/// `--size 680x680` as two numbers, or what the command takes by itself.
function sized(a, w, h) {
  if (!a.size) return [w, h]; const m = /^(\d+)x(\d+)$/.exec(a.size.trim()); if (!m || +m[1] < 32 || +m[2] < 32 || +m[1] > 2000 || +m[2] > 2000) throw new Refusal(`"${a.size}" is no size of a picture`, 'pixels as 680x680, each 32 to 2000'); return [+m[1], +m[2]]
}
const across = (a, n) => { if (a.cols === undefined) return n; if (!(a.cols >= 1 && a.cols <= 48)) throw new Refusal('cols must be 1 to 48'); return Math.round(a.cols) }

/// What shows whether a model from elsewhere sits right on our joints.
const ADOPTED = [['three', 'standing'], ['back', 'back'], ['portrait', 'portrait'], ['hands', 'hands'], ['feet', 'feet'], ['three:0:walk:1.3', 'walk'], ['three:0:run:1.2', 'run'], ['three:0:sit:1.5', 'sit'], ['three:0:wave:0.9', 'wave'], ['side:0:punch:0.35', 'punch'],
  ['side:0:walk:1.0', 'moving'], ['side:0:walk:1.2', 'moving'], ['side:0:walk:1.4', 'moving'], ['three', 'far, 100 pixels', 100], ['three', 'very far, 40 pixels', 40]]
/// The same for one that keeps its own skeleton and clips. A time below 0 is a share of the clip.
const OWN = [['three', 'standing'], ['back', 'back'], ['portrait', 'near'], ['side:0:idle:-0.5', 'idle'], ['side:0:walk:-0.1', 'walk'], ['side:0:walk:-0.35', 'walk'], ['side:0:walk:-0.6', 'walk'], ['three:0:attack:-0.4', 'attack'], ['three:0:hit:-0.5', 'hit'], ['three:0:die:-1.2', 'die'],
  ['three:0:walk:-0.2', 'walk'], ['three:0:walk:-0.7', 'walk'], ['back:0:walk:-0.5', 'walk'], ['three', 'far, 100 pixels', 100], ['three', 'very far, 40 pixels', 40]]
/// What a file and its pictures weigh, in words, and what would make them lighter. `file`: as the tool names it.
export function weighed(text, file) {
  const of = k => text.split('\n').filter(x => x.startsWith(k + '\t')).map(x => x.slice(k.length + 1).split('\t')), w = of('weight')[0]; if (!w) return []
  const mb = n => `${n < 1e5 ? '0.1' : n < 1e7 ? (n / 1e6).toFixed(1) : Math.round(n / 1e6)} MB`, many = new Map(), l = of('picture').map(([what, a, b, side, ready]) => ({ what, w: +a, h: +b, side: +side, ready: ready === 'true' }))
  for (const p of l) { const s = `${p.what} ${p.w} x ${p.h}${p.w === p.side && p.h === p.side ? '' : `, drawn at ${p.side}`}`; many.set(s, (many.get(s) ?? 0) + 1) }
  const large = Math.max(0, ...l.map(p => Math.max(p.w, p.h))), blown = l.filter(p => Math.max(p.w, p.h) * 2 <= p.side && p.side >= 1024), loose = l.some(p => !p.ready && p.side >= 1024)
  return [`the file: ${mb(+w[0])}${l.length ? '' : ', without pictures'}`, l.length && `maps: ${[...many].map(([s, n]) => (n > 1 ? `${n} times ` : '') + s).join('; ')}`,
    l.length && `on the graphics card: ${mb(+w[1])} of maps${w[1] === w[2] ? '' : `, and ${mb(+w[2])} in a browser without WebGPU, which cannot pack them`}`,
    large > 2048 && `note: maps are drawn at 2048 at most, and the largest here has ${large}: make it 2048 before the export, and the file gets smaller while the picture stays`,
    blown.length && `note: ${blown.length > 1 ? `${blown.length} maps are` : 'one map is'} enlarged, for all maps of a material are kept at the size of its largest (${blown[0].what}, ${blown[0].w} x ${blown[0].h}, at ${blown[0].side}): bring them closer to each other`,
    loose && `lighter to download and on every card: tools/assets.sh texture ${file} ${file.replace(/\.\w+$/, '')}.bc.glb bc (computers), and astc instead of bc (phones, Apple)`].filter(Boolean)
}
const VIEWS = ['front', 'side', 'back', 'other', 'three', 'behind', 'top', 'portrait', 'face', 'quarter', 'profile', 'nape', 'chest', 'hands', 'feet']
/// Everything there is to see of one character. Farther levels are drawn as large as the nearest: what is lost shows.
const ALL = [['three', 'three quarters'], ['front', 'front'], ['side', 'side'], ['back', 'back'], ['portrait', 'portrait'], ['profile', 'profile'], ['nape', 'behind'], ['hands', 'hands'], ['chest', 'chest'], ['feet', 'feet'], ['three:1', 'level 1, middle'], ['three:2', 'level 2, far'], ['three:0:walk:1.3', 'walk'], ['three:0:run:1.2', 'run'], ['three:0:sit:1.5', 'sit'], ['front:0:wave:0.9', 'wave']]
/// The same for an animal. Small: as a game shows it, 40 pixels long, drawn larger so that its pixels can be counted.
const WHOLE = [['three', 'three quarters'], ['side', 'side'], ['front', 'front'], ['back', 'back'], ['behind', 'from behind'], ['top', 'from above'], ['portrait', 'head'], ['profile', 'profile'], ['three:1', 'level 1, middle'], ['three:2', 'level 2, far'], ['side:0:walk:0.3', 'walk'], ['side:0:walk:0.8', 'walk'], ['side:0:gallop:0.6', 'gallop'], ['three:0:attack:0.5', 'attack'], ['three', '40 pixels', 40], ['side', '40 pixels', 40]]
const cell = (w, i) => { const [v, l, m, t] = w.trim().split(':'); if (!VIEWS.includes(v)) throw new Refusal(`there is no view "${v}"`, `views: ${VIEWS.join(', ')}; with a level, a move and seconds: three:0:run:1.2`); return { cell: `${i}/${w.trim()}`, label: [v, +l ? `level ${l}` : '', m, t && `${t} s`].filter(Boolean).join(' ') } }

/// The tables of the language, as the engine has them.
async function words(ctx) {
  const r = await studio(ctx, null, { ASK: 'words' }, false), t = { word: [], key: [], ready: [], socket: [], move: [], character: [], colour: [], creature: [] }
  for (const l of r.text.split('\n')) { const [k, ...f] = l.split('\t'); if (t[k]) t[k].push(f) } if (!t.word.length) throw new Refusal('the studio told no words', r.text.slice(-500)); return t
}
const TITLES = { person: 'The person', body: 'Bare body', hair: 'Hair', wear: 'Clothes', gear: 'Things to carry', facet: 'Made for flat planes', painted: 'Made for painted people', creature: 'Animals and robots' }
/// docs/CHARACTER_WORDS.md: the tables as one page.
function page(t) {
  const cell = s => s.replaceAll('|', '\\|'), groups = Object.keys(TITLES), by = k => t.ready.filter(r => r[0] === k), list = (title, k, how) => `### ${title}\n\n${how}\n\n| name | look | what it is |\n| --- | --- | --- |\n${by(k).map(([, look, n, s]) => `| \`${n}\` | ${look || 'any'} | ${cell(s)} |`).join('\n')}\n`
  const lost = t.word.find(w => !groups.includes(w[0])); if (lost) throw new Refusal(`no title for the group ${lost[0]} of ${lost[1]}`, 'add it to TITLES in tools/agent/character.mjs')
  return `# The words of a character

Everything a recipe can say. [CHARACTERS.md](CHARACTERS.md) shows how to use it. This page is written by \`node tools/character-words.mjs\` from the tables in \`engine/figure\`.

Numbers show the lowest and highest value that is taken. *colour*: \`#a0522d\`, a plain word below, or a name from the line \`colours\`, each also with \`*0.7\`. *stuff*: skin, linen, wool, leather, steel, hair, horn.
Lengths are metres on a person of 1.86.

${groups.map(g => `## ${TITLES[g]}\n\n${t.word.filter(w => w[0] === g).map(([, p, first, says]) => `**\`${p}${first ? ` ${first.toUpperCase()}` : ''}\`** ${says}\n${t.key.some(k => k[0] === p) ? `\n| | | |\n| --- | --- | --- |\n${t.key.filter(k => k[0] === p).map(([, k, kind, s]) => `| \`${k}\` | ${cell(kind.replace('..', ' to ').replaceAll('|', ', '))} | ${cell(s ?? '')} |`).join('\n')}\n` : ''}`).join('\n')}`).join('\n')}
## Names

A name marked with a look is built only in that look, or differs there.

${list('Haircuts', 'cut', '`hair NAME`')}
${list('Beards', 'beard', '`beard NAME`')}
${list('Garments', 'garment', '`wear NAME color=…`; what is made for one look has its colours and lengths from there')}
${list('Things', 'gear', '`gear NAME at=SOCKET`')}
${list('Poses', 'pose', '`pose NAME`')}
### Sockets

| name | where |
| --- | --- |
${t.socket.map(([n, s]) => `| \`${n}\` | ${cell(s)} |`).join('\n')}

### Colours

${t.colour.map(([n, c]) => `${n} \`${c}\``).join(', ')}.

### Moves, characters, creatures

Moves: ${t.move.map(m => `\`${m[0]}\``).join(', ')}.

Ready characters: ${t.character.map(m => `\`${m[0]}\``).join(', ')}. Creatures: ${t.creature.map(m => `\`${m[0]}\``).join(', ')}.
`
}
const SORTS = { cuts: 'cut', haircuts: 'cut', hair: 'cut', beards: 'beard', wardrobe: 'garment', clothes: 'garment', garments: 'garment', gear: 'gear', things: 'gear', poses: 'pose', moves: 'move', faces: 'face', moods: 'mood', sockets: 'socket', characters: 'character', animals: 'creature', creatures: 'creature' }
const SHAPES = ['oval', 'round', 'long', 'square', 'heart', 'broad'], MOODS = ['neutral', 'happy', 'sad', 'angry', 'proud', 'tired', 'scared', 'sneaky']
const BASE = look => `look ${look}\nbody age=30 height=1.76\ncolours main=#4a6a86 second=#3a3d4a hair=#4a2f1d\n`
/// The names of one sort with a little picture each.
async function list(ctx, a) {
  if (!a.what) { const t = await words(ctx), n = k => t.ready.filter(r => r[0] === k && (!a.look || !r[1] || r[1] === a.look)), row = (k, name) => `${name}: ${[...new Set(n(k).map(r => r[2]))].join(', ')}`
    return { text: [row('cut', 'haircuts (hair NAME)'), row('beard', 'beards (beard NAME)'), row('garment', 'wardrobe (wear NAME)'), row('gear', 'gear (gear NAME at=SOCKET)'), row('pose', 'poses (pose NAME)'), `moods (mood NAME): ${MOODS.join(', ')}`, `faces (face shape=NAME): ${SHAPES.join(', ')}`, `sockets: ${t.socket.map(s => s[0]).join(', ')}`, `moves: ${t.move.map(m => m[0]).join(', ')}`, `characters: ${t.character.map(m => m[0]).join(', ')}`, `animals and creatures: ${t.creature.map(m => m[0]).join(', ')}`, `with pictures: bones character list ${[...new Set(Object.keys(SORTS))].filter(k => !['haircuts', 'hair', 'clothes', 'garments', 'things'].includes(k)).join('|')} [--look facet|painted|real]`].join('\n') } }
  const kind = SORTS[a.what.trim()]; if (!kind) throw new Refusal(`there is no list of "${a.what}"`, `pick one of ${Object.keys(SORTS).join(', ')}`)
  const t = await words(ctx), look = a.look ?? 'real'; if (kind === 'socket') return { text: t.socket.map(s => s.join(': ')).join('\n') }
  // A look's own entry stands before a common one.
  const own = new Set(t.ready.filter(r => r[1] === look).map(r => r[0] + r[2])), names = kind === 'move' ? t.move.map(m => [m[0], '']) : kind === 'face' ? SHAPES.map(s => [s, '']) : kind === 'mood' ? MOODS.map(s => [s, '']) : kind === 'character' ? t.character.map(m => [m[0], '']) : kind === 'creature' ? t.creature.map(m => [m[0], '']) : t.ready.filter(r => r[0] === kind && (r[1] === look || !r[1] && !own.has(r[0] + r[2]))).map(r => [r[2], r[3]])
  const wear = 'wear tshirt color=main\nwear jeans\nwear trainers\n', text = n => BASE(look) + ({ cut: `${wear}hair ${n}`, beard: `${wear}hair crop\nbeard ${n}`, garment: `hair crop\n${['jeans', 'trousers', 'shorts', 'chinos'].includes(n) ? 'wear tshirt color=main\n' : ''}wear ${n}`, gear: `${wear}hair crop\ngear ${n}`, pose: `${wear}hair crop\npose ${n}`, face: `${wear}hair crop\nface shape=${n}`, mood: `${wear}hair crop\nmood ${n} amount=1`, move: `${wear}hair crop` }[kind] ?? '')
  const view = { cut: 'portrait', beard: 'portrait', face: 'face', mood: 'three' }[kind] ?? 'three', chars = kind === 'character' || kind === 'creature' ? names.map(([n]) => ({ name: n, ready: true })) : kind === 'move' ? [{ name: 'it', text: text() }] : names.map(([n]) => ({ name: n, text: text(n) }))
  const out = shot(ctx, a.what.trim(), a.out), square = view !== 'three' || kind === 'creature', cellsOf = names.map(([n], i) => kind === 'move' ? { cell: `0/three:0:${n}:0.7`, label: n } : { cell: `${i}/${view}`, label: n })
  await draw(ctx, chars, cellsOf, out, square ? 240 : 200, square ? 240 : 300, 8); return { text: [...names.map(([n, s]) => s ? `${n}: ${s}` : n), rel(out)].join('\n'), images: [out] }
}

const HERO = (name, text) => `/// The hero as text. While you change it, look with: bones character sheet ${name}
namespace ${name}

/// Every word: docs/CHARACTERS.md, or: bones character words
pub const HERO: str = """
${text.trim().split('\n').map(l => '    ' + l.trim()).join('\n')}
"""
`
const GAME = name => `/// ${name}: one character on a floor. It looks at the camera; drag to turn round it, wheel to come near, WASD to walk, space for the next move.
namespace ${name}

pub struct Game { app: app.App, frame: gfx.Frame, batch: gfx.Batch, floor: u32, hero: Vec<cast.Actor>, turn: f32 = 0.4, far: f32 = 3.6, next: u64 = 0 }
fn hero(mut b: gfx.Batch) -> cast.Actor needs { rhi.Host } fails { cast.Bad } {
    let c = cast.build("${name}", HERO, cast.Options {})?
    // One model for every level of detail; the actor picks by distance.
    let models = [b.add(m) for m in c.models]
    let a = cast.Actor.on(c, models)
    a.walker.yaw = 3.14159
    a
}
pub fn init() -> Game needs { rhi.Host, plat.Plat } {
    let window = app.App.open("${name}", 1280, 720)
    let frame = gfx.Frame.new()
    let batch = gfx.Batch.new(frame)
    let floor = batch.add_mesh(geo.box(math.Vec3.new(40.0, 0.2, 40.0)), geo.Material { albedo: math.Vec3.new(0.23, 0.24, 0.22), rough: 0.9 })
    let who: Vec<cast.Actor> = try { [hero(mut batch)?] } catch { cast.Bad { why } => {
        // A slip in the text: which line, what is wrong, what is allowed.
        app.log(why)
        window.quit = true
        []
    } }
    Game { app: window, frame, batch, floor, hero: who }
}
pub fn frame(mut g: Game) needs { rhi.Host, plat.Plat } {
    if g.hero.is_empty() || !g.app.begin() { return }
    let i = g.app.input
    if i.button[0] { g.turn -= i.mouse_dx * 0.01 }
    g.far = (g.far * (1.0 - i.wheel * 0.08)).clamp(0.6, 14.0)
    let go = anim.Move {
        forward: if i.held(app.KEY_W) { 1.5 } else if i.held(app.KEY_S) { -1.2 } else { 0.0 }
        turn: if i.held(app.KEY_A) { 1.8 } else if i.held(app.KEY_D) { -1.8 } else { 0.0 }
    }
    if i.hit(app.KEY_SPACE) {
        let moves = anim.move_names()
        g.hero[0].play(moves[g.next % moves.len()], false) catch { cast.Bad { why } => app.log(why) }
        g.next += 1
    }
    let at = g.hero[0].walker.at
    let to = at.add(math.Vec3.new(0.0, g.hero[0].cast.height * (if g.far < 1.6 { 0.88 } else { 0.52 }), 0.0))
    let eye = to.add(math.Vec3.new(g.turn.sin() * g.far, 0.18 * g.far, g.turn.cos() * g.far))
    g.hero[0].tick(cast.Act { go, look: .Some(eye) }, 1.0 / 60.0) { _x, _z => 0.0 }
    g.batch.clear()
    g.batch.push(g.floor, math.Mat4.from_translation(math.Vec3.new(0.0, -0.1, 0.0)))
    g.hero[0].draw(mut g.batch, eye)
    g.batch.upload()
    let env = gfx.Environment { sun_dir: math.Vec3.new(-0.5, 0.8, 0.6), sun_color: math.Vec3.new(4.4, 4.0, 3.5), fog_density: 0.004 }
    g.frame.begin(g.app.w, g.app.h, g.app.time, gfx.Camera { eye, target: to, fov: 0.6 }, env, [])
    let c = rhi.Cmd.new()
    for k in g.frame.shadows() {
        g.frame.begin_shadow(mut c, k)
        g.batch.cast(mut c)
        c.end()
    }
    g.frame.begin_opaque(mut c)
    g.batch.draw(mut c)
    c.end()
    g.frame.begin_late(mut c)
    g.batch.draw_late(mut c)
    c.end()
    g.frame.finish(mut c)
    let _ = c.submit()
    g.app.end()
}
pub fn main() -> u8 {
    provide { rhi.Host, plat.Plat } {
        let g = init()
        while !g.app.quit { frame(mut g) }
        0
    }
}
@export("bones_start") pub fn web_start() -> u64 { provide { rhi.Host, plat.Plat } { std.hot.box_new(init()) } }
@export("bones_frame") pub fn web_frame(h: u64) {
    provide { rhi.Host, plat.Plat } {
        let g: Game = std.hot.box_take(h)
        frame(mut g)
        std.hot.box_put(h, move g)
    }
}
`
const PACKAGE = name => `/// \`${name}\`: one character, built from the text in hero.blood.
Package {
    name: "${name}"
    entry: "${name}.main"
    caps: [.Scheduler]
    deps: [Dep { name: "app" }, Dep { name: "input" }, Dep { name: "anim", caps: [.Scheduler] }, Dep { name: "cast", caps: [.Scheduler] }, Dep { name: "figure", caps: [.Scheduler] }, Dep { name: "gfx" }, Dep { name: "geo" }, Dep { name: "plat", allow_ffi: true }, Dep { name: "rhi", allow_ffi: true }, Dep { name: "math", source: .Blood }]
    ffi: Ffi { symbols: ["bones_start", "bones_frame"] }
}
`
/** The recipe a new game begins with, for each look. */
export const FIRST = { facet: 'look facet\nbody age=32 sex=female build=athletic height=1.72\nhair ponytail color=chestnut\nwear longsleeve color=cream low=1.05 ease=0.004\nwear jerkin color=forest ease=0.04\nwear trousers color=umber\nwear long_boots\nwear sword_belt\npose relaxed', painted: 'look painted\nbody age=26 sex=female build=athletic height=1.72\nhair swept color=auburn\nwear tunic color=teal\nwear trousers color=umber\nwear belt\nwear boots\nwear scarf color=ochre\npose relaxed', real: 'look real\nbody age=34 sex=male build=average height=1.80\nhair side color=chestnut\nface stubble=0.7\nwear tshirt color=white low=0.98\nwear jacket color=navy low=0.80 flare=0.12\nwear jeans ease=0.004\nwear work_boots\npose relaxed' }

export const CHARACTER = {
  character: {
    about: 'People, animals and other figures from a few lines of text: new (a game with one character to change), sheet (one picture with front, side, back, portrait, hands, levels of detail and moves), film (frames of a move), check (budget, what comes through clothes, flicker, weights, levels), list (haircuts, wardrobe, moves … with pictures), random (believable people), describe (somebody or an animal from plain words: "old blacksmith with a grey beard and a limp"), words (the whole language), text (the recipe of a ready one), adopt (a rigged .glb or .fbx from elsewhere on our skeleton, so that it walks, looks and holds things: which joint became which, what is missing, a picture in moves), keep (a person, or a figure from a file with its levels, as one .cast file that a game loads with cast.from_store), export (a character as .glb with skeleton and moves). An animal has the same sheet, film, check, text and export. A recipe is read when it is drawn: no build after an edit.',
    args: {
      do: { type: 'string', pos: 0, required: true, choices: ['new', 'sheet', 'film', 'check', 'list', 'random', 'describe', 'words', 'text', 'adopt', 'keep', 'export'], about: 'what to do' },
      what: { type: 'string', pos: 1, about: 'new: a name; sheet, film, check: a game, a recipe file, a ready name (ranger, wolf), plain words ("red fox") or the recipe itself, several with commas; list: haircuts, beards, wardrobe, gear, poses, moods, faces, moves, sockets, characters, animals; random: how many; describe: plain words, several with | between them; words: one word, or all for the whole document; adopt, keep: a rigged .glb or .fbx, which sheet, film and check take as well, several with commas, and a kept .cast too' },
      look: { type: 'string', choices: LOOKS, about: 'facet (flat planes), painted (smooth and brushed) or real, for new, list, random and describe' },
      say: { type: 'string', about: 'for new: the recipe to begin with, lines separated by ; or line ends' },
      view: { type: 'string', about: `for sheet: only these, with commas, larger: ${VIEWS.join(', ')}, each also with level, move and seconds as in three:0:run:1.2; for film: one` },
      size: { type: 'string', about: 'for sheet with --view and for film: pixels of one picture, as 680x680; in the views face and quarter the head is 1/1.7 of the height, in portrait and profile 1/2.1' }, cols: { type: 'number', about: 'for sheet with --view and for film: pictures in a row' }, bare: { type: 'boolean', about: 'for sheet with --view and for film: no captions and no gaps, for cutting apart and for blind questions' },
      move: { type: 'string', about: 'for film: walk, run, sprint, a move from the list (an animal: walk, run, gallop, uphill, or its own), or a file whose moves this character shall do: motion capture as .bvh, a .glb or an .fbx, dance.bvh or dance.fbx:NAME, or recipes of your own as .txt, moves.txt:NAME (one recipe, or several with a line === NAME before each); for film also what a face does: face.laugh or face.smile*0.5+look_x*-1 (moods, frown, laugh, surprise, fear, disgust, wink, kiss and single shapes), say.Good_morning_my_friend (a spoken line, _ for a space), blink, gaze.-40.10 (looks 40 degrees to its right and 10 up); for check: the moves to go through, with commas, or all; for export: the clips to write, with commas' },
      seconds: { type: 'number', about: 'for film: how long, default 1.6' }, stop: { type: 'number', about: 'for film: the second at which the game says stop, for moves that go round' }, frames: { type: 'number', about: 'for film: how many pictures, default 12' },
      seed: { type: 'number', about: 'for random and describe, and for words in place of a recipe: the first number' }, style: { type: 'string', choices: ['folk', 'city', 'sport', 'work', 'fantasy'], about: 'for random: how they dress' },
      own: { type: 'boolean', about: 'for adopt: it keeps the skeleton and the clips of its file, whatever they are, and the sheet shows it standing, walking, attacking and dying by them; in a game that is anim.Own' },
      lods: { type: 'boolean', about: 'for export: all three levels of detail in the file, which adopt, keep and sheet read again. The others take what levels a file has by themselves' },
      jpeg: { type: 'number', about: 'for keep: how well colours are kept, 1 to 100, default 92; 0 keeps them exactly and makes the file larger' },
      height: { type: 'number', about: 'for adopt and keep: metres from the soles to the crown, when the file has another size' },
      save: { type: 'string', about: 'for random, describe and text: a .txt file under games/NAME/assets/ or build/ for the recipes; for adopt: a .map file to write the table of joints to (beside the model it is found by itself); for export: the .glb to write; for keep: the .cast' }, out: { type: 'string', about: 'PNG under build/ to write' }
    },
    run: async (ctx, a) => {
      switch (a.do) {
        case 'new': {
          const n = a.what ?? ''; if (!/^[a-z][a-z0-9_]{1,30}$/.test(n)) throw new Refusal(`"${n}" cannot be a game name`, 'use small letters, digits and _, starting with a letter: bones character new hero')
          if (existsSync(join(ROOT, 'games', n)) || existsSync(join(ROOT, 'engine', n)) || ['math', 'image', 'std', 'main'].includes(n)) throw new Refusal(`the name "${n}" is taken`, 'pick another')
          const text = a.say ? a.say.split(/[;\n]/).map(l => l.trim()).filter(Boolean).join('\n') : FIRST[a.look ?? 'real']
          if (WILD.test(text)) throw new Refusal('new makes a game with a person in it', 'an animal is looked at without a game (bones character sheet "red fox"), and docs/CHARACTERS.md#creatures shows the lines that put it into yours')
          if (text.includes('"""') || /[\\$]/.test(text)) throw new Refusal('a recipe holds no quotes, $ or \\'); const out = shot(ctx, n, a.out); await draw(ctx, [{ name: n, text }], ['three', 'back', 'portrait'].map(v => cell(v, 0)), out, 420, 560, 3)
          const d = join(ROOT, 'games', n); mkdirSync(d, { recursive: true }); writeFileSync(join(d, 'hero.blood'), HERO(n, text)); writeFileSync(join(d, n + '.blood'), GAME(n)); writeFileSync(join(d, 'package.blood'), PACKAGE(n))
          writeFileSync(join(d, 'README.md'), `# ${n}\n\nOne character, made from the text in hero.blood. \`tools/bones character sheet ${n}\` shows it from all sides, \`tools/bones run ${n} --window\` opens it.\n`)
          return { text: `made games/${n}: the character is the text in games/${n}/hero.blood\nnext: change a line, then: bones character sheet ${n}; when it looks right: bones character check ${n}\nwords: bones character words, names: bones character list, guide: docs/CHARACTERS.md\n${rel(out)}`, images: [out] }
        }
        case 'sheet': {
          const { list: l, from, lost = [] } = await who(ctx, a.what, a); if (l.length > 24) throw new Refusal(`${l.length} characters are too many for one sheet`, 'at most 24'); const out = shot(ctx, 'sheet', a.out)
          if (a.view) { const v = a.view.split(','), c = l.flatMap((p, i) => v.map(x => ({ ...cell(x, i), label: l.length > 1 ? `${p.name} ${cell(x, i).label}` : cell(x, i).label }))); if (c.length > 48) throw new Refusal(`${c.length} pictures are too many`, 'fewer views or characters'); const big = c.length <= 4; await draw(ctx, l, c, out, ...sized(a, big ? 640 : 420, big ? 760 : 520), across(a, l.length > 1 && v.length > 1 ? v.length : Math.min(c.length, 4)), {}, !!a.bare) }
          else if (l.length > 1) await draw(ctx, l, l.flatMap((p, i) => [{ cell: `${i}/three`, label: p.name }]).concat(l.map((p, i) => ({ cell: `${i}/portrait`, label: p.name }))), out, 320, 420, Math.min(l.length, 8))
          else if (wild(l[0])) await draw(ctx, l, (/^\s*beast\b/m.test(l[0].text) ? WHOLE : WHOLE.map(([c, ...x]) => [c.replace('gallop', 'run'), ...x])).map(([c, label, small]) => ({ cell: `0/${c}`, label, small })), out, ...sized(a, 440, 360), across(a, 4))
          else await draw(ctx, l, ALL.map(([c, label]) => ({ cell: `0/${c}`, label })), out, 400, 500, 4)
          return { text: [`${from}: ${l.map(p => p.name).join(', ')}`, ...lost, rel(out)].join('\n'), images: [out] }
        }
        case 'film': {
          const { list: l } = await who(ctx, a.what, a), file = /^(.*\.(?:glb|gltf|fbx|bvh|txt))(?::(.+))?$/i.exec(a.move?.trim() ?? ''), from = file && foreign(file[1]).list[0], m = file ? 'learned' : a.move ?? 'walk', n = Math.round(a.frames ?? 12), s = a.seconds ?? 1.6; if (!(n >= 1 && n <= 40)) throw new Refusal('frames must be 1 to 40'); if (!(s > 0 && s <= 20)) throw new Refusal('seconds must be more than 0 and at most 20')
          const v = a.view ?? 'three'; if (!VIEWS.includes(v)) throw new Refusal(`there is no view "${v}"`, `views: ${VIEWS.join(', ')}`); const out = shot(ctx, m.replace(/\W/g, '_'), a.out), env = { ...(a.stop >= 0 ? { STOP: String(a.stop) } : {}), ...(from ? { LEARN: from.file, ...(from.map ? { LEARN_MAP: from.map } : {}), ...(file[2] ? { LEARN_CLIP: file[2] } : {}) } : {}) }
          const time = i => (s * (i + 0.5) / n).toFixed(2), name = file ? file[2] ?? from.name : m, r = await draw(ctx, l.slice(0, 1), Array.from({ length: n }, (_, i) => ({ cell: `0/${v}:0:${m}:${time(i)}`, label: `${name} ${time(i)} s` })), out, ...(wild(l[0]) ? sized(a, 360, 300) : sized(a, 280, 360)), across(a, Math.min(n, 6)), env, !!a.bare), of = k => r.text.split('\n').filter(x => x.startsWith(k + '\t')).map(x => x.slice(k.length + 1))
          return { text: [`${l[0].name}: ${name}, ${n} pictures over ${s} s`, ...(file ? [`moves of the file: ${of('clip').map(c => c.split('\t')).map(([n, t]) => `${n} ${(+t).toFixed(1)} s`).join(', ')}`, ...of('note').map(n => `note: ${n}`)] : []), rel(out)].join('\n'), images: [out] }
        }
        case 'check': {
          const { list: l } = await who(ctx, a.what, a), r = await studio(ctx, l, { ASK: 'check', ...(a.move ? { MOVES: a.move } : {}) }, false), lines = r.text.split('\n').map(x => x.split('\t')).filter(x => ['ok', 'look', 'fault'].includes(x[0]))
          if (!lines.length) throw new Refusal('the studio told nothing', r.text.slice(-800)); return { ok: !lines.some(x => x[0] === 'fault'), text: lines.map(([k, n, t]) => `${k.padEnd(5)} ${n}: ${t}`).join('\n') }
        }
        case 'list': return list(ctx, a)
        case 'random': {
          const n = Math.round(Number(a.what ?? 12)); if (!(n >= 1 && n <= 24)) throw new Refusal(`"${a.what}" is not a number of people from 1 to 24`, 'bones character random 12'); const look = a.look ?? 'real', r = await studio(ctx, null, { ASK: 'random', COUNT: String(n), SEED: String(Math.round(a.seed ?? 1)), LOOK: look, STYLE: a.style ?? 'folk' }, false)
          const l = recipes(r.text, 'it'), out = shot(ctx, 'random', a.out), to = a.save && saving(a.save, '.txt'); await draw(ctx, l, l.map((p, i) => ({ cell: `${i}/three`, label: p.name })), out, 300, 420, Math.min(n, 8)); if (to) writeFileSync(to, r.text.trim() + '\n')
          return { text: `${to ? `saved ${rel(to)}` : r.text.trim()}\n${rel(out)}\ntake one: write "look ${look}", "seed N${a.style ? ` style=${a.style}` : ''}" and the lines you want otherwise`, images: [out] }
        }
        case 'describe': {
          const say = (a.what ?? '').split('|').map(t => t.trim()).filter(Boolean); if (!say.length || say.length > 24) throw new Refusal('describe wants the words, for one to 24', 'bones character describe "old blacksmith with a grey beard and a limp"'); const seed = Math.round(a.seed ?? 1)
          // The same words four times are four people.
          const all = say.length > 1 ? say : [say[0], say[0], say[0], say[0]], r = { text: '' }
          // A program's words are kept only so far: a few at a time.
          for (let i = 0; i < all.length; i += 6) r.text += (await studio(ctx, null, { ASK: 'describe', TEXT: all.slice(i, i + 6).join('|'), SEED: String(seed + i), ...(a.look ? { LOOK: a.look } : {}) }, false)).text + '\n'
          const told = [...r.text.matchAll(/^told\t(\d+)\t(\w+)\t?(.*)$/gm)].map(m => ({ animal: m[2] === 'animal', missed: m[3] })), l = recipes(r.text.replace(/^told\t.*$/gm, ''), 'it'), label = i => say.length > 1 ? say[i].slice(0, 34) : `seed ${seed + i}`, w = 320, h = 440
          const out = shot(ctx, 'described', a.out), to = a.save && saving(a.save, '.txt')
          await draw(ctx, l, l.map((_, i) => ({ cell: `${i}/three`, label: label(i) })), out, w, h, Math.min(l.length, 6))
          if (to) writeFileSync(to, l.map((p, i) => `=== ${p.name}\n# ${all[i]}\n${p.text.trim()}\n`).join(''))
          const lost = [...new Set(told.map((t, i) => t.missed && [`not used in "${all[i]}": ${t.missed}`, ...wearing(t.missed, lookOf(l[i]?.text ?? '') ?? a.look)].join('\n')).filter(Boolean))]
          return { text: [to ? `saved ${rel(to)}` : say.length > 1 ? '' : l[0].text.trim(), ...lost, rel(out)].filter(Boolean).join('\n'), images: [out] }
        }
        case 'words': {
          const t = await words(ctx), w = a.what?.trim(); if (w === 'all') return { text: page(t) }
          if (w && !t.word.some(x => x[1] === w)) { const l = wearing(w); if (l.length) return { text: l.join('\n').trim() }; throw new Refusal(`there is no word "${w}"`, `words: ${t.word.map(x => x[1]).join(', ')}`) }
          let group = ''; return { text: t.word.filter(x => !w || x[1] === w).map(([g, p, first, says]) => `${g !== group && !w ? `\n[${group = g}]\n` : ''}${p}${first ? ` ${first.toUpperCase()}` : ''}: ${says}${w ? elsewhere(w) + '\n' + t.key.filter(k => k[0] === p).map(([, k, kind, s]) => `  ${k}=${kind}${s ? `  ${s}` : ''}`).join('\n') : ` (${t.key.filter(k => k[0] === p && k[1] !== first).map(k => k[1]).join(' ')})`}`).join('\n').trim() }
        }
        case 'adopt': {
          if (!/\.(glb|gltf|fbx)$/i.test(a.what?.trim() ?? '')) throw new Refusal('adopt takes a .glb, .gltf or .fbx file with a skeleton', 'bones character adopt games/mine/assets/hero.glb')
          const { list: l } = foreign(a.what.trim()), out = shot(ctx, 'adopt', a.out), to = a.save && saving(a.save, '.map'); l[0].height = a.height
          if (a.own) {
            const of = (t, k) => t.split('\n').filter(x => x.startsWith(k + '\t')).map(x => x.slice(k.length + 1)), can = t => (of(t, 'can')[0] ?? '').split(', ')
            const r = await draw(ctx, l, OWN.map(([c, label, small]) => ({ cell: `0/${c}`, small, label: t => c.includes(':') && !can(t).includes(label) ? `no clip: ${label}` : label })), out, 320, 420, 5, { OWN: '1' }), [tall, joints, tris] = of(r.text, 'size')[0].split('\t'), can1 = can(r.text), lacks = ['idle', 'walk', 'attack', 'die'].filter(d => !can1.includes(d))
            return { text: [`${rel(l[0].file)}: ${(+tall).toFixed(2)} m, ${joints} moving nodes, ${tris} triangles`, ...weighed(r.text, rel(l[0].file)), ...of(r.text, 'note').map(n => `note: ${n}`), `by its own clips it can: ${can1.join(', ')}`, lacks.length ? `no clip for: ${lacks.join(', ')} (a clip is found by such a word in its name)` : '', ...of(r.text, 'clip').map(c => c.split('\t')).map(([n, s, deed, pace, round]) => `  ${n}: ${(+s).toFixed(2)} s${round === 'true' ? ', goes round' : ''}${deed ? `, ${deed}` : ''}${+pace > 0 ? `, feet hold at ${(+pace).toFixed(2)} m/s` : ''}`), 'in a game: anim.Own, see docs/CHARACTERS.md', rel(out)].filter(Boolean).join('\n'), images: [out] }
          }
          const r = await draw(ctx, l, ADOPTED.map(([c, label, small]) => ({ cell: `0/${c}`, label, small })), out, 320, 420, 5), of = k => r.text.split('\n').filter(x => x.startsWith(k + '\t')).map(x => x.slice(k.length + 1))
          const [tall, joints, tris] = of('size')[0].split('\t'), levels = tris.split(' / ').length, map = of('map').join('\n'), clips = of('clip').map(c => c.split('\t')); if (to) writeFileSync(to, map + '\n')
          return { text: [`${rel(l[0].file)}: ${(+tall).toFixed(2)} m, ${joints} joints, ${tris} triangles${levels > 1 ? ` in ${levels} levels` : ''}`, ...weighed(r.text, rel(l[0].file)), ...of('note').map(n => `note: ${n}`), clips.length ? `its own clips: ${clips.map(([n, s]) => `${n} ${(+s).toFixed(1)} s`).join(', ')}` : '', to ? `saved ${rel(to)}` : `which joint is which (wrong? correct the line in a file ${rel(l[0].file).replace(/\.\w+$/, '.map')}):\n${map}`, rel(out)].filter(Boolean).join('\n'), images: [out] }
        }
        case 'keep': {
          const { list: l } = await who(ctx, a.what, a); if (l.length > 1) throw new Refusal('keep takes one figure at a time'); if (a.height && l[0].file) l[0].height = a.height
          const jpeg = Math.round(a.jpeg ?? 92); if (!(jpeg >= 0 && jpeg <= 100)) throw new Refusal('jpeg must be 0 to 100')
          const to = saving(a.save ?? `build/${l[0].name.replace(/\.\w+$/, '').replace(/\W/g, '_')}.cast`, '.cast'), r = await studio(ctx, l, { KEEP: to, JPEG: String(jpeg) }, false), of = k => r.text.split('\n').filter(x => x.startsWith(k + '\t')).map(x => x.slice(k.length + 1)), w = of('kept')[0]?.split('\t')
          if (!w) throw new Refusal('the studio kept nothing', r.text.slice(-800))
          return { text: [`kept ${rel(to)}: ${w[0]} level${w[0] === '1' ? '' : 's'}, ${w[1]} joints, ${w[2]} moves of its own, ${(w[3] / 1e6).toFixed(1)} MB`, ...of('note').map(n => `note: ${n}`), `in a game: let h = store.load("${rel(to).split('/').at(-1)}"), later cast.from_store(store, h); it is for this version of Bones`, `look at it: bones character sheet ${rel(to)} --view three:0,three:1,three:2`].join('\n') }
        }
        case 'export': {
          const { list: l } = await who(ctx, a.what, a), to = saving(a.save ?? `build/${l[0].name.replace(/\W/g, '_')}.glb`, '.glb'), asked = (a.move ?? '').split(',').map(m => m.trim()).filter(Boolean), steps = asked.filter(m => STEPS.includes(m)), rest = asked.filter(m => !STEPS.includes(m))
          // The engine makes a person's steps while the game runs, from speed, build and ground: there is no clip of them to write.
          if (steps.length && !wild(l[0])) throw new Refusal(`an export of a person carries no ${steps.map(m => `"${m}"`).join(' or ')}: Bones makes standing, walking and running while the game runs, from speed, build and ground, so there is no clip of them`,
            `leave ${steps.length > 1 ? 'them' : 'it'} out${rest.length ? `: --move ${rest.join(',')}` : ''} and let the other program walk the skeleton; the clips there are: bones character list moves. To see the walk: bones character film ${/\s/.test(a.what) ? 'NAME' : a.what} --move ${steps[0]}. The export of an animal does carry stand, walk and run`)
          const r = await studio(ctx, l.slice(0, 1), { EXPORT: to, MOVES: a.move ?? '', ...(a.lods ? { LODS: '1' } : {}) }, false), w = /^wrote\t(\d+)\t(\d+)\t(\d+)\t(\d+)$/m.exec(r.text)
          if (!w) throw new Refusal('the studio wrote nothing', r.text.slice(-800)); return { text: `saved ${rel(to)}: ${w[1]} triangles, ${w[2]} joints, ${w[3]} clips, ${(w[4] / 1e6).toFixed(1)} MB` }
        }
        default: {
          const { list: l } = await who(ctx, a.what, a), text = l.map(c => c.text.trim()).join('\n'), to = a.save && saving(a.save, '.txt'); if (to) writeFileSync(to, text + '\n')
          return { text: to ? `saved ${rel(to)}` : text }
        }
      }
    }
  }
}
