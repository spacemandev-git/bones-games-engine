// A game idea in the maker's own words becomes a plan: the starter, the calls for each need, what is missing, the order of work.
// No model and no network: words are compared with the lists of needs.mjs, without their endings. The same idea gives the same plan.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT } from './core.mjs'
import { empty as blank } from './empty.mjs'
import { STARTERS, EMPTY, FACE, NEEDS, MOODS, BEASTS, WILD, UNBUILT, SMALL, READY, TOLD, DRESSED, DEEDS } from './needs.mjs'

/// The longest answer, in characters.
export const LIMIT = 2500
/// A word without its ending: puppies, puppy; racing, race.
export function stem(w) {
  if (w.length > 4 && w.endsWith('ies')) w = w.slice(0, -2); else if (w.length > 3 && w.endsWith('s') && !/(ss|us|is)$/.test(w)) w = w.slice(0, -1)
  for (const e of ['ing', 'ed']) { const s = w.slice(0, -e.length); if (w.endsWith(e) && s.length > 2 && /[aeiouy]/.test(s)) { w = s; break } }
  if (w.length > 3 && w.endsWith('e')) w = w.slice(0, -1)
  if (w.length > 3 && w.endsWith('y')) w = w.slice(0, -1) + 'i'
  return w.length > 3 && w.at(-1) === w.at(-2) ? w.slice(0, -1) : w
}
const split = t => t.toLowerCase().replace(/['’]/g, '').split(/[^a-z0-9]+/).filter(w => w && !/^(a|an|the)$/.test(w))
const token = w => ({ w, s: stem(w) }), NO = /^(no|not|without|never|dont|nothing|isnt|arent)$/, GO_ON = /^(but|and|just|only|instead|so|then|with)$/
// The space of a keyboard is no journey to the stars.
const KEYS = /\bspace ?bar\b|\b(press|hit|tap|hold)(es|ing|ping|ting)? space\b/gi
/// The words of an idea in clauses: what is wanted, what is not, and all of it as it was said.
export function read(idea) {
  const all = [], yes = [], no = []; let at = 0
  for (const clause of idea.replace(KEYS, 'press').split(/[.,;:!?()\n]|\s[-–—]\s/)) {
    const words = split(clause).map(w => ({ ...token(w), at: at++ })); if (!words.length) continue
    all.push(words); let now = [], bad = false; const put = () => { if (now.length) (bad ? no : yes).push(now); now = [] }
    for (const [i, x] of words.entries()) {
      // "never the same" and "not only" take nothing away.
      if (NO.test(x.w) && !/^(only|same|just)$/.test(words[i + 1]?.w)) { put(); bad = true } else if (bad && GO_ON.test(x.w)) { put(); bad = false } else now.push(x)
    }
    put()
  }
  return { all, yes, no }
}
const lists = new Map()
/// A list of words made ready: [{ parts, weight, text }]; a part is a stem, "=word" as it stands, or null for up to three words between.
function made(text) {
  if (!lists.has(text)) lists.set(text, text.split(',').map(t => t.trim()).filter(Boolean).map(t => {
    const [words, weight] = t.split('*'), exact = words.startsWith('='), parts = words.replace(/^=/, '').split('..').flatMap((p, i) => [...(i ? [null] : []), ...split(p).map(w => exact ? '=' + w : stem(w))])
    return { parts, weight: weight === undefined ? 2 : +weight, text: words.replace(/^=/, ''), denies: parts.some(p => p && NO.test(p.replace('=', ''))) }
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
/// Where the words of a list stand in the clauses: [{ text, weight, words }]. A phrase that lies in a longer one of the same list counts once.
export function heard(list, clauses, whole = clauses) {
  const out = []
  for (const e of made(list)) for (const c of e.denies ? whole : clauses) { let hit = null; for (let i = 0; i < c.length && !hit; i++) hit = from(c, i, e.parts); if (hit) { out.push({ text: e.text, weight: e.weight, words: hit }); break } }
  return out.filter(a => !out.some(b => b !== a && b.words.length > a.words.length && a.words.every(x => b.words.includes(x))))
}
const sum = hits => hits.reduce((s, h) => s + h.weight, 0)
/// The starters that fit, best first: [{ kind, score, why }]. None when the idea says nothing about it.
export function starters(said) {
  return Object.entries(STARTERS).map(([kind, s]) => { const hits = heard(s.words, said.yes, said.all); return { kind, score: sum(hits) - 2 * sum(heard(s.words, said.no)), why: [...new Set(hits.sort((a, b) => b.weight - a.weight).map(h => h.words.map(x => x.w).join(' ')))] } })
    .filter(s => s.score > 0).sort((a, b) => b.score - a.score)
}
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
    if (hits.length) { needs.push({ id, ...n, heard: hits.map(h => h.text), at: Math.min(...hits.flatMap(h => h.words.map(x => x.at))) }); for (const h of hits) for (const x of h.words) used.add(x) } else if (heard(n.words, said.no).length) out.push(id)
  }
  const gone = new Set(needs.flatMap(n => n.first ?? [])); needs.sort((a, b) => a.at - b.at)
  for (const s of Object.values(STARTERS)) for (const h of heard(s.words, said.yes, said.all)) for (const x of h.words) used.add(x)
  const mood = MOODS.find(([, words]) => heard(words, said.yes).length)?.[0], small = new Set(SMALL.split(' ').flatMap(w => [w, stem(w)]))
  const who = figure(idea, said), left = [...new Set(said.yes.flat().filter(x => !used.has(x) && !small.has(x.w) && !small.has(x.s) && !who?.name.split(' ').some(w => stem(w) === x.s) && x.w.length > 2 && !/^\d/.test(x.w)).map(x => x.w))]
  return { said, kinds, kind: kinds[0]?.kind, who, needs: needs.filter(n => !gone.has(n.id)), out, mood, wild: heard(WILD, said.yes).map(h => h.text), unbuilt: heard(UNBUILT, said.yes).map(h => h.text), left }
}

/// Which packages the calls of a text come from, and the game's package.blood does not name yet, as lines to write there.
const DEPS = { math: 'source: .Blood', plat: 'allow_ffi: true', rhi: 'allow_ffi: true', net: 'allow_ffi: true', asset: 'allow_ffi: true', art: 'allow_ffi: true' }, THREADS = new Set('kit logic phys cast anim nav foliage terrain voxel ruin model draw organ par city dungeon'.split(' '))
export function missing(text, kind, empty = false) {
  const file = join(ROOT, 'games/start_' + kind, 'package.blood'), has = empty ? blank('my_game', kind)[0][1] : existsSync(file) ? readFileSync(file, 'utf8') : ''
  const names = new Set([...text.matchAll(/`[^`]*`/g)].flatMap(m => [...m[0].replace(/"[^"]*"/g, '').matchAll(/(?<![.\w])([a-z]+)\.[A-Za-z]/g)].map(x => x[1])).filter(p => existsSync(join(ROOT, 'engine', p, 'package.blood'))))
  return [...names].filter(p => !has.includes(`name: "${p}"`)).map(p => `Dep { name: "${p}"${DEPS[p] ? ', ' + DEPS[p] : ''}${THREADS.has(p) ? ', caps: [.Scheduler]' : ''} }`)
}
// What is played with a hand and no figure.
const TABLE = ['board', 'cards', 'quiz', 'words', 'bricks']
const list = (a, and = 'and') => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ` ${and} ` + a.at(-1)
const textOf = (n, kind) => { const t = n.says?.[kind] ?? n[FACE[kind]] ?? n.use, own = n.id === 'animals' && Object.entries(BEASTS).filter(([, w]) => n.heard.some(h => made(w).some(e => e.text === h))).map(([b]) => b); return own?.length ? t?.replace('"wolf"', `"${own[0]}"`) : t }
const moreOf = (n, kind) => typeof n.more === 'object' ? n.more[FACE[kind]] : n.more
/// How to read on: a recipe or a topic by `bones guide`, or a command as it stands.
const command = m => /^bones /.test(m) ? m : `bones guide ${/\W/.test(m) ? `"${m}"` : m}`
/// `ops`: the commands there are, for what newer ones offer. `feel`: techniques of gameplay.mjs that the idea names, `skip` those it rules out.
export function answer(idea, { ops = {}, feel = [], skip = [], kind: asked } = {}) {
  const u = understand(idea), told = new Set(feel.flatMap(t => (t.phrases ?? []).flatMap(p => p.split(' ')).map(stem))); u.left = u.left.filter(w => !told.has(stem(w)))
  const kind = asked ?? u.kind ?? (u.needs.some(n => TABLE.includes(n.id)) ? 'click' : 'third'), empty = ops.new?.args?.empty !== undefined, s = { ...STARTERS[kind], ...empty && EMPTY[kind] }, face = FACE[kind], outs = new Set(u.out)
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
  const lacks = [...(u.who?.wild && !wheels ? [`a ${u.who.name} as the player: ${face === 'flat' ? 'draw its puppet (\`bones guide puppets\`)' : 'make its model (\`bones guide models\`)'}`] : []), ...u.needs.filter(n => n.lacks).map(n => n.lacks)]
  const wild = u.wild.filter(w => w !== u.who?.name); if (wild.length) lacks.push(`${list(wild)}: make the model (\`bones guide models\`) or change one that is there`)
  if (u.unbuilt.length) lacks.push(`${list(u.unbuilt)} to drive: take the nearest of \`vehicle\`, with a model of your own`)
  const useful = u.needs.filter(n => textOf(n, kind) && !(n.id === 'animals' && u.who?.beast && face !== 'flat' && !hand && !wheels && n.heard.length < 2) && !(wheels && n.id === 'vehicle' && u.unbuilt.length === 0 && n.heard.length < 2))
  const line = n => { const at = n.in?.[kind]; return `${n.name}: ${textOf(n, kind)}${at ? ` (${empty ? 'see games/start_' + kind : 'in the starter'}: ${at})` : ''}` }
  const short = n => `${n.name} (${moreOf(n, kind) ? command(moreOf(n, kind)) : `bones docs ${/`(?:[a-z]+\.)?([A-Z]\w+)/.exec(textOf(n, kind))?.[1] ?? 'kit'}`})`
  const dir = join(ROOT, 'games/start_' + kind, 'assets'), scene = existsSync(dir) ? (readdirSync(dir).find(f => f.endsWith('.scene')) ?? 'NAME.scene').slice(0, -6) : 'my_game'
  const order = first => ['Order of work', `1. bones new my_game --kind ${kind}${empty ? ' --empty' : ''}, bones screenshot my_game: it runs before you change it${empty ? '; without --empty you get the whole small game to learn from' : ''}`, `2. The place: ${(empty ? s.place.replace('SCENE', 'world') : s.place).replaceAll('NAME', 'my_game').replace('SCENE', scene)}`,
    `3. The rule played most, alone${first ? `: ${first}` : ''}. In \`step\`, 60 times a second; then bones check, bones playtest my_game`, `4. ${u.needs.length > 2 ? 'The others, one at a time' : 'What makes it hard'}; then winning, losing, the counter in \`hud\`, sounds`, '5. bones screenshot my_game --web, bones preflight my_game']
  const build = (full, rows) => {
    const shown = useful.slice(0, full), rest = useful.slice(full), used = [...base, ...shown.map(line)].join('\n'), deps = missing(used, kind, empty), o = [...head]
    if (outs.size || skip.length) o.push('Leave out  ' + [...skip, ...[...outs].map(id => NEEDS[id].name)].join(', '))
    o.push(...base); if (shown.length) o.push('What you asked for', ...shown.map(n => '- ' + line(n)))
    if (rest.length) o.push(`- also ready: ${rest.map(short).join('; ')}`)
    if (feel.length) o.push('How it feels', ...feel.slice(0, rows).map(t => `${t.name} — ${t.how}`), ...(rows < feel.length ? [`${rows ? 'also ' : ''}${feel.slice(rows).map(t => t.name).join(', ')}: bones guide "${feel[rows].name.toLowerCase()}" says how`] : []))
    if (lacks.length) o.push('Nothing ready for', ...lacks.map(l => '- ' + l))
    if (u.left.length) o.push(`Not understood: ${u.left.slice(0, 6).join(', ')}. A thing? bones assets search ${u.left[0]}. A rule? Write it in \`step\``)
    o.push(...order((u.needs.find(n => DEEDS.split(' ').includes(n.id)) ?? (wheels ? { name: 'driving' } : null))?.name)); if (deps.length) o.push(`New in package.blood: ${deps.join(', ')}`)
    const reads = [...new Set(shown.map(n => moreOf(n, kind)).filter(Boolean))].slice(0, 3)
    if ((empty ? ['cells'] : ['open', 'cells']).includes(face) && /in the scene|`l\./.test(shown.map(line).join())) o.push('This starter has no scene: what says `l` or "in the scene" needs `kit.Level.open(k, "place")` on assets/place.scene')
    o.push(`k is the \`kit.Kit\`${face ? '' : ', l the `kit.Level`, h the `kit.Hero`'}, u \`k.ui\`. Read on: ${[...reads.map(command), 'bones docs kit.Kit'].join(', ')}`)
    return o.join('\n')
  }
  // As much as fits: first fewer needs in full, down to three, then fewer techniques, then the rest.
  const most = Math.min(useful.length, 8), least = Math.min(3, most), sizes = []
  for (let f = feel.length; f >= 0; f--) for (let n = most; n >= least; n--) sizes.push([n, f])
  for (let n = least - 1; n >= 0; n--) sizes.push([n, 0])
  let text; for (const [n, f] of sizes) { text = build(n, f); if (text.length <= LIMIT) break }
  return { text, kind, needs: u.needs.map(x => x.id), lacks, left: u.left }
}
/// The starter an idea asks for clearly enough to begin with it unasked.
export const clearly = idea => starters(read(idea)).find(s => s.score >= 5)?.kind
const ASKS = /^(how (do|can|to|does|would|should)|what is|what are|where (is|do|are)|can i|can bones|is there|does bones)\b/i
/// A question, or a bare word that is no kind of game, wants the calls for one need and no plan: that answer, or null.
export function brief(idea) {
  const u = understand(idea); if (!u.needs.length || !ASKS.test(idea.trim()) && (u.kinds.length || u.said.all.flat().length > 1)) return null
  const kind = u.kind ?? 'third', needs = u.needs.slice(0, 4), reads = [...new Set(needs.map(n => moreOf(n, kind)).filter(Boolean))].slice(0, 3), lacks = needs.filter(n => n.lacks).map(n => n.lacks)
  return [...needs.filter(n => textOf(n, kind)).map(n => `${n.name}: ${textOf(n, kind)}`), ...(lacks.length ? ['Nothing ready for', ...lacks.map(l => '- ' + l)] : []),
    `k is the \`kit.Kit\`, l the \`kit.Level\`, h the \`kit.Hero\`, u \`k.ui\` of a starter. Read on: ${[...reads.map(command), 'bones docs kit.Kit'].join(', ')}`, 'For the plan of a whole game say who the player is and what the player does'].join('\n')
}
/// Whether an idea says enough for a plan.
export const speaks = idea => { const u = understand(idea); return u.kinds.length > 0 || u.needs.length > 0 }
