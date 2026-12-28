// What the recipes and the effects of a game take from the library by name, laid among the files of the game: `use barrel` reads library/models/barrel.txt, `style
// art=comic-ink` reads library/styles/comic-ink.style. Whoever plays has no checkout, so without these the scene could not build the recipe there.
// `k.effect("clang", "the sword hits metal")` leads to library/effects/hit_impact.vfx, which is laid at effects/hit_impact.vfx.
//   node tools/library-files.mjs ASSETS OUT   writes OUT/library/… and says how many. tools/build-web.sh and tools/pack-assets.sh call it.
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync } from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { plain, sources } from './wasm/held.mjs'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const STYLE = /^[ \t]*style\b[^#\n]*?\bart[ \t]*=[ \t]*(["']?)([a-z0-9-]+)(@\d+)?/gm
const below = d => existsSync(d) ? readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? below(join(d, e.name)) : [join(d, e.name)]) : []
/** The files of the library that the recipes below `assets` name, by their path from the root of the checkout. Only a game with scenes: code that builds recipes reads its files itself. */
export function named(assets, root = ROOT) {
  const all = below(assets), out = new Set(); if (!all.some(f => f.endsWith('.scene'))) return []
  const todo = all.filter(f => f.endsWith('.txt'))
  const add = f => { if (out.has(f) || !existsSync(join(root, f))) return; out.add(f); if (f.endsWith('.txt')) todo.push(join(root, f)) }
  for (let f; (f = todo.pop());) {
    const text = readFileSync(f, 'utf8')
    for (const m of text.matchAll(/^use[ \t]+(["']?)([A-Za-z0-9_-]+)\1[ \t]*(?:#.*)?$/gm)) if (!existsSync(join(dirname(f), `${m[2]}.txt`))) add(`library/models/${m[2]}.txt`)
    for (const m of text.matchAll(STYLE)) { add(`library/styles/${m[2]}.style`); if (m[3]) add(`library/styles/${m[2]}${m[3]}.style`) }
  }
  return [...out].sort()
}
/** The engine asks for each style twice, for the library's and for the game's own. The one that is missing would be an error 404 in the console of every player, so a copy of
 *  the other stands there, which changes nothing: [from, its name in the finished game]. */
export function twins(assets, root = ROOT) {
  const out = new Map(); if (!below(assets).some(f => f.endsWith('.scene'))) return []
  for (const f of new Set([...below(assets), ...named(assets, root).map(f => join(root, f))].filter(f => f.endsWith('.txt'))))
    for (const m of readFileSync(f, 'utf8').matchAll(STYLE)) for (const n of [m[2], ...m[3] ? [m[2] + m[3]] : []]) {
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
export const twin = (assets, to) => { for (const [from, f] of twins(assets)) { mkdirSync(join(to, dirname(f)), { recursive: true }); copyFileSync(from, join(to, f)) } }
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [assets, to] = process.argv.slice(2); if (!to) { console.error('usage: node tools/library-files.mjs ASSETS OUT'); process.exit(2) }
  const list = named(assets); for (const f of list) { mkdirSync(join(to, dirname(f)), { recursive: true }); copyFileSync(join(ROOT, f), join(to, f)) }
  twin(assets, to)
  // The game's own file of that name counts first.
  const effects = shelved(worded(assets)).filter(n => !existsSync(join(assets, `effects/${n}.vfx`))); for (const n of effects) { mkdirSync(join(to, 'effects'), { recursive: true }); copyFileSync(join(ROOT, `library/effects/${n}.vfx`), join(to, `effects/${n}.vfx`)); list.push(`effects/${n}.vfx`) }
  if (list.length) console.log(`from the library: ${list.join(', ')}`)
}
