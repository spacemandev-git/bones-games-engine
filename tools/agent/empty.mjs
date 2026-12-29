// The empty games of `bones new NAME --kind KIND --empty`: one text for kinds that are alike, in tools/agent/empty.
// A line `//? first third` opens a part for those kinds only, the next `//?` closes it. NAME is the game, TITLE what stands on its title.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { ENGINE, ROOT } from './core.mjs'

const HERE = join(ROOT, 'tools/agent/empty')
const LEVELS = ['gen', 'scene', 'seed', 'sprite']
/// Which texts a kind is made of, and packages beyond those every game gets.
const KINDS = {
  first: { main: 'hero', scene: 'hero', tests: 'hero_tests' }, third: { main: 'hero', scene: 'hero', tests: 'hero_tests' }, side: { main: 'hero', scene: 'hero', tests: 'hero_tests' }, top: { main: 'hero', scene: 'hero', tests: 'hero_tests' }, click: { main: 'hero', scene: 'hero', tests: 'hero_tests' },
  race: { main: 'drive', scene: 'drive', tests: 'drive_tests', what: 'A car' }, boat: { main: 'drive', scene: 'drive', tests: 'drive_tests', what: 'A boat' }, flight: { main: 'drive', scene: 'drive', tests: 'drive_tests', what: 'An aeroplane' },
  split: { main: 'split', scene: 'hero' },
  coop: { main: 'together', scene: 'hero', files: ['together_rules', 'body'], tests: 'together_tests', net: true, what: 'two' }, party: { main: 'together', scene: 'hero', files: ['together_rules', 'body'], tests: 'together_tests', net: true, what: 'up to eight' },
  world: { main: 'world', scene: 'hero', files: ['world_rules', 'world_link', 'world_server', 'world_alone', 'body'], tests: 'world_tests', net: true, serves: true },
  blocks: { main: 'blocks', works: ['voxel'] }, tiles: { main: 'tiles', tests: 'hero_tests', plain: ['sprite'] },
  rogue: { main: 'levels', level: 'rogue', tests: 'levels_tests', plain: LEVELS, reads: true }, platform: { main: 'levels', level: 'platform', tests: 'levels_tests', plain: LEVELS, reads: true },
}
const WORKS = ['kit', 'phys', 'anim', 'cast', 'figure', 'logic', 'par'], PLAIN = ['agent', 'app', 'geo', 'gfx', 'input', 'mixer', 'seq', 'sky', 'ui', 'vehicle', 'vfx'], OUTSIDE = ['plat', 'rhi']

/// A shared world that is walked with clicks (`--walk click`) instead of keys: what differs from it.
const CLICK = { works: ['nav'], reads: true }

/// The part of a text that is for one kind, or for one of several marks.
export function pick(text, ...marks) {
  let on = true
  return text.split('\n').filter(l => { const m = l.match(/^\/\/\?(.*)$/); if (m) { const of = m[1].trim(); on = !of || of.split(/\s+/).some(w => marks.includes(w)) } return !m && on }).join('\n')
}
const CAPS = '[.Net, .Clock, .Env, .Stdio, .Random, .Fs, .Process, .Scheduler]'
const manifest = (name, { works = [], plain = [], net, serves, reads }) => `/// \`${name}\`: say here what the game is.
Package {
    name: "${name}"
    entry: "${name}.main"
    caps: ${serves ? CAPS : '[.Scheduler]'}${reads ? '\n    test_caps: [.Fs]' : ''}
    deps: [
        ${[...WORKS, ...works].map(d => `Dep { name: "${d}", caps: [.Scheduler] }`).join(', ')}
        ${[...PLAIN, ...plain].map(d => `Dep { name: "${d}" }`).join(', ')}
        ${[...OUTSIDE, ...net ? ['net'] : []].map(d => `Dep { name: "${d}", allow_ffi: true }`).join(', ')}${serves ? `, Dep { name: "realm", allow_ffi: true, caps: ${CAPS} }` : net ? ', Dep { name: "lobby", allow_ffi: true, caps: [.Scheduler] }' : ''}, Dep { name: "math", source: .Blood }
    ]
    ffi: Ffi { symbols: ["bones_start", "bones_frame"] }
}
`
/// The files of an empty game of this kind: [name, text]. `walk`: 'click' for a shared world walked with clicks.
export function empty(name, kind, walk = 'keys') {
  const k = { ...KINDS[kind], ...walk === 'click' ? CLICK : {} }, marks = [kind, `${kind}_${walk}`], title = name.split('_').filter(Boolean).map(w => w[0].toUpperCase() + w.slice(1)).join(' ')
  const text = f => pick(readFileSync(join(HERE, f), 'utf8'), ...marks).replace(/\bNAME(?=\b|_)/g, name).replaceAll('TITLE', title).replaceAll('KIND', kind).replaceAll('VEHICLE', k.what).replaceAll('TOGETHER', k.what).replaceAll('NETstd', k.net ? 'plat.Net, std' : 'std').replaceAll('NETpar', k.net ? 'plat.Net, par' : 'par')
  return [['package.blood', manifest(name, k)], [name + '.blood', text(k.main + '.blood')], ['start.blood', text('start.blood')], ...(k.files ?? []).map(f => [f.replace(/^.*_/, '') + '.blood', text(f + '.blood')]), [name + '_tests.blood', text((k.tests ?? 'tests') + '.blood')], ...k.scene ? [['assets/world.scene', text(k.scene + '.scene')]] : [], ...k.level ? [['assets/world.level', text(k.level + '.level')]] : []]
}
/// Writes them. `scene` may change the text of a scene on its way.
export function writeEmpty(to, name, kind, scene = t => t, walk) { for (const [f, t] of empty(name, kind, walk)) { mkdirSync(dirname(join(to, f)), { recursive: true }); writeFileSync(join(to, f), f.endsWith('.scene') ? scene(t) : t) } }
/// What a game in a folder of its own has besides: the files of tools/agent/outside, by the names they get. What is there already stays.
const OUTSIDE_FILES = { 'workspace.blood': 'workspace.blood', 'AGENTS.md': 'AGENTS.md', gitignore: '.gitignore' }
export function writeOutside(to, name) { for (const [f, as] of Object.entries(OUTSIDE_FILES)) if (!existsSync(join(to, as))) writeFileSync(join(to, as), readFileSync(join(ROOT, 'tools/agent/outside', f), 'utf8').replaceAll('ENGINE', ENGINE).replace(/\bNAME\b/g, name)) }
