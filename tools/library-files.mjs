// What the recipes and the effects of a game take from the library by name, laid among the files of the game: `use barrel` reads library/models/barrel.txt, `style
// art=comic-ink` reads library/styles/comic-ink.style. Whoever plays has no checkout, so without these the scene could not build the recipe there.
// `k.effect("clang", "the sword hits metal")` leads to library/effects/hit_impact.vfx, which is laid at effects/hit_impact.vfx.
//   node tools/library-files.mjs ASSETS OUT   writes OUT/library/… and says how many. tools/build-web.sh and tools/pack-assets.sh call it.
import { existsSync, readFileSync } from 'node:fs'
import { basename, dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { plain, sources } from './wasm/held.mjs'; import { copy, files as below } from './files.mjs'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
/** The texts of the recipes that name styles: the files below `assets` in a game with scenes, and in every game what its code says, for `k.model` builds a recipe that stands there. */
const texts = assets => {
  const all = below(assets), code = [...new Set([...sources(basename(dirname(resolve(assets)))) ?? [], ...all])].filter(f => f.endsWith('.blood') && !/[/_]tests?\.blood$/.test(f))
  return [...all.some(f => f.endsWith('.scene')) ? all.filter(f => f.endsWith('.txt')).map(f => readFileSync(f, 'utf8')) : [], ...code.map(f => readFileSync(f, 'utf8').replace(/\\n|(?<!=)"/g, '\n'))]
}
const STYLE = /^[ \t]*style\b[^#\n]*?\bart[ \t]*=[ \t]*(["']?)([a-z0-9-]+)(@\d+)?/gm
/** The files of the library that the recipes below `assets` name, by their path from the root of the checkout. Models only for a game with scenes: code that builds recipes reads those itself. */
export function named(assets, root = ROOT) {
  const all = below(assets), out = new Set(), styles = text => { for (const m of text.matchAll(STYLE)) { add(`library/styles/${m[2]}.style`); if (m[3]) add(`library/styles/${m[2]}${m[3]}.style`) } }
  const todo = all.some(f => f.endsWith('.scene')) ? all.filter(f => f.endsWith('.txt')) : []
  const add = f => { if (out.has(f) || !existsSync(join(root, f))) return; out.add(f); if (f.endsWith('.txt')) todo.push(join(root, f)) }
  for (let f; (f = todo.pop());) {
    const text = readFileSync(f, 'utf8')
    for (const m of text.matchAll(/^use[ \t]+(["']?)([A-Za-z0-9_-]+)\1[ \t]*(?:#.*)?$/gm)) if (!existsSync(join(dirname(f), `${m[2]}.txt`))) add(`library/models/${m[2]}.txt`)
    styles(text)
  }
  texts(assets).forEach(styles)
  return [...out].sort()
}
/** The engine asks for each style twice, for the library's and for the game's own. The one that is missing would be an error 404 in the console of every player, so a copy of
 *  the other stands there, which changes nothing: [from, its name in the finished game]. */
export function twins(assets, root = ROOT) {
  const out = new Map()
  for (const text of [...texts(assets), ...named(assets, root).filter(f => f.endsWith('.txt')).map(f => readFileSync(join(root, f), 'utf8'))])
    for (const m of text.matchAll(STYLE)) for (const n of [m[2], ...m[3] ? [m[2] + m[3]] : []]) {
      const shared = join(root, `library/styles/${n}.style`), own = join(assets, `styles/${n}.style`), [s, o] = [existsSync(shared), existsSync(own)]
      if (s && !o) out.set(`styles/${n}.style`, shared); if (o && !s) out.set(`library/styles/${n}.style`, own)
    }
  return [...out].map(([to, from]) => [from, to]).sort((a, b) => a[1] < b[1] ? -1 : 1)
}
/** The files of library/effects that the words of a game may lead to. engine/vfx/senses.blood has the tables; they are read loosely here, by the first letters of a word: a file too
 *  many is a kilobyte that nobody loads. `texts` are the words of its effects. */
export function shelved(texts, root = ROOT) {
  const src = readFileSync(join(root, 'engine/vfx/senses.blood'), 'utf8'), from = n => { const at = src.indexOf(`const ${n}:`); return src.slice(at, src.indexOf('\n]', at)) }
  const files = [...from('LIBRARY').matchAll(/\("(\w+)", "/g)].map(m => m[1]), out = new Set()
  const rows = ['SENSES', 'STUFFS'].flatMap(t => [...from(t).matchAll(/^ {4}\("([^"]+)".*$/gm)].map(m => ({ words: m[1].split(' '), leads: [...m[0].matchAll(/lib:(\w+)/g)].map(l => l[1]) })))
  const same = (a, b) => a === b || Math.min(a.length, b.length) > 2 && a.slice(0, 4).startsWith(b.slice(0, Math.min(a.length, 4)))
  for (const text of texts) {
    if (plain(text)) continue
    const said = text.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean), says = w => { const p = w.split('_'); return said.some((_, i) => p.every((q, j) => i + j < said.length && same(said[i + j], q))) }
    for (const f of files) if (says(f)) out.add(f)
    if (['beam', 'laser', 'ray'].some(says)) out.add('laser_hit') // these two stand in the code of `Clause.guess`, not in a table
    for (const r of rows) if (r.leads.length && r.words.some(says)) for (const f of r.leads) out.add(f)
  }
  if (out.has('landing_dust')) out.add('ground_slam')
  return [...out].sort()
}
/** The words of all effects that a game teaches: the texts of its calls of `effect`, or, where a call takes them from somewhere else, every text of that file; and the blocks of its scenes. */
export function worded(assets) {
  const out = [], quoted = s => [...s.matchAll(/"((?:[^"\\\n]|\\.)*)"/g)].map(m => m[1])
  for (const f of [...new Set([...sources(basename(dirname(resolve(assets)))) ?? [], ...below(assets)])]) {
    if (f.endsWith('.scene')) for (const m of readFileSync(f, 'utf8').matchAll(/\beffect[ \t]+([^\n]*)/g)) { if (!/\bfile=/.test(m[1])) out.push(m[1].replace(/\b(scale|play)=\S+/g, '').replace(/\b(name|say)=/g, '')) }
    if (!f.endsWith('.blood') || /[/_]tests?\.blood$/.test(f)) continue
    const text = readFileSync(f, 'utf8').replace(/(^|\s)\/\/.*$/gm, ''), calls = [...text.matchAll(/\.effect\s*\(([^\n]*)/g)]
    for (const c of calls) { const both = /^\s*"(?:[^"\\]|\\.)*"\s*,\s*"((?:[^"\\]|\\.)*)"/.exec(c[1]); if (both && !/\$/.test(both[1])) out.push(both[1]); else { out.push(...quoted(text)); break } }
  }
  return out
}
/** The art styles that recipes below `assets` or the code ask for and the finished game would not hold: [style, the first file that asks]. `without` are the parts of the engine that the build leaves
 *  out (tools/wasm/held.mjs); without the part `styles` it holds none. A game without scenes has only its code asked, see `named`. */
export function unheld(assets, without = '', root = ROOT) {
  const all = below(assets), none = without.split(/\s+/).includes('styles'), out = new Map(), scenes = all.some(f => f.endsWith('.scene'))
  const code = [...new Set([...sources(basename(dirname(resolve(assets)))) ?? [], ...all].map(f => resolve(f)))].filter(f => f.endsWith('.blood') && !/[\\/_]tests?\.blood$/.test(f))
  for (const f of [...scenes ? all.filter(f => f.endsWith('.txt')) : [], ...code, ...named(assets, root).filter(f => f.endsWith('.txt')).map(f => join(root, f))]) {
    const text = readFileSync(f, 'utf8')
    for (const m of (f.endsWith('.blood') ? text.replace(/(^|\s)\/\/.*$/gm, '').replace(/\\n|(?<!=)"/g, '\n') : text).matchAll(STYLE))
      if (!out.has(m[2]) && (none || ![join(root, 'library'), assets].some(d => existsSync(join(d, `styles/${m[2]}.style`))))) out.set(m[2], relative(root, f).replaceAll('\\', '/'))
  }
  return [...out]
}
export const twin = (assets, to) => { for (const [from, f] of twins(assets)) copy(from, join(to, f)) }
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [assets, to] = process.argv.slice(2); if (!to) { console.error('usage: node tools/library-files.mjs ASSETS OUT'); process.exit(2) }
  const list = named(assets); for (const f of list) copy(join(ROOT, f), join(to, f))
  twin(assets, to)
  // Without its style no such model can be built where the game runs, and only the console of the player would say so.
  const left = unheld(assets, process.env.BONES_WITHOUT)
  if (left.length) { console.error(`${left.map(([s, f]) => `${f} asks for the art style ${s}`).join(', ')}, and this build does not hold it: its models would be missing. ${/\bstyles\b/.test(process.env.BONES_WITHOUT ?? '') ? 'Build with BONES_WITH=styles, which keeps the art styles' : 'Look at the name: tools/bones style list'}.`); process.exit(1) }
  // The game's own file of that name counts first.
  const effects = shelved(worded(assets)).filter(n => !existsSync(join(assets, `effects/${n}.vfx`))); for (const n of effects) { copy(join(ROOT, `library/effects/${n}.vfx`), join(to, `effects/${n}.vfx`)); list.push(`effects/${n}.vfx`) }
  if (list.length) console.log(`from the library: ${list.join(', ')}`)
}
