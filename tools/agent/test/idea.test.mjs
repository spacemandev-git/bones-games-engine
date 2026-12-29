// A game idea in anybody's words: what the plan names, and that all it names exists. Four lists of ideas: `practice` is there to work with, now `fifty` too;
// `aside` and `fresh` were written before the rules they were counted with, and looked at once, at the end.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { answer, LIMIT, read, stem, understand } from '../idea.mjs'
import { STARTERS, FACE, NEEDS, BEASTS, READY, TOLD, DEEDS, KNOWN } from '../needs.mjs'
import { plan, techniques } from '../gameplay.mjs'
import { guide, recipe, topics } from '../guide.mjs'
import { items } from '../docs.mjs'
import { asks, facts } from '../facts.mjs'
import { ROOT } from '../core.mjs'
import { empty as blank } from '../empty.mjs'
import { BARE } from '../build.mjs'
import { OPS } from '../ops.mjs'

const text = f => readFileSync(join(ROOT, f), 'utf8'), ask = async a => (await guide.run({}, a)).text
/// The rows of a list: idea | starters that would do | needs that the plan must name | needs that would be a misunderstanding.
const rows = f => text('tools/agent/test/ideas/' + f + '.txt').split('\n').filter(l => l && !l.startsWith('#')).map(l => { const [idea, kinds, needs = '', not = ''] = l.split(/\s*\|\s*/); return { not: not.trim().split(' ').filter(n => NEEDS[n]), idea, kinds: kinds.trim().split(' '), needs: needs.trim().split(' ').filter(Boolean).map(n => n === 'rain' ? 'weather' : n) } })
for (const [list, least] of [['practice', 67], ['aside', 30]]) test(`${list}: every idea gets a starter that would do, its needs by name, player, camera, screens and sound`, async () => {
  const all = rows(list); assert.equal(all.length, least)
  for (const r of all) {
    const p = plan(r.idea), a = answer(r.idea, { ops: OPS, feel: p.hits, skip: p.omit, kind: p.kind }), said = await ask({ topic: r.idea })
    assert.equal(said, a.text, r.idea); assert.ok(r.kinds.includes(a.kind), `${r.idea}: ${a.kind}, not ${r.kinds}`)
    for (const n of r.needs) { assert.ok(NEEDS[n], `no need is called ${n}`); assert.ok(a.needs.includes(n), `${r.idea}: ${n} is lost`) }
    if (list === 'practice') for (const n of r.not) assert.ok(!a.needs.includes(n), `${r.idea}: ${n} is a misunderstanding`)
    for (const line of ['Suggested starter  --kind ' + a.kind, 'Player: ', 'Camera: ', 'Screens: ', 'Sound: ', 'Order of work', 'k is the `kit.Kit`']) assert.ok(('\n' + said).includes('\n' + line), `${r.idea}: ${line}`)
    assert.ok(said.length <= LIMIT, `${r.idea}: ${said.length}`); assert.doesNotMatch(said, /undefined|null|NAME|SCENE|\[object/)
  }
})
// Written before the rules they were counted with, so not all are right: what was reached once stays.
for (const [list, ...least] of [['fifty', 50, 49, 50, 49], ['fresh', 48, 42, 47, 38]]) test(`${list}: as many ideas are understood as on the day they were counted`, () => {
  const got = [0, 0, 0, 0], all = rows(list); assert.equal(all.length, 50)
  for (const r of all) {
    const p = plan(r.idea), a = answer(r.idea, { ops: OPS, feel: p.hits, skip: p.omit, kind: p.kind }); assert.ok(a.text.length <= LIMIT, `${r.idea}: ${a.text.length}`); assert.ok(a.left.length <= 3, r.idea)
    // Enemies and what comes after you are one text.
    const own = [r.kinds.includes(a.kind), r.needs.every(n => a.needs.includes(n) || n === 'chase' && a.needs.includes('enemies')), !r.not.some(n => a.needs.includes(n))]
    for (const [i, ok] of [...own, own.every(Boolean)].entries()) got[i] += ok
  }
  for (const [i, n] of got.entries()) assert.ok(n >= least[i], `${got}, not ${least}`)
})
test('deeds before things, neighbours before single words, and no noise among what was not understood', () => {
  const kind = i => answer(i).kind, needs = i => understand(i).needs.map(n => n.id)
  assert.equal(kind('ski through the woods and collect fish'), 'third'); assert.equal(kind('a boat that collects fish'), 'boat'); assert.equal(kind('a fox looks for a boat'), 'third')
  assert.ok(needs('play the piano keys').includes('instrument') && !needs('play the piano keys').includes('puzzle')); assert.ok(!needs('a fish tank to look at').includes('vehicle')); assert.ok(needs('a tank drives through mud').includes('vehicle'))
  assert.ok(!needs('tall trees and nothing else').includes('talk')); assert.ok(needs('you must not wake the guard').includes('stealth')); assert.ok(!understand('no guards please, a calm garden').needs.some(n => n.id === 'stealth'))
  assert.deepEqual(understand('run home and bring the bigger zorgle quietly below the wibbet').left.sort(), ['wibbet', 'zorgle'])
  for (const [k, ids, names] of KNOWN) { assert.ok(STARTERS[k], k); for (const n of ids.split(' ')) assert.ok(NEEDS[n], `${names}: ${n}`) }
})
test('what an idea rules out is left out, and what nobody knows is said by name', () => {
  assert.deepEqual(read('a race, but no guns and without blood').no.flat().map(x => x.w), ['guns', 'blood'])
  const calm = understand('a walk in the woods without enemies'); assert.ok(!calm.needs.some(n => n.id === 'enemies')); assert.ok(calm.out.includes('enemies'))
  assert.match(answer('a quiet walk in the woods, no music').text, /Sound: none, as you wish/)
  assert.match(answer('a ninja collects frobnicators in a village').text, /Not understood: frobnicators/)
  assert.match(answer('you are a penguin, slide down a mountain').text, /Nothing ready for\n- a penguin as the player/)
  assert.match(answer('you are a dragon over a village').text, /cast\.creature\("dragon"/)
  assert.doesNotMatch(answer('you are a dragon in a pixel art maze').text, /cast\.|kit\.Hero|bones character/); assert.equal(answer('guess the flag').kind, 'click')
  for (const [a, b] of [['puppies', 'puppy'], ['racing', 'race'], ['zombies', 'zombie'], ['hopping', 'hop']]) assert.equal(stem(a), stem(b))
})
test('a plan with --empty names places that the empty game has', () => {
  const ops = { new: { args: { empty: {} } } }
  for (const kind of Object.keys(STARTERS)) {
    const files = Object.fromEntries(blank('my_game', kind)), code = Object.entries(files).filter(([f]) => f.endsWith('.blood')).map(([, t]) => t).join('\n'), said = answer('gather things in the evening', { ops, kind }).text
    const [player, camera, place] = [/^Player: .*/m, /^Camera: .*/m, /^2\. The place: .*/m].map(r => r.exec(said)[0])
    for (const [, type, name] of (player + camera).matchAll(/`(Game|Round|Land)\.(\w+)`/g)) assert.match(code, new RegExp(`fn ${type}\\.${name}\\b|fn ${name}\\(mut \\w: ${type}\\b|fn tick\\(mut r: ${type}\\b|^    ${name}: `, 'm'), `${kind}: ${type}.${name}`)
    for (const [f] of place.matchAll(/assets\/\w+\.scene|\w+\.blood/g)) assert.ok(files[f], `${kind}: ${f}`)
    for (const [, name] of place.matchAll(/`([A-Z]+)`/g)) assert.match(code, new RegExp(`const ${name}\\b`), `${kind}: ${name}`)
  }
})
test('a plan names --empty only where it exists', () => {
  const now = answer('a knight in a castle', { ops: { new: { args: { empty: {} } } } }).text, before = answer('a knight in a castle').text
  assert.match(now, /1\. bones new my_game --kind third --empty, /); assert.doesNotMatch(before, /--empty/)
})
test('games of moves lead to the kind for them, and what only looks like one does not', () => {
  for (const i of ['a card game with goblins', 'push crates onto marks in a warehouse', 'chess against the computer', 'match three candies', 'sokoban with penguins on ice', 'a puzzle where you slide boxes', 'tic tac toe', 'minesweeper']) assert.equal(answer(i).kind, 'board', i)
  for (const i of ['a pirate finds treasure crates on an island', 'a quiz about flags', 'whack a mole', 'tetris with fruit', 'a boarding school at night']) assert.notEqual(answer(i).kind, 'board', i)
})
test('topics, packages, techniques and recipes answer as they are called; other words are an idea or a refusal', async () => {
  // A long one comes in pages, and all of them together hold every line of it.
  const whole = async (topic, page = 1) => { const said = await ask({ topic, short: true, page }); return /^Next \(/m.test(said) ? said + '\n' + await whole(topic, page + 1) : said }
  for (const [k, t] of Object.entries(topics())) { const said = (await whole(k)).split('\n'); for (const l of t.text.split('\n')) assert.ok(said.includes(l), `${k}: ${l}`) }
  assert.match(await ask({ topic: 'nav' }), /^# /); assert.match(await ask({ topic: 'coyote time' }), /^Coyote time — /)
  assert.match(await ask({ topic: 'day and night' }), /^Day and night\n/); assert.match(await ask({ topic: 'door' }), /^doors, keys/)
  assert.match(await ask({ topic: 'how do I make a door' }), /^doors, keys/); assert.match(await ask({ topic: 'snake' }), /^Suggested starter {2}--kind/)
  for (const q of ['taxes', 'zwei kinder spielen verstecken']) await assert.rejects(ask({ topic: q }), /all topics: bones guide/)
})
test('the language answers with the screen the first page asks for, and its other parts by name', async () => {
  const page = await ask({ topic: 'blood' }), file = readFileSync(join(ROOT, 'skills/bones/references/blood.md'), 'utf8')
  assert.match(page, /^# Blood, as games use it\n\n## What differs from Rust, Swift and TypeScript\n/); assert.match(page, /`use_after_move`/); assert.doesNotMatch(page, /## The shapes you need/); assert.ok(page.length < file.length * 0.55, `${page.length} letters`)
  assert.match(page, /More, each alone with bones guide blood "PART": the shapes you need \(\d+\) · services \(\d+\) · threads \(\d+\) · reading compiler messages \(\d+\)$/)
  assert.match(await ask({ topic: 'blood shapes' }), /^# Blood\n## The shapes you need\n/); assert.match(await ask({ topic: 'blood reading compiler messages' }), /^# Blood\n## Reading compiler messages\n/)
  for (const f of ['AGENTS.md', 'skills/bones/SKILL.md']) assert.match(readFileSync(join(ROOT, f), 'utf8'), /\*\*Before your first line of Blood\*\* run `tools\/bones guide blood`/)
})
test('words about feel alone give the techniques as before, and an idea for a game keeps their lines', async () => {
  const how = n => { const t = techniques().find(t => t.name === n); return `${t.name} — ${t.how}` }
  assert.equal(await ask({ idea: 'coyote time, no shake' }), 'Leave out  Screen shake\n' + how('Coyote time'))
  const all = await ask({ idea: 'a forgiving platformer with heavy hits but no camera shake' })
  assert.match(all, /^Suggested starter {2}--kind side\n/); assert.match(all, /\nLeave out {2}Screen shake\n/); assert.ok(all.includes('\n' + how('Hit stop') + '\n'))
  // What does not fit is named with its call, so that the plan still answers what was asked for: here the jump just before landing.
  const tight = await ask({ idea: 'heavy hits, no shake, jump just before landing' }); assert.match(tight, /logic\.HitStop\.hold/); assert.match(tight, /Input buffering \(`sprite\.Feel\.buffer`\)/); assert.ok(tight.length <= LIMIT, `${tight.length} letters`)
  assert.equal(await ask({ idea: 'a forgiving platformer with heavy hits', short: true }), 'Suggested starter  --kind side\nHit stop\nCoyote time\nInput buffering\nAcceleration and friction\nScreen shake')
})

// What stands before the dot in the texts, and the type it has.
const OF = { k: 'kit.Kit', l: 'kit.Level', h: 'kit.Hero', u: 'ui.Ui', 'l.world': 'phys.World', 'k.batch': 'gfx.Batch', 'k.mix': 'mixer.Mixer', 'k.actions': 'logic.Actions', 'k.view': 'seq.View', 'h.body': 'phys.Character', 'k.ui.canvas': 'ui.Canvas',
  hp: 'logic.Health', c: 'kit.Chaser', waves: 'logic.Waves', strike: 'logic.Strike', score: 'logic.Score', t: 'logic.Timer', facts: 'logic.Facts', rng: 'logic.Rng', bag: 'logic.Inventory', alert: 'logic.Alert', crowd: 'nav.Crowd', ride: 'kit.Ride', film: 'kit.Film', b: 'cast.Being', 'b.walk': 'anim.Treads',
  vox: 'kit.Voxels', 'vox.map': 'voxel.Map', world: 'phys.World', w: 'sprite.World', map: 'sprite.Tiles', boat: 'vehicle.Boat', plane: 'vehicle.Plane', land: 'kit.Country', d: 'dungeon.Dungeon', room: 'net.Room' }
const parts = (s, by = ',') => { const out = ['']; let d = 0, q = false; for (const c of s) { if (c === '"') q = !q; if (!q && '([{'.includes(c)) d++; if (!q && ')]}'.includes(c)) d--; if (c === by && !d && !q) out.push(''); else out[out.length - 1] += c } return out.map(x => x.trim()).filter(Boolean) }
const inside = (s, at) => { let d = 0, q = false; for (let i = at; i < s.length; i++) { if (s[i] === '"') q = !q; if (q) continue; if ('([{'.includes(s[i])) d++; if (')]}'.includes(s[i]) && !--d) return s.slice(at + 1, i) } return null }
// By name of the package: engine/figure is a part of `cast`, so the files say themselves where they belong.
const apis = new Map(); for (const d of readdirSync(join(ROOT, 'engine'))) for (const f of existsSync(join(ROOT, 'engine', d, 'package.blood')) ? readdirSync(join(ROOT, 'engine', d)) : []) if (f.endsWith('.blood') && !/^package|_tests/.test(f)) for (const x of items(text(`engine/${d}/${f}`), f)) { const at = apis.get(x.name); if (!at || x.kind === 'struct') apis.set(x.name, x) }
const packages = new Set([...apis.keys()].map(n => n.split('.')[0])), api = p => packages.has(p), find = n => apis.get(n)
test('every call, type and field that a plan can name exists and takes as many arguments', () => {
  const said = [...Object.keys(STARTERS).flatMap(kind => ['you are a dragon', 'you are a knight', 'a helicopter', 'chess', 'taxes'].map(i => answer(i, { kind }).text)), ...Object.values(STARTERS).flatMap(s => [s.player, s.camera]), ...Object.values(NEEDS).flatMap(n => [n.use, n.flat, n.cells, n.open, n.lacks, ...Object.values(n.says ?? {})])].filter(Boolean), wrong = new Set()
  for (const s of said) for (const [, code] of s.matchAll(/`([^`\n]+)`/g)) {
    if (/^bones /.test(code)) continue
    for (const m of code.matchAll(/(?<![\w."/-])([a-z]\w*(?:\.\w+)+)\s*(\(|\{)?/g)) {
      if ((code.slice(0, m.index).split('"').length - 1) % 2) continue
      const path = m[1].split('.'), args = m[2] ? inside(code, m.index + m[0].length - 1) : null
      if (path[0] === 'math' || path[0] === 'glide' || /\.(png|ogg|wav|qoa|scene|blood|film|md|mjs)$/.test(m[1])) continue
      const isPkg = api(path[0]) && !(OF[path[0]]), whole = isPkg && find(m[1])
      let fn = whole, own = 0
      if (!isPkg) {
        const type = OF[path.slice(0, -1).join('.')]; if (!type) { if (OF[path[0]] && !m[2]) { if (!(find(OF[path[0]])?.body + find(OF[path[0]])?.sig).includes(` ${path[1]}:`) && !find(`${OF[path[0]]}.${path[1]}`)) wrong.add(`${m[1]}: no such field in ${OF[path[0]]}`) } else LOOSE.add(m[1] + (m[2] ?? '')); continue }
        fn = find(`${type}.${path.at(-1)}`); own = 1
        if (!fn && !m[2] && `${find(type)?.body} ${find(type)?.sig}`.match(new RegExp(`\\b${path.at(-1)}\\b`))) continue
      }
      if (!fn) { if (isPkg && path.length === 3 && find(path.slice(0, 2).join('.'))?.body.concat(find(path.slice(0, 2).join('.')).sig).includes(path[2])) continue; wrong.add(m[1]); continue }
      if (m[2] === '{' && args) for (const f of parts(args)) { const name = /^\w+/.exec(f)?.[0]; if (name && !/^\.\./.test(f) && !new RegExp(`\\b${name}:`).test(fn.body + fn.sig)) wrong.add(`${m[1]} has no field ${name}`) }
      if (m[2] === '(' && fn.kind === 'fn' && args !== '..') {
        const wants = parts((inside(fn.sig, fn.sig.indexOf('(')) ?? '').replace(/\|[^|]*\|/g, '')), least = wants.filter(p => !/ = /.test(p)).length - own, n = parts(args).length + /^\s*\{/.test(code.slice(m.index + m[0].length + args.length + 1))
        if (n < least || n > wants.length - own) wrong.add(`${m[1]}(${args}) wants ${fn.sig}`)
      }
    }
  }
  assert.deepEqual([...wrong, ...LOOSE], [])
})
const LOOSE = new Set()
test('every recipe, topic, starter function, creature and model that a plan points to exists', () => {
  const known = topics(), names = new Set(techniques().map(t => t.name.toLowerCase()))
  const more = Object.entries(NEEDS).flatMap(([id, n]) => (typeof n.more === 'object' ? Object.values(n.more) : [n.more]).filter(Boolean).map(m => [id, m]))
  for (const [id, m] of more) assert.ok(/^bones (\w+)/.test(m) ? OPS[/^bones (\w+)/.exec(m)[1]] : known[m] || recipe(m) || names.has(m.toLowerCase()), `${id}: ${m}`)
  for (const [id, n] of Object.entries(NEEDS)) for (const g of n.first ?? []) assert.ok(NEEDS[g], `${id}: ${g}`)
  for (const kind of Object.keys(STARTERS)) assert.ok(kind in BARE || existsSync(join(ROOT, 'games/start_' + kind)), kind)
  for (const [kind, s] of Object.entries(STARTERS)) { const at = /The place: (assets\/)?(\w+)\.(scene|blood)/.exec(answer('taxes', { kind }).text), f = at?.[2] === 'my_game' ? 'start_' + kind : at?.[2]; if (at) assert.ok(existsSync(join(ROOT, 'games/start_' + kind, at[1] ?? '', `${f}.${at[3]}`)), `${kind}: ${at[0]}`) }
  for (const kind of Object.keys(FACE)) assert.ok(STARTERS[kind], kind)
  const source = {}, of = kind => source[kind] ??= kind in BARE ? blank('my_game', kind).map(([f, t]) => ({ f, t })) : readdirSync(join(ROOT, 'games/start_' + kind), { recursive: true }).filter(f => /\.(blood|scene|film)$/.test(f)).map(f => ({ f, t: text(`games/start_${kind}/${f}`) }))
  const there = [...Object.entries(NEEDS).flatMap(([id, n]) => Object.entries(n.in ?? {}).map(([k, f]) => [k, f, id])), ...Object.entries(STARTERS).flatMap(([k, s]) => [...(s.player + s.camera).matchAll(/`([A-Z]\w+\.\w+)`/g)].filter(m => !m[1].startsWith('KitDesc.')).map(m => [k, m[1], 'starter']))]
  for (const [kind, f, id] of there) assert.ok(/\.(scene|blood|film)$/.test(f) ? of(kind).some(x => x.f.endsWith(f)) : of(kind).some(x => new RegExp(`fn ${f.replace('.', '\\.')}\\(`).test(x.t)), `${id}: ${f} in start_${kind}`)
  const cast = readdirSync(join(ROOT, 'engine/figure')).filter(f => f.endsWith('.blood')).map(f => text('engine/figure/' + f)).join('\n'); for (const b of Object.keys(BEASTS)) assert.ok(cast.includes(`"${b}"`), b)
  for (const b of Object.keys(READY)) assert.ok(cast.includes(`("${b}", """`), b)
  const told = text('engine/figure/told.blood'); for (const w of TOLD.split(', ')) assert.match(told, new RegExp(`^p (.* )?${w}\\b`, 'm'), w)
  for (const d of DEEDS.split(' ')) assert.ok(NEEDS[d], d)
})
test('a plan asks nobody: no network and no program beside it', () => { for (const f of ['idea', 'needs']) assert.doesNotMatch(text(`tools/agent/${f}.mjs`), /fetch\(|node:(http|https|net|child_process)|https?:/) })
test('a question about what the engine can do gets the sentences that state it, at the size of the question', async () => {
  for (const q of ['can it run on phones?', 'how many bodies can physics hold?', 'Does it run in Safari?', 'is there a visual editor?', 'which browsers are tried?']) assert.ok(asks(q), q)
  for (const q of ['how do I make the player jump higher?', 'can I make the camera shake?', 'two pirates look for gold on an island', 'lighting']) assert.ok(!asks(q), q)
  assert.match(facts('can it run on phones?')[0].text, /iPhone and Android/); assert.equal(facts('can it run on phones?')[0].file, 'skills/bones/references/limits.md')
  for (const [q, says] of [['how many bodies can physics hold?', /5,000 awake bodies/], ['does it run on consoles?', /No consoles/], ['is there a visual editor?', /No visual editor/], ['how large can a world be?', /100 km/], ['does a replay still work after an update?', /do not go on from one version/], ['can it use a real gamepad?', /never with a real one/], ['is hardware ray tracing there in browsers?', /No browser has it/], ['can it play a video?', /play in browsers, in Linux games \(which bring a small player\) and on Windows/]]) {
    const t = await ask({ topic: q }); assert.match(t, says, q); assert.match(t, /^What the pages state about this, word for word/); assert.ok(t.length < 1800, `${q}: ${t.length} letters`); assert.match(t, /skills\/bones\/references\/limits\.md/)
  }
  // What no page states is not guessed, and a word is not another for sharing its first letters.
  for (const q of ['can it cook dinner?', 'can it do VR?']) assert.match(await ask({ topic: q }), /^No page states this, so do not promise it/, q)
  // Asked as "can it", the calls for what is wished stand beside the statement, or beside its absence: a felt blow, a film, an app for a phone.
  for (const [q, call] of [['can it show sparks where a sword hits?', 'k.hit("heavy", kit.Hit {'], ['can it play a video?', 'k.roll("intro.mp4")'], ['can it run on phones?', 'bones phone check my_game']]) { const t = await ask({ topic: q }); assert.ok(t.includes(call), `${q}: ${call}`); assert.doesNotMatch(t, /For the plan of a whole game/) }
  // A way is still a way: how something is done is answered by its calls, a topic by its page.
  assert.match(await ask({ topic: 'how do I make the player jump higher?' }), /^jumping: /); assert.match(await ask({ topic: 'lighting' }), /^lighting\n/)
})

test('cannot and can\'t leave a thing out, but not one that comes later in the game', () => {
  const needs = s => understand(s).needs.map(n => n.id)
  for (const no of ['cannot', 'can not', 'can\'t']) assert.ok(!needs(`you ${no} jump and coins buy a boat`).includes('jump'), no)
  assert.ok(needs('you cannot shoot until you find the key').includes('shoot')); assert.deepEqual(understand('you cannot shoot until you find the key').left, [])
})
