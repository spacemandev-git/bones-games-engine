// What the recipes of a game take from the library by name, laid among the files of the game: `use barrel` reads library/models/barrel.txt, `style
// art=comic-ink` reads library/styles/comic-ink.style. Whoever plays has no checkout, so without these the scene could not build the recipe there.
//   node tools/library-files.mjs ASSETS OUT   writes OUT/library/… and says how many. tools/build-web.sh and tools/pack-assets.sh call it.
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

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
export const twin = (assets, to) => { for (const [from, f] of twins(assets)) { mkdirSync(join(to, dirname(f)), { recursive: true }); copyFileSync(from, join(to, f)) } }
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [assets, to] = process.argv.slice(2); if (!to) { console.error('usage: node tools/library-files.mjs ASSETS OUT'); process.exit(2) }
  const list = named(assets); for (const f of list) { mkdirSync(join(to, dirname(f)), { recursive: true }); copyFileSync(join(ROOT, f), join(to, f)) }
  twin(assets, to)
  if (list.length) console.log(`from the library: ${list.join(', ')}`)
}
