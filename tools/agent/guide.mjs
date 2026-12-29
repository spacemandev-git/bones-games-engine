// Offline guides: one topic, one short page; or a game idea in the maker's own words, one plan. docs/GUIDES.md holds the loops; the README of the package follows.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT, Refusal, packages, nearest } from './core.mjs'
import { advice, ideaArg, plan, techniques } from './gameplay.mjs'
import { answer, beside, brief, clearly, played, speaks, understand } from './idea.mjs'
import { answerRules, find, lookup as rule, rests, suits } from './mechanics.mjs'
import { PARTS, core, named, parts, rest, done, firstOf } from './parts.mjs'
import { asks, fact } from './facts.mjs'

const SAME = { 'loading screen': 'browser', 'loading bar': 'browser', screen: 'screens', hud: 'screens', inventory: 'screens', shop: 'screens', wheel: 'abilities', marks: 'abilities', cooldown: 'abilities', 'skill tree': 'abilities', theme: 'interface', themes: 'interface', menus: 'interface', 'title screen': 'interface', cloak: 'characters', cloaks: 'characters', hat: 'characters', hats: 'characters', golem: 'characters', cel: 'styles', 'cel shading': 'styles', toon: 'styles', plants: 'ground', grass: 'ground', night: 'ground', endless: 'worlds', stack: 'physics', light: 'lighting', lights: 'lighting', shadows: 'lighting', 'baked lighting': 'lighting', mod: 'grafts', mods: 'grafts', graft: 'grafts', organ: 'organs', module: 'organs', modules: 'organs', scene: 'scenes', level: 'levels', 'level text': 'levels', 'random level': 'levels', 'random levels': 'levels', 'level generator': 'levels', roguelike: 'levels', roguelite: 'levels', rogue: 'levels', procedural: 'levels', 'procedural levels': 'levels', procgen: 'levels', 'dungeon crawler': 'levels', platform: 'levels', gen: 'levels', model: 'models', mesh: 'models', material: 'materials', mat: 'materials', texture: 'materials', vfx: 'effects', hit: 'hits', blow: 'hits', impact: 'hits', 'hit stop': 'hits', character: 'characters', cast: 'characters', people: 'characters', npc: 'characters', creature: 'characters', effect: 'effects', particles: 'effects', sound: 'sounds', audio: 'sounds', music: 'sounds', land: 'terrain', town: 'towns', film: 'films', seq: 'films', camera: 'films', ui: 'interface', menu: 'interface', play: 'playing', input: 'playing', playtest: 'playing', profile: 'speed', performance: 'speed', web: 'browser', publish: 'browser', release: 'browser', itch: 'browser', hosting: 'browser', build: 'browser', pack: 'browser', html: 'browser', new: 'start', kit: 'start', 'games in 3d': '3d', 'games in 2d': '2d', sprites: '2d', pixel: '2d', platformer: 'levels', puzzle: 'board', 'board game': 'board', 'first person': 'first', 'third person': 'third', 'top down': 'top', 'side view': 'side', 'tile map': 'tiles', style: 'styles', 'art style': 'styles', 'art styles': 'styles', restyle: 'styles', comic: 'styles', drawing: 'drawings', cards: 'drawings', card: 'drawings', icons: 'drawings', icon: 'drawings', badge: 'drawings', mmo: 'many', multiplayer: 'many', online: 'many', coop: 'many', server: 'many', 'worlds for many': 'many', video: 'videos', movie: 'videos', movies: 'videos', television: 'videos', mp4: 'videos', webm: 'videos' }
/// The sections of docs/GUIDES.md: { topic: { packages, about, text } }.
export function topics() {
  const out = {}; for (const part of readFileSync(join(ROOT, 'docs/GUIDES.md'), 'utf8').split(/^## /m).slice(1)) { const [head, second, third, ...rest] = part.split('\n'); out[head.trim()] = { packages: second.replace('packages: ', '').split(', '), about: third.replace('about: ', ''), text: rest.join('\n').trim() } } return out
}
const readme = p => { const f = ['engine', 'organs'].map(d => join(ROOT, d, p, 'README.md')).find(existsSync); return f ? readFileSync(f, 'utf8').trim() : '' }
/// Words that ask for a way and not for one call: what is asked with them is answered by a guide. `multiplayer` is `many`.
const WAYS = ['multiplayer', 'online', 'coop', 'mmo', 'server', 'publish', 'itch', 'hosting', 'release', 'roguelike', 'roguelite', 'procedural', 'procgen', 'mods', 'mod', 'graft', 'organ', 'modules', 'performance', 'profile', 'baked lighting', 'cel shading', 'art style', 'title screen', 'loading screen', 'loading bar', 'tile map', 'dungeon crawler']
/// The topic that a word of a wish names, if it asks for a way: two words together count before one.
export function topicFor(text) { const w = text.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean); for (const q of [...w.slice(1).map((x, i) => `${w[i]} ${x}`), ...w]) if (WAYS.includes(q) && Object.hasOwn(SAME, q)) return SAME[q] }
/// Is there a guide of exactly this name: a topic, another word for one, or a package?
export const hasGuide = name => { const q = name.toLowerCase(); return q === 'blood' || games.includes(q) || Object.hasOwn(topics(), q) || Object.hasOwn(SAME, q) || packages().some(p => /^(engine|organs)\//.test(p) && p.replace(/^\w+\//, '') === q && readme(q) !== '') }
/// One recipe of docs/RECIPES.md by its title, in any case.
export function recipe(title) {
  const q = title.toLowerCase(), part = readFileSync(join(ROOT, 'docs/RECIPES.md'), 'utf8').split(/^## /m).slice(1).find(t => t.slice(0, t.indexOf('\n')).trim().toLowerCase() === q)
  return part?.trim()
}
// The table of commands imports this file, so it is asked for only when a plan is made.
async function planned(idea, p) {
  // Rules without a kind of game are answered as rules: how each is built, what to settle, and the calls for what else was asked; no plan of a game that nobody described.
  // Who says who the player is asks for a game, and four needs beside the rules are one all the same, though nobody said how it is seen: a shop, potions, people, haggling.
  if (!p.kind && !clearly(idea) && !played(idea)) { const r = find(idea), said = rests(r.hits); if (r.hits.length && understand(idea).needs.filter(n => !n.found?.every(f => f.words.some(w => said.has(w.s)))).length < 4) return { text: answerRules(r, beside(idea, r.hits, suits(r.hits)[0])) } }
  const { OPS } = await import('./ops.mjs'); return { text: brief(idea) ?? answer(idea, { ops: OPS, feel: p.hits, skip: p.omit, kind: p.kind }).text }
}
export const games = ['third', 'first', 'side', 'top', 'race', 'tiles', 'blocks', 'board']
/// Those whose page is one whole game. Asked for by its name alone such a kind answers with its short page: the empty game and the
/// parts by name (parts.mjs); `--whole` is the whole game, never cut into pages. `SHORT = false` makes the whole game the answer again.
export const wholes = ['third', 'first', 'side']
const SHORT = true
/// One line a kind, so that nobody reads two pages to choose.
export const KINDS = { third: 'from behind the hero, in a 3D world: walk, look round, jump', first: 'through the hero\'s eyes', side: 'from the side: run and jump along one line, in a 3D world',
  top: 'from above: walk about a garden, foes on patrol', race: 'a car on a circuit, from behind', tiles: 'a flat 2D map of tiles with sprites', blocks: 'a world of blocks to dig and build, through the hero\'s eyes', board: 'a board of pieces and moves, by keys or clicks: a puzzle' }
const kinds = 'A game: bones guide KIND is one page, all you read before you write. Choose by how it is seen:\n' + games.map(g => `  ${g.padEnd(7)}${KINDS[g]}`).join('\n') + '\n  third, first, side: a running game to begin from, and by name what else a small game needs. The others: a whole game and the ten changes that made it.\n  More kinds, begun by bones new NAME --kind KIND (one line each: bones help new): boat, click, coop, flight, party, platform, rogue, split, world.'

const browser = `tools/bones playtest GAME --quick --keys "Enter, hold W 2s, Space, move 320 180, click, shot finish"
Real browser input, pictures and console lines with times. In Game.step, g.k.app.log("jump") logs in the same frame. Omit --quick for the build to give away.
tools/bones playtest --folder DIR --keys "shot title, Enter"
Uses only the folder with index.html. Exit 1 for page or GPU errors, missing files or outside requests.
tools/build-web.sh GAME --quick writes build/try/GAME for trials. Use tools/build-web.sh GAME for delivery.
tools/bones playtest GAME --web compares native and browser states.`

/// Page breaks prefer whole paragraphs. A long table or code block can still
/// be read to its end. Keep space for the way forward and the CLI newline.
function page(text, a) {
  const parts = []
  while (text.length > 3850) {
    let i = text.lastIndexOf('\n\n', 3850)
    if (i < 2200) i = text.lastIndexOf('\n', 3850)
    if (i < 1) i = 3850
    parts.push(text.slice(0, i))
    text = text.slice(i).replace(/^\n+/, '')
  }
  parts.push(text)
  const n = a.page ?? 1
  if (!Number.isInteger(n) || n < 1 || n > parts.length) throw new Refusal('no such page', 'choose a page from 1 to ' + parts.length)
  const topic = a.idea !== undefined ? '--idea ' + JSON.stringify(a.idea) : a.topic ?? ''
  const next = topic.length > 70 ? 'repeat the same command with' : 'bones guide ' + topic
  return { text: parts[n - 1] + (n < parts.length ? `\n\nNext (${n + 1}/${parts.length}): ${next}${a.short ? ' --short' : ''} --page ${n + 1}` : '') }
}
/// The parts of a README by its `##` headings: [{ title, text }]; what stands before the first heading has no title.
export function partsOf(text) { const out = [{ title: '', text: '' }]; let fence = false; for (const l of text.split('\n')) { if (/^```/.test(l)) fence = !fence; const m = !fence && /^## +(.*)$/.exec(l); if (m) out.push({ title: m[1].trim(), text: l + '\n' }); else out.at(-1).text += l + '\n' } return out }
/// What one writes for a part: its heading in small letters, up to the first colon, comma or bracket.
const label = title => title.toLowerCase().replace(/[`*"]/g, '').split(/[:,(]/)[0].trim()
/// The part of a package's README that some words name, as its own answer.
function part(pack, words) { const parts = partsOf(readme(pack)).filter(p => p.title), w = words.toLowerCase().split(/\s+/).filter(Boolean), fit = parts.filter(p => label(p.title) === w.join(' ')).concat(parts.filter(p => w.every(x => p.title.toLowerCase().includes(x)))); return fit[0] && `# ${pack}\n${fit[0].text.trim()}` }
/// One line for what stands behind a topic: the README of a package with its size and the names of its parts, so that only what is needed is asked for.
const behind = pack => { const r = readme(pack); if (!r) return ''; const parts = partsOf(r).filter(p => p.title).map(p => label(p.title)); return `  bones guide ${pack}   ${r.length} letters${parts.length ? ` in ${parts.length + 1} parts: ${parts.join(' · ')}` : ''}` }
/// Parts asked for one call at a time add up to more than the page whole: one session read 72,000 letters in eleven calls where the whole game has 24,000.
/// From the third call for parts of one kind within two hours the answer says how to have the rest at once. What was asked is a small file of the session;
/// without a session (a test, a program that calls `guide.run` itself) nothing is kept and nothing is added.
function again(ctx, kind, names) {
  if (!ctx?.session?.path) return ''
  try {
    const f = ctx.session.path('guide-parts.json'), now = Date.now(), all = existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : {}
    const calls = [...(all[kind] ?? []).filter(c => now - c.at < 7200000), { at: now, names }]; writeFileSync(f, JSON.stringify({ ...all, [kind]: calls }))
    return calls.length < 3 ? '' : rest(kind, [...new Set(calls.flatMap(c => c.names))], calls.length)
  } catch { return '' }
}
export const guide = {
  about: 'How to make things: third, first or side gives a running game to begin from and its parts by name (guide third animal door); another kind its whole game and the ten changes that made it. A topic gives commands and the next page, a game idea a plan (the starter, the calls for each need, what is missing), a question ("can it run on phones?") the sentences that state it. Without a topic: the list.',
  args: { topic: { type: 'string', pos: 0, rest: true, about: 'such as play, gameplay, lighting, scenes, models, effects, sounds, films, playing, speed, a package or the title of a recipe; or `mechanic NAME`, a rule with its example; or a game idea, such as "two pirates look for gold on an island"' }, idea: ideaArg, page: { type: 'number', about: 'which page of a long guide, from 1' }, short: { type: 'boolean', about: 'only the loop or matching names' }, whole: { type: 'boolean', about: 'third, first, side: the whole game' }, game: { type: 'string', about: 'a game that exists; the topic then says what to change, "the jump: higher": where those words stand in its files, and the calls and settings of the engine for them' } },
  run: async (ctx, a) => { if (a.game !== undefined) { const { change } = await import('./change.mjs'); return { text: change(a.game, a.topic ?? a.idea ?? '') } } const r = await lookup(a); return r.whole ? { text: r.text + (r.asked ? again(ctx, ...r.asked) : '') } : page(r.text, a) }
}
/// The page of a kind that is a game and ten changes, with that game printed after its commands: one reading, and no files to open.
/// `package.blood`, `start.blood` and the tests are as every new game has them.
const PAGE = 12500
async function withGame(kind, text) {
  const name = /node skills\/bones\/game\.mjs \w+ (\w+)/.exec(text)?.[1], at = text.indexOf('\n```\n', text.indexOf('```sh')); if (!name || at < 0) return text
  const { files } = await import('../../skills/bones/game.mjs'), all = files(kind, name), shown = [name + '.blood', 'assets/world.scene'].filter(f => all[f])
  // A long game is shown where the ten changes go: its rules, `init` and `Game.step`; the rest is named by its line.
  const long = shown.reduce((n, f) => n + all[f].length, text.length) > PAGE && /^fn Game\.step\(/m.test(all[shown[0]])
  const game = shown.map((f, i) => `\`${f}\`\n\`\`\`${f.endsWith('.blood') ? 'blood' : 'text'}\n${long && !i ? firstOf(all[f], /^pub fn init\(/) : all[f].trimEnd()}\n\`\`\``).join('\n\n')
  return `${text.slice(0, at + 5)}\nThe game that the first command writes${long ? ', what one changes first; the rest by its line' : ', whole'}. Below it stand the ten changes that made it from the plain starter.\n\n${game}\n${text.slice(at + 5)}`
}
async function lookup(a) {
  // "Can it …?" asks for a fact and not for a plan: the sentences that state it, and the calls where something ready answers it.
  { const q = a.idea ?? a.topic; if (q && asks(q) && !hasGuide(q.trim())) return { text: fact(q, (brief(q) ?? '').replace(/\nFor the plan of a whole game[^\n]*$/, '')), whole: true } }
  if (a.idea !== undefined) {
    if (a.topic) throw new Refusal('choose a topic or an idea', 'try bones guide --idea "forgiving jumps"')
    // Words about feel or light alone ask for techniques, not for a whole game.
    const p = plan(a.idea); return a.short || (p.hits.length || p.omit.length) && !p.kind && !speaks(a.idea) ? { text: advice(p, a.short) } : planned(a.idea, p)
  }
  const all = topics(), names = packages().filter(p => /^(engine|organs)\//.test(p)).map(p => p.replace(/^\w+\//, '')); if (!a.topic) return { text: kinds + '\ntopics\n' + Object.entries(all).map(([k, t]) => `  ${k}: ${t.about}`).join('\n') + '\npackages\n' + names.join(', ') + '\nor a game idea in your own words, for a plan: bones guide "two pirates look for gold on an island"' }
  const q = a.topic.trim().toLowerCase(), key = Object.hasOwn(all, q) ? q : SAME[q], t = all[key]
  const game = SAME[q] ?? q
  // `third person` alone is the kind by its two-word name and also the part `person` of `third`, as the page itself writes its parts. The part wins: who meant
  // the kind is told its page in one line, and who meant the part no longer gets the short page a second time.
  const two = q.split(/\s+/); if (two.length === 2 && wholes.includes(two[0]) && game === two[0] && PARTS.some(p => p.name === two[1])) return { text: `${parts(two[0], [two[1]])}\n\nThe page of the kind itself: \`tools/bones guide ${two[0]}\`.`, whole: true, asked: [two[0], [two[1]]] }
  // A kind with words after it: those parts of its whole game. `third person door` is the kind in two words and a door; `third person` and `third person animal`
  // name the part `person`, which the two-word name of the kind used to swallow: the answer was the short page again, or the parts without the person.
  if (!games.includes(game)) { const w = q.split(/\s+/), of = (PARTS.some(p => p.name === w[1]) ? [1, 2] : [2, 1]).map(n => [SAME[w.slice(0, n).join(' ')] ?? w.slice(0, n).join(' '), w.slice(n)]).find(([k, rest]) => wholes.includes(k) && rest.length); if (of) return { text: parts(of[0], of[1]), whole: true, asked: [of[0], named(of[0], of[1]).map(p => p.name)] } }
  // What makes a game worth playing: the page that the pages of all kinds end with a part of.
  if (/^(play|fun|good play|rules of play|dull|boring)$/.test(q)) return { text: readFileSync(join(ROOT, 'skills/bones/references/play.md'), 'utf8').trim(), whole: true }
  if (wholes.includes(game) && SHORT && !a.whole) return { text: core(game), whole: true }
  if (games.includes(game)) { const text = readFileSync(join(ROOT, 'skills/bones/references', game + '.md'), 'utf8').trim(); return { text: wholes.includes(game) ? text : `${await withGame(game, text)}\n\n${done()}`, whole: true } }
  // The language: the screen that the first page asks every reader for, alone; the other parts by their names.
  if (q === 'blood' || q.startsWith('blood ')) {
    const parts = partsOf(readFileSync(join(ROOT, 'skills/bones/references/blood.md'), 'utf8')), named = parts.filter(p => p.title), w = q.split(/\s+/).slice(1)
    if (w.length) { const one = named.find(p => label(p.title) === w.join(' ')) ?? named.find(p => w.every(x => p.title.toLowerCase().includes(x))); if (one) return { text: `# Blood\n${one.text.trim()}`, whole: true } }
    else return { text: `${parts[0].text.trim()}\n\n${named[0].text.trim()}\n\nMore, each alone with bones guide blood "PART": ${named.slice(1).map(p => `${label(p.title)} (${p.text.length})`).join(' · ')}`, whole: true }
  }
  { const [head, ...names] = q.split(/\s+/); if (head === 'mechanic' || head === 'mechanics') return { text: rule(names), whole: true } }
  if (q === 'package blocks') return { text: readme('blocks') }
  if (key === 'gameplay') return { text: t.text + '\n\n' + advice({ hits: techniques(), omit: [] }, a.short) }
  if (t) {
    const next = ['start', '3d', '2d'].includes(key) ? kinds : ''
    const own = [key, key === 'browser' && browser, t.text, next].filter(Boolean).join('\n\n'), more = t.packages.map(behind).filter(Boolean)
    if (a.short) return { text: own }
    // The page of a topic is its own loop. What stands behind it is named with its size: one asks for the part a line needs, and not for all of it.
    if (a.page === undefined) return { text: own + (more.length ? `\n\nBehind this page, only where it leaves something open (one part alone: bones guide PACKAGE "PART"; everything in order: bones guide ${/\s/.test(key) ? JSON.stringify(key) : key} --page 2):\n${more.join('\n')}` : '') }
    return { text: [own, ...t.packages.map(readme)].filter(Boolean).join('\n\n') }
  }
  if (names.includes(q) && readme(q)) { const r = readme(q), parts = partsOf(r).filter(p => p.title); if (a.page !== undefined || parts.length < 2 || r.length <= 3850) return { text: r }; const at = r.indexOf('\n'); return { text: `${r.slice(0, at)}\nParts, each alone with bones guide ${q} "PART": ${parts.map(p => `${label(p.title)} (${p.text.length})`).join(' · ')}${r.slice(at)}` } }
  { const [head, ...rest] = q.split(/\s+/); if (rest.length && names.includes(head) && readme(head)) { const one = part(head, rest.join(' ')); if (one) return { text: one } } }
  const one = techniques().find(t => t.name.toLowerCase() === q); if (one) return { text: advice({ hits: [one], omit: [] }) }
  const how = recipe(q); if (how) return { text: how }
  if (q && speaks(q)) { const p = plan(a.topic); return a.short ? { text: advice(p, true) } : planned(a.topic, p) }
  if (q.split(/\s+/).length > 2) throw new Refusal(`none of these words says what the game needs: "${a.topic.slice(0, 80)}"`, `say in English who the player is, what the player does, and from where it is seen; a call by what it does: bones api --find "${a.topic.slice(0, 80)}"; all topics: bones guide`)
  const near = nearest(q, [...Object.keys(all), ...Object.keys(SAME), ...names, ...games, 'blood']).map(n => Object.hasOwn(all, n) || names.includes(n) || games.includes(n) || n === 'blood' ? n : SAME[n]).filter((n, i, l) => l.indexOf(n) === i)
  throw new Refusal(`there is no guide "${a.topic}"${near.length ? '; near it: ' + near.join(', ') : ''}`, `${near.length ? `bones guide ${/\s/.test(near[0]) ? JSON.stringify(near[0]) : near[0]}; ` : ''}all topics: bones guide; a call by what it does: bones api --find "${a.topic}"; a search of all papers: bones docs ${a.topic}`)
}
