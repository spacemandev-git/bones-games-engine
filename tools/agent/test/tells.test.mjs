// node --test tools/agent/test/tells.test.mjs: what a game's calls tell and what its TELLS says are compared, and what a player typed is not told. No game is built; that TELLS itself is read is in recipes.test.mjs.
import { test, after } from 'node:test'; import assert from 'node:assert/strict'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'; import { join } from 'node:path'
import { ROOT } from '../core.mjs'; import { scratch, sweep } from './scratch.mjs'; import { sends, tellsOf, untold } from '../tells.mjs'

const Q = '"""', G = scratch('tells'), dir = join(ROOT, 'games', G); after(() => { rmSync(dir, { recursive: true, force: true }); sweep() })
const write = files => { rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true }); for (const [f, t] of Object.entries(files)) writeFileSync(join(dir, f), t) }, short = l => l.map(t => t.replace(`games/${G}/`, ''))
const TELLS = `const TELLS: str = ${Q}\n    to https://tell.example.org\n    // for later\n    died level by   where you lost, and to what\n    coins           how many coins you found\n    load level      how long a level takes to load\n    ${Q}\nfn desc() -> kit.KitDesc { kit.KitDesc { title: "T", tells: TELLS } }\n`
const calls = body => ({ 'a.blood': TELLS, 'b.blood': `fn f(mut g: Game) {\n${body}\n}\n`, 'c_tests.blood': 'fn t() { g.k.tell.event("only_a_test") }' }), GOOD = '    g.k.tell.event("died", "level=$level by=${foe.kind}")\n    g.k.tell.count("coins")\n    let s = g.k.tell.begin("load", "level=3")\n    g.k.tell.end(s)'

test('calls that TELLS names are fine, and a game without telemetry has nothing to say', () => {
  write(calls(GOOD)); assert.deepEqual(untold(G), { wrong: [], notes: [] }); const [t] = tellsOf(G); assert.equal(t.to, 'https://tell.example.org'); assert.deepEqual([...t.names], [['died', ['level', 'by']], ['coins', []], ['load', ['level']]]); assert.equal(short([t.at(1)])[0], 'a.blood:2'); assert.ok(sends(G))
  write({ 'a.blood': 'fn f(mut s: Story) { s.tell.event("hello", "to=all")\n g.log.error("x") }' }); assert.deepEqual(untold(G), { wrong: [], notes: [] }); assert.ok(!sends(G))
})
test('a name or a fact that TELLS does not have is told with its line and what to write', () => {
  write(calls(`${GOOD}\n    g.k.tell.event("dyed", "level=3")\n    g.k.tell.error("died", "level=3 whom=$foe")\n    g.k.tell.gauge("bones.memory", 80.0)\n    if won { g.k.tell.measure("boss_fight", t) }`)); const { wrong } = untold(G)
  assert.deepEqual(short(wrong), ['b.blood:6 telemetry: TELLS does not name `dyed`, so it is never sent. Write there: dyed  what it tells the player', 'b.blood:7 telemetry: TELLS gives `died` no fact `whom`, so it is left out. Write there: died level by whom  what it tells the player', 'b.blood:9 telemetry: TELLS does not name `boss_fight`, so it is never sent. Write there: boss_fight  what it tells the player'])
  write({ 'b.blood': 'fn f(mut g: Game) { g.k.tell.count("coins") }' }); assert.match(untold(G).wrong[0], /`coins` is told, but the game has no TELLS/)
})
test('what a player typed is no value, also trimmed and under another name; how long it is may be told', () => {
  const field = '    if g.k.ui.field("Your name", mut g.menu.name, "Name") { }\n    let _ = u.secret("Word", mut word, "")\n    let who = g.menu.name.trim()\n    let n = g.menu.name.len()\n', say = v => { write(calls(`${field}${GOOD}\n    g.k.tell.event("died", "by=${v}")`)); return short(untold(G).wrong) }
  for (const v of ['${g.menu.name}', '${g.menu.name.trim()}', '$who', '${who}', '$word']) { const w = say(v); assert.equal(w.length, 1, v); assert.match(w[0], /^b\.blood:10 telemetry: `[\w.]+` is what a player typed/) }
  for (const v of ['$n', '${who.len()}', '${foe.name}', '${g.menu.names}', '$words', '${g.menu.name.is_empty()}']) assert.deepEqual(say(v), [], v)
})
test('telemetry without kit is read by the name it was given', () => {
  write({ 'a.blood': `const NEWS: str = ${Q}\n    to https://tell.example.org\n    coins  how many\n    ${Q}\nfn f() {\n    let t = telemetry.Telemetry.open(NEWS, "g")\n    t.count("coins")\n    t.count("gems")\n    other.count("rubies")\n}` }); assert.deepEqual(short(untold(G).wrong).map(l => /`(\w+)`/.exec(l)[1]), ['gems'])
})
test('a promise that nothing keeps, and a TELLS that nobody gets, are worth a note', () => {
  write(calls('    g.k.tell.count("coins")\n    g.k.tell.begin("load")')); assert.deepEqual(short(untold(G).notes), ['a.blood:4 TELLS names `died`, but nothing tells it: players would read that it is sent'])
  write(calls('    g.k.tell.count("coins")\n    g.k.tell.event(name, "level=1")')); assert.deepEqual(untold(G).notes, [], 'a name that is known only when the game runs'); write({ 'a.blood': TELLS.split('\n').slice(0, -2).join('\n') }); assert.match(untold(G).notes.at(-1), /handed to nobody/)
})
test('a game for children, or without an address, sends nothing', () => { for (const t of ['for children', '// to https://a.example.org']) { write({ 'a.blood': `const TELLS: str = ${Q}\n    ${t}\n    ${t[0] === 'f' ? 'to https://a.example.org' : 'coins  how many'}\n    ${Q}` }); assert.ok(!sends(G), t) } })
