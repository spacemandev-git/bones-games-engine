// A level file may name anything the engine can build, so the code for all of it is reachable in every game with levels. This keeps out of a browser
// build what the game's own files never name; engine/held is what the engine asks, docs/PERFORMANCE.md (Size) says what it brings.
//   node tools/wasm/held.mjs GAME        prints the parts that GAME does without. tools/build-web.sh hands them to the linker as BONES_WITHOUT
//   node tools/wasm/held.mjs --why GAME  prints for each part the first file that names it
//   node tools/wasm/held.mjs --make      makes held/PART.o anew: after a new Blood, when tools/test/size.mjs says so (clang 23)
//   node tools/wasm/held.mjs --names ARGS...  for --make: called in the place of the linker
// held/PART.o says `false` under the very name of `held.PART`. The linker meets it first, takes it for all calls, and drops what lies behind them.
import { readFileSync, writeFileSync, existsSync, readdirSync, statSync, mkdirSync } from 'node:fs'; import { join, dirname } from 'node:path'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url)), root = join(here, '../..')
/** The words that ask for a part. One anywhere in a scene or in the code of the game is enough, comments aside: too much costs only size. */
export const PARTS = {
  houses: /\bbuildings?\b/, castles: /\b(castles?|palaces?|kinds_of_house)\b/i, ruined: /\bruined\b/, wrecks: /\bbreaks\b|\bwrecks?\b/i, wheels: /\bvehicles?\b/, people: /\bnpc\b/, painted: /\b(painted|courier|falconer|ferryman)\b|\bcast\.(names|described)\b/,
  stuffs: /\b(materials?|decals?|worn)\b|\.mat\b/, models: /\.(glb|gltf|fbx|obj|stl|ply)\b/i, images: /\.(png|jpe?g|webp|bmp|gif)\b/i, sounds: /\.(wav|qoa|ogg)\b/i, greens: /\bcover\b/,
  // A game that is missed here still has its models and people, but all at once. `Track.build(` is a game's own; `s.build(` is the stage's only in a game that has one.
  making: /(?<!\b[A-Z]\w*)\.(model|build|ask)\s*\(|\b(Kit|Stage|Models)\.(model|build|ask)\s*\(|\.scene\b|(?<!\.)\bentity\b/, dressing: /\.(actor|cast)\s*\(|\bnpc\b/,
  // A model takes a style when the code hands it one, so the code names the package.
  styles: /\bstyle\.[a-z]*(Choice|Style|gather|pick)\b|\bart=/i,
  // Letters by their name, by a theme that has them, or by a number: a `font:` that is worked out may be either.
  // A drawing of `draw` is painted once, with words like `font=serif` in its recipe, so letters that come later would come too late.
  serif: /\b(SERIF|Parchment)\b|(?<![.\w])draw\.(pictures|paint|paint_in)\s*\(|\bthemes\s*\(|\b(body|strong|display|font)\b\s*[:=]?\s*3\b|\bfont:(?!\s*(\d|(ui\.)?(SANS|BOLD|HEAVY)\b))/, heavy: /\b(HEAVY|Redline)\b|(?<![.\w])draw\.(pictures|paint|paint_in)\s*\(|\bthemes\s*\(|\b(body|strong|display|font)\b\s*[:=]?\s*2\b|\bfont:(?!\s*(\d|(ui\.)?(SANS|BOLD|SERIF)\b))/,
  scenes: /\.show\s*\(|\bopen_(scene|view)\b|\bgfx\b|(?<!\bapp)\.frame\b/ }
/** These come as files when they are drawn all the same, so what is added later brings none of them. */
const LETTERS = ['serif', 'heavy']
const files = dir => existsSync(dir) ? readdirSync(dir).flatMap(n => { const p = `${dir}/${n}`; return statSync(p).isDirectory() ? files(p) : [p] }) : []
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
/** The first file of the game that names each part; no entry for a part that none names. */
export function named(game, base = root) {
  const why = {}, all = sources(game, base)
  // Nothing is known about a game of another checkout, so it holds everything.
  if (!all) return Object.fromEntries(Object.keys(PARTS).map(p => [p, '?']))
  const staged = all.some(f => /package\.blood$/.test(f) && /"stage"/.test(readFileSync(f, 'utf8')))
  for (const f of all) {
    const text = /\.(blood|scene|add)$/.test(f) && !/[/_]tests?\.blood$/.test(f) ? readFileSync(f, 'utf8').replace(/(^|\s)\/\/.*$/gm, '') : '', name = f.slice(base.length + 1)
    // What players add later may name anything.
    const open = /\/assets\/grafts\//.test(f) || /\bgraft\.|\brealm\./.test(text)
    // The display face of a game may be called by the name of a theme (engine/ui/faces.blood), and is another file.
    const plain = text.replace(/(\bletters:\s*|\.wear\()"[^"]*"/g, '')
    // A theme and a recipe may lie in a text file.
    const theme = /\/assets\/.*\.(txt|theme|json)$/.test(f) && statSync(f).size < 1e6 ? readFileSync(f, 'utf8') : ''
    if (theme) for (const p of ['styles', ...LETTERS]) if (!why[p] && PARTS[p].test(theme)) why[p] = name
    for (const [part, words] of Object.entries(PARTS)) if (!why[part] && (open && !LETTERS.includes(part) || words.test(LETTERS.includes(part) ? plain : part === 'making' && !staged ? text.replace(/\.build\s*\(/g, '(') : text) || /\/assets\//.test(f) && words.test(name))) why[part] = name
  }
  return why
}

const [what, ...rest] = process.argv.slice(2)
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (what === '--names') {
    const list = readFileSync(rest.find(a => a.startsWith('@')).slice(1), 'utf8').match(/[^\s'"]+\.o\b/g), found = {}
    for (const f of list) for (const m of readFileSync(f).toString('latin1').matchAll(/blood\$held_held\.(\w+)\$[0-9a-f]{32}/g)) if (m[1] in PARTS) found[m[1]] = m[0]
    mkdirSync(join(here, 'held'), { recursive: true })
    for (const p in PARTS) {
      if (!found[p]) { console.error(`held: nothing calls held.${p}`); process.exit(1) }
      const text = `target datalayout = "e-m:e-p:32:32-p10:8:8-p20:8:8-i64:64-i128:128-n32:64-S128-ni:1:10:20"\ntarget triple = "wasm32-unknown-unknown"\ndefine hidden fastcc noundef i1 @"${found[p]}"() { ret i1 false }\n`
      const r = spawnSync('clang', ['-x', 'ir', '-', '--target=wasm32-unknown-unknown', '-flto=thin', '-O2', '-c', '-o', join(here, 'held', p + '.o')], { input: text, encoding: 'utf8' })
      if (r.status) { console.error(r.error?.message ?? r.stderr); process.exit(1) }
    }
  } else if (what === '--make') {
    const r = spawnSync('tools/build-web.sh', ['start_third', 'build/web/held'], { cwd: root, stdio: 'inherit', env: { ...process.env, BONES_THREADS: '0', BONES_NAMES: '1', BONES_WITHOUT: '' } })
    process.exit(r.status ?? 1)
  } else if (what === '--why') { const why = named(rest[0]); for (const p in PARTS) console.log(`${p.padEnd(8)} ${why[p] ?? '-'}`) }
  else { const why = named(what); console.log(Object.keys(PARTS).filter(p => !why[p]).join(' ')) }
}
