// A level file may name anything the engine can build, so the code for all of it is reachable in every game with levels. This keeps out of a browser
// build what the game's own files never name; engine/held is what the engine asks, docs/PERFORMANCE.md (Size) says what it brings.
//   node tools/wasm/held.mjs GAME        prints the parts that GAME does without. tools/build-web.sh hands them to the linker as BONES_WITHOUT
//   node tools/wasm/held.mjs --why GAME  prints for each part the first file that names it
//   node tools/wasm/held.mjs --make      makes held/PART.o anew: after a new Blood, when tools/test/size.mjs says so. Those here are from Clang 18, which every newer linker reads; one from 23 is read by 23 alone
//   node tools/wasm/held.mjs --names ARGS...  for --make: called in the place of the linker
// held/PART.o says `false` under the very name of `held.PART`. The linker meets it first, takes it for all calls, and drops what lies behind them.
import { readFileSync, writeFileSync, existsSync, readdirSync, statSync, mkdirSync, rmSync } from 'node:fs'; import { join, dirname } from 'node:path'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url'; import { files } from '../files.mjs'

const here = dirname(fileURLToPath(import.meta.url)), root = process.env.BONES_PLACE || join(here, '../..')
const read = f => readFileSync(join(root, f), 'utf8'), table = (text, name) => { const at = text.indexOf(`const ${name}:`), end = text[text.indexOf('= ', at) + 2] === '[' ? /\]\n/g : /"\n/g; end.lastIndex = at; return text.slice(at, end.exec(text).index + 1) }
let words
/** Whether `Effect.describe` understands a sentence by the things an effect is made of alone, without what happens and without the library (engine/vfx/senses.blood). In doubt it does not. */
export function plain(say) {
  words ??= (() => {
    const w = read('engine/vfx/words.blood'), s = read('engine/vfx/senses.blood'), split = t => t.split(' '), first = (t, n = 0) => [...t.matchAll(/^ {4}\((.*)\),$/gm)].flatMap(m => split([...m[1].matchAll(/"([^"]*)"/g)][n][1])), one = (t, n) => split(/"([^"]*)"/.exec(table(t, n))[1])
    return { presets: new Set([...table(read('engine/vfx/presets.blood'), 'PRESETS').matchAll(/\("(\w+)"/g)].map(m => m[1])), things: new Set(first(table(w, 'THINGS'))),
      known: new Set([...first(table(w, 'THINGS')), ...first(table(w, 'ELEMENTS'), 1), ...first(table(w, 'MODS')), ...one(w, 'LOUDER'), ...one(w, 'QUIETER'), ...one(w, 'FILLER'), ...[...table(read('engine/vfx/text.blood'), 'COLORS').matchAll(/\("(\w+)"/g)].flatMap(m => [m[1], m[1] + 'en']), ...split('puff more less with without then plus while but and also no')]),
      raw: new Set([...one(s, 'RAW'), 'footstep']), told: new Set([...one(s, 'WHENS'), ...one(s, 'PLACES'), ...one(s, 'HERE')]), pairs: [...first(table(s, 'SENSES')), ...first(table(s, 'STUFFS')), ...[...table(s, 'LIBRARY').matchAll(/\("(\w+)", "/g)].map(m => m[1])].filter(p => p.includes('_')) }
  })()
  let text = say.trim().toLowerCase(); if (words.presets.has(text)) return true
  for (const p of words.known) if (p.includes('_')) text = text.replaceAll(p.replaceAll('_', ' '), p)
  const bare = w => w.length > 3 && w.endsWith('s') && !words.known.has(w) ? w.slice(0, -1) : w
  return text.split(/[,;.]|\b(?:with|without|then|plus|while|but|and|also|no|minus)\b/).every(part => {
    const own = part.split(/[^a-z0-9_]+/).filter(Boolean), said = own.map(bare), flat = `_${said.join('_')}__${own.join('_')}_`
    return said.every(w => words.known.has(w) && !words.told.has(w)) && !words.pairs.some(p => !words.known.has(p) && flat.includes(`_${p}`)) && (!said.some(w => words.raw.has(w)) || said.some(w => words.things.has(w) && w !== 'footstep'))
  })
}
/** Whether the code or the scene `text` teaches an effect in words that are not plain, or in words that cannot be read here. */
const tells = text => [...text.matchAll(/\.effect\s*\(([^\n]*)/g)].some(m => { const both = /^\s*"[^"$\\]*"\s*,\s*"([^"$\\]*)"\s*\)/.exec(m[1]); return both ? !plain(both[1]) : !/^[^(),]*(\([^()]*\)[^(),]*)*\)/.test(m[1]) })
  || [...text.matchAll(/\beffect(?=\s+[\w-]+\s*=|\s+["$])([^\n]*)/g)].some(m => { if (/\bfile=/.test(m[1])) return false; const of = n => new RegExp(`\\b${n}=(?:\\\\?"([^"$\\\\]*)\\\\?"|([\\w-]+)(?!\\S))`).exec(m[1]), s = /\bsay=/.test(m[1]) ? of('say') : of('name'); return !s || !plain(s[1] ?? s[2]) })
  || /\bword:\s*"effect"|\bEffect\.describe/.test(text)
/** The words that ask for a part. One anywhere in a scene or in the code of the game is enough, comments aside: too much costs only size. */
export const PARTS = {
  // A release gets its pack from tools/pack.sh, which says so by BONES_PACKED=1: no file of the game does.
  houses: /\bbuildings?\b/, castles: /\b(castles?|palaces?|kinds_of_house)\b/i, ruined: /\bruined\b/, wrecks: /\bbreaks\b|\bwrecks?\b/i, wheels: /\bvehicles?\b/, people: /\bnpc\b/, painted: /\b(painted|courier|falconer|ferryman)\b|\bcast\.(names|described)\b/,
  // Low-poly people: the look, the ready ones, and villagers like `smith-3` by their trade, which code may put together from two texts.
  facets: /^\s*gear\s+name=|\b(facet|fighter|archer|mender|veteran|wayfarer|wanderer|rambler)\b(?!:)|\b(folk|baker|smith|farmer|fisher|trader|guard|child|herder|carpenter|weaver|innkeeper|porter|elder|scribe|florist|woodcutter|townsman|townswoman)(?=["-])|\bcast\.(names|described|TRADES|towns\w+|folk|folk_of)\b/m, beings: /\b(animal_head|golems?)\b|\bcast\.described\b/,
  stuffs: /\b(materials?|decals?)\b|\.mat\b|\bworn\b(?!\s*\(\s*\))/, models: /\.(glb|gltf|fbx|obj|stl|ply)\b/i,
  // Only what a model file holds tells, see `inside`.
  reliefs: /(?!)/, squeezed: /(?!)/,
  takes: /\.bvh\b|\.(learn_file|recorded)\s*\(/i, images: /\.(png|jpe?g|webp|bmp|gif)\b/i, png: /\.png\b/i, jpeg: /\.(jpe?g|cast)\b/i, webp: /\.(webp|gif|bmp|qoi|ppm)\b/i, fbx: /\.fbx\b/i, obj: /\.obj\b/i, ply: /\.ply\b/i, packs: /\.(pack|cast)\b|\bpack:|\bStoreDesc\.pack\b/i, sounds: /\.(wav|qoa|ogg)\b/i, streams: /\badd_(stream|speech)\b|\bk(it)?\.say\s*\(|\.(speaker|recording)\s*\((?!\s*\))/ /* `agent.recording()` is another */, tunes: /\.tune\b(?!\s*\()|\.tune\s*\((?![^)\n]*\bmut\b)|\bSong\.parse\b/ /* `agent.tune("speed", mut x)` is no music */, greens: /\bcover\b|\.grows\s*\(/, woods: /\bplants(?=\s+[\w-]+\s*=|\s+["$])|\bword:\s*"plants"/, pictures: /\bstandees?\b|\.doll\s*\(/i,
  // A name put together in code has its ending somewhere; `k.videos` is where a game reaches one that it has.
  videos: /\.(mp4|m4v|mov|webm)\b/i,
  // A game that is missed here still has its models and people, but all at once. `Track.build(` is a game's own; `s.build(` is the stage's only in a game that has one.
  making: /(?<!\b[A-Z]\w*)\.(model|build|ask)\s*\(|\b(Kit|Stage|Models)\.(model|build|ask)\s*\(|\.scene\b|(?<!\.)\bentity\b/, dressing: /\.(actor|cast)\s*\(|\bnpc\b|^\s*gear\s+name=/m,
  // `wear` with a text is a word of themes, `wear(mut k, line)` one of people.
  gear: /\bnpc\b[^\n]*\bwears=|^\s*gear\s+name=|\.(un)?equip(_in)?\s*\(\s*[^)\s]|\.wear\s*\(\s*mut\b|\bgear\.txt\b|\bk\.gear\b|\blogic\.Gear\b/m,
  // Its things may come from files: ready ones, or as they are. `gear.txt` is read below.
  forged: /=[^\n=]*\bfile\s+[\w./-]+\.\w+\b|\bk\.gear\s*=|\blogic\.Gear\b/,
  // They may be made from recipes, which brings the workshop of `model` with it, 380 kB packed. The files that a list names are made ready by tools/bake.sh and need neither
  // this nor `models`; only a game that thinks up its list in the code reads them as they are.
  crafted: /=[^\n=]*\bfile\s+[\w./-]+\.txt\b|\bk\.gear\s*=|\blogic\.Gear\b/,
  // A model takes a style when the code hands it one, so the code names the package.
  styles: /\bstyle\.[a-z]*(Choice|Style|gather|pick)\b|\bart=/i,
  // A game in an art style: the line of a scene, or the words in the code.
  drawn: /\bstyle\s+art=|\bstyle:\s*"[a-z]|\.draw_as\s*\(/,
  // Effects by words: the call in the code, or the block of a scene.
  effects: /\.effect\s*\(|\beffect(?=\s+[\w-]+\s*=|\s+["$])|\bword:\s*"effect"/,
  // The same where they tell what happens, or name a file of library/effects.
  senses: { test: tells },
  // Letters by their name, by a theme that has them, or by a number: a `font:` that is worked out may be either.
  // A drawing of `draw` is painted once, with words like `font=serif` in its recipe, so letters that come later would come too late.
  serif: /\b(SERIF|Parchment)\b|(?<![.\w])draw\.(pictures|paint|paint_in)\s*\(|\bthemes\s*\(|\b(body|strong|display|font)\b\s*[:=]?\s*3\b|\bfont:(?!\s*(\d|(ui\.)?(SANS|BOLD|HEAVY)\b))/, heavy: /\b(HEAVY|Redline)\b|(?<![.\w])draw\.(pictures|paint|paint_in)\s*\(|\bthemes\s*\(|\b(body|strong|display|font)\b\s*[:=]?\s*2\b|\bfont:(?!\s*(\d|(ui\.)?(SANS|BOLD|SERIF)\b))/,
  // A game that uses the raw link itself, or a build whose caller asks for it below. Grafts cannot open it.
  link: /\blink_(recv|send)\s*\(/,
  // The marks are called by the code of a game, by `kit` or by `ui`, or named in a screen of `ui.Screens`: `mark over=door`.
  signs: /^\s*mark\s+[\w{"]|\.((prompt|number|marker|says)_at|bar_over|(prompt|bar|number|marker|says)_on|speaker)\s*\(|\bk(it)?\.say\s*\(/m,
  // A screen of `ui.Screens` that is written in, from `assets/NAME.ui` or a text of the code.
  ui_fields: /^\s*field\b/m, ui_abilities: /^\s*abilities\s+[\w{]/m, ui_wheels: /^\s*wheel\s+[\w{]/m,
  // What a game tells its maker: `KitDesc { tells: TELLS }`, or `telemetry` without the kit. For `--tell` alone a build is asked: BONES_WITH=tells.
  tells: /\btells:(?!\s*"")|\btelemetry\./,
  // Edits of a running scene. `Level.open_varied` needs only the link.
  tuning: /\bopen_with\s*\(|\.edit\s*\(/,
  // Nothing opens that `may_open` has not named, in a game without the kit too.
  reveals: /\.(reveal|may_open)\s*\(/,
  // `Kit.hit` is not asked for by its name, for there are others: nobody calls it without a `kit.Hit`.
  hits: /\bkit\.Hit\b|\.(hits|landing)\s*\(/,
  // Worlds and nebulae: a block of a scene, at the start of its line, with words behind it or nothing; in the code a text that begins with one and a field, for `"rings"` alone is any
  // word; the look of open space; or the calls.
  space: /(^[ \t]*|"[ \t]+)(planet|moon|rings|asteroids|nebula|stars)(?=[ \t]+([\w-]+(=|[ \t]|["\r\n]|$)|[#"$])|[ \t]*["\r\n]|[ \t]*$)|"(planet|moon|rings|asteroids|nebula|stars)(?=[ \t]+([\w-]+=|#))|\blook=(space|airless)\b|\blook:\s*"space"|\.space\s*\(\s*"|\bspace\.(Space|Planet|Belt|Rings|Backdrop)\b|\.cosmos\b|\bword:\s*"(planet|moon|rings|asteroids|nebula|stars)"/m,
  scenes: /\.air\b|(?<!\bscreens)\.show\s*\(|\bopen_(scene|view)\b|\bgfx\b|(?<!\bapp)\.frame\b/ }
/** These come as files when they are drawn all the same, so what is added later brings none of them. */
const LETTERS = ['serif', 'heavy']
/** What only the code of the game itself can ask for: no scene and no other file that players bring leads there. */
const OWN = ['tuning', 'takes', 'link', 'hits', 'reveals', 'streams', 'signs', 'ui_abilities', 'ui_wheels', 'tells']
/** What a mod does without unless the game itself has it: 70 kB for sentences that plain words (`big puff of dust`) or a file of the mod can replace, the worlds of a game in space,
 * two things in model files: the exact lean of a baked relief, and maps under Zstandard, which can lie there without it; and what people wear and hold. */
const DEAR = ['senses', 'space', 'reliefs', 'squeezed', 'gear', 'forged', 'crafted']
/** What picture readers an asset needs by what is in it, for names lie: a `.png` may be a JPEG, and most models hold no picture at all. The same for baked relief and squeezed maps. */
const PICTURES = ['png', 'jpeg', 'webp'], MAPS = ['reliefs', 'squeezed'], heads = [[/^\x89PNG/, 'png'], [/^\xff\xd8/, 'jpeg'], [/^(RIFF....WEBP|GIF|BM|qoif|P[36]\s)/s, 'webp'], [/^\xabKTX 20\xbb/, 'squeezed']]
const inside = [[/image\/png|\x89PNG/, 'png'], [/image\/jpe?g|\xff\xd8\xff/, 'jpeg'], [/image\/(webp|gif|bmp)|RIFF....WEBP/s, 'webp'], [/"normalTexture"/, 'reliefs'], [/image\/ktx2|\xabKTX 20\xbb/, 'squeezed']]
function pictures(f) {
  if (/\.(fbx|pack)$/i.test(f)) return [...PICTURES, ...MAPS] // squeezed, so nothing can be seen from outside
  if (/\.obj$/i.test(f)) return ['reliefs']
  const b = readFileSync(f).toString('latin1')
  return (/\.(glb|gltf)$/i.test(f) ? inside : heads).filter(([is]) => is.test(b)).map(([, part]) => part)
}
/** Code that reads what it is handed, wherever that is from. */
const READS = /\bart\.read\s*\(|\bheld\.picture\b|\.dropped\s*\(|(?<![.\w])(image|gltf)\.[a-z]\w*\s*\(/
/** A text in code as the engine will read it: in `look facet\nanimal_head kind=fox` the `n` would hide the word behind it from the patterns. */
const spoken = text => text.replace(/\\(.)/g, (all, c) => 'nrt'.includes(c) ? '\n' : all)
/** Every file of the game, of the games and organs it is built from, and of their assets, or null for a game that is not in this checkout. */
export function sources(game, base = root) {
  const seen = new Set(), all = []
  if (!existsSync(join(base, 'games', game))) return null
  // A package may have another name than its folder: games/show_isle_api is `isles`.
  const homes = {}, name = /name:\s*"([^"]+)"/; for (const d of ['games', 'organs']) for (const n of existsSync(join(base, d)) ? readdirSync(join(base, d)) : []) { const f = join(base, d, n, 'package.blood'); if (existsSync(f)) homes[name.exec(readFileSync(f, 'utf8'))?.[1]] ??= `${d}/${n}` }
  const add = dir => { if (seen.has(dir) || !existsSync(join(base, dir))) return; seen.add(dir)
    all.push(...files(join(base, dir)))
    for (const m of readFileSync(join(base, dir, 'package.blood'), 'utf8').matchAll(/name:\s*"([^"]+)"/g)) if (homes[m[1]]) add(homes[m[1]]) }
  add(`games/${game}`)
  return all
}
/** Lists of things to wear, and the files that such a list names. */
export const isGear = f => /\/assets\/(.*\/)?gear\.txt$/.test(f)
export const worn = text => text.split('\n').map(l => /^[^#=]*.*? = file\s+(\S+)/.exec(l.replace(/\/\/.*$/, ''))?.[1]).filter(Boolean)
/** The first file of the game that names each part; no entry for a part that none names. `list` is there for the test, which lists as Windows does on every machine. */
export function named(game, base = root, list = sources) {
  // Windows writes \ between folders, and all that follows asks for `/assets/` and the like.
  const why = {}, all = list(game, base)?.map(f => f.replaceAll('\\', '/'))
  let mods = ''
  // What a build shall hold though no file names it: BONES_WITH="gear" tools/build-web.sh GAME.
  for (const p of (process.env.BONES_WITH ?? '').split(/\s+/).filter(Boolean)) if (p in PARTS) why[p] = 'BONES_WITH'; else throw new Error(`BONES_WITH: no part is called ${p}; there are ${Object.keys(PARTS).join(', ')}`)
  // Nothing is known about a game of another checkout, so it holds everything.
  if (!all) return Object.fromEntries(Object.keys(PARTS).map(p => [p, '?']))
  const lies = end => all.some(f => /\/assets\//.test(f) && f.toLowerCase().endsWith(end))
  // What a list of things to wear names comes as a ready thing, see engine/kit/ready.blood.
  const ready = new Set(all.filter(isGear).flatMap(f => worn(readFileSync(f, 'utf8')).map(n => join(dirname(f), n))))
  const staged = all.some(f => /package\.blood$/.test(f) && /"stage"/.test(readFileSync(f, 'utf8')))
  for (const f of all) {
    const text = /\.(blood|scene|add|ui)$/.test(f) && !/[/_]tests?\.blood$/.test(f) ? spoken(readFileSync(f, 'utf8').replace(/(^|\s)\/\/.*$/gm, '')) : '', name = f.slice(base.length + 1)
    // What players add later may name anything that a file can name.
    const open = /\/assets\/grafts\//.test(f) || /\bgraft\.|\brealm\./.test(text)
    if (open) mods ||= name
    const all_of = parts => { for (const p of parts) why[p] ??= name }
    if (isGear(f) && worn(readFileSync(f, 'utf8')).length) why.forged ??= name
    // A ready thing has its pictures in a way of its own, which needs no reader.
    const own = ready.has(join(f)), seen = !own && /\/assets\//.test(f) ? pictures(f) : null
    if (seen) all_of(seen); else if (READS.test(text)) all_of([...PICTURES, ...MAPS, 'fbx', 'obj', 'ply'])
    // A model that is named and does not lie here may hold anything. A list for tools/assets.sh may turn pictures into JPEG.
    for (const [end] of text.matchAll(/\.(glb|gltf|fbx|obj)\b/gi)) if (!lies(end.toLowerCase())) all_of([...PICTURES, ...MAPS])
    if (/\.(txt|list|rules|json)$/.test(f) && statSync(f).size < 1e6 && /^\s*jpeg\s+\d/m.test(readFileSync(f, 'utf8'))) all_of(['jpeg'])
    // The display face of a game may be called by the name of a theme (engine/ui/faces.blood), and is another file.
    const plain = text.replace(/(\bletters:\s*|\.wear\()"[^"]*"/g, '')
    // A theme and a recipe may lie in a text file, and a recipe may say `look painted` where no scene and no code does.
    const theme = /\/assets\/.*\.(txt|theme|json)$/.test(f) && statSync(f).size < 1e6 ? spoken(readFileSync(f, 'utf8')) : ''
    if (theme) for (const p of ['styles', 'painted', 'facets', 'beings', ...LETTERS]) if (!why[p] && PARTS[p].test(theme)) why[p] = name
    for (const [part, words] of Object.entries(PARTS)) if (!why[part] && (open && !LETTERS.includes(part) && !OWN.includes(part) && !DEAR.includes(part) || words.test(LETTERS.includes(part) ? plain : part === 'making' && !staged ? text.replace(/\.build\s*\(/g, '(') : text) || /\/assets\//.test(f) && !(own && part !== 'making') && words.test(name))) why[part] = name
  }
  // Where people wear things, a mod may bring more of them, from any file.
  if (why.gear && mods) { why.forged ??= mods; why.crafted ??= mods }
  if (why.crafted) why.making ??= why.crafted
  return why
}

const [what, ...rest] = process.argv.slice(2)
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (what === '--names') {
    const list = readFileSync(rest.find(a => a.startsWith('@')).slice(1), 'utf8').match(/[^\s'"]+\.o\b/g), found = {}
    for (const f of list) for (const m of readFileSync(f).toString('latin1').matchAll(/blood\$held_held\.(\w+)\$[0-9a-f]{32}/g)) if (m[1] in PARTS) found[m[1]] = m[0]
    mkdirSync(join(here, 'held'), { recursive: true })
    for (const p in PARTS) {
      if (!found[p]) continue
      const text = `target datalayout = "e-m:e-p:32:32-p10:8:8-p20:8:8-i64:64-i128:128-n32:64-S128-ni:1:10:20"\ntarget triple = "wasm32-unknown-unknown"\ndefine hidden fastcc noundef i1 @"${found[p]}"() { ret i1 false }\n`
      const r = spawnSync('clang', ['-x', 'ir', '-', '--target=wasm32-unknown-unknown', '-flto=thin', '-O2', '-c', '-o', join(here, 'held', p + '.o')], { input: text, encoding: 'utf8' })
      if (r.status) { console.error(r.error?.message ?? r.stderr); process.exit(1) }
    }
  } else if (what === '--make') {
    // A game made with the kit asks for nearly all, and one that loads through `asset` for the rest.
    const from = Date.now(), shows = 'test_held_1', dir = join(root, 'games', shows)
    // No game of ours shows a screen from a file, so one is made for as long as this takes. Its name is one that Git leaves out.
    mkdirSync(dir, { recursive: true }); process.on('exit', () => rmSync(dir, { recursive: true, force: true }))
    writeFileSync(join(dir, 'package.blood'), `Package {\n    name: "${shows}"\n    entry: "${shows}.main"\n    deps: [Dep { name: "ui" }]\n    ffi: Ffi { symbols: ["bones_start", "bones_frame"] }\n}\n`)
    writeFileSync(join(dir, `${shows}.blood`), `namespace ${shows}\npub struct Game { u: ui.Ui, s: ui.Screens = ui.Screens {} }\n@derive(ui.Shown) pub struct Facts { name: str = "" }\npub fn main() -> u8 { 0 }
@export("bones_start") pub fn web_start() -> u64 { std.hot.box_new(Game { u: ui.Ui.new() }) }
@export("bones_frame") pub fn web_frame(h: u64) {\n    let g: Game = std.hot.box_take(h)\n    g.s.show(mut g.u, "ask", Facts {})\n    std.hot.box_put(h, move g)\n}\n`)
    for (const g of ['start_third', 'gltf_demo', shows]) { const r = spawnSync('tools/build-web.sh', [g, 'build/web/held'], { cwd: root, stdio: 'inherit', env: { ...process.env, BONES_THREADS: '0', BONES_NAMES: '1', BONES_WITHOUT: '' } }); if (r.status !== 0) process.exit(r.status ?? 1) }
    const old = Object.keys(PARTS).filter(p => { const f = join(here, 'held', p + '.o'); return !existsSync(f) || statSync(f).mtimeMs < from - 2000 })
    if (old.length) { console.error(`held: nothing calls ${old.map(p => 'held.' + p).join(', ')}, or the build was kept from before (then delete build/web/ld)`); process.exit(1) }
  } else if (what === '--why') { const why = named(rest[0]); for (const p in PARTS) console.log(`${p.padEnd(8)} ${why[p] ?? '-'}`) }
  else { const why = named(what); if (process.env.BONES_AGENT === '1') why.link = 'BONES_AGENT'; console.log(Object.keys(PARTS).filter(p => !why[p] && !(p === 'packs' && process.env.BONES_PACKED === '1')).join(' ')) }
}
