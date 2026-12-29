// `bones feature add GAME NAME`: a feature of a game as a file of its own, joined to the game by two lines of its features.blood. The texts lie in tools/agent/empty.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT, Refusal, game, lock, packages } from './core.mjs'
import { pick } from './empty.mjs'

const HERE = join(ROOT, 'tools/agent/empty')
/// What a game needs for features, for one that was made without.
const HOOKS = g => `in struct Game: \`features: Features = Features {}\`; g.run_features(.Open) at the end of init, .Step in the tick, .Draw before the picture is shown and .Hud while one plays; and games/${g}/features.blood:\n${readFileSync(join(HERE, 'features.blood'), 'utf8').replaceAll('NAME', g)}`

export function addFeature(g, name) {
  const dir = join(ROOT, 'games', g), list = join(dir, 'features.blood'), file = join(dir, name + '.blood'), tests = join(dir, name + '_tests.blood')
  if (!/^[a-z][a-z0-9_]{1,30}$/.test(name ?? '')) throw new Refusal(`"${name ?? ''}" is no name for a feature`, 'small letters, digits and _: bones feature add my_game shop')
  // Inside the game a feature is called by its bare name, which would hide a package.
  if (name === 'std' || packages().some(p => p.split('/').pop() === name)) throw new Refusal(`${name} is a package of the engine, and one name cannot mean both`, `take another: bones feature add ${g} my_${name}`)
  if (!existsSync(list)) throw new Refusal(`${g} has no features.blood`, `a game made by bones new --empty for one player has it. Add it by hand, ${HOOKS(g)}`)
  for (const f of [file, tests]) if (existsSync(f)) throw new Refusal(`games/${g}/${f.slice(dir.length + 1)} is there already`, 'take another name')
  let t = readFileSync(list, 'utf8')
  for (const [head, line] of [['pub struct Features {', `pub ${name}: ${name}.State = ${name}.State {}`], ['fn Game.run_features(', `${name}.run(mut g, now)`]]) {
    const end = t.indexOf('\n}', t.indexOf(head)); if (!t.includes(head) || end < 0) throw new Refusal(`games/${g}/features.blood has no \`${head}\``, `it reads like this:\n${readFileSync(join(HERE, 'features.blood'), 'utf8').replaceAll('NAME', g)}`)
    t = `${t.slice(0, end)}\n    ${line}${t.slice(end)}`
  }
  const main = readFileSync(join(dir, g + '.blood'), 'utf8'), title = name[0].toUpperCase() + name.slice(1).replaceAll('_', ' ')
  const text = f => pick(readFileSync(join(HERE, f), 'utf8'), /\blevel: kit\.Level\b/.test(main) ? 'level' : /\bsprite\.Batch\b/.test(main) ? 'flat' : '').replaceAll('NAME', g).replaceAll('WHAT', name).replaceAll('TITLE', title)
  writeFileSync(file, text('feature.blood')); writeFileSync(tests, text('feature_tests.blood')); writeFileSync(list, t)
  return `games/${g}/${name}.blood is a feature of ${g}: what it remembers and what it does at each moment. Write all of it there, its rules in functions that games/${g}/${name}_tests.blood can call.\nfeatures.blood has its two lines; no other file has to change, so branches that add features merge by themselves.\nThen: bones check ${g}, bones test ${g}`
}
export const FEATURE = {
  feature: {
    about: 'A feature of a game, such as a shop or day and night, in a file of its own with its state, rules, keys, picture and tests: add GAME NAME writes it and joins it by two lines. Several people or agents can add features to one game at the same time.',
    args: { do: { type: 'string', pos: 0, required: true, choices: ['add'], about: 'what to do' }, game: { type: 'string', pos: 1, required: true, about: 'the game' }, name: { type: 'string', pos: 2, required: true, about: 'small letters, digits and _' } },
    run: (ctx, a) => { game(a.game); return lock('feature-' + a.game, () => ({ text: addFeature(a.game, a.name) })) }
  }
}
