// The rules of library/mechanics: each is heard where it is said and nowhere else, each call it names exists, each example is there and has its test.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { answerRules, brief, example, find, LIMIT, meetings, parse, pattern, section, vocabulary, whole } from '../mechanics.mjs'
import { answer, beside } from '../idea.mjs'
import { guide } from '../guide.mjs'
import { STARTERS } from '../needs.mjs'
import { items } from '../docs.mjs'
import { ROOT } from '../core.mjs'

const { all, pairs } = vocabulary(), TRAITS = 'undoes rolls lasts slows counts hides repeats turns shares alters'.split(' '), names = new Set(all.map(e => e.name))
test('every rule is heard in the sentences it gives, and not in those that mean something else', () => {
  const wrong = []
  for (const e of all) {
    for (const s of e.hear) if (!find(s).hits.some(h => h.name === e.name)) wrong.push(`${e.name} is not heard in: ${s}`)
    for (const s of e.miss ?? []) if (find(s).hits.some(h => h.name === e.name)) wrong.push(`${e.name} is wrongly heard in: ${s}`)
  }
  assert.deepEqual(wrong, [])
})
test('no rule is heard in ordinary sentences', () => {
  // Words of the rules that mean something else there, one sentence a line; add yours at the end. A sentence that does state a rule has no place here.
  const lines = readFileSync(join(ROOT, 'tools/agent/test/mechanics-ordinary.txt'), 'utf8').split(/\r?\n/).filter(Boolean); assert.ok(lines.length >= 790)
  assert.deepEqual(lines.flatMap(s => find(s).hits.map(h => `${h.name} (${h.words.map(w => w.w).join(' ')}): ${s}`)), [])
})
test('an entry is complete, short, and names what exists', () => {
  for (const e of all) {
    for (const l of [...e.says, ...(e.not ?? []).map(n => n.split(' = ')[0])]) pattern(l)
    for (const n of e.not ?? []) assert.match(n, / = \S/, `${e.name}: "not" says what it means instead`)
    assert.ok(e.hear.length >= 3 && e.miss?.length, `${e.name}: three sentences to hear and one to miss`); assert.ok(e.decide.length <= 4 && e.decide.every(d => d.includes('?')), `${e.name}: a question with its answer a line`)
    assert.ok(e.build.join(' ').length <= 420, `${e.name}: build has ${e.build.join(' ').length} letters`); assert.ok(brief(e).length < 850, `${e.name}: ${brief(e).length} letters`)
    for (const t of e.traits?.[0].split(/\s+/) ?? []) assert.ok(TRAITS.includes(t), `${e.name}: no trait is called ${t}`)
    for (const k of e.kinds?.[0].split(/\s+/) ?? []) assert.ok(STARTERS[k], `${e.name}: no starter is called ${k}`)
    for (const w of e.with ?? []) assert.ok(names.has(/^(\w+): ./.exec(w)?.[1]), `${e.name}: ${w.slice(0, 40)}`)
    assert.doesNotMatch(whole(e), /undefined|\[object/)
  }
  for (const p of pairs) assert.ok(TRAITS.includes(p.a) && TRAITS.includes(p.b), `${p.a} + ${p.b}`)
})
test('every call that an entry names exists', () => {
  const known = new Set(), engine = join(ROOT, 'engine'); for (const d of readdirSync(engine)) for (const f of existsSync(join(engine, d, 'package.blood')) ? readdirSync(join(engine, d)) : []) if (f.endsWith('.blood') && !/^package|_tests/.test(f)) for (const x of items(readFileSync(join(engine, d, f), 'utf8'), f)) known.add(x.name)
  // A name in small letters before a dot is a value: `past.keep` is `keep` of one of the types that the same entry writes out.
  const packs = new Set([...known].map(n => n.split('.')[0])), wrong = []
  for (const e of all) for (const t of [...e.build, ...(e.show ?? []), ...(e.with ?? []), ...e.decide]) for (const [, code] of t.matchAll(/`([^`]+)`/g)) for (const [, path] of code.replace(/"[^"]*"/g, '""').matchAll(/(?<![\w.])([a-z]\w*(?:\.\w+)+)\s*(?=[(<{]|$)/g)) {
    const parts = path.split('.'); if (parts[0] === 'math' || parts[0] === 'g') continue
    if (packs.has(parts[0]) && /^[A-Z]/.test(parts[1])) { if (!known.has(parts.slice(0, 3).join('.')) && !known.has(parts.slice(0, 2).join('.'))) wrong.push(`${e.name}: ${path}`) } else if (packs.has(parts[0]) && parts.length === 2 && known.has(path)) continue
    else if (![...known].some(n => n.endsWith('.' + parts.at(-1)) && n.split('.').length === 3) && !['x', 'y', 'z', 'pos', 'gravity', 'left', 'at'].includes(parts.at(-1))) wrong.push(`${e.name}: nothing has ${path}`)
  }
  assert.deepEqual(wrong, [])
})
test('each example has an entry, a test of its own and at most 45 lines', () => {
  const files = readdirSync(join(ROOT, 'games/mechanics')).filter(f => f.endsWith('.blood') && f !== 'package.blood').map(f => f.slice(0, -6)), named = all.flatMap(e => e.code ?? [])
  assert.deepEqual(files.filter(f => !named.includes(f)), []); for (const e of all) if (e.code) { const t = example(e); assert.ok(t, `${e.name}: games/mechanics/${e.code[0]}.blood`); assert.match(t, /^test "/m, e.name); assert.ok(t.split('\n').length <= 45, `${e.name}: ${t.split('\n').length} lines`) }
})
test('two rules in one sentence raise what they ask of each other, within the length of a plan', () => {
  const f = find('I can turn back time after I die, and each room remembers what I broke'); assert.deepEqual(f.hits.map(h => h.name), ['rewind', 'rooms']); assert.equal(meetings(f.hits).length, 1)
  const said = answerRules(f); assert.match(said, /`past\.back\(mut world\)`/); assert.match(said, /Together, settle first\n- rewind \+ rooms: /); assert.ok(said.length <= LIMIT)
  // Whatever is said at once, the answer stays short: all entries, six at a time.
  for (let i = 0; i < all.length; i++) { const t = answerRules({ hits: Array.from({ length: Math.min(6, all.length) }, (_, k) => all[(i + k) % all.length]) }); assert.ok(t.length <= LIMIT, `${t.length} letters from ${all[i].name} on`) }
})
test('what an idea rules out is no rule of it, and a faulty text says where', () => {
  assert.deepEqual(find('a puzzle with no undo').hits.map(h => h.name), []); assert.deepEqual(find('a puzzle with no undo').out, ['rewind'])
  assert.throws(() => parse('rooms', 'x.txt'), /x\.txt: the first line/); assert.throws(() => parse('# a: b\nsays  x\nfoo  y', 'x.txt'), /x\.txt:3: "foo  y"/)
})
test('a plan with rules in it keeps to its length and names their calls', () => {
  const { text, rules } = answer('A little platform game where I can turn back time after I die, gravity can be turned upside down, and each room remembers what I broke')
  assert.deepEqual(rules, ['rewind', 'flip', 'rooms']); assert.ok(text.length <= LIMIT, `${text.length} letters`); assert.match(text, /rule\.Past\.of/); assert.match(text, /rule\.Rooms/); assert.match(text, /name: "rule"/)
  for (let i = 0; i < all.length; i++) { const said = [0, 1, 2].map(k => all[(i + k * 5) % all.length].hear[0]).join('. '), t = answer(`A third person game in a forest. ${said}`).text; assert.ok(t.length <= LIMIT, `${t.length} letters: ${said}`) }
})
test('a "not" is heard alike however it is spelled', () => {
  const ways = { can: ["can't", 'can not', 'cannot', 'cant'], do: ["don't", 'do not', 'dont'], does: ["doesn't", 'does not', 'doesnt'], did: ["didn't", 'did not'], is: ["isn't", 'is not'], will: ["won't", 'will not'], must: ["mustn't", 'must not'] }, wrong = []; let tried = 0
  for (const s of all.flatMap(e => [...e.hear, ...(e.miss ?? [])])) for (const w of Object.values(ways)) {
    const said = new RegExp(`\\b(${w.join('|')})\\b(?! only)`, 'gi'); if (!said.test(s)) continue
    tried++; const got = w.map(x => find(s.replace(said, x)).hits.map(h => h.name).join(' ')); if (new Set(got).size > 1) wrong.push(`${s}: ${got.join(' / ')}`)
  }
  assert.ok(tried > 20); assert.deepEqual(wrong, [])
  // Who can not only jump can jump.
  assert.deepEqual(find('you can not only jump but jump a second time in the air').hits.map(h => h.name), find('you can jump a second time in the air').hits.map(h => h.name))
})
test('no plan is longer than its limit, however many rules and wishes meet, and each rule stays named', () => {
  const long = 'A third person game in a village by the sea with a shop, a quest, weather, day and night, people who talk, fishing, a map, a boat to drive, zombies, a leaderboard and coins to collect'
  for (let i = 0; i < all.length; i++) for (const n of [1, 4, 6]) {
    const said = Array.from({ length: n }, (_, k) => all[(i + k * 7) % all.length].hear[0]).join('. ')
    for (const idea of [`${long}. ${said}`, `A third person game in a forest. ${said}`]) { const { text, rules } = answer(idea); assert.ok(text.length <= LIMIT, `${text.length} letters: ${said}`); if (rules.length) assert.ok(text.includes('bones guide mechanic ' + rules.join(' ')), said) }
  }
  // The part of a plan keeps to the room it is given, down to the names alone.
  for (const room of [1300, 600, 300, 200]) { const t = section(all.slice(0, 4), room); assert.ok(t.length <= room, `${t.length} letters, not ${room}`) }
})
test('rules without a kind of game are answered together with what else was asked', async () => {
  const ask = async idea => (await guide.run({}, { idea })).text
  const shop = await ask('You can turn back time, but each time it costs ten coins.'); assert.match(shop, /^What you asked for, as rules\n/); assert.match(shop, /What else you asked for\n- money, a shop, upgrades: `facts\.add/); assert.ok(shop.length <= LIMIT)
  // The scene of a rule is only named, a word that the rule has said already asks for nothing, and one loose word is no wish.
  for (const s of ['whoever is caught becomes a hunter too', 'the ice arrow slows them for a few seconds']) assert.doesNotMatch(beside(s, find(s).hits), /What else you asked for/)
  assert.equal(beside('I steal the crown', []), '')
})
