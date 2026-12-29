// The page of a game kind that is one whole game (third, first, side), in two sizes: the short page shows what one changes first of the empty game that
// `bones new NAME --kind KIND --empty` writes, and each further thing a small game needs is a part asked for by name. A part is
// cut out of the whole game of skills/bones/references/KIND.md, line for line, under the function each line stands in: that game
// is built by the tests, so every line shown here has been compiled.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT, Refusal, nearest } from './core.mjs'
import { empty } from './empty.mjs'

/// The parts. `code`: lines of the game's own file; `scene`: entities of its scene; `also`: what the page tells beside its game;
/// `play`: rows of the page about play; `rows`: rows of the page's table by their first cell; `words`: what an idea says when it needs the part.
export const PARTS = [
  { name: 'person', about: 'another person: walks up and down, stands and waves when the hero comes near. Ready people, a look of your own, people of the scene who talk',
    code: /friend|Another person|anim\.HumanDesc/, scene: /^entity friend/, also: /talker|LOOK|Game\.dress/, rows: ['another person'], words: /friend|villager|npc|people|person|keeper|guard|talk|merchant|child|baker|smith|witch|knight/ },
  { name: 'animal', about: 'an animal that follows, sits down, wags and gives voice; the ready animals',
    code: /\bpet\b|\bb\.|barks|"bark"|hound|Ready animals/, rows: ['an animal'], words: /animal|pet|dog|hound|cat|fox|wolf|horse|bear|bird|stag|hare|dragon|lion|tiger|boar|bull|heron|raptor|elephant|caiman/ },
  { name: 'moves', about: 'moves of the body by name, and a pose of your own in words', code: /learn_whole|\.learn\(|\.act\(|acting\(\)/, rows: ['a move', 'a pose of your own'], words: /wave|dance|sit|punch|kick|cheer|bow|crouch|climb|swim|salute|gesture|pose/ },
  { name: 'carry', about: 'things taken by their name and one carried in the hand', code: /\bcan\b|g\.can|\.grip\(|Carry:|level\.take|Pick up/, scene: /pickup what=/, also: /batch\.push/, rows: ['a thing one walks through'], words: /carry|bring|deliver|fetch|pick|collect|gather|key|item/ },
  { name: 'door', about: 'a door that slides open while a key is held beside it, with the hint that names the key',
    code: /"door"|"use"|\.slide\(|let hint|if hint|let was\b|was\.door|fn Game\.near/, scene: /door|yard|prefab wall/, rows: [], words: /door|gate|lock|open|lever|switch|lift|bridge/ },
  { name: 'rules', about: 'rules with more than a count: a key, a thing in hand, a time, and their tests; what the playtest walks to and must reach', code: /const DUSK|agent\.(marker|goal)\(|struct Round|fn Round\.tick|let end = g\.round\.tick|Round \{\}/, tests: true, rows: ['chance'], words: /before|until|time|timer|rule|chance|random|dice/ },
  { name: 'sounds', about: 'sounds from words, at a place or everywhere, steps, a song, a loop in the scene, recorded ones',
    code: /k\.sound\(|hear_at\(|g\.k\.hear\(|\.steps\(\)|song:/, scene: /sound say=/, also: /g\.k\.play\(/, rows: ['a sound', 'a recorded sound: a meow, a bark'], words: /sound|music|song|hear|noise|bark|meow|bell|voice/ },
  { name: 'effects', about: 'sparks from words, a decal from a recipe, ready smoke, dust and fire, a picture on a wall', code: /k\.effect\(|add_decal|STAIN|\.burst\(|\.mark\(|let lamp = /, rows: ['smoke, dust, fire', 'a picture on a wall or the floor'], words: /spark|smoke|fire|dust|magic|explo|blood|stain|poster|particle|glow/ },
  { name: 'light', about: 'lamps with their strength in candela, one hour fading into another, the order of a picture',
    code: /g\.k\.light\(|let warm|dusk: sky|night: sky|\.wear\(|sky\.Look|let v = g\.k\.view/, scene: /sky look=|light power=/, rows: ['another hour or weather', 'a lamp that is right in the first picture', 'the order of a picture'], words: /night|dusk|dawn|dark|lamp|lantern|torch|light|sunset|sunrise|evening|weather|rain|snow|storm|fog|mist/ },
  { name: 'words', about: 'what stands on the picture: a count, a hint, a note that a key opens, hearts, a caption', code: /fn Game\.hud|g\.hud\(\)|reading|"read"|agent\.note/, also: /hearts\(|caption\(/, rows: [], words: /note|read|sign|hint|text|message|letter|lives|hearts|health|score|count|dialog/ },
  { name: 'screens', about: 'windows from a text file: ready inventory, shop, skill tree, bars; abilities with cool-downs, a wheel, health bars over foes', rows: ['an inventory, a shop, a skill tree'], words: /inventory|backpack|bag\b|shop|store\b|buy|sell|skill|craft|equip|quest|menu|abilit|spell|cool-?down|wheel|hotbar|health bar/ },
  { name: 'end', about: 'the last screen with a time, and the best time kept between visits', code: /\.Open => |ended\(|let rows|let took|\bbest\b|\bBest\b|logic\./, rows: [], words: /best|record|save|highscore|high score|win|lose|ending/ },
  { name: 'keys', about: 'keys, pad buttons and the mouse', code: /k\.bind\(|k\.unbind\(|Press: true/, rows: ['a key or a button'], words: /button|mouse|click|gamepad|controller|press/ },
  { name: 'things', about: 'things in the world: plain shapes, a prefab and its copies, ready models, your own models, houses, water', scene: /prefab wall|of=wall|^entity (lamp|well|yard)/, rows: ['a thing in the world'], words: /house|wall|tree|rock|barrel|crate|box|tower|bridge|water|lake|river|model|garden|village|castle|cave|room/ },
  { name: 'land', about: 'the land and what grows on it; the ground under a point, the way on foot round walls, whether a wall hides something', scene: /terrain |cover |plants |along the line/, also: /level\.height|level\.way|level\.hides/, rows: [], words: /hill|mountain|island|forest|meadow|desert|path|maze|hide|sneak|stealth/ },
  { name: 'camera', about: 'the camera line, where it looks at the start, a shake, where the player looks from', code: /camera:|rig\.face|rig\.heading|hero\.hidden/, also: /shake|view\.eye/, rows: [], words: /camera|shake|zoom|aim|shoot/ },
  { name: 'foes', about: 'somebody who comes after you, a warning, a blow that is felt, lives; traps and moving platforms of the scene', also: /tagged\("foe"\)/, rows: [], play: /comes after|warning|blow|lives/, words: /foe|enemy|enemies|trap|spike|platform|monster|danger|hurt|chase|patrol|guard/ },
]
/// Other words for a part.
const SAME = { inventory: 'screens', abilities: 'screens', wheel: 'screens', cooldown: 'screens', bars: 'screens', bag: 'screens', shop: 'screens', skills: 'screens', window: 'screens', people: 'person', npc: 'person', friend: 'person', animals: 'animal', pet: 'animal', dog: 'animal', move: 'moves', pose: 'moves', gesture: 'moves', pickup: 'carry', pickups: 'carry', take: 'carry', gate: 'door', hold: 'door', rule: 'rules', tests: 'rules', test: 'rules', sound: 'sounds', music: 'sounds', song: 'sounds', effect: 'effects', decal: 'effects', sparks: 'effects', smoke: 'effects', lamp: 'light', lamps: 'light', lights: 'light', sky: 'light', hour: 'light', weather: 'light', hud: 'words', text: 'words', note: 'words', ui: 'words', save: 'end', best: 'end', score: 'end', key: 'keys', input: 'keys', mouse: 'keys', thing: 'things', models: 'things', model: 'things', scene: 'things', ground: 'land', terrain: 'land', way: 'land', shake: 'camera', view: 'camera', traps: 'foes', enemies: 'foes', enemy: 'foes', platforms: 'foes' }
export const HEADS = {
  third: ['Third person', 'Seen from behind the hero: walk with WASD, look with the mouse, jump with Space.', 'hold W 1s'],
  first: ['First person', 'Seen through the hero\'s eyes: walk with WASD, look with the mouse, jump with Space.', 'hold W 1s'],
  side: ['Side view', 'Seen from the side: run with A and D, jump with Space. The world is 3D; the hero stays on the line z = 0.', 'hold D 1s'],
}

const page = kind => readFileSync(join(ROOT, 'skills/bones/references', kind + '.md'), 'utf8')
/// What the whole page of a kind holds: { name, title, main, scene, tests, also, rows: Map, dep }.
export function source(kind) {
  const text = page(kind), name = /node skills\/bones\/game\.mjs \w+ (\w+)/.exec(text)[1], file = Object.fromEntries([...text.matchAll(/^`([\w/.]+)`\n```(?:blood|text)\n([\s\S]*?)^```/gm)].map(m => [m[1], m[2].trimEnd()]))
  const rows = new Map([...text.slice(text.indexOf('| You want | Write |')).matchAll(/^\| (.+?) \| (.*) \|$/gm)].slice(2).map(m => [m[1], m[2]]))
  return { name, title: /^# .* · (.*)$/m.exec(text)[1], main: file[name + '.blood'], scene: file['assets/world.scene'], tests: file[name + '_tests.blood'], also: /```blood\n(fn Game\.also[^]*?)\n```/.exec(text)[1], rows }
}
/// Blood in statements: [{ head, from, to, kids }] over `lines[a..b)`, by the braces. `head` are the comment lines above one.
function units(lines, a, b) {
  const out = []; let head = []
  for (let i = a; i < b; i++) {
    const t = lines[i].trim(); if (!t) { head = []; continue }
    if (t.startsWith('//')) { head.push(i); continue }
    let j = i, depth = 0, text = false
    for (;; j++) {
      const quotes = lines[j].split('"""').length - 1; if (quotes % 2) text = !text
      if (!text) for (const c of lines[j]) depth += c === '{' ? 1 : c === '}' ? -1 : 0
      if (!text && depth <= 0 || j + 1 >= b) break
    }
    out.push({ head, from: i, to: j, kids: j > i + 1 && !/"""/.test(lines[i]) ? units(lines, i + 1, j) : [] }); head = []; i = j
  }
  return out
}
/// The lines of the units that a pattern meets. One whose first line or comment meets it comes whole, and so does a short one;
/// a long one only with those of its statements that meet it, between its first and last line.
function cut(lines, list, re, out = []) {
  const text = (u, whole) => [...u.head, ...(whole ? Array.from({ length: u.to - u.from + 1 }, (_, k) => u.from + k) : [u.from])].map(i => lines[i]).join('\n')
  for (const u of list) {
    if (/^namespace /.test(lines[u.from])) continue
    // The last line of `init` names every field: here it comes with those of the empty game and those that the pattern meets.
    const made = /^(\s*Game \{ )(.*)( \})$/.exec(lines[u.from]); if (made) { const own = made[2].split(/, (?=\w+(?:, |: |$))/).filter(f => /^(k|level|hero)$/.test(f) || re.test(f)); if (own.length > 3) out.push(made[1] + own.join(', ') + made[3]); continue }
    if (!re.test(text(u, true))) continue
    const all = () => { for (const i of u.head) out.push(i); for (let i = u.from; i <= u.to; i++) out.push(i) }
    if (re.test(text(u, false)) || u.to - u.from < 6 || !u.kids.length) { all(); continue }
    const n = out.length; out.push(u.from); cut(lines, u.kids, re, out)
    if (out.length === n + 1) out.pop(); else out.push(u.to)
  }
  return out
}
const pick = (text, re) => { const lines = text.split('\n'); return cut(lines, units(lines, 0, lines.length), re).map(i => typeof i === 'string' ? i : lines[i]).join('\n') }
/// A scene in entities and prefabs, each with the comments above it; those that a pattern meets.
function entities(text, re) {
  const lines = text.split('\n'), out = []; let head = []
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i]; if (!l.trim()) { head = []; continue }
    if (l.startsWith('//')) { head.push(l); continue }
    let j = i; if (l.startsWith('prefab ')) j = lines.indexOf('end', i); else while (j + 1 < lines.length && /^\s+\S/.test(lines[j + 1])) j++
    const unit = lines.slice(i, j + 1); if (re.test([...head, ...unit].join('\n')) || unit.some(x => re.test(x))) out.push(...head, ...unit); head = []; i = j
  }
  return out.join('\n')
}
/// What the page tells beside its game: the lines of `Game.also` in groups, each begun by its comment, and what stands after that function.
function beside(also, re) {
  const lines = also.split('\n'), end = lines.indexOf('}'), groups = []; for (const l of lines.slice(1, end)) { if (l.trim().startsWith('//') || !groups.length) groups.push([]); groups.at(-1).push(l.slice(4)) }
  const rest = lines.slice(end + 1), after = units(rest, 0, rest.length).map(u => [...u.head, ...Array.from({ length: u.to - u.from + 1 }, (_, k) => u.from + k)].map(i => rest[i]).join('\n'))
  // A constant and the function that reads it belong together.
  const step = groups.filter(g => re.test(g.join('\n'))).map(g => g.join('\n')), own = after.some(t => re.test(t)) ? after : []
  return { step: step.join('\n'), own: own.join('\n') }
}
/// One part of a kind, as its answer: { name, about, text }.
export function part(kind, p, own = 'my_game') {
  const s = source(kind), fence = (lang, t) => '```' + lang + '\n' + t + '\n```', out = [`## ${p.name}: ${p.about}`]
  const code = p.code ? pick(s.main, p.code) : '', scene = p.scene ? entities(s.scene, p.scene) : '', more = p.also ? beside(s.also, p.also) : { step: '', own: '' }
  if (code) out.push(`\`${own}.blood\`, each line under the function it stands in:`, fence('blood', code))
  if (more.step) out.push('In `Game.step`, where `feet` is `g.hero.body.pos`:', fence('blood', more.step))
  if (more.own) out.push(fence('blood', more.own))
  if (scene) out.push('`assets/world.scene`:', fence('text', scene))
  if (p.tests) out.push(`\`${own}_tests.blood\`:`, fence('blood', s.tests))
  for (const r of p.rows) out.push(`**${r}**: ${s.rows.get(r)}`)
  if (p.play) out.push('The shade of the empty game hunts, warns and strikes already: `Round.hunt`, `Game.lurk`, `Game.chase`. Another foe, in the same places:', ...[...page('play').matchAll(/^\| (?!You want|---)(.+?) \| (.+) \|$/gm)].filter(m => p.play.test(m[1])).map(m => `**${m[1]}**: ${m[2]}`))
  return { name: p.name, about: p.about, text: out.join('\n').replaceAll(s.name, own) }
}
/// The parts that some words name: by their names, by other words for them, and the nearest for a word that is neither.
export function named(kind, words) {
  const out = []
  for (const w of words) {
    const q = w.toLowerCase().replace(/[^a-z]/g, ''), p = PARTS.find(p => p.name === q) ?? PARTS.find(p => p.name === SAME[q] || p.name === q + 's' || p.name + 's' === q)
    if (!p) { const near = nearest(q, [...PARTS.map(p => p.name), ...Object.keys(SAME)]).map(n => SAME[n] ?? n).filter((n, i, l) => l.indexOf(n) === i); throw new Refusal(`${kind} has no part "${w}"${near.length ? '; near it: ' + near.join(', ') : ''}`, `one of: ${PARTS.map(p => p.name).join(', ')}; a call by what it does: bones api --find "${w}"`) }
    if (!out.includes(p)) out.push(p)
  }
  return out
}
/// The answer for some parts of a kind.
export function parts(kind, words, own = 'my_game') {
  const s = source(kind), list = named(kind, words), texts = list.map(p => part(kind, p, own).text), told = once(texts)
  return `# ${HEADS[kind][0]} · ${list.map(p => p.name).join(', ')}\nLines of the whole game "${s.title}" (all of it: bones guide ${kind} --whole). Your game from \`bones new NAME --kind ${kind} --empty\` has the same names: \`g.k\`, \`g.level\`, \`g.hero\`, \`g.round\`, \`feet\`.${told.join('') === texts.join('') ? '' : ' The head of a function that a part above shows in full is `fn NAME(…) {` below, and a comment is not said twice.'}\n\n${told.join('\n\n')}`
}
/// Several parts in one answer say once what they share, as far as each stays readable by itself: the head of a function is written in full by the first part
/// that has it and as `fn Game.step(…) {` after that, where it still says where the lines go; a comment that a part above printed is left out; "each line under
/// the function it stands in" is said once. Lines of code stay, also when two parts have the same one: without them a part would not stand alone.
export function once(texts) {
  const seen = new Set()
  return texts.map((t, i) => t.split('\n').map(l => {
    const k = l.trim(); if (!k || !i || !seen.has(k)) { seen.add(k); return l }
    if (k.startsWith('//')) return null
    const head = /^((?:pub )?fn [\w.]+)\(.*\{$/.exec(k); if (head) return l.replace(k, `${head[1]}(…) {`)
    return l.replace(', each line under the function it stands in:', ':')
  }).filter(l => l !== null).join('\n'))
}
/// For who asks for parts call by call: the parts not yet asked for in one call, and the whole game, each with its letters. `had` are the names asked for so far.
export function rest(kind, had, calls) {
  const left = PARTS.map(p => p.name).filter(n => !had.includes(n)); if (!left.length) return ''
  return `\n\nCall ${calls} for parts of this page. ${left.length === 1 ? 'The one part' : `All ${left.length} parts`} you have not asked for, in one call (${parts(kind, left).length} letters): \`tools/bones guide ${kind} ${left.join(' ')}\`. The whole game, which holds every part (${page(kind).trim().length} letters): \`tools/bones guide ${kind} --whole\`.`
}
/// The parts an idea names, the most telling first.
export function wanted(idea, most = PARTS.length) {
  const w = idea.toLowerCase(); return PARTS.map(p => [p, (w.match(new RegExp(`\\b(?:${p.words.source})`, 'g')) ?? []).length]).filter(x => x[1]).sort((a, b) => b[1] - a[1]).slice(0, most).map(x => x[0])
}
/// What must be there before a game counts as done: the rules of play, as `bones guide play` tells them.
export const rules = () => /^## Before it counts as done\n([^]*?)\n\n## /m.exec(page('play'))[1]
/// Their names in one line, for the pages, which every agent pays for.
export const done = () => `## Before it counts as done\nSeen in the running game: ${[...rules().matchAll(/^\d\. \*\*(.+?)\*\*/gm)].map(m => m[1][0].toLowerCase() + m[1].slice(1)).join('; ')}. How, and with which calls: \`tools/bones guide play\`.`
/// What one changes first of an empty game's file: its head, the rules and `Game.step`. What is left out is one line that says where it stands and what it does.
export function firstOf(text, also = /^$/) {
  const lines = text.split('\n'), list = units(lines, 0, lines.length), step = list.findIndex(u => /^fn Game\.step\(/.test(lines[u.from])), own = list.findIndex(u => /^pub struct Game\b/.test(lines[u.from]))
  const named = u => `// line ${u.from + 1}: ${/(?:fn|struct) [\w.]+/.exec(lines[u.from])[0]}${u.head.length ? '. ' + lines[u.head[0]].replace(/^\/+ /, '') : ''}`, all = u => [...u.head.map(i => lines[i]), ...lines.slice(u.from, u.to + 1)]
  // The page has the commands already.
  return [...lines.slice(0, list[own - 1].to + 1).filter(l => !l.startsWith('/// - Try it: ')), ...list.slice(own).flatMap((u, i) => own + i === step || also.test(lines[u.from]) ? all(u) : named(u))].join('\n')
}
/// The short page of a kind: of its empty game what one changes first, and the parts by name. `own` is the game's name, `made` says that it stands there already, and prints it whole;
/// `read` gives a file as it was written, where an idea changed it on the way.
export function core(kind, own = 'my_game', made = false, read = null) {
  const s = source(kind), [title, how, walk] = HEADS[kind], files = Object.fromEntries(empty(own, kind).map(([f, t]) => [f, read?.(f) ?? t])), fence = (f, lang, t = files[f].trimEnd(), note = '') => `\`${f}\`${note}\n\`\`\`${lang}\n${t}\n\`\`\``
  const main = own + '.blood', scene = files['assets/world.scene'], tests = [...files[own + '_tests.blood'].matchAll(/^test "(.+?)"/gm)].map(m => m[1]).join('; '), things = [...scene.matchAll(/^entity ([a-z]+)/gm)].map(m => m[1]).filter((n, i, l) => l.indexOf(n) === i).join(' ')
  const sizes = PARTS.map(p => `- \`${p.name}\`: ${p.about} (${part(kind, p, own).text.length})`)
  return `# ${title} · a game of your own

${how} The game runs as it stands. This page is all you read before you write, and no file of the engine: what else a small game needs is a part that you ask for by its name.

\`\`\`sh
${made ? `# games/${own} is made: the first two files below. Do not read them again` : `tools/bones new ${own} --kind ${kind} --empty   # writes games/${own}`}
tools/bones go ${own}   # after every edit: check, tests, playtest, one picture in ten lines
tools/bones check ${own}   # each alone: check, test, playtest, screenshot
tools/bones screenshot ${own} --play "${walk}"
\`\`\`

${made ? `${fence(main, 'blood')}

${fence('assets/world.scene', 'text')}` : `${fence(main, 'blood', firstOf(files[main]), ', what one changes first; the rest by its line:')}

\`assets/world.scene\` holds sky, land and things, a line or three each: ${things}. Read it when you build the place.`}

\`${own}_tests.blood\` plays the rules: ${tests}. Change it with them.

## Parts, each with the lines for it and where they go
All you need in one call: \`tools/bones guide ${kind} animal door light\`; a further call brings its wrapping again. Behind each stand its letters; all ${PARTS.length} in one call are ${parts(kind, PARTS.map(p => p.name), own).length}.
${sizes.join('\n')}

${done()}

The parts are cut from one whole game, "${s.title}": \`tools/bones guide ${kind} --whole\` is that game on one page (${page(kind).trim().length} letters), \`node skills/bones/game.mjs ${kind} ${s.name}\` writes it.
A call that is not here: \`tools/bones api kit.Level.take\`, or several names; by what it does: \`tools/bones api --find "shake the camera"\`.`
}
