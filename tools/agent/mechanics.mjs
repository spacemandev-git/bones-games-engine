// Rules of games that people describe in everyday words: "I can go back in time after dying", "each room remembers what I broke".
// Each is one text file in library/mechanics (its README says how one is written); here they are read, found in a sentence, and answered.
// No model and no network: the same words give the same answer.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT, Refusal, nearest } from './core.mjs'
import { stem as ending } from './idea.mjs'

const DIR = join(ROOT, 'library/mechanics'), FIELDS = ['says', 'not', 'does', 'decide', 'build', 'show', 'with', 'test', 'traits', 'kinds', 'code', 'hear', 'miss']
/// The longest answer about rules alone, in characters, and the most rules in it.
export const LIMIT = 2500, MOST = 6
// "Cannot", "can not" and "can't" are one word, so are "do not", "does not" and "don't": in a sentence and in a pattern alike. "Can not only" takes nothing away.
const SHORT = '(?:do|did|ca|could|wo|would|should|must|need|is|are|was|were|has|have|had)nt', ISNT = new RegExp(`^${SHORT}$`)
const joined = t => t.replace(/\bcannot\b/g, 'can not').replace(/\b(do|does|did|can|could|will|would|should|must|need|is|are|was|were|has|have|had)\s+not\b(?!\s+(?:only|just)\b)/g, (_, v) => ({ can: 'ca', will: 'wo' }[v] ?? v) + 'nt').replace(/\bdoesnt\b/g, 'dont')
/// The words that such a one was made of, for lists that read "must not" as two.
const apart = w => ISNT.test(w) ? ['not', 'cannot', { ca: 'can', wo: 'will' }[w.slice(0, -2)] ?? w.slice(0, -2)] : []
/// The stems of all words that the rules of a text rest on.
export const rests = hits => new Set(hits.flatMap(h => h.words.flatMap(x => [x.s, ...apart(x.w)])))
const DENIES = new RegExp(`(^|[ |=])(no|not|cannot|doesnt|never|without|nobody|nothing|none|${SHORT})\\b`)
const NO = new RegExp(`^(no|not|without|never|nobody|nothing|none|${SHORT})$`), ARTICLE = /^(a|an|the)$/
// Buildings are a building: here nobody asks whether it is a thing or a deed.
const stem = w => ending(w.length > 5 && w.endsWith('ings') ? w.slice(0, -1) : w)
const cut = t => joined(t.toLowerCase().replace(/['’]/g, '')).split(/[^a-z0-9]+/).filter(w => w && !ARTICLE.test(w))

/// A text of `name  value` lines under `# name: title`; a line that begins with spaces goes on with the field above it.
export function parse(text, file = '') {
  const lines = text.split(/\r?\n/), head = /^# ([a-z][a-z0-9_]*): (.+)$/.exec(lines[0]); if (!head) throw new Error(`${file}: the first line is "# name: what it is in a few words"`)
  const e = { name: head[1], title: head[2].trim() }; let at = null
  for (const [i, l] of lines.slice(1).entries()) {
    if (!l.trim()) continue
    const m = /^([a-z]+) +(\S.*)$/.exec(l), more = /^ +(\S.*)$/.exec(l)
    if (m && FIELDS.includes(m[1])) { at = m[1]; if (e[at]) throw new Error(`${file}:${i + 2}: "${at}" stands twice`); e[at] = [m[2].trim()] } else if (more && at) e[at].push(more[1].trim()); else throw new Error(`${file}:${i + 2}: "${l.slice(0, 40)}" is none of: ${FIELDS.join(', ')}`)
  }
  for (const f of ['says', 'does', 'decide', 'build', 'test', 'hear']) if (!e[f]) throw new Error(`${file}: "${f}" is missing`)
  return e
}
let kept
/// Everything that library/mechanics holds: { all: [entry], words: Map, pairs: [{ a, b, ask }] }.
export function vocabulary() {
  if (kept) return kept
  const files = existsSync(DIR) ? readdirSync(DIR).filter(f => f.endsWith('.txt')).sort() : [], read = f => readFileSync(join(DIR, f), 'utf8'), rows = f => files.includes(f) ? read(f).split(/\r?\n/).filter(l => l && !l.startsWith('#')) : []
  const words = new Map(rows('words.txt').map(l => { const i = l.indexOf(' '); return [l.slice(0, i), l.slice(i).trim()] }))
  const pairs = rows('together.txt').map(l => { const m = /^(\w+) \+ (\w+): (.+)$/.exec(l); if (!m) throw new Error(`together.txt: "${l.slice(0, 40)}" is not "trait + trait: question"`); return { a: m[1], b: m[2], ask: m[3] } })
  const all = files.filter(f => !['words.txt', 'together.txt'].includes(f)).map(f => { const e = parse(read(f), f); if (e.name + '.txt' !== f) throw new Error(`${f} calls itself ${e.name}`); return e })
  return kept = { all, words, pairs }
}
const alternatives = (t, words, from = '') => t.split('|').map(x => x.trim()).filter(Boolean).flatMap(x => {
  if (x[0] === '$') { const c = x.slice(1); if (!words.has(c) || from.includes(x)) throw new Error(`no words are called ${x}`); return alternatives(words.get(c), words, from + x).map(a => ({ ...a, common: true })) }
  const exact = x[0] === '='; return [{ parts: cut(exact ? x.slice(1) : x).map(w => exact || NO.test(w) ? { w } : { s: stem(w) }) }]
})
const made = new Map()
/// One line of `says`: groups with a plus between, all of which must stand near each other, in any order; `|` parts what means the same, `$name` is a list of words.txt, `=word` that form alone.
export function pattern(line, words = vocabulary().words) { if (!made.has(line)) made.set(line, line.split(/ \+ /).map(g => byFirst(alternatives(g, words)))); return made.get(line) }
/// The alternatives of a group by their first word, so that a sentence is not held against each of them: its words look up who begins with them.
function byFirst(list) { const first = new Map(); for (const [n, a] of list.entries()) { const p = a.parts[0]; if (!p) continue; const k = p.w ? '=' + p.w : p.s; if (!first.has(k)) first.set(k, []); first.get(k).push({ ...a, n }) } return first }
/// A text in sentences of words: { w, s, at, part }, `part` counts the commas passed.
export function sentences(text) {
  let at = 0
  return text.split(/[.;!?\n]|\s[-–—]\s/).map(t => t.split(/[,:()]/).flatMap((c, part) => cut(c).map(w => ({ w, s: stem(w), at: at++, part })))).filter(l => l.length)
}
// A bare "not" of a pattern is any of them: "not jump" is heard in "I can't jump" and in "do not jump".
const stands = (words, i, parts) => parts.length > 0 && parts.every((p, k) => { const x = words[i + k]; return x && (p.w ? p.w === x.w || p.w === 'not' && ISNT.test(x.w) : p.s === x.s) })
/// Where all groups of a pattern stand together in a sentence: the words, or null. Nearest first; no word serves two groups, and at most one comma lies between.
function together(groups, words) {
  const spots = []
  for (const g of groups) {
    const at = words.flatMap((x, i) => [g.get(x.s), g.get('=' + x.w), x.w !== 'not' && ISNT.test(x.w) ? g.get('=not') : null].flatMap(l => l?.filter(a => stands(words, i, a.parts)).map(a => ({ i, n: a.parts.length, common: a.common, turn: a.n })) ?? []))
    if (!at.length) return null; spots.push(at.sort((a, b) => a.turn - b.turn || a.i - b.i))
  }
  let best = null, room = 7 + groups.length * 2
  // The rarest group first, and no way is followed that is already too long.
  spots.sort((a, b) => a.length - b.length)
  const go = (k, took, lo, hi) => {
    if (k === spots.length) { room = hi - lo; best = took; return }
    for (const s of spots[k]) { const l = Math.min(lo, s.i), h = Math.max(hi, s.i + s.n - 1); if (h - l < room && words[h].part - words[l].part < 2 && !took.some(t => s.i < t.i + t.n && t.i < s.i + s.n)) go(k + 1, [...took, s], l, h) }
  }
  go(0, [], Infinity, -1); return best && { words: best.flatMap(s => words.slice(s.i, s.i + s.n)), weight: best.reduce((n, s) => n + (s.common ? 1 : 2) + (s.n - 1), 0) }
}
let kin
/// All lines of all rules by the words that begin a group of theirs: { rules: [{ e, says, not }] with the number of each line, begins: Map of a word to [line, group] }.
function lines() {
  if (kin) return kin
  const at = new Map(), begins = new Map(), full = []
  const number = line => { if (at.has(line)) return at.get(line); const n = at.size; at.set(line, n); const groups = pattern(line); full.push(2 ** groups.length - 1); for (const [g, first] of groups.entries()) for (const w of first.keys()) { if (!begins.has(w)) begins.set(w, []); begins.get(w).push([n, 2 ** g]) } return n }
  const rules = vocabulary().all.map(e => ({ e, says: e.says.map(l => [l, number(l)]), not: (e.not ?? []).map(l => l.split(' = ')[0]).map(l => [l, number(l)]) })); return kin = { rules, begins, full }
}
/// The lines of which every group has a word in this sentence: only those are worth a closer look.
function likely(words) {
  const { begins, full } = lines(), met = new Map(); for (const w of new Set(words.flatMap(x => [x.s, '=' + x.w, ...(ISNT.test(x.w) ? ['=not'] : [])]))) for (const [n, g] of begins.get(w) ?? []) met.set(n, met.get(n) | g)
  return new Set([...met].filter(([n, g]) => g === full[n]).map(([n]) => n))
}
/// The rules a text describes, in the order they were said: [{ ...entry, words, weight }]; `out` are those it rules out ("no rewinding").
export function find(text) {
  const said = sentences(text), may = new Map(said.map(s => [s, likely(s)])), hits = [], out = []
  for (const { e, says, not } of lines().rules) {
    // A near miss silences its own sentence, not what is said before and after it.
    const heard = said.filter(s => !not.some(([l, n]) => may.get(s).has(n) && together(pattern(l), s))); let best = null, denied = false
    for (const [line, n] of says) for (const s of heard) {
      if (!may.get(s).has(n)) continue
      const h = together(pattern(line), s); if (!h || best && h.weight <= best.weight) continue
      // "No rewinding" and "without cards" want none of it; a rule that is made of a "not" ("I can not shoot until …") is meant as it stands.
      const first = s.indexOf(h.words.reduce((a, b) => a.at < b.at ? a : b))
      if (!DENIES.test(line) && s.slice(Math.max(0, first - 2), first).some(x => /^(no|without|never)$/.test(x.w))) denied = true; else best = h
    }
    if (best) hits.push({ ...e, ...best }); else if (denied) out.push(e.name)
  }
  // What rests on some of the words of another, longer find says the same thing with less.
  const own = hits.filter(a => !hits.some(b => b !== a && b.words.length > a.words.length && a.words.every(x => b.words.some(y => y.at === x.at))))
  const strong = own.sort((a, b) => b.weight - a.weight).slice(0, MOST), start = h => Math.min(...h.words.map(x => x.at))
  return { hits: strong.sort((a, b) => start(a) - start(b)), out }
}
/// What has to be settled when several rules meet: [{ names, ask }]. What one entry says of another goes before what follows from the traits of both.
export function meetings(list) {
  const { pairs } = vocabulary(), out = []
  for (const [i, a] of list.entries()) for (const b of list.slice(i + 1)) {
    const said = [[a, b], [b, a]].map(([x, y]) => x.with?.find(l => l.startsWith(y.name + ': '))?.slice(y.name.length + 2)).find(Boolean); if (said) { out.push({ names: [a.name, b.name], ask: said }); continue }
    const t = e => e.traits?.[0].split(/\s+/) ?? [], p = pairs.find(p => t(a).includes(p.a) && t(b).includes(p.b) || t(a).includes(p.b) && t(b).includes(p.a)); if (p) out.push({ names: [a.name, b.name], ask: p.ask })
  }
  return out
}
const join1 = l => l.join(' ')
/// One rule in two lines: how it is built, and what to settle first with what we would take.
export const brief = e => `- ${e.title} (${e.name}): ${join1(e.build)}\n  Settle: ${e.decide.join(' ')}`
/// The same in one line: how it begins and the first sentence with a call, with `n` 1 that sentence alone, with 0 only the call.
const CALL = /`[^`]*[.(][^`]*`/
const calls = (e, n = 2) => { const all = join1(e.build).split(/(?<=[.;]) (?=[A-Z`])/), code = all.find(x => CALL.test(x)) ?? all[0]; if (!n) return `- ${e.title} (${e.name})${CALL.test(code) ? ': ' + CALL.exec(code)[0] : ''}`; return `- ${e.title} (${e.name}): ${n > 1 && code !== all[0] ? all[0] + ' ' : ''}${code}` }
/// Rules and what they ask of each other, as a part of a plan: never more than `room` letters, unless not even their names fit.
/// Questions go before the second line of a rule, then what is said around a call, then the questions, and last the calls: their names and the command stay.
export function section(list, room) {
  if (!list.length) return ''
  const asks = meetings(list).map(m => `- ${m.names.join(' + ')}: ${m.ask}`), names = list.map(e => e.name).join(' ')
  const write = (full, some, n) => ['What you asked for, as rules', ...list.map((e, i) => i < full ? brief(e) : calls(e, n)), ...(some ? ['Together, settle first', ...asks.slice(0, some)] : []), `Each with a tested example: bones guide mechanic ${names}`].join('\n')
  for (const some of [asks.length, 3, 2, 1].filter((n, i, l) => n <= asks.length && l.indexOf(n) === i)) for (let full = list.length; full >= 0; full--) { const t = write(full, some); if (t.length <= room) return t }
  const one = Math.min(1, asks.length); for (const [some, n] of [[one, 1], [0, 1], [one, 0], [0, 0]]) { const t = write(0, some, n); if (t.length <= room) return t }
  return `What you asked for, as rules: ${list.map(e => e.name).join(', ')}. How each is built: bones guide mechanic ${names}`
}
/// The starters that suit most of the rules, best first.
export const suits = hits => { const kinds = hits.flatMap(e => e.kinds?.[0].split(/\s+/) ?? []), count = k => kinds.filter(x => x === k).length; return [...new Set(kinds)].sort((a, b) => count(b) - count(a)) }
/// The answer for a sentence that says rules and no kind of game. `beside`: what it wants besides, as idea.mjs writes it; the rules get the room that is left.
export function answerRules(found, beside = '') {
  const best = suits(found.hits).slice(0, 3)
  const foot = `Begin with the rule alone: a struct and a function without pictures, tested by \`bones test\`; then what is seen and heard.${best.length ? ` Starters that suit it: ${best.map(k => '--kind ' + k).join(', ')}.` : ''} A plan of the whole game: say who the player is and from where it is seen`
  const rest = (beside ? beside + '\n' : '') + foot; return section(found.hits, LIMIT - rest.length - 1) + '\n' + rest
}
/// The file of an entry's example and its code, or null.
export function example(e) { const f = e.code && join(ROOT, 'games/mechanics', e.code[0] + '.blood'); return f && existsSync(f) ? readFileSync(f, 'utf8').replace(/^namespace mechanics\n+/, '').trimEnd() : null }
// What a game's package.blood has to name before an example runs in it: the packages of its calls, and no caps, for rules start no threads.
const needs = code => ['rule', 'logic', 'math'].filter(p => new RegExp(`(?<![.\\w])${p}\\.[A-Za-z]`).test(code)).map(p => `\`Dep { name: "${p}"${p === 'math' ? ', source: .Blood' : ''} }\``).join(', ')
/// All of one rule, with its example.
export function whole(e, code = true) {
  const list = (h, l) => l?.length ? [h, ...l.map(x => '- ' + x)] : [], ex = code && example(e)
  return [`# ${e.name}: ${e.title}`, join1(e.does), '', `Build: ${join1(e.build)}`, ...list('Settle first, with what we would take:', e.decide), ...list('Seen and heard:', e.show), ...list('With other rules:', e.with), `Proved by: ${join1(e.test)}`, ...(e.kinds ? [`Starters that suit it: ${e.kinds[0].split(/\s+/).join(', ')}`] : []),
    ...(ex ? ['', `A whole example, built and tested with the engine (games/mechanics/${e.code[0]}.blood). It needs ${needs(ex)}:`, '```blood', ex, '```'] : [])].join('\n')
}
/// `bones guide mechanic`, with names after it or without.
export function lookup(names) {
  const { all } = vocabulary(); if (!names.length) return `Rules of games, each with what to settle, how it is built, and a tested example: bones guide mechanic NAME. Or say in a sentence what shall happen: bones guide "each room remembers what I broke"\n${all.map(e => `  ${e.name}: ${e.title}`).join('\n')}`
  const list = names.map(n => all.find(e => e.name === n) ?? (() => { const near = nearest(n, all.map(e => e.name)); throw new Refusal(`no rule is called "${n}"${near.length ? '; near it: ' + near.join(', ') : ''}`, 'bones guide mechanic lists them all; or say in a sentence what shall happen') })())
  const asks = meetings(list).map(m => `- ${m.names.join(' + ')}: ${m.ask}`); return [...list.map(e => whole(e)), ...(asks.length ? ['Together, settle first\n' + asks.join('\n')] : [])].join('\n\n')
}
