#!/usr/bin/env node
// tools/recipes.mjs [--check]: writes docs/RECIPES.md from games/recipes, so that every snippet is code that builds. --check only says whether it is up to date.
// A recipe is a file: `/// Title`, `namespace recipes`, at most 25 lines of code, `// Change …`.
import { readFileSync, writeFileSync } from 'node:fs'; import { join } from 'node:path'
const root = join(import.meta.dirname, '..'), out = join(root, 'docs/RECIPES.md'), MOST = 25
const GROUPS = {
  'Things in the world': ['door', 'lamp', 'coins', 'flag', 'chimney', 'crates', 'wreck', 'street', 'shatter', 'explosion', 'marks'],
  'Land, sky and weather': ['blocks', 'mountains', 'forest', 'wild', 'village', 'daynight', 'rain'],
  'Space': ['homeworld', 'ringed', 'rocks', 'nebula'],
  'Moving about': ['hills', 'jump', 'camera', 'pad', 'car', 'boat'],
  'Others': ['guard', 'chase', 'talk', 'net', 'realm', 'fbx_figure', 'split'],
  'Screen, sound and story': ['pixels', 'painted', 'watch', 'figure', 'bent', 'health', 'pause', 'save', 'music', 'footsteps', 'cutscene', 'caret', 'tongues', 'ownart'],
}
const read = name => {
  const [, title, code, change] = readFileSync(join(root, `games/recipes/${name}.blood`), 'utf8').match(/^\/\/\/ (.+)\nnamespace recipes\n\n([^]+?)\n\/\/ (Change .+)\n$/) ?? (() => { throw new Error(`games/recipes/${name}.blood does not have the form of a recipe`) })()
  const n = code.split('\n').length; if (n > MOST) throw new Error(`games/recipes/${name}.blood has ${n} lines of code; ${MOST} are the most`)
  const uses = [...new Set([...code.replace(/"""[^]*?"""/g, '').replace(/\/\/.*/g, '').matchAll(/\b(anim|app|art|asset|cloth|foliage|geo|gfx|gltf|kit|letters|logic|mat|math|mixer|nav|net|phys|plat|puppet|realm|rhi|ruin|seq|sky|space|sprite|standee|terrain|town|ui|vehicle|vfx|voxel|water)\.[A-Za-z]/g)].map(m => m[1]))].sort()
  return { name, title, code, change, uses, anchor: title.toLowerCase().replace(/[^a-z0-9 -]/g, '').replace(/ /g, '-') }
}
const groups = Object.entries(GROUPS).map(([g, names]) => [g, names.map(read)])
const doc = `# Recipes

Short answers to things people ask for. Made by \`node tools/recipes.mjs\` from \`games/recipes\`: change the code there, not here.

Copy a snippet into a file of your game under its own \`namespace\` line, and add the packages it names to \`package.blood\` (each engine's README and
\`games/recipes/package.blood\` show how). The game around it has the shape of \`games/starter\`. "Every tick" means 60 times a second: \`logic.Clock\`
counts ticks for you. For \`needs { std.tasks.Tasks }\`, \`main\` provides \`std.tasks.PoolTasks\` and the web exports \`par.Web\`. Look at one with \`RECIPE=door tools/shot.sh recipes build/door.png 120\`, or play with it: \`RECIPE=car build/recipes\`.

${groups.map(([g, rs]) => `**${g}:** ${rs.map(r => `[${r.title[0].toLowerCase()}${r.title.slice(1)}](#${r.anchor})`).join(', ')}.`).join('\n\n')}
${groups.map(([g, rs]) => rs.map(r => `
## ${r.title}
Packages: ${r.uses.map(u => `\`${u}\``).join(' ')}
\`\`\`blood
${r.code}
\`\`\`
${r.change}
`).join('')).join('')}`
if (!process.argv.includes('--check')) { writeFileSync(out, doc); console.log(`docs/RECIPES.md: ${groups.flatMap(g => g[1]).length} recipes`) }
else { let was = ''; try { was = readFileSync(out, 'utf8') } catch {} if (was !== doc) { console.error('docs/RECIPES.md is not what games/recipes says: run node tools/recipes.mjs'); process.exit(1) } console.log('docs/RECIPES.md is up to date') }
