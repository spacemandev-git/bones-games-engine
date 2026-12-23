// node tools/font-licences.mjs ASSETS OUT: copies the licence of every font a game brings into OUT, the folder licences/ of its release: inside
// game.pack nobody could read it. The licence is a file OFL*.txt, LICENSE* or LICENCE* beside the font. A font without one is named in a line.
import { readdirSync, copyFileSync, mkdirSync } from 'node:fs'
import { join, relative } from 'node:path'
const [assets, out] = process.argv.slice(2), used = new Set(), bare = []
const walk = d => {
  const all = readdirSync(d, { withFileTypes: true }).filter(e => !e.name.startsWith('.')).sort((a, b) => a.name < b.name ? -1 : 1), files = all.filter(e => !e.isDirectory()).map(e => e.name)
  const fonts = files.filter(f => /\.(ttf|otf|ttc)$/i.test(f)), papers = files.filter(f => /^(OFL.*\.txt|LICEN[SC]E.*)$/i.test(f)), here = relative(assets, d).split(/[/\\]/).filter(Boolean)
  if (!papers.length) bare.push(...fonts.map(f => join(d, f)))
  // The folder stands in the name, so that two of them do not meet, nor one and the engine's own: font-fonts-OFL.txt. Capitals count for nothing on some systems.
  if (fonts.length) for (const f of papers) { const base = ['font', ...here, f].join('-'); let to = base; for (let n = 2; used.has(to.toLowerCase()); n++) to = `${n}-${base}`; used.add(to.toLowerCase()); mkdirSync(out, { recursive: true }); copyFileSync(join(d, f), join(out, to)) }
  for (const e of all) if (e.isDirectory()) walk(join(d, e.name))
}
walk(assets)
if (bare.length) console.log(`no licence beside ${bare.join(', ')}: put its text there as OFL.txt or LICENSE.txt, and the release brings it in licences/`)
