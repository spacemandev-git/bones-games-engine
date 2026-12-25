// Offline guides: one topic, one call; or a game idea in the maker's own words, one plan. docs/GUIDES.md holds the loops; the README of the package follows.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT, Refusal, packages, summary } from './core.mjs'
import { advice, ideaArg, plan, techniques } from './gameplay.mjs'
import { answer, brief, speaks } from './idea.mjs'

const SAME = { light: 'lighting', lights: 'lighting', shadows: 'lighting', 'baked lighting': 'lighting', mod: 'grafts', mods: 'grafts', graft: 'grafts', organ: 'organs', module: 'organs', modules: 'organs', scene: 'scenes', level: 'scenes', model: 'models', mesh: 'models', material: 'materials', mat: 'materials', texture: 'materials', vfx: 'effects', character: 'characters', cast: 'characters', people: 'characters', npc: 'characters', creature: 'characters', effect: 'effects', particles: 'effects', sound: 'sounds', audio: 'sounds', music: 'sounds', land: 'terrain', town: 'towns', film: 'films', seq: 'films', camera: 'films', ui: 'interface', menu: 'interface', play: 'playing', input: 'playing', playtest: 'playing', profile: 'speed', performance: 'speed', web: 'browser', new: 'start', kit: 'start', 'games in 3d': '3d', 'games in 2d': '2d', sprites: '2d', pixel: '2d', platformer: '2d', tiles: '2d', style: 'styles', 'art style': 'styles', 'art styles': 'styles', restyle: 'styles', comic: 'styles', drawing: 'drawings', cards: 'drawings', card: 'drawings', icons: 'drawings', icon: 'drawings', badge: 'drawings', mmo: 'many', multiplayer: 'many', online: 'many', coop: 'many', server: 'many', 'worlds for many': 'many' }
/// The sections of docs/GUIDES.md: { topic: { packages, about, text } }.
export function topics() {
  const out = {}; for (const part of readFileSync(join(ROOT, 'docs/GUIDES.md'), 'utf8').split(/^## /m).slice(1)) { const [head, second, third, ...rest] = part.split('\n'); out[head.trim()] = { packages: second.replace('packages: ', '').split(', '), about: third.replace('about: ', ''), text: rest.join('\n').trim() } } return out
}
const readme = p => { const f = ['engine', 'organs'].map(d => join(ROOT, d, p, 'README.md')).find(existsSync); return f ? readFileSync(f, 'utf8').trim() : '' }
/// One recipe of docs/RECIPES.md by its title, in any case.
export function recipe(title) {
  const q = title.toLowerCase(), part = readFileSync(join(ROOT, 'docs/RECIPES.md'), 'utf8').split(/^## /m).slice(1).find(t => t.slice(0, t.indexOf('\n')).trim().toLowerCase() === q)
  return part?.trim()
}
// The table of commands imports this file, so it is asked for only when a plan is made.
async function planned(idea, p) { const { OPS } = await import('./ops.mjs'); return { text: brief(idea, { ops: OPS }) ?? answer(idea, { ops: OPS, feel: p.hits, skip: p.omit, kind: p.kind }).text } }
export const guide = {
  about: 'How to make things, offline: a topic gives its loop of commands and the README of the package behind it. A game idea in your own words gives a plan: the starter, the calls for each need, what is missing, the order of work. Without a topic: the list. Package names and titles of recipes work too.',
  args: { topic: { type: 'string', pos: 0, rest: true, about: 'such as gameplay, lighting, scenes, models, effects, sounds, films, playing, speed, or a package; or a game idea, such as "two pirates look for gold on an island"' }, idea: ideaArg, short: { type: 'boolean', about: 'only the loop or matching names' } },
  run: async (ctx, a) => {
    if (a.idea !== undefined) {
      if (a.topic) throw new Refusal('choose a topic or an idea', 'try bones guide --idea "forgiving jumps"')
      // Words about feel or light alone ask for techniques, not for a whole game.
      const p = plan(a.idea); return a.short || (p.hits.length || p.omit.length) && !p.kind && !speaks(a.idea) ? { text: advice(p, a.short) } : planned(a.idea, p)
    }
    const all = topics(), names = packages().filter(p => /^(engine|organs)\//.test(p)).map(p => p.replace(/^\w+\//, '')); if (!a.topic) return { text: 'topics\n' + Object.entries(all).map(([k, t]) => `  ${k}: ${t.about}`).join('\n') + '\npackages\n' + names.map(n => `  ${n}: ${summary('engine/' + n).slice(0, 110)}`).join('\n') + '\nor a game idea in your own words, for a plan: bones guide "two pirates look for gold on an island"' }
    const q = a.topic.trim().toLowerCase(), key = all[q] ? q : SAME[q], t = all[key]
    if (key === 'gameplay') return { text: t.text + '\n\n' + advice({ hits: techniques(), omit: [] }, a.short) }
    if (t) return { text: [`${key}\n${t.text}`, ...(a.short ? [] : t.packages.map(readme))].filter(Boolean).join('\n\n') }
    if (names.includes(q) && readme(q)) return { text: readme(q) }
    const one = techniques().find(t => t.name.toLowerCase() === q); if (one) return { text: advice({ hits: [one], omit: [] }) }
    const how = recipe(q); if (how) return { text: how }
    if (q && speaks(q)) { const p = plan(a.topic); return a.short ? { text: advice(p, true) } : planned(a.topic, p) }
    if (q.split(/\s+/).length > 2) throw new Refusal(`none of these words says what the game needs: "${a.topic.slice(0, 80)}"`, `say in English who the player is, what the player does, and from where it is seen; or look for words with: bones docs ${a.topic.slice(0, 80)}; or pick a topic: ${Object.keys(all).join(', ')}`)
    throw new Refusal(`there is no guide "${a.topic}"`, `pick a topic: ${Object.keys(all).join(', ')}; or a package: ${names.join(', ')}; or search with: bones docs ${a.topic}`)
  }
}
