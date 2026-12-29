// `bones feature add GAME NAME`: a feature of a game as a file of its own, joined to the game by two lines of its features.blood. The texts lie in tools/agent/empty.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT, Refusal, game, lock, ours, packages, theOne } from './core.mjs'
import { pick } from './empty.mjs'
import { lacks } from './idea.mjs'

const HERE = join(ROOT, 'tools/agent/empty')
/// What a game needs for features, for one that was made without.
const HOOKS = g => `in struct Game: \`features: Features = Features {}\`; g.run_features(.Open) at the end of init, .Step in the tick, .Draw before the picture is shown and .Hud while one plays; and games/${g}/features.blood:\n${readFileSync(join(HERE, 'features.blood'), 'utf8').replaceAll('NAME', g)}`

/// Puts lines at the end of what they belong to in the text of a features.blood: `pub struct Features {`, `fn Game.run_features(`.
export function hook(g, t, fields, calls) {
  for (const [head, lines] of [['pub struct Features {', fields], ['fn Game.run_features(', calls]]) {
    const end = t.indexOf('\n}', t.indexOf(head)); if (!t.includes(head) || end < 0) throw new Refusal(`games/${g}/features.blood has no \`${head}\``, `it reads like this:\n${readFileSync(join(HERE, 'features.blood'), 'utf8').replaceAll('NAME', g)}`)
    t = t.slice(0, end) + lines.map(l => `\n    ${l}`).join('') + t.slice(end)
  }
  return t
}
export function addFeature(g, name) {
  const dir = ours(join(ROOT, 'games', g)), list = join(dir, 'features.blood'), file = join(dir, name + '.blood'), tests = join(dir, name + '_tests.blood')
  if (!/^[a-z][a-z0-9_]{1,30}$/.test(name ?? '')) throw new Refusal(`"${name ?? ''}" is no name for a feature`, 'small letters, digits and _: bones feature add my_game shop')
  // Inside the game a feature is called by its bare name, which would hide a package.
  if (name === 'std' || packages().some(p => p.split('/').pop() === name)) throw new Refusal(`${name} is a package of the engine, and one name cannot mean both`, `take another: bones feature add ${g} my_${name}`)
  if (!existsSync(list)) throw new Refusal(`${g} has no features.blood`, `a game made by bones new --empty for one player has it. Add it by hand, ${HOOKS(g)}`)
  for (const f of [file, tests]) if (existsSync(f)) throw new Refusal(`games/${g}/${f.slice(dir.length + 1)} is there already`, 'take another name')
  const t = hook(g, readFileSync(list, 'utf8'), [`pub ${name}: ${name}.State = ${name}.State {}`], [`${name}.run(mut g, now)`])
  const main = readFileSync(join(dir, g + '.blood'), 'utf8'), title = name[0].toUpperCase() + name.slice(1).replaceAll('_', ' ')
  const text = f => pick(readFileSync(join(HERE, f), 'utf8'), /\blevel: kit\.Level\b/.test(main) ? 'level' : /\bsprite\.Batch\b/.test(main) ? 'flat' : '').replaceAll('NAME', g).replaceAll('WHAT', name).replaceAll('TITLE', title)
  const code = text('feature.blood'), more = lacks(code, readFileSync(join(dir, 'package.blood'), 'utf8')); writeFileSync(file, code); writeFileSync(tests, text('feature_tests.blood')); writeFileSync(list, t)
  return `games/${g}/${name}.blood is a feature of ${g}: what it remembers and what it does at each moment. Write all of it there, its rules in functions that games/${g}/${name}_tests.blood can call.\nfeatures.blood has its two lines; no other file has to change, so branches that add features merge by themselves.\n${more.length ? `It speaks of packages that package.blood does not name. Those that you use go into deps, each on a line of its own:\n${more.map(l => `  ${l},`).join('\n')}\n` : ''}Then: bones check ${g}, bones test ${g}`
}
export const FEATURE = {
  feature: {
    about: 'A feature of a game, such as a shop or day and night, in a file of its own with its state, rules, keys, picture and tests: add GAME NAME writes it and joins it by two lines. Several people or agents can add features to one game at the same time.',
    args: { do: { type: 'string', pos: 0, required: true, choices: ['add'], about: 'what to do' }, game: { type: 'string', pos: 1, about: 'the game; may be left out in its folder' }, name: { type: 'string', pos: 2, about: 'small letters, digits and _' } },
    run: (ctx, a) => { const [g, n] = a.name || !theOne() ? [a.game, a.name] : [theOne(), a.game]; game(g); return lock('feature-' + g, () => ({ text: addFeature(g, n) })) }
  }
}
