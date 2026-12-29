// A game idea in the maker's own words becomes a plan: the starter, the calls for each need, what is missing, the order of work.
// No model and no network: words are compared with the lists of needs.mjs, without their endings. The same idea gives the same plan.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT } from './core.mjs'
import { empty as blank } from './empty.mjs'
import { find, rests, section } from './mechanics.mjs'
import { wanted } from './parts.mjs'
import { STARTERS, EMPTY, FACE, NEEDS, MOODS, BEASTS, WILD, UNBUILT, SMALL, DULL, READY, TOLD, DRESSED, DEEDS, DOINGS, THINGS, MEET, KNOWN } from './needs.mjs'

/// The longest answer, in characters.
export const LIMIT = 2500
/// A word without its ending: puppies, puppy; racing, race.
export function stem(w) {
  // The buildings, the paintings: names of things, and no more what somebody does.
  if (/[aeiouy].*ings$/.test(w)) return w.slice(0, -1)
  if (w.length > 4 && w.endsWith('ies')) w = w.slice(0, -2); else if (w.length > 3 && w.endsWith('s') && !/(ss|us|is)$/.test(w)) w = w.slice(0, -1)
  // Hopping is hop: a letter doubled for the ending goes with it. Tall stays tall.
  for (const e of ['ing', 'ed']) { const s = w.slice(0, -e.length); if (w.endsWith(e) && s.length > 2 && /[aeiouy]/.test(s)) { w = s.length > 3 && s.at(-1) === s.at(-2) && !/[lsz]$/.test(s) ? s.slice(0, -1) : s; break } }
  if (w.length > 3 && w.endsWith('e')) w = w.slice(0, -1)
  if (w.length > 3 && w.endsWith('y')) w = w.slice(0, -1) + 'i'
  return w
}
const ARTICLE = /^(a|an|the)$/
const split = t => t.toLowerCase().replace(/['’]/g, '').split(/[^a-z0-9]+/).filter(w => w && !ARTICLE.test(w))
const token = w => ({ w, s: stem(w) }), NO = /^(no|not|without|never|dont|nothing|isnt|arent)$/, GO_ON = /^(but|and|just|only|instead|so|then|with)$/
// The space of a keyboard is no journey to the stars.
const KEYS = /\bspace ?bar\b|\b(press|hit|tap|hold)(es|ing|ping|ting)? space\b/gi
/// The words of an idea in clauses: what is wanted, what is not, and all of it as it was said.
export function read(idea) {
  const all = [], yes = [], no = [], named = new Set(); let at = 0
  for (const clause of idea.replace(KEYS, 'press').split(/[.,;:!?()\n]|\s[-–—]\s/)) {
    // The articles go, but what stood behind one is a thing.
    const words = []; let the = false; for (const w of clause.toLowerCase().replace(/['’]/g, '').split(/[^a-z0-9]+/).filter(Boolean)) if (ARTICLE.test(w)) the = true; else { if (the) named.add(at); the = false; words.push({ ...token(w), at: at++ }) }
    if (!words.length) continue
    all.push(words); let now = [], bad = false; const put = () => { if (now.length) (bad ? no : yes).push(now); now = [] }
    for (const [i, x] of words.entries()) {
      // "never the same" and "not only" take nothing away; what one must not do, or does without waking somebody, is in the game all the same.
      if ((NO.test(x.w) || /^(cannot|cant)$/.test(x.w) && !words.slice(i).some(y => LATER.test(y.w))) && !/^(must|should|may)$/.test(words[i - 1]?.w) && !(x.w === 'without' && /ing$/.test(words[i + 1]?.w) && !/^(fight|shoot|kill|jump|rac|hurry|driv|talk|dy)/.test(words[i + 1].w)) && !/^(only|same|just)$/.test(words[i + 1]?.w)) { put(); bad = true } else if (bad && GO_ON.test(x.w)) { put(); bad = false } else now.push(x)
    }
    put()
  }
  return { all, yes, no, named }
}
const lists = new Map()
/// A list of words made ready: [{ parts, weight, text, not, only }]; a part is a stem, "=word" as it stands (so is a lone word in -ing: rowing is no row), or null for up to three words between.
/// `not`: neighbours that give the word another meaning; `only`: words of which the idea must have one.
function made(text) {
  if (!lists.has(text)) lists.set(text, text.split(',').map(t => t.trim()).filter(Boolean).map(t => {
    const [, bare, sign, circle] = /^([^!?]*)(?:([!?])(.*))?$/.exec(t), near = new Set(circle?.split('|').map(stem)), [words, weight] = bare.split('*'), exact = /^=|^\w{2,}ing$/.test(words), parts = words.replace(/^=/, '').split('..').flatMap((p, i) => [...(i ? [null] : []), ...split(p).map(w => exact ? '=' + w : stem(w))])
    return { parts, weight: weight === undefined ? 2 : +weight, text: words.replace(/^=/, ''), not: sign === '!' ? near : null, only: sign === '?' ? near : null, denies: parts.some(p => p && NO.test(p.replace('=', ''))) }
  }))
  return lists.get(text)
}
const same = (p, x) => p[0] === '=' ? p.slice(1) === x.w : p === x.s
function from(words, i, parts) {
  const hit = []
  for (let k = 0; k < parts.length; k++) {
    if (parts[k] === null) { const j = words.findIndex((x, n) => n >= i && n <= i + 3 && same(parts[k + 1], x)); if (j < 0) return null; i = j; continue }
    if (!words[i] || !same(parts[k], words[i])) return null
    hit.push(words[i++])
  }
  return hit
}
/// Whether the words at `i` of a clause mean what the list means: its neighbours decide, two before and three after.
const meant = (e, c, i, hit) => !e.not || !c.some((x, k) => k >= i - 2 && k < i + hit.length + 3 && !hit.includes(x) && e.not.has(x.s))
// The words of a clause as a list may begin with them: most entries of most lists begin with none, and are passed over at once.
const begun = new WeakMap(), begins = c => { if (!begun.has(c)) begun.set(c, new Set(c.flatMap(x => [x.s, '=' + x.w]))); return begun.get(c) }
/// Where the words of a list stand in the clauses: [{ text, weight, words }]. A phrase that lies in a longer one of the same list counts once.
export function heard(list, clauses, whole = clauses) {
  const out = []
  for (const e of made(list)) {
    if (e.only && !whole.some(c => c.some(x => e.only.has(x.s)))) continue
    for (const c of e.denies ? whole : clauses) { if (e.parts[0] && !begins(c).has(e.parts[0])) continue; let hit = null; for (let i = 0; i < c.length && !hit; i++) { hit = from(c, i, e.parts); if (hit && !meant(e, c, i, hit)) hit = null } if (hit) { out.push({ text: e.text, weight: e.weight, words: hit, clause: c }); break } }
  }
  return out.filter(a => !out.some(b => b !== a && b.words.length > a.words.length && a.words.every(x => b.words.includes(x))))
}
/// The games by name: [{ kind, needs, hit }].
export const known = said => KNOWN.flatMap(([kind, needs, names]) => heard(names, said.yes).slice(0, 1).map(hit => ({ kind, needs: needs.split(' '), hit: { ...hit, weight: 12, name: true } })))
const sum = hits => hits.reduce((s, h) => s + h.weight, 0)
const things = new Set(THINGS.split(' ').map(stem)), meet = new Set(MEET.split(' ').map(stem)), ENDS = /^(and|with|from|in|on|at|by|to|then|while|but|or|who|that|which|must|can|through|over|under|across|around|before|until|when)$/
// Before a deed of the player stands nobody else: the start, a pronoun, a helping word.
const LATER = /^(until|when|if|because|before|after)$/, OWN = /^(you|i|we|and|must|can|could|will|to|then|or|who|that|it|he|she|they|just|only|also|while|have|should|may|by|for|where|game|about|like|down|up|them|cannot)$/, STEER = /^(drive|driving|fly|flying|sail|sailing|ride|riding|steer|steering|control|pilot|am|are|as|be|my|race|racing|with|own|in|on|by|aboard)$/
/// What is collected, met or shunned: the words after such a verb, or after `over`, `past`, `at`, up to the end of the phrase.
function met(clause) { const out = new Set(); for (const [i, x] of clause.entries()) if (meet.has(x.s) || /^(over|past|under|at|after|between|beside|behind)$/.test(x.w)) for (let k = i + 1; k < clause.length && k <= i + 4 && !ENDS.test(clause[k].w); k++) out.add(clause[k]); return out }
/// The starters that fit, best first: [{ kind, score, why }]. What the player does counts first, then what lies about; what is only collected or met
/// says nothing, and one weak word is no choice. None when the idea says nothing about it.
export function starters(said) {
  const passed = new Map(said.yes.map(c => [c, met(c)])), away = h => h.words.length === 1 && !h.name && passed.get(h.clause)?.has(h.words[0]) && (things.has(h.words[0].s) || meet.has(h.words[0].s) || h.deed)
  // In "zombies climb over the wall" the player does nothing: such a deed counts half.
  const deed = h => { const c = h.clause, i = c.indexOf(h.words[0]), before = c[i - 1]?.w; return !c.slice(0, i).some(x => LATER.test(x.w)) && (c === said.yes[0] && i < 5 || !before || OWN.test(before)) ? h.weight : h.weight / 2 }
  const rows = Object.entries(STARTERS).map(([kind, s]) => {
    const does = heard(DOINGS[kind] ?? '', said.yes, said.all).filter(h => !away({ ...h, deed: true })).map(h => ({ ...h, weight: deed(h) })), has = [...heard(s.words, said.yes, said.all).filter(h => !away(h)), ...known(said).filter(g => g.kind === kind).map(g => g.hit)]
    return { kind, does, has, against: sum(heard(s.words, said.no)) }
  }), acts = Math.max(0, ...rows.map(r => sum(r.does)))
  // What carries the player is no thing by the way: in a canoe, on a train.
  const own = h => { const c = h.clause, i = c.indexOf(h.words[0]); return h.words[0].at < 3 || c.slice(Math.max(0, i - 2), i).some(x => STEER.test(x.w)) }
  return rows.map(({ kind, does, has, against }) => {
    const hits = [...does, ...has.map(h => acts >= 4 && h.words.length === 1 && !h.name && things.has(h.words[0].s) && !own(h) ? { ...h, weight: h.weight / 2 } : h)].sort((a, b) => b.weight - a.weight)
    return { kind, most: hits[0]?.weight, score: sum(hits) - 2 * against, why: [...new Set(hits.map(h => h.words.map(x => x.w).join(' ')))] }
  }).filter(s => s.score >= WEAK && (s.most >= WEAK || s.score > WEAK)).sort((a, b) => b.score - a.score)
}
/// Below this a starter is not said, only touched.
const WEAK = 4
const FIGURE = /\b(?:you are|you're|youre|you play(?: as)?|play(?:ing)? as|i am|i'm|be|as) (?:a|an|the) ([a-z]+(?: (?!who|that|which|and|in|on|at|with|from|to|of|is|has)[a-z]+)?)/i
/// Who the player is, if the idea says it: { name, beast?, wild?, ready?, told? }.
export function figure(idea, said) {
  const own = FIGURE.exec(idea)?.[1]?.toLowerCase(), clauses = own ? [split(own).map(token)] : said.yes.slice(0, 1).map(c => c.slice(0, 4))
  for (const [beast, words] of Object.entries(BEASTS)) if (heard(words, clauses).length) return { name: heard(words, clauses)[0].text, beast }
  const wild = heard(WILD, clauses)[0]; if (wild) return { name: wild.text, wild: true }
  for (const [ready, words] of Object.entries(READY)) if (heard(words, clauses).length) return { name: heard(words, clauses)[0].text, ready }
  const told = heard(TOLD, clauses)[0]; if (told) return { name: told.text, told: true }
  const other = heard(DRESSED, clauses)[0]; return other ? { name: other.text } : own && !heard(UNBUILT, clauses).length ? { name: own.split(' ')[0] } : null
}
/// All that was understood: { said, kinds, kind, who, needs: [{ id, ...NEEDS[id], heard }], out: [id], mood, wild, unbuilt, left }.
export function understand(idea) {
  const said = read(idea), kinds = starters(said), used = new Set(), needs = [], out = []
  for (const [id, n] of Object.entries(NEEDS)) {
    const hits = heard(n.words, said.yes, said.all)
    if (hits.length) { needs.push({ id, ...n, found: hits, heard: hits.map(h => h.text), at: Math.min(...hits.flatMap(h => h.words.map(x => x.at))) }); for (const h of hits) for (const x of h.words) used.add(x) } else if (heard(n.words, said.no).length) out.push(id)
  }
  // A game by name brings what everybody knows it for.
  for (const g of known(said)) for (const id of g.needs) { for (const x of g.hit.words) used.add(x); if (!needs.some(n => n.id === id) && !out.includes(id)) needs.push({ id, ...NEEDS[id], found: [g.hit], heard: [g.hit.text], at: g.hit.words[0].at }) }
  // Cars that somebody dodges are not driven: they keep to a road.
  const drive = needs.find(n => n.id === 'vehicle'); if (drive && !drive.found.some(h => h.name) && drive.found.every(h => met(h.clause).has(h.words[0]))) { needs.splice(needs.indexOf(drive), 1); if (!needs.some(n => n.id === 'road')) needs.push({ ...NEEDS.road, id: 'road', heard: drive.heard, at: drive.at }) }
  const gone = new Set(needs.flatMap(n => n.first ?? [])); needs.sort((a, b) => a.at - b.at)
  for (const words of [...Object.values(STARTERS).map(s => s.words), ...Object.values(DOINGS)]) for (const h of heard(words, said.yes, said.all)) for (const x of h.words) used.add(x)
  const mood = MOODS.find(([, words]) => heard(words, said.yes).length)?.[0], small = new Set((SMALL + ' ' + DULL).split(/\s+/).flatMap(w => [w, stem(w)]))
  const who = figure(idea, said), named = said.named, heardOf = new Set([...used].map(x => x.s)), plain = x => heardOf.has(x.s) || small.has(x.w) || small.has(x.s) || who?.name.split(' ').some(w => stem(w) === x.s) || x.w.length < 3 || /^\d/.test(x.w) || /.(ly|ful|less|ous|ible)$/.test(x.w) || /(er|est)$/.test(x.w) && small.has(stem(x.w.replace(/(er|est)$/, '')))
  // Three at most, and first what stands where a thing stands: after a, the, my, of, a number.
  const rare = said.yes.flatMap(c => c.map((x, i) => ({ x, thing: named.has(x.at) || /^(my|your|his|her|their|our|of|with|and|\d+|two|three|four|five|some|all|many)$/.test(c[i - 1]?.w ?? '') || /[^s]s$/.test(x.w) }))).filter(({ x }) => !plain(x))
  const left = [...new Set(rare.sort((a, b) => b.thing - a.thing).map(({ x }) => x.w))].slice(0, 3)
  return { said, kinds, kind: kinds[0]?.kind, who, needs: needs.filter(n => !gone.has(n.id)), out, mood, wild: heard(WILD, said.yes).map(h => h.text), unbuilt: heard(UNBUILT, said.yes).map(h => h.text), left }
}

// Asked thousands of times by a test and a few times by a plan, and the folders of the engine do not come and go meanwhile.
const there = new Map(), isPackage = p => { if (!there.has(p)) there.set(p, existsSync(join(ROOT, 'engine', p, 'package.blood'))); return there.get(p) }
/// Which packages the calls of a text come from, and the game's package.blood does not name yet, as lines to write there.
const DEPS = { math: 'source: .Blood', plat: 'allow_ffi: true', rhi: 'allow_ffi: true', net: 'allow_ffi: true', asset: 'allow_ffi: true', art: 'allow_ffi: true' }, THREADS = new Set('kit phys cast figure anim nav foliage terrain voxel ruin model draw organ par city dungeon'.split(' '))
export function missing(text, kind, empty = false) {
  const file = join(ROOT, 'games/start_' + kind, 'package.blood'), has = empty ? blank('my_game', kind)[0][1] : existsSync(file) ? readFileSync(file, 'utf8') : ''
  return lacks([...text.matchAll(/`[^`]*`/g)].join('\n'), has)
}
/// The same for Blood and the text of a package.blood.
export function lacks(code, has) {
  const names = new Set([...code.replace(/"[^"\n]*"/g, '').matchAll(/(?<![.\w])([a-z]+)\.[A-Za-z]/g)].map(x => x[1]).filter(p => p === 'math' || isPackage(p)))
  return [...names].filter(p => !has.includes(`name: "${p}"`)).map(p => `Dep { name: "${p}"${DEPS[p] ? ', ' + DEPS[p] : ''}${THREADS.has(p) ? ', caps: [.Scheduler]' : ''} }`)
}
// What is played with a hand and no figure.
const TABLE = ['board', 'cards', 'quiz', 'words', 'bricks', 'tap']
const list = (a, and = 'and') => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ` ${and} ` + a.at(-1)
const textOf = (n, kind) => { const t = n.says?.[kind] ?? n[FACE[kind]] ?? n.use, own = n.id === 'animals' && Object.entries(BEASTS).filter(([, w]) => n.heard.some(h => made(w).some(e => e.text === h))).map(([b]) => b); return own?.length ? t?.replace('"wolf"', `"${own[0]}"`) : t }
const moreOf = (n, kind) => typeof n.more === 'object' ? n.more[FACE[kind]] : n.more
/// How to read on: a recipe or a topic by `bones guide`, or a command as it stands.
const command = m => /^bones /.test(m) ? m : `bones guide ${/\W/.test(m) ? `"${m}"` : m}`
/// Whether a need rests on words that a rule has said already: it would say the same once more, or wrongly.
const ruledBy = hits => { const heardIn = rests(hits); return n => n.found?.every(h => !h.name && h.words.filter(x => heardIn.has(x.s)).length * 2 >= h.words.length) }
/// The first `n` of some names, and how many more there are.
const some = (names, n, sep) => names.length > n ? `${names.slice(0, n).join(sep)}${n ? ' ' : ''}and ${names.length - n} more` : names.join(sep)
/// `ops`: the commands there are, for what newer ones offer. `feel`: techniques of gameplay.mjs that the idea names, `skip` those it rules out.
export function answer(idea, { ops = {}, feel = [], skip = [], kind: asked } = {}) {
  // Rules in everyday words come first: what they say in full, a need that rests on the same words would say once more, or wrongly.
  const u = understand(idea), rules = find(idea), heardIn = rests(rules.hits), ruled = ruledBy(rules.hits)
  const told = new Set(feel.flatMap(t => (t.phrases ?? []).flatMap(p => p.split(' ')).map(stem))); u.left = u.left.filter(w => !told.has(stem(w)) && !heardIn.has(stem(w)))
  const kind = asked ?? u.kind ?? (u.needs.some(n => n.id === 'bots' || TABLE.includes(n.id)) ? 'click' : 'third'), empty = ops.new?.args?.empty !== undefined, s = { ...STARTERS[kind], ...empty && EMPTY[kind] }, face = FACE[kind], outs = new Set(u.out)
  const other = u.kinds.find(k => k.kind !== kind && k.score >= 4 && k.score > (u.kinds[0]?.score ?? 0) * 0.45), why = u.kinds.find(k => k.kind === kind)?.why ?? []
  const head = [`Suggested starter  --kind ${kind}`, `  ${s.is}${why.length ? `. You said: ${why.slice(0, 3).join(', ')}` : '. Your words do not say from where it is seen: choose another with bones help new'}${other ? `. Or --kind ${other.kind}: ${STARTERS[other.kind].is.split(':')[0]}` : ''}`]
  if (kind === 'side' && heard('pixel, 2d, sprite, 8 bit, 16 bit', u.said.yes).length) head.push('  It is modelled in 3D. For pixels copy: bones guide "A platform game in pixels"')
  const hand = kind === 'click' && u.needs.some(n => TABLE.includes(n.id)), wheels = face === 'open'
  let player = hand ? '`k.clicked()` and `k.pointer()` say what was pointed at (`Game.point`); no figure is needed: leave `kit.Hero` out' : s.player
  if (face === 'flat') { if (u.who) player += '. A figure for it: `bones puppet names`' } else if (!hand && !wheels && u.who?.beast) player = `\`kit.Hero\` with \`h.hidden = true\`, and in its place a ${u.who.name}: \`cast.Being.new(mut k.batch, cast.creature("${u.who.beast}", cast.Options {})?)\` in a function that \`fails { cast.Bad }\`; each tick \`b.walk.at = h.body.pos\` and \`b.tick(cast.Act {}, 1.0 / 60.0) { x, z => 0.0 }\`, each frame \`b.draw(mut k.batch, k.view.eye)\``
  else if (!hand && !wheels && u.who && !u.who.wild) player = u.who.ready ? player.replace('"ranger"', `"${u.who.ready}"`) + (player.includes('"ranger"') ? '' : `. Yours: the character "${u.who.ready}"`) : `${player}. Yours: \`bones character describe "${u.who.told ? u.who.name : 'tall woman in a long red coat and a hat'}"\`${u.who.told ? '' : `: say what a ${u.who.name} wears`}`
  const copter = kind === 'flight' && heard('helicopter, drone', u.said.yes)[0]?.text; if (copter) player = `\`vehicle.Copter.new(vehicle.${copter}())\` in place of the plane of the starter: it hovers and lands anywhere`
  const song = `KitDesc.song: .Some(mixer.SongDesc { mood: .${u.mood ?? 'Happy'} })`, quiet = heard('sound, music, noise', u.said.no).length > 0
  const base = [`Player: ${player}`, `Camera: ${s.camera}`,
    'Screens: title, pause, settings, gamepad and touch are there (`KitDesc.title`, `tagline`); the end: `k.over("You did it", 3, [ui.Score { label: "Time", value }])`',
    quiet ? 'Sound: none, as you wish; leave `k.sound` and `KitDesc.song` out' : `Sound: \`k.sound("ding", "small brass bell")\` once, from words; \`k.hear("ding")\` or \`k.hear_at("ding", at)\`; music: \`${song}\``]
  const lacks = [...(u.who?.wild && !wheels ? [`a ${u.who.name} as the player: ${face === 'flat' ? 'draw its puppet (\`bones guide puppets\`)' : 'make its model (\`bones guide models\`)'}`] : []), ...u.needs.filter(n => n.lacks && !ruled(n)).map(n => n.lacks)]
  const wild = u.wild.filter(w => w !== u.who?.name); if (wild.length) lacks.push(`${list(wild)}: make the model (\`bones guide models\`) or change one that is there`)
  if (u.unbuilt.length) lacks.push(`${list(u.unbuilt)} to drive: take the nearest of \`vehicle\`, with a model of your own`)
  const useful = u.needs.filter(n => textOf(n, kind) && !ruled(n) && !(n.id === 'animals' && u.who?.beast && face !== 'flat' && !hand && !wheels && n.heard.length < 2) && !(wheels && n.id === 'vehicle' && u.unbuilt.length === 0 && n.heard.length < 2))
  const line = n => { const at = n.in?.[kind]; return `${n.name}: ${textOf(n, kind)}${at ? ` (${empty ? 'see games/start_' + kind : 'in the starter'}: ${at})` : ''}` }
  const short = n => `${n.name} (${moreOf(n, kind) ? command(moreOf(n, kind)) : `bones api ${/`((?:[a-z]+\.)?[A-Z]\w+)/.exec(textOf(n, kind))?.[1] ?? 'kit'}`})`
  const dir = join(ROOT, 'games/start_' + kind, 'assets'), scene = existsSync(dir) ? (readdirSync(dir).find(f => f.endsWith('.scene')) ?? 'NAME.scene').slice(0, -6) : 'my_game'
  const order = (first, tight) => tight ? ['Order of work', `bones new my_game --kind ${kind}${empty ? ' --empty' : ''}; the place; one rule alone, as a struct and a function with a test, then the next; what is seen and heard; winning and losing (bones guide play). After each: bones check, bones playtest my_game; last bones screenshot my_game --web, bones preflight my_game`] : ['Order of work', `1. bones new my_game --kind ${kind}${empty ? ' --empty' : ''}, bones screenshot my_game: it runs before you change it${empty ? '; without --empty you get the whole small game to learn from' : ''}`, `2. The place: ${(empty ? s.place.replace('SCENE', 'world') : s.place).replaceAll('NAME', 'my_game').replace('SCENE', scene)}`,
    `3. The rule played most, alone${first ? `: ${first}` : ''}. In \`step\`, 60 times a second; then bones check, bones playtest my_game`, `4. ${u.needs.length > 2 ? 'The others, one at a time' : 'What makes it hard'}; then winning, losing, the counter in \`hud\`, sounds. Before it counts as done: bones guide play`, '5. bones screenshot my_game --web, bones preflight my_game']
  // A way of feeling that is only named comes with the name to set or call: the writer asked for it, and `bones api` goes on from there.
  const named = t => { const m = /`([a-z]\w*(?:\.\w+)+)`/.exec(t.how); return m ? `${t.name} (\`${m[1]}\`)` : t.name }
  const build = (full, rows, room = 0, most = Infinity) => {
    const shown = useful.slice(0, full), rest = useful.slice(full), used = [...base, ...rules.hits.flatMap(r => r.build), ...shown.map(line)].join('\n'), deps = missing(used, kind, empty), o = [...head]
    if (outs.size || skip.length) o.push('Leave out  ' + [...skip, ...[...outs].map(id => NEEDS[id].name)].join(', '))
    o.push(...base); if (rules.hits.length) o.push(section(rules.hits, room))
    if (shown.length) o.push('What you asked for', ...shown.map(n => '- ' + line(n))); else if (rest.length) o.push('What you asked for')
    if (rest.length) o.push(`- also ready: ${some(rest.map(short), most, '; ')}`)
    if (feel.length) o.push('How it feels', ...feel.slice(0, rows).map(t => `${t.name} — ${t.how}`), ...(rows < feel.length ? [`${rows ? 'also ' : ''}${some(feel.slice(rows).map(named), Math.max(1, most), ', ')}: bones guide "${feel[rows].name.toLowerCase()}" says how`] : []))
    if (lacks.length) o.push('Nothing ready for', ...lacks.slice(0, Math.max(1, most)).map(l => '- ' + l))
    if (u.left.length) o.push(`Not understood: ${u.left.join(', ')}. A thing? bones assets search ${u.left[0]}. A rule? Write it in \`step\``)
    o.push(...order((u.needs.find(n => DEEDS.split(' ').includes(n.id)) ?? (wheels ? { name: 'driving' } : null))?.name, rules.hits.length > 0)); if (deps.length) o.push(`New in package.blood: ${deps.join(', ')}`)
    const reads = [...new Set(shown.map(n => moreOf(n, kind)).filter(Boolean))].slice(0, 3)
    if ((empty ? ['cells'] : ['open', 'cells']).includes(face) && /in the scene|`l\./.test(shown.map(line).join())) o.push('This starter has no scene: what says `l` or "in the scene" needs `kit.Level.open(k, "place")` on assets/place.scene')
    o.push(`k is the \`kit.Kit\`${face ? '' : ', l the `kit.Level`, h the `kit.Hero`'}, u \`k.ui\`. ${['third', 'first', 'side'].includes(kind) ? `Next${empty ? `, in one call: bones new my_game --empty --idea "the same words" makes the game and answers with all you read before you write: its page and the parts these words name${wanted(idea).length ? ` (${wanted(idea).slice(0, 3).map(p => p.name).join(', ')})` : ''}. Without making it: bones guide ${kind}.` : `: bones guide ${kind}, one page with a running game of this kind and its parts by name: read it, then write.`}${reads.length ? ' Only when you come to it: ' + reads.map(command).join(', ') : ''}` : ['top', 'race', 'tiles', 'blocks', 'board'].includes(kind) ? `Next: bones guide ${kind}, one page that begins with a whole running game of this kind: read it, then write. Only when you come to it: ${[...reads.map(command), 'bones api kit'].join(', ')}` : `Read on: ${[...reads.map(command), 'bones api kit'].join(', ')}`}`)
    return o.join('\n')
  }
  // As much as fits: first fewer needs in full, down to three, then fewer techniques, then the rest.
  const most = Math.min(useful.length, 8), least = Math.min(3, most), sizes = []
  for (let f = feel.length; f >= 0; f--) for (let n = most; n >= least; n--) sizes.push([n, f])
  for (let n = least - 1; n >= 0; n--) sizes.push([n, 0])
  // The rules that were described get what room they need, before needs in full and techniques; then as much of the others as fits.
  // Where even that is too long, all of them are said shorter and shorter: no plan is longer than LIMIT.
  const steps = [...(rules.hits.length ? [1300, 1000, 750, 600, 500] : [0]).map(room => [room, Infinity, sizes]), ...[[1000, 6], [750, 6], [750, 3], [600, 3], [750, 1], [600, 1], [450, 1], [300, 1], [600, 0], [450, 0], [300, 0], [0, 0]].map(([room, names]) => [room, names, [[Math.min(1, least), 0], [0, 0]]])]
  let text; search: for (const [room, names, of] of steps) for (const [n, f] of of) { text = build(n, f, room, names); if (text.length <= LIMIT) break search }
  return { text, kind, needs: u.needs.map(x => x.id), rules: rules.hits.map(r => r.name), lacks, left: u.left }
}
/// The starter an idea asks for clearly enough to begin with it unasked.
export const clearly = idea => starters(read(idea)).find(s => s.score >= 5)?.kind
/// Whether an idea plays on a moon, and does not only see one in the sky.
export const onMoon = idea => !/\b(no|not|without|never)\b[^.,;!?]*\b(moon|lunar)\b/i.test(idea) && /\b(on|onto|across|around|explor(e|es|ing)|land(s|ing)? on) (the |an? |its |our )?(\w+ )?moon\b|\blunar\b(?! new)|\bmoon ?(base|walk|buggy|rover|patrol|colony|landing|station|mine|miner|dust|surface)\b/i.test(idea)
/// Whether an idea says who the player is, in a sentence of its own and as somebody we know: "you are a mailman", not "as a ghost". Then it is a game and no single rule.
export const played = idea => { const own = /\b(?:you are|you're|youre|you play(?: as)?|i am|i'm) (?:an?|the) [^.;!?]*/i.exec(idea)?.[0], f = own && figure(own, read(own)); return !!f && !!(f.beast || f.wild || f.ready || f.told) }
const ASKS = /^(how (do|can|to|does|would|should)|what is|what are|where (is|do|are)|can i|can bones|can it|could it|does it|is there|does bones)\b/i
/// A question, or a bare word that is no kind of game, wants the calls for one need and no plan: that answer, or null.
export function brief(idea) {
  const u = understand(idea); if (!u.needs.length || !ASKS.test(idea.trim()) && (u.kinds.length || u.said.all.flat().length > 1)) return null
  const kind = u.kind ?? 'third', needs = u.needs.slice(0, 4), reads = [...new Set(needs.map(n => moreOf(n, kind)).filter(Boolean))].slice(0, 3), lacks = needs.filter(n => n.lacks).map(n => n.lacks)
  return [...needs.filter(n => textOf(n, kind)).map(n => `${n.name}: ${textOf(n, kind)}`), ...(lacks.length ? ['Nothing ready for', ...lacks.map(l => '- ' + l)] : []),
    `k is the \`kit.Kit\`, l the \`kit.Level\`, h the \`kit.Hero\`, u \`k.ui\` of a starter. Read on: ${[...reads.map(command), 'bones api kit'].join(', ')}`, 'For the plan of a whole game say who the player is and what the player does'].join('\n')
}
// Beside a rule these are wishes of their own and get their calls. Another need is mostly where the rule takes place, or with whom: it is only named.
const WISHES = new Set('money build inventory quest talk score farm weather daytime map ranking skills spells fishing cards board vehicle mount friends save puzzle quiz words outfit breaking'.split(' '))
// One word is too little for these: who steals a kiss is no guard, and three seconds are no clock.
const LOOSE = new Set('pickups stealth timer levels quiz rhythm danger real random runner save'.split(' '))
/// What an idea wants beside its rules when it names no kind of game: the calls for money, a shop, the weather. At most `room` letters, '' when it wants nothing more.
export function beside(idea, hits, kind = 'third', room = 750) {
  // A need has to stand on words of its own: one shared with a rule is the rule's.
  const said = rests(hits), own = n => n.found?.filter(h => h.name || !h.words.some(x => said.has(x.s))) ?? [], needs = understand(idea).needs.filter(n => textOf(n, kind) && own(n).some(h => !LOOSE.has(n.id) || h.name || h.words.length > 1 || own(n).length > 1)); if (!needs.length) return ''
  const wishes = needs.filter(n => WISHES.has(n.id)), name = n => `${n.name}${moreOf(n, kind) ? ` (${command(moreOf(n, kind))})` : ''}`, legend = 'k is the `kit.Kit` of a starter, l the `kit.Level`, h the `kit.Hero`, u `k.ui`'
  const write = (full, most) => { const shown = wishes.slice(0, full), rest = [...wishes.slice(full), ...needs.filter(n => !wishes.includes(n))]; return [...(shown.length ? ['What else you asked for', ...shown.map(n => `- ${n.name}: ${textOf(n, kind)}`)] : []), ...(rest.length ? [`Also ready: ${some(rest.map(name), most, '; ')}`] : []), ...(full ? [legend] : [])].join('\n') }
  for (const most of [Infinity, 6, 3]) for (let full = Math.min(4, wishes.length); full >= 0; full--) { const t = write(full, most); if (t.length <= room) return t }
  return write(0, 1)
}
/// Whether an idea says enough for a plan.
export const speaks = idea => { const u = understand(idea); return u.kinds.length > 0 || u.needs.length > 0 || find(idea).hits.length > 0 || Object.values(DOINGS).some(words => heard(words, u.said.yes).length) }
