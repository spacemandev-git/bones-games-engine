// node --test --test-force-exit tools/agent/test/make.test.mjs: the creation tools over the protocol. Needs no display.
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync, rmSync, symlinkSync, statSync, utimesSync } from 'node:fs'
import { join } from 'node:path'
import { createInterface } from 'node:readline'
import { ROOT, Session } from '../core.mjs'
import { scratch } from './scratch.mjs'
import { build } from '../build.mjs'
import { OPS } from '../ops.mjs'
import { SHELL } from '../cli.mjs'
import { named, flickering, faulty } from '../preflight.mjs'
import { usedBy } from '../library.mjs'
import { page } from '../make.mjs'
import { topics } from '../guide.mjs'
import { decode, encode } from '../png.mjs'

const dir = join(ROOT, 'build/make-test'), wait = new Map(); let p, id = 0
const ask = (method, params) => new Promise(ok => { wait.set(++id, ok); p.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n') })
const tool = async (name, args) => { const r = (await ask('tools/call', { name, arguments: args })).result; return { bad: r.isError, text: r.content[0].text, pictures: r.content.filter(c => c.type === 'image').length } }
before(async () => {
  mkdirSync(dir, { recursive: true }); p = spawn(join(ROOT, 'tools/bones'), ['mcp'], { stdio: ['pipe', 'pipe', 'inherit'] }); createInterface(p.stdout).on('line', l => { const m = JSON.parse(l); wait.get(m.id)?.(m) })
  await ask('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'test', version: '1' } })
})
after(() => { p.stdin.end(); rmSync(dir, { recursive: true, force: true }) })

test('every creation loop is a tool with an action', async () => {
  const { tools } = (await ask('tools/list')).result
  for (const n of ['model', 'mat', 'sound', 'vfx', 'terrain', 'town', 'pieces', 'level', 'scene', 'seq', 'sprite', 'sculpt']) { const t = tools.find(t => t.name === n); assert.ok(t, n); assert.ok(t.inputSchema.properties.do.enum.length, n); assert.deepEqual(t.inputSchema.required, ['do']) }
  for (const n of ['guide', 'preflight']) assert.ok(tools.some(t => t.name === n), n)
})
test('one page teaches models, another drawings; the tools name it first and give it in one call, and the library uses few words that it lacks', async () => {
  const { tools } = (await ask('tools/list')).result, topics = await tool('model', { do: 'guide', what: 'shapes,changes' }); assert.match(topics.text, /torus r tube[\s\S]*taper=0\.5/)
  for (const [n, few] of [['model', 4600], ['sprite', 2900]]) { const r = await tool(n, { do: 'guide' }); assert.equal(r.text, page(n)); assert.ok(r.text.length < few, `${n}: ${r.text.length} letters are no longer one short page`); const d = tools.find(t => t.name === n).description; assert.match(d, /^Begin with do=guide: one page, all you need for a first recipe\. /); assert.ok(d.length < 800, `${n}: the list carries ${d.length} letters`) }
  // What more than a tenth of the recipes write stands on the page: shapes, settings, functions, materials, colours.
  const has = new Set(page('model').match(/[A-Za-z_]+/g)), d = join(ROOT, 'library/models'), all = readdirSync(d).filter(f => f.endsWith('.txt')), by = {}
  for (const f of all) {
    const lines = readFileSync(join(d, f), 'utf8').split('\n').filter(l => !/^\s*#/.test(l)).map(l => l.replace(/\s#\s.*$/, '').replace(/"[^"]*"/g, '')), own = new Set()
    for (const l of lines) for (const m of [...l.matchAll(/^\s*(?:(?:let|material|shape|group|stack|blob|blocks|bone|anim|repeat|ring|along|scatter|model)\s+)?([a-z_]\w*)/g), ...(/^\s*(param|shape)\b/.test(l) ? l.matchAll(/(\w+)=/g) : [])]) own.add(m[1])
    for (const w of new Set(lines.flatMap(l => l.match(/(?<![#\w.])[A-Za-z_]\w*/g) ?? []))) if (!own.has(w)) (by[w] ??= []).push(f)
  }
  assert.ok(all.length > 80); for (const [w, l] of Object.entries(by)) assert.ok(l.length <= all.length / 10 || has.has(w), `${l.length} recipes write ${w}, such as ${l[0]}, and the page lacks it`)
})
test('a sculpt text is shown and written, and a slip is told with its line and the nearest word', async () => {
  const f = 'build/make-test/cup.txt', t = 'sculpt cup\nmat clay #8a5a40 wear=(0.5,#c9a58a)\npart cup clay\n  limb (0,0,0) (0,0.1,0) r=0.03,0.04\n  limb (0,0.02,0) (0,0.12,0) r=0.025,0.034 cut\n  groove from=front deep=0.002 wide=0.003 (-0.05,0.08) (0.05,0.08)\n'; writeFileSync(join(ROOT, f), t)
  assert.equal((await tool('sculpt', { do: 'guide' })).text, page('sculpt')); assert.ok(page('sculpt').length < 4600); assert.match((await tool('sculpt', { do: 'guide', what: 'groove' })).text, /deep= a number/)
  const l = await tool('sculpt', { do: 'look', what: f, at: 'cup' }); assert.ok(!l.bad, l.text); assert.equal(l.pictures, 1); assert.match(l.text, /Not looked at: /)
  const e = await tool('sculpt', { do: 'export', what: f, map: 256, most: 1500, save: 'build/make-test/cup.glb' }); assert.ok(!e.bad, e.text); assert.equal(readFileSync(join(ROOT, 'build/make-test/cup.glb')).toString('latin1', 0, 4), 'glTF')
  const dumb = await tool('sculpt', { do: 'look', what: f, face: 'happy' }); assert.ok(dumb.bad); assert.match(dumb.text, /no face that moves/)
  for (const [more, why] of [[{ face: 'happy', view: '0:0' }, /do not go together/], [{ near: 2 }, /goes with --face/], [{ shapes: true }, /takes no --shapes/]]) { const r = await tool('sculpt', { do: 'look', what: f, ...more }); assert.ok(r.bad); assert.match(r.text, why) }
  writeFileSync(join(ROOT, f), t.replace('groove', 'grove')); const b = await tool('sculpt', { do: 'look', what: f }); assert.ok(b.bad); assert.match(b.text, /line 6: there is no word `grove`; did you mean `groove`\?/)
})
test('a piece of armour is a file of its own, which says where it is worn and what it hides', async () => {
  const f = 'build/make-test/guard.txt', out = 'build/make-test/cuirass.glb', keep = { do: 'export', what: f, map: 256, most: 3000 }
  writeFileSync(join(ROOT, f), 'sculpt guard\nbody age=30 sex=male build=strong height=1.8\npart suit iron mirror\n  flesh grow=0.004\nplate front over suit from=front gap=0.010 thick=0.007 steel mirror bone=chest\n  outline (0,1.48) (0.12,1.48) (0.15,1.20) (0,1.16)\nwear cuirass front slot=chest hides=chest,belly\n')
  const e = await tool('sculpt', { ...keep, piece: 'cuirass', save: out }); assert.ok(!e.bad, e.text); assert.match(e.text, /worn: slot=chest layer=armour hides=chest,belly/)
  const b = readFileSync(join(ROOT, out)), g = JSON.parse(b.toString('utf8', 20, 20 + b.readUInt32LE(12)))
  assert.match(g.asset.extras.gear, /^slot=chest layer=armour hides=chest,belly body=chest:0\.\d+,0\.\d+$/); /* and how wide and deep the body under it is */ assert.ok(!g.animations?.length); for (const s of g.skins) assert.deepEqual(s.joints.map(j => g.nodes[j].name), ['chest'])
  const no = await tool('sculpt', { ...keep, piece: 'curass', save: out }); assert.ok(no.bad); assert.match(no.text, /no piece `curass`; did you mean `cuirass`\?/)
  const look = await tool('sculpt', { do: 'look', what: f, piece: 'cuirass' }); assert.ok(look.bad); assert.match(look.text, /takes no --piece/)
})
test('a set of pieces is printed, and the check names a missing piece with the line to add', async () => {
  const f = 'build/make-test/mine.pieces', r = await tool('pieces', { do: 'print', what: 'station', save: f }); assert.ok(!r.bad, r.text)
  const t = readFileSync(join(ROOT, f), 'utf8'); assert.match(t, /^\/\/ A station[\s\S]*\npieces station cell=4/)
  assert.match((await tool('pieces', { do: 'check', what: f })).text, /; 0 faults, 0 hints[\s\S]*40 built, 0 not sound/)
  writeFileSync(join(ROOT, f), t.replace(/piece fork [\s\S]*?\n(?=piece)/, '')); const b = await tool('pieces', { do: 'check', what: f }); assert.ok(b.bad); assert.match(b.text, /fault, line \d+: a way that branches is missing\. Add: piece NAME for=way front=deck right=deck back=deck left=rail on=ground,plinth/)
  assert.match((await tool('pieces', { do: 'guide' })).text, /^# pieces[\s\S]*for=/)
})
test('a level text is begun, checked, shown and tried over many seeds, and a fault says what to mend', async () => {
  const f = 'build/make-test/mine.level', r = await tool('level', { do: 'new', what: 'roguelike', save: f }); assert.ok(!r.bad, r.text); assert.match(r.text, /next: change it, then bones level check build\/make-test\/mine\.level/)
  assert.ok((await tool('level', { do: 'new', what: 'crypt', save: f })).bad, 'it never writes over a text'); assert.match((await tool('level', { do: 'new', what: 'crpt' })).text, /did you mean 'crypt'\?/)
  assert.match((await tool('level', { do: 'check', what: f })).text, /^undercrypt: 64x40, seen from above[\s\S]*ok: the text can be read, and the levels of seeds 1 to 20 can all be played/)
  const s = await tool('level', { do: 'show', what: f, seed: '3' }); assert.equal(s.pictures, 1); assert.match(s.text, /\n +0 +10 +20[\s\S]*things: hero hero at 48,23; item bone_key at 44,36[\s\S]*to win: take bone_key at 44,36, open bone_key at 22,23, reach the goal at 19,26/)
  assert.match((await tool('level', { do: 'many', what: f, seeds: 40 })).text, /40 of 40 levels can be played[\s\S]*picks: [\s\S]*time to make one/)
  assert.match((await tool('level', { do: 'many', what: f, seeds: 9, pick: 'mood:flooded' })).text, /picks: [^\n]*mood flooded 100 %/); assert.match((await tool('level', { do: 'check', what: f, pick: 'mood:wet' })).text, /has no 'mood=wet'; it has shape:ring\|eight\|tree, mood:dry\|flooded\|collapsed/)
  const t = readFileSync(join(ROOT, f), 'utf8'); writeFileSync(join(ROOT, f), t.replace('room way size', 'romo way size')); const b = await tool('level', { do: 'check', what: f }); assert.ok(b.bad)
  assert.match(b.text, /mine\.level: line 31: a line does not begin with 'romo'; did you mean 'room'\?\n    romo way size=5x4\.\.11x8/)
  writeFileSync(join(ROOT, f), t + 'prove way>=900\n'); const n = await tool('level', { do: 'many', what: f, seeds: 9 }); assert.ok(n.bad); assert.match(n.text, /seed 1: no level that can be played after 20 tries; the last time: the way to the goal has \d+ steps instead of 900[\s\S]*9 of 9 failed/)
})
test('many seeds of a 3D maker stand in one sheet, with what is wrong, by words, by a recipe and by a scene', async () => {
  const r = await tool('world', { do: 'many', what: 'inn', seeds: '3', pair: 'build/make-test/pair.png' }); assert.ok(!r.bad, r.text); assert.equal(r.pictures, 2); assert.match(r.text, /^inn \(house\): 3 of 3 seeds made[\s\S]*HOW ALIKE[\s\S]*3 seeds in/)
  const f = 'build/make-test/pit.txt'; writeFileSync(join(ROOT, f), 'dungeon The Pit\nstyle mine\n'); assert.match((await tool('world', { do: 'many', what: f, seeds: '2,7' })).text, /2 of 2 seeds made/)
  const s = await tool('world', { do: 'many', what: 'start_first', seeds: '2' }); assert.match(s.text, /^ruin\.scene: 2 of 2 seeds made/)
  const one = await tool('world', { do: 'many', what: 'inn', seed: '2', at: '0,1,0' }); assert.equal(one.pictures, 1); assert.match(one.text, /inn \(house\), seed 2\n[\s\S]*recipe: /)
  assert.match((await tool('world', { do: 'many', what: 'inn', seeds: 'lots' })).text, /seeds?.*lots|"lots" is no seed/); assert.match((await tool('world', { do: 'many', what: 'inn', at: '1,2,3' })).text, /--at needs --seed/); assert.match((await tool('world', { do: 'many' })).text, /needs what/)
})
test('a level from the side is made for the hero that the text or the option names', async () => {
  const f = 'build/make-test/side.level'; await tool('level', { do: 'new', what: 'platformer', save: f }); assert.match((await tool('level', { do: 'check', what: f })).text, /hero: speed=105\.00 jump=52\.00[^\n]*steps of 3 cells/)
  writeFileSync(join(ROOT, f), '// hero: speed=150 jump=70\n' + readFileSync(join(ROOT, f), 'utf8')); assert.match((await tool('level', { do: 'check', what: f })).text, /hero: speed=150\.00 jump=70\.00[^\n]*steps of 4 cells/)
  const b = await tool('level', { do: 'check', what: f, hero: 'sped=100' }); assert.ok(b.bad); assert.match(b.text, /there is no 'sped'; did you mean 'speed'\?/)
  assert.match((await tool('level', { do: 'show', what: f })).text, /to win, [\d.]+ s: right/)
})
test('guides answer by topic, by package and by a common word', async () => {
  for (const [k, t] of Object.entries(topics())) { assert.ok(t.about && t.text.length > 60, k); for (const q of t.packages) assert.ok(existsSync(join(ROOT, 'engine', q)), `${k}: ${q}`) }
  assert.match((await tool('guide', {})).text, /scenes: /); assert.match((await tool('guide', { topic: 'particles' })).text, /bones vfx describe[\s\S]*vfx/); assert.match((await tool('guide', { topic: 'nav' })).text, /nav/)
  const r = await tool('guide', { topic: 'taxes' }); assert.ok(r.bad); assert.match(r.text, /all topics: bones guide/)
})
test('game descriptions reach the same guide through MCP', async () => {
  const r = await tool('guide', { idea: 'heavy hits, no shake, jump just before landing' })
  assert.ok(!r.bad, r.text)
  assert.match(r.text, /Leave out  Screen shake/)
  assert.match(r.text, /logic.HitStop.hold/)
  assert.match(r.text, /sprite.Feel.buffer/)
  assert.doesNotMatch(r.text, /Camera.kick/)
})
// Some are for a shell alone, such as `share`, which goes on until somebody stops it.
test('the commands in the guides exist', async () => {
  const { tools } = (await ask('tools/list')).result, text = Object.values(topics()).map(t => t.text).join('\n')
  for (const [, name, action] of text.matchAll(/\bbones ([a-z]+) ([a-z]+)?/g)) { if (SHELL.includes(name)) continue; const t = tools.find(t => t.name === name); assert.ok(t, name); const all = t.inputSchema.properties.do?.enum; if (all) assert.ok(all.includes(action), `${name} ${action}`) }
})
test('recording is a tool, and says what it needs', async () => {
  const t = (await ask('tools/list')).result.tools.find(t => t.name === 'record'); assert.ok(t.inputSchema.properties.layers); assert.match((await tool('record', {})).text, /one of game, check and again/)
  assert.ok((await tool('record', { game: 'no_such_game' })).bad); assert.ok((await tool('record', { check: '/etc' })).bad)
})
test('a file with another time and the same content builds no program again', async () => {
  const ctx = { session: new Session('test-stamp') }, f = join(ROOT, 'games/model_demo/package.blood'), was = statSync(f), more = join(ROOT, 'engine/realm', `stamp-${process.pid}.txt`); let said = 0; ctx.progress = () => said++
  try {
    const exe = await build(ctx, 'model_demo', false), made = statSync(exe).mtimeMs; said = 0
    utimesSync(f, new Date(), new Date()); assert.equal(await build(ctx, 'model_demo', false), exe); assert.equal(statSync(exe).mtimeMs, made); assert.equal(said, 0)
    // Nor does an edit in a package that the game is not made of.
    writeFileSync(more, 'x'); assert.equal(await build(ctx, 'model_demo', false), exe); assert.equal(said, 0)
    // What it was built from is not what is there: it is built.
    writeFileSync(ctx.session.path('stamps', 'model_demo-native'), 'older\nother'); await build(ctx, 'model_demo', false); assert.ok(said > 0)
  } finally { rmSync(more, { force: true }); utimesSync(f, was.atime, was.mtime); rmSync(ctx.session.dir, { recursive: true, force: true }) }
})
test('look tells what every part costs only when it is asked, and draws small, as a draft, or large', async () => {
  const f = 'games/start_third/assets/crate.txt', look = more => tool('model', { do: 'look', what: f, ...more }), plain = await look({}), asked = await look({ lods: '0.4' }), draft = await look({ draft: true }), large = await look({ large: true })
  assert.doesNotMatch(plain.text, /textures/); assert.match(asked.text, /part +triangles +at 0\.4 +textures/); const wide = r => decode(readFileSync(join(ROOT, /\S+\.png/.exec(r.text)[0]))).w
  assert.deepEqual([plain, draft, large].map(wide), [1120, 1120, 1680]); assert.match((await tool('model', { do: 'view', what: f, large: true })).text, /has no --large/); assert.match((await tool('model', { do: 'check', what: f, draft: true })).text, /makes no draft/)
})
test('look shows a clip and a moment of it, and check says what a clip runs into', async () => {
  const f = 'build/make-test/gate.txt', put = turn => writeFileSync(join(ROOT, f), `wall: box (0.1,1,0.6) at=(0,0.5,0.3) mat=oak\ngroup door at=(0,0.5,0)\n  leaf: box (0.6,1,0.03) at=(0.3,0,-0.015) mat=red\nanim open door ry=${turn} time=1\n`)
  put(100); const look = clip => tool('model', { do: 'look', what: f, clip, draft: true }), all = await look('open'), one = await look('open 0.5'), no = await look('shut')
  for (const r of [all, one]) { assert.ok(!r.bad, r.text); assert.equal(r.pictures, 1) } assert.match(no.text, /no clip `shut`.*it has open/)
  assert.match((await tool('model', { do: 'export', what: f, clip: 'open', save: 'build/make-test/gate.glb' })).text, /shows no moment/)
  put(-100); const r = await tool('model', { do: 'check', what: f }); assert.ok(r.bad); assert.match(r.text, /clip `open` runs into something: `leaf` \(line 3\)[^\n]*`wall`[^\n]*it runs clear; see it: --clip "open /)
})
test('look cuts a model open, and a promise is judged by look and check', async () => {
  const f = 'build/make-test/bin.txt'; writeFileSync(join(ROOT, f), 'can: cylinder 0.3 1 at=(0,0.5,0) mat=steel\ncut can: cylinder 0.27 1 at=(0,0.55,0)\nmust can.top == 1\nmust can on ground\n')
  const go = more => tool('model', { do: 'look', what: f, draft: true, ...more }), r = await go({ cut: 'x' }), no = await go({ cut: 'x=4' }), along = await tool('model', { do: 'view', what: f, cut: 'x', view: 'front', draft: true })
  assert.ok(!r.bad, r.text); assert.equal(r.pictures, 1); assert.match(r.text, /sound: .*; 2 promises kept/); assert.match(no.text, /x=4 misses the model, which reaches from -0\.3 to 0\.3/); assert.match(along.text, /looks along the cut/)
  assert.match((await tool('model', { do: 'export', what: f, cut: 'x', save: 'build/make-test/bin.glb' })).text, /cuts nothing open/)
  writeFileSync(join(ROOT, f), 'can: cylinder 0.3 1 at=(0,0.5,0) mat=steel\nmust can.top < 0.8\n'); const c = await tool('model', { do: 'check', what: f }); assert.ok(c.bad); assert.match(c.text, /! broken promise, line 2, `must can\.top < 0\.8`: can\.top is 1 m, wanted less than 0\.8 m, so it is 0\.2 m too much/)
})
test('a model is checked with the settings it is asked for with', async () => {
  const f = 'build/make-test/fit.txt'; writeFileSync(join(ROOT, f), 'model fit ground=yes\nparam height=0.75\nbase: box (1,0.5,1) at=(0,0.25,0) mat=oak\npeg: box (0.3,0.6,0.3) at=(0,height,0) mat=brass\n')
  const check = (more, act = 'check') => tool('model', { do: act, what: f, ...more }), good = await check({}), bad = await check({ with: 'height=2' }), no = await check({ with: 'hight=2' })
  assert.ok(!good.bad, good.text); assert.match(good.text, /1\.05 x 1 m[^]*sound/); assert.ok(bad.bad, bad.text); assert.match(bad.text, /fit\.txt height=2\n.*2\.3 x 1 m[^]*floating.*peg/); assert.ok(no.bad); assert.match(no.text, /no parameter `hight`.*height/)
  const row = await check({ with: 'height=2' }, 'sheet'); assert.match(row.text, /floating.*peg/); assert.equal(row.pictures, 1); assert.ok((await check({ with: 'hight=2' }, 'sheet')).bad); assert.ok((await check({ with: 'height=2' }, 'print')).bad)
})
test('several models: one line when all are sound, else those with faults, and every place with --long', async () => {
  const dir = 'build/make-test/', put = (n, t) => { writeFileSync(join(ROOT, dir, n + '.txt'), t); return dir + n + '.txt' }, base = 'base: box (1,0.5,1) at=(0,0.25,0) mat=oak\n'
  const good = put('good', base), also = put('also', base), pegs = put('pegs', base + 'mirror x\n  peg: box 0.1 at=(0.3,0.8,0)\n'), torn = put('torn', 'a: bax 1\n'), check = (l, more) => tool('model', { do: 'check', what: l.join(','), ...more })
  const all = await check([good, also]); assert.ok(!all.bad); assert.match(all.text, /^2 of 2 sound: closed, facing out, nothing floating, no flicker$/)
  const some = await check([good, pegs, torn]); assert.ok(some.bad); assert.match(some.text, /^1 of 3 sound/m); assert.doesNotMatch(some.text, /good\.txt/); assert.equal(some.text.match(/floating: /g).length, 1); assert.match(some.text, /`peg` \(line 3\) x2, 0\.25 m above `base` \(line 1\); add \(0,-0\.25\d*,0\) to its at=/); assert.match(some.text, /== \S*torn\.txt\n! cannot be built\nline 1: /)
  const long = await check([good, pegs], { long: true }); assert.match(long.text, /good\.txt\nsize/); assert.match(long.text, /peg_a at .*\n +peg_b at /)
  assert.equal(faulty(all.text), ''); assert.equal(faulty((await check([good])).text), ''); const f = faulty(some.text); assert.match(f, /pegs\.txt\n! floating/); assert.match(f, /! cannot be built\nline 1: /); assert.doesNotMatch(f, /size|sound/)
})
test('recipes share a body with use, and one value names the file', async () => {
  const dir = 'build/make-test/crests/', put = (n, t) => { mkdirSync(join(ROOT, dir, 'parts'), { recursive: true }); writeFileSync(join(ROOT, dir, n), t) }, model = (what, a) => tool('model', { what, ...a })
  put('parts/crest.txt', 'param value=1 field=navy name="CREST"\nshape crest\n  plate: box (1, 1.2, 0.06+value*0.02) color=field\n  repeat i value\n    band: box (0.8, 0.03, 0.035) on=plate.front(0, 0.85-i*0.2) sink=0.01 mat=gold\n  title: text name+" "+value 0.1 0.03 on=plate.front(0,-0.4) sink=0.01 mat=gold\n')
  const six = []; for (const [n, c] of [['lion', 'red'], ['oak', 'green'], ['ship', 'teal']]) for (const v of [1, 3]) { put(`${n}${v}.txt`, `use parts/crest.txt\nparam value=${v} field=${c} name="${n}"\nit: crest\n`); six.push(`${dir}${n}${v}.txt`) }
  const all = await model(six.join(','), { do: 'check' }); assert.ok(!all.bad, all.text); assert.match(all.text, /^6 of 6 sound/)
  assert.match((await model(six[1], { do: 'params' })).text, /^value=3\nfield=red\nname="lion"/); assert.match((await model(six[1], { do: 'print' })).text, /^use parts\/crest\.txt\n/)
  const e = await model(six[0], { do: 'export', with: 'value=2 name="Old Tom"', save: dir + 'crest_{value}_{name}_{field}.obj' }); assert.ok(!e.bad, e.text); assert.match(readFileSync(join(ROOT, dir, 'crest_2_Old_Tom_red.obj'), 'utf8'), /^o /m)
  assert.match((await model(six[0], { do: 'export', save: dir + '{worth}.obj' })).text, /names \{worth\}.*\n?.*it has: value, field, name/)
  assert.ok(!(await model(six[0], { do: 'export', save: dir + 'crest_{value}.glb' })).bad); assert.ok(existsSync(join(ROOT, dir, 'crest_1.glb')))
  put('list.txt', 'one value=1\nthree value=3 field=#203040\n'); const v = await model(six[0], { do: 'view', variants: dir + 'list.txt', size: '64x64', save: dir + 'list.png' }); assert.ok(!v.bad, v.text); assert.match(v.text, /2 variants, 2 models built/)
  put('parts/crest.txt', 'shape crest\n  plate: bax 1\n'); put('plain.txt', 'use parts/crest.txt\nit: crest\n'); assert.match((await model(dir + 'plain.txt', { do: 'check' })).text, /\nparts\/crest\.txt line 2: there is no shape `bax`/)
  put('out.txt', 'use ../../../../secret.txt\na: box 1\n'); assert.match((await model(dir + 'out.txt', { do: 'check' })).text, /line 1: `use .*leads out of the project/)
  put('leak.txt', 'use parts/link.txt\na: box 1\n'); const link = join(ROOT, dir, 'parts/link.txt'); if (!existsSync(link)) symlinkSync('/etc/hostname', link); assert.match((await model(dir + 'leak.txt', { do: 'check' })).text, /line 1: the file .*goes through the link .*link\.txt/)
  put('keg.txt', 'use barrel\na: barrel\nb: barrel at=(1,0,0)\n'); const keg = await model(dir + 'keg.txt', { do: 'check' }); assert.ok(!keg.bad, keg.text)
})
test('a library recipe brings the files it uses into a game', () => {
  const home = join(dir, 'lib'), at = n => join(home, 'models', n); mkdirSync(at('parts'), { recursive: true }); for (const [n, t] of [['cart.txt', 'use parts/wheel\nuse keg # round\n'], ['parts/wheel.txt', 'use "../keg.txt"\nuse rim\n'], ['keg.txt', 'a: box 1\n'], ['rim.txt', 'a: box 1\n'], ['bad.txt', 'use ../../../x.txt\n'], ['ring.txt', 'use ring\n']]) writeFileSync(at(n), t)
  assert.deepEqual(usedBy(at('cart.txt'), home).map(f => f.slice(at('').length + 1).replaceAll('\\', '/')), ['cart.txt', 'parts/wheel.txt', 'keg.txt', 'rim.txt']); assert.throws(() => usedBy(at('bad.txt'), home), /no such file/); assert.equal(usedBy(at('ring.txt'), home).length, 1)
})
test('a model, a material and a sound come back as pictures and words', async () => {
  const m = await tool('model', { do: 'look', what: 'games/start_third/assets/crate.txt' }); assert.ok(!m.bad, m.text); assert.match(m.text, /triangles/); assert.equal(m.pictures, 1)
  const c = await tool('model', { do: 'view', what: 'crate', transparent: true, out: 'build/make-test/clear.png' }); assert.ok(!c.bad, c.text); const px = decode(readFileSync(join(dir, 'clear.png'))); assert.equal(px.px[3], 0); assert.equal(px.px[(px.h / 2 * px.w + px.w / 2) * 4 + 3], 255)
  assert.match((await tool('model', { do: 'lods', what: 'crate', transparent: true })).text, /no transparent picture/)
  // One picture is kept as well as a sheet of many, the same to the byte; what keeps nothing says so.
  const kept = await tool('model', { do: 'view', what: 'crate', transparent: true, save: 'build/make-test/kept.png' }); assert.ok(!kept.bad, kept.text); assert.match(kept.text, /saved build\/make-test\/kept\.png/); assert.equal(kept.pictures, 1)
  assert.ok(readFileSync(join(dir, 'kept.png')).equals(readFileSync(join(dir, 'clear.png')))); assert.match((await tool('model', { do: 'check', what: 'crate', save: 'build/make-test/kept.png' })).text, /"check" keeps no file/)
  const none = await tool('model', { do: 'view', what: 'crate', with: 'nothing=1', save: 'build/make-test/none.png' }); assert.ok(none.bad); assert.ok(!existsSync(join(dir, 'none.png')))
  const a = await tool('mat', { do: 'show', what: 'old mossy brick', size: 64, save: 'build/make-test/a.mat' }); assert.ok(!a.bad, a.text); assert.equal(a.pictures, 1)
  assert.ok(!(await tool('mat', { do: 'show', what: 'build/make-test/a.mat', size: 64 })).bad)
  const s = await tool('sound', { do: 'render', what: 'heavy wooden door slams', save: 'build/make-test/a.wav' }); assert.match(s.text, /LUFS/); assert.equal(s.pictures, 1); assert.match((await tool('sound', { do: 'analyse', what: 'build/make-test/a.wav' })).text, /problems/)
})
test('a recipe prints pictures of the project, and only those', async () => {
  const mark = (name, w, h, middle) => writeFileSync(join(dir, name), encode({ w, h, px: Buffer.from(Array.from({ length: w * h }, (_, i) => { const x = i % w / w, y = Math.floor(i / w) / h; return [...(x < .3 && y < .3 ? [230, 20, 20] : middle), 255] }).flat()) }))
  mark('north.png', 90, 60, [240, 240, 240]); mark('back.png', 90, 60, [20, 40, 230])
  const recipe = (name, line) => (writeFileSync(join(dir, name), `model board\nparam art=north.png\nboard: box (0.9,0.03,0.6) mat=oak ${line}\n`), `build/make-test/${name}`), what = recipe('board.txt', 'print=art face=top print=back.png face=bottom')
  // Red is the north-west corner: top left in a picture with north up.
  const seen = async args => { const r = await tool('model', { do: 'view', what, view: 'above', transparent: true, out: 'build/make-test/board.png', ...args }); assert.ok(!r.bad, r.text); const p = decode(readFileSync(join(dir, 'board.png'))), full = []; for (let i = 0; i < p.w * p.h; i++) if (p.px[i * 4 + 3] === 255) full.push([i % p.w, Math.floor(i / p.w)]); const xs = full.map(q => q[0]), ys = full.map(q => q[1]), [x0, x1, y0, y1] = [xs.reduce((a, b) => Math.min(a, b)), xs.reduce((a, b) => Math.max(a, b)), ys.reduce((a, b) => Math.min(a, b)), ys.reduce((a, b) => Math.max(a, b))]
    const hue = (u, v) => { const i = (Math.round(y0 + (y1 - y0) * v) * p.w + Math.round(x0 + (x1 - x0) * u)) * 4, [r, g, b] = p.px.subarray(i, i + 3); return r > 1.5 * b ? 'red' : b > 1.5 * r ? 'blue' : 'white' }; assert.ok(x1 - x0 > 1.3 * (y1 - y0)); return [hue(.12, .12), hue(.88, .12), hue(.12, .88), hue(.88, .88)].join(' ') }
  assert.equal(await seen({}), 'red white white white'); assert.equal(await seen({ with: 'art=back.png' }), 'red blue blue blue')
  const g = await tool('model', { do: 'export', what, save: 'build/make-test/board.glb', lods: '1,0.15' }); assert.ok(!g.bad, g.text); assert.match(g.text, /2 textures|[3-9] textures/); assert.doesNotMatch(g.text, /CHANGED/)
  const one = await tool('model', { do: 'export', what, save: 'build/make-test/board1.glb', atlas: true }); assert.ok(!one.bad, one.text); assert.match(one.text, /1 materials/)
  assert.match((await tool('model', { do: 'export', what, save: 'build/make-test/board.obj' })).text, /prints are missing/)
  // A deck: one recipe, one sheet of pictures, a line for each card.
  mark('deck.png', 60, 30, [20, 40, 230]); writeFileSync(join(dir, 'deck.json'), JSON.stringify({ frames: { red: { frame: { x: 0, y: 0, w: 15, h: 8 } }, blue: { frame: { x: 30, y: 10, w: 15, h: 8 } } }, meta: { image: 'deck.png' } }))
  writeFileSync(join(dir, 'deck.txt'), 'red art=deck.json#red\nblue art=deck.json#blue   # a remark\n'); const d = await tool('model', { do: 'view', what, variants: 'build/make-test/deck.txt', view: 'above', size: '40x40', save: 'build/make-test/cards.png' }); assert.ok(!d.bad, d.text); assert.match(d.text, /2 variants, 2 models/)
  const cards = decode(readFileSync(join(dir, 'cards.png'))), of = JSON.parse(readFileSync(join(dir, 'cards.json'), 'utf8')).frames, middle = n => { const f = (Array.isArray(of) ? of.find(q => q.filename === n) : of[n]).frame, i = ((f.y + (f.h >> 1)) * cards.w + f.x + (f.w >> 1)) * 4; return cards.px[i] > cards.px[i + 2] ? 'red' : 'blue' }; assert.deepEqual(['red', 'blue'].map(middle), ['red', 'blue'])
  writeFileSync(join(dir, 'deck.txt'), 'red art=deck.json#red\npink art=deck.json#pink\n'); assert.match((await tool('model', { do: 'export', what, variants: 'build/make-test/deck.txt', save: 'build/make-test/deck' })).text, /line 2, variant pink: .*no picture `pink`/)
  rmSync(join(dir, 'link.png'), { force: true }); symlinkSync('/etc/hostname', join(dir, 'link.png'))
  for (const [art, why] of [['../../../far.png', /line 3: .*outside the project/], ['link.png', /line 3: .*link/], ['none.png', /line 3: there is no file/]]) { const r = await tool('model', { do: 'check', what: recipe('bad.txt', `print=${art} face=top`) }); assert.ok(r.bad, art); assert.match(r.text, why) }
})
test('an exported model keeps what the recipe calls its parts, and says so', async () => {
  writeFileSync(join(dir, 'shed.txt'), 'model shed\nmaterial trim brass\nhouse: box (1, 1, 1) at=(0, 0.5, 0) mat=oak\ngroup door at=(-0.4, 0.5, -0.52)\n  leaf: box (0.5, 0.9, 0.04) at=(0.25, 0, 0) mat=oak\n  knob: ball 0.03 at=(0.45, 0, -0.04) mat=trim\n')
  const what = 'build/make-test/shed.txt', file = 'build/make-test/shed.glb', rows = t => t.split('\n').filter(l => /^ *(shed|house|door|leaf|knob) /.test(l)).map(l => l.trim().split(/ {2,}/))
  const told = await tool('model', { do: 'export', what, list: true }); assert.ok(!told.bad, told.text); assert.equal(told.pictures, 0); assert.ok(!existsSync(join(ROOT, file)))
  assert.deepEqual(rows(told.text).map(r => [r[0], r[1]]), [['shed', '0 0 0'], ['house', '0 0.5 0'], ['door', '0.4 0.5 0.52'], ['leaf', '0.15 0.5 0.52'], ['knob', '-0.05 0.5 0.56']]); assert.match(told.text, /2 materials: oak x2, trim x1/)
  const e = await tool('model', { do: 'export', what, save: file }); assert.ok(!e.bad, e.text); assert.match(e.text, /reads back the same/); assert.doesNotMatch(e.text, /knob/)
  const back = await tool('model', { do: 'export', what: file, list: true }); assert.ok(!back.bad, back.text); assert.deepEqual(rows(back.text), rows(told.text))
  // The file itself can be looked at, as anybody else's can; what only a recipe has is refused by name.
  const seen = await tool('model', { do: 'look', what: file, draft: true }), one = await tool('model', { do: 'view', what: file, view: 'front', size: '64', draft: true }); for (const r of [seen, one]) { assert.ok(!r.bad, r.text); assert.equal(r.pictures, 1); assert.match(r.text, /a finished model, \d+ triangles/) }
  assert.match((await tool('model', { do: 'look', what: file, with: 'height=2' })).text, /not a recipe: it takes no height=2/)
  // Joined, as games that never touch a part want it, there is a mesh for each material and no part.
  const few = await tool('model', { do: 'export', what, list: true, joined: true }); assert.ok(!few.bad, few.text); assert.deepEqual(rows(few.text).filter(r => r[0] === 'knob'), [])
  // A part that is named stays a node; shade that cuts nothing gives the triangles of the shape; a number is kept to, or there is no file; the turn is told, and may be left.
  const door = await tool('model', { do: 'export', what, list: true, parts: 'door', shade: 'corners' }), leaf = rows(door.text).filter(r => r[0] !== 'shed'); assert.ok(!door.bad, door.text); assert.deepEqual(leaf[0].slice(0, 2), ['door', '0.4 0.5 0.52']); assert.ok(!leaf.some(r => r[0] === 'house'), door.text)
  assert.doesNotMatch(door.text, /cuts for the baked shade/); assert.match(told.text, /\d+ of the triangles are cuts for the baked shade[\s\S]*top node is turned by 180 degrees/)
  const shape = +/^(\d+) triangles/.exec(door.text)[1], full = +/^(\d+) triangles/.exec(told.text)[1], some = await tool('model', { do: 'export', what, list: true, most: shape + 20 }), none = await tool('model', { do: 'export', what, save: 'build/make-test/none.glb', most: shape - 1 })
  assert.ok(full > shape + 20 && +/^(\d+) triangles/.exec(some.text)[1] <= shape + 20, some.text); assert.ok(none.bad); assert.match(none.text, /no file: the shape alone has \d+ triangles[\s\S]*--lods 0\.9/); assert.ok(!existsSync(join(dir, 'none.glb')))
  assert.deepEqual(rows((await tool('model', { do: 'export', what, list: true, unturned: true })).text).find(r => r[0] === 'door')[1], '-0.4 0.5 -0.52'); assert.match((await tool('model', { do: 'export', what, list: true, parts: 'dor' })).text, /no part or group is called `dor`; did you mean `door`/)
  for (const [a, re] of [[{ do: 'look', what, list: true }, /takes no --list/], [{ do: 'export', what: 'build/make-test/none.glb', list: true }, /there is no file/], [{ do: 'export', what, save: 'build/make-test/shed.obj', joined: true }, /need a \.glb/]]) { const r = await tool('model', a); assert.ok(r.bad); assert.match(r.text, re) }
})
test('a scene is checked, edited, and the edit taken back', async () => {
  const f = join(dir, 'a.scene'), text = 'scene a\nentity floor\n  mesh kind=box size=8,0.2,8\nentity crate at=1,0.2,1\n  mesh kind=box size=1,1,1\n'; writeFileSync(f, text); const what = 'build/make-test/a.scene'
  assert.equal((await tool('scene', { do: 'map', what })).pictures, 1); const e = await tool('scene', { do: 'edit', what, say: 'move crate by 2,0,0' }); assert.ok(!e.bad, e.text); assert.match(readFileSync(f, 'utf8'), /3,0\.2,1/)
  assert.ok((await tool('scene', { do: 'edit', what, say: 'move nobody by 1,0,0' })).bad); const now = readFileSync(f, 'utf8')
  writeFileSync(f, now + '\n'); const r = await tool('scene', { do: 'undo', what }); assert.ok(r.bad); assert.match(r.text, /changed by somebody else/); writeFileSync(f, now)
  assert.ok(!(await tool('scene', { do: 'undo', what })).bad); assert.equal(readFileSync(f, 'utf8'), text); assert.ok(!(await tool('scene', { do: 'redo', what })).bad); assert.equal(readFileSync(f, 'utf8'), now)
  // Killed after the file was put back and before that was noted: the next undo goes on, and nothing is stuck behind it.
  writeFileSync(f, text); const again = await tool('scene', { do: 'undo', what }); assert.ok(!again.bad, again.text); assert.equal(readFileSync(f, 'utf8'), text); assert.ok(!(await tool('scene', { do: 'redo', what })).bad); assert.equal(readFileSync(f, 'utf8'), now)
})
/// The JSON of a .glb, and where each of its nodes stands, by name.
const glb = f => { const b = readFileSync(f), g = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12))), up = {}; g.nodes.forEach((n, i) => n.children?.forEach(c => up[c] = i)); return { ...g, up: name => g.nodes[up[g.nodes.findIndex(n => n.name === name)]]?.name, at: name => g.nodes.find(n => n.name === name)?.translation ?? [0, 0, 0] } }
test('a whole scene goes out as one file, with names, parents, pivots, doors, cars and lamps', async () => {
  const save = 'build/make-test/yard.glb', file = join(ROOT, save), what = 'games/scene_view/assets/yard.scene', r = await tool('scene', { do: 'export', what, save }); assert.ok(!r.bad, r.text)
  assert.match(r.text, /reads back the same/); assert.match(r.text, /left out: .*water \(1\).*people \(2\)/); const g = glb(file), names = g.nodes.map(n => n.name)
  // Every entity is a node, also those that show nothing, at the place the scene file gives.
  for (const [n, p] of [['start', [0, 0, 12]], ['terrace', [6, 0, -7]], ['rider', [0, .2, 0]], ['lift', [-12, 0, -11]], ['house', [-15, 0, -3]], ['gem', [6, .4, -3.4]]]) assert.ok(g.at(n).every((x, i) => Math.abs(x - p[i]) < 1e-3), `${n} at ${g.at(n)}`)
  assert.equal(g.up('rider'), 'lift'); assert.equal(g.up('door'), 'house'); assert.equal(g.up('wheel 1'), 'sports car'); for (const n of ['ground', 'path', 'ada']) assert.ok(names.includes(n) || n === 'path', n)
  const lamps = g.extensions.KHR_lights_punctual.lights; assert.ok(lamps.some(l => l.name === 'sun' && l.type === 'directional')); assert.ok(lamps.some(l => l.name === 'lamp light' && l.type === 'point' && l.range === 9))
  // Three crates are three nodes and one mesh, or one for each tint.
  assert.ok(g.meshes.length < g.nodes.filter(n => n.mesh !== undefined).length); assert.equal(new Set(g.materials.map(m => JSON.stringify(m))).size, g.materials.length, 'equal materials are one')
  const size = statSync(file).size, l = await tool('scene', { do: 'export', what, save: 'build/make-test/light.glb', light: true }); assert.ok(!l.bad, l.text); assert.ok(statSync(join(ROOT, 'build/make-test/light.glb')).size < size * .9)
  // A scene with an error gives no file, and the one that was there stays.
  const broken = 'build/make-test/broken.scene'; writeFileSync(join(ROOT, broken), 'scene b\nentity a\n  mesh box\n  place row of 3 every 1 along missing\n'); const bad = await tool('scene', { do: 'export', what: broken, save }); assert.ok(bad.bad, bad.text); assert.equal(statSync(file).size, size)
})
test('scene bake validates arguments before rendering', async () => {
  const bake = args => tool('scene', { do: 'bake', what: 'start_first', save: 'build/make-test/test.bgi', ...args })
  for (const args of [{ cascades: 0 }, { cascades: 1.5 }, { spacing: 0 }, { center: '1,2' }, { center: '1,,2' }, { save: 'engine/gfx/out.bgi' }, { save: 'build/make-test/wrong.png' }]) assert.ok((await bake(args)).bad)
})
test('a scene bakes static light only, plays it and keeps the file if a later bake fails', { skip: process.platform === 'linux' && 'needs a GPU' }, async () => {
  const what = 'build/make-test/hall.scene', save = 'build/make-test/hall.bgi', scene = join(ROOT, what), path = join(ROOT, save)
  writeFileSync(join(dir, 'lamp.ies'), 'IESNA:LM-63-2002\nTILT=NONE\n1 1000 1 3 1 1 2 0.1 0.1 0\n1 1 12\n0 45 90\n0\n100 50 0\n')
  const src = 'scene hall\nentity air\n  sun width=3\n  sky bake=hall.bgi bounce=0.8 ao=0.7 roofs=0.2\nentity floor\n  mesh box size=5,0.3,5\nentity bulb at=0,2,0\n  light point power=18 ies=lamp.ies\nentity torch at=1,2,0 tags=no_bake\n  light spot\n  mesh sphere size=0.2,0.2,0.2\nentity coin at=2,3,0\n  mesh box\n  body kind=dynamic\n'
  writeFileSync(scene, src)
  const args = { do: 'bake', what, save, center: '0,1,0', cascades: 1, spacing: 0.5 }
  const r = await tool('scene', args)
  assert.ok(!r.bad, r.text)
  assert.match(r.text, /baked static instances 1, static lights 1/)
  const before = readFileSync(path)
  assert.equal(before.length, 6291520)
  assert.equal(before.toString('ascii', 0, 4), 'BGI1')
  assert.equal(before.readFloatLE(8), 0.5)
  const pic = await tool('scene', { do: 'view', what })
  assert.ok(!pic.bad, pic.text)
  assert.match(pic.text, /hall.bgi lights the scene/)
  assert.doesNotMatch(pic.text, /not an IES|lamp.ies is missing/)
  writeFileSync(scene, src + 'entity wrong\n  mesh box\n  place row of 3 every 1 along missing\n')
  const bad = await tool('scene', args)
  assert.ok(bad.bad, bad.text)
  assert.deepEqual(readFileSync(path), before)
})
test('a film plays in the scene next to it, and a wrong one is a complaint', { skip: process.platform === 'linux' && 'needs a GPU' }, async () => {
  const film = 'games/start_third/assets/intro.film', r = await tool('seq', { do: 'shot', what: film, times: '2' }); assert.ok(!r.bad, r.text); assert.equal(r.pictures, 1); assert.match(r.text, /mill/)
  writeFileSync(join(dir, 'a.scene'), 'scene a\nentity floor\n  mesh box size=8,0.2,8\n'); writeFileSync(join(dir, 'a.film'), 'sequence x\n'); assert.ok((await tool('seq', { do: 'shot', what: 'build/make-test/a.film' })).bad)
})
test('an effect that is not there is a complaint, not another effect', async () => {
  for (const x of [{ do: 'print' }, { do: 'faults' }]) { const r = await tool('vfx', { ...x, what: 'smoke' }); assert.ok(r.bad, x.do); assert.match(r.text, /cannot find `smoke`[\s\S]*describe --say/); assert.doesNotMatch(r.text, /^effect /m) }
})
test('nothing is written outside the places for assets, and refusals help', async () => {
  for (const save of ['engine/kit/a.wav', '../a.wav', 'games/start_third/start_third.wav', '/tmp/a.wav']) { const r = await tool('sound', { do: 'render', what: 'coin', save }); assert.ok(r.bad, save); assert.match(r.text, /not a place|outside/); assert.ok(!existsSync(join(ROOT, save))) }
  for (const [n, a, re] of [['model', { do: 'look', what: 'no_such_model' }, /no model/], ['model', { do: 'look' }, /needs what/], ['scene', { do: 'check', what: 'build' }, /no game/], ['vfx', { do: 'describe' }, /needs say/], ['town', { do: 'burn' }, /must be one of/], ['preflight', { game: 'start_third', only: 'soul' }, /no part/]]) { const r = await tool(n, a); assert.ok(r.bad, n); assert.match(r.text, re) }
})
test('preflight lists each flickering model once', () => { const l = '[model] crate flickers: a and b lie in one plane'; assert.deepEqual(flickering(`fps 60\n${l}\n${l}`), ['crate flickers: a and b lie in one plane']); assert.equal(flickering(Array.from({ length: 20 }, (_, i) => `[model] m${i} flickers: x`).join('\n')).length, 13) })
test('preflight finds what a game names', () => { const n = named('start_third'); assert.ok(n.files.includes('well.txt')); assert.ok(n.sounds.some(([k, w]) => k === 'step' && /gravel/.test(w))) })
test('a character comes from words, is drawn, checked, and a slip is named with its line', async () => {
  const who = 'look facet\nhair crop\nwear tshirt color=teal\nwear jeans', c = args => tool('character', args)
  const s = await c({ do: 'sheet', what: who, view: 'three:2,portrait', out: 'build/make-test/who.png' }); assert.ok(!s.bad, s.text); assert.equal(s.pictures, 1)
  assert.match((await c({ do: 'check', what: who, move: 'idle' })).text, /triangles near, middle and far, \d+ joints, [\d.]+ m, 6\.\d heads tall/)
  // A long coat on somebody who bends lets the shirt through, and neither ease nor hems mend that (one maker tried for 22 rounds): the finding names what passed
  // when it was tried, and that does pass.
  const coat = low => c({ do: 'check', what: `look facet\nbody height=1.72\nhair crop\nhands\nshirt\ncoat low=${low}\ntrousers\nboots`, move: 'pick_up' })
  assert.match((await coat(0.6)).text, /fault [^\n]*shirt comes \d+ mm through the coat during pick_up[^\n]*Passed when tried: `coat low=0\.7`/); assert.doesNotMatch((await coat(0.7)).text, /fault [^\n]*through the coat/)
  const slip = await c({ do: 'sheet', what: 'look facet\nhair cropp' }); assert.ok(slip.bad); assert.match(slip.text, /line 2, "hair cropp".*did you mean "crop"/)
  assert.match((await c({ do: 'words', what: 'belt' })).text, /buckle=/); assert.match((await c({ do: 'list', look: 'painted' })).text, /wardrobe \(wear NAME\):.*tunic/)
  const r = await c({ do: 'random', what: '2', look: 'facet', seed: 5, save: 'build/make-test/folk.txt' }); assert.ok(!r.bad, r.text); assert.equal(r.pictures, 1); assert.match(readFileSync(join(dir, 'folk.txt'), 'utf8'), /=== [\s\S]*look facet[\s\S]*=== /)
  assert.match((await c({ do: 'text', what: 'ranger' })).text, /cloak/); assert.ok((await c({ do: 'film', what: 'nobody_here' })).bad)
})
test('a figure from a file is kept with its levels, checked, filmed in moves of one\'s own and looked at beside another', async () => {
  const c = args => tool('character', args), glb = 'build/make-test/three.glb', kept = 'build/make-test/three.cast'
  const e = await c({ do: 'export', what: 'look facet; hair crop; wear tshirt; wear jeans', lods: true, save: glb }); assert.ok(!e.bad, e.text)
  const k = await c({ do: 'keep', what: glb, save: kept }); assert.ok(!k.bad, k.text); assert.match(k.text, /^kept build\/make-test\/three\.cast: 3 levels, \d+ joints/); assert.match(k.text, /cast\.from_store/)
  const s = await c({ do: 'sheet', what: `${glb},${kept}`, view: 'three:0,three:2,top,behind' }); assert.ok(!s.bad, s.text); assert.equal(s.pictures, 1)
  const h = await c({ do: 'check', what: kept }); assert.match(h.text, /\d+ \/ \d+ \/ \d+ triangles near, middle and far, \d+ joints/); assert.match(h.text, /not for files/); assert.doesNotMatch(h.text, /the studio failed/)
  writeFileSync(join(dir, 'moves.txt'), '=== bow\n0 idle; 0.5 spine lean 40; 1 idle\n=== salute\n0 idle; 0.4 arm_r up 80; 1 idle\n')
  const m = await c({ do: 'film', what: kept, move: 'build/make-test/moves.txt:salute', frames: 2 }); assert.ok(!m.bad, m.text); assert.match(m.text, /moves of the file: bow 1\.0 s, salute 1\.0 s/)
  assert.match((await c({ do: 'sheet', what: `${glb},ranger` })).text, /cannot be mixed/)
})
test('a character leaves as a file and is taken in again under other names', async () => {
  const c = args => tool('character', args), glb = 'build/make-test/guest.glb', e = await c({ do: 'export', what: 'look facet\nhair crop\nwear tshirt\nwear jeans', move: 'wave', save: glb }); assert.ok(!e.bad, e.text); assert.match(e.text, /1 clips/)
  // Walking and running are no clips of a person: said so, with what to do, before anything is built. Lines of a recipe may stand on one line.
  const w = await c({ do: 'export', what: 'ranger', move: 'walk,run,wave', save: glb }); assert.ok(w.bad); assert.match(w.text, /an export of a person carries no "walk" or "run".*\nDo: leave them out: --move wave .*bones character list moves.*bones character film ranger --move walk/s)
  const m = await c({ do: 'export', what: 'ranger', move: 'wavee', save: glb }); assert.ok(m.bad); assert.match(m.text, /no built-in move "wavee"; near it: wave\nDo: every clip there is: bones character list moves/)
  // A person of the painted look: the writer refused it for a list that a .glb has no place for ("loose must hold one value per vertex"), and named no line.
  const p = await c({ do: 'export', what: 'look painted\nhair crop\nwear tshirt\nwear jeans', save: 'build/make-test/painted.glb' }); assert.ok(!p.bad, p.text); assert.match(p.text, /^saved build\/make-test\/painted\.glb: \d+ triangles/m)
  const k = await c({ do: 'check', what: 'look facet; hair kind=bald; wear tshirt; wear jeans' }); assert.ok(k.bad); assert.match(k.text, /"hair kind=bald": hair has no "kind"; write in look facet: `hair bald`/)
  // As another program would name and scale it.
  const f = join(dir, 'guest.glb'), b = readFileSync(f), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n)), other = { arm: 'Arm', fore: 'ForeArm', hand: 'Hand', thigh: 'UpLeg', shin: 'Leg', foot: 'Foot', clavicle: 'Shoulder' }
  for (const q of j.nodes) { const m = /^(.*)_([lr])$/.exec(q.name); if (m) q.name = `rig:${m[2] === 'l' ? 'Left' : 'Right'}${other[m[1]] ?? m[1]}` } const s = j.scenes[0]; j.nodes.push({ name: 'Armature', scale: [100, 100, 100], children: s.nodes }); s.nodes = [j.nodes.length - 1]
  const t = Buffer.from(JSON.stringify(j).padEnd(Math.ceil(Buffer.byteLength(JSON.stringify(j)) / 4) * 4)), h = Buffer.from(b.subarray(0, 20)); h.writeUInt32LE(b.length - n + t.length, 8); h.writeUInt32LE(t.length, 12); writeFileSync(f, Buffer.concat([h, t, b.subarray(20 + n)]))
  const a = await c({ do: 'adopt', what: glb, save: 'build/make-test/guest.map', out: 'build/make-test/guest.png' }); assert.ok(!a.bad, a.text); assert.equal(a.pictures, 1); assert.match(a.text, /centimetres/); assert.match(a.text, /its own clips: wave/); assert.match(a.text, /^the file: [\d.]+ MB/m)
  const l = await c({ do: 'film', what: 'wayfarer', move: glb, frames: 2, out: 'build/make-test/learned.png' }); assert.ok(!l.bad, l.text); assert.match(l.text, /moves of the file: wave/); assert.match((await c({ do: 'film', what: 'wayfarer', move: `${glb}:wive` })).text, /there are wave/)
  const map = join(dir, 'guest.map'); assert.match(readFileSync(map, 'utf8'), /^arm_l = rig:LeftArm$/m); writeFileSync(map, 'arm_l = rig:LeftArmm\n')
  const wrong = await c({ do: 'sheet', what: glb, view: 'three' }); assert.ok(wrong.bad); assert.match(wrong.text, /line 1 of the table.*did you mean "rig:LeftArm"/)
})
test('a new character is a game that compiles', async () => {
  const g = scratch('hero'), d = join(ROOT, 'games', g); assert.ok(!existsSync(d)); try {
    const n = await tool('character', { do: 'new', what: g, look: 'painted' }); assert.ok(!n.bad, n.text); assert.match(readFileSync(join(d, 'hero.blood'), 'utf8'), /look painted/); assert.ok(!(await tool('check', {})).bad)
    assert.ok((await tool('character', { do: 'new', what: g })).bad)
  } finally { rmSync(d, { recursive: true, force: true }) }
})
test('scenes may hold the blocks of the organs a game uses', async () => {
  const r = await tool('scene', { do: 'check', what: 'games/lakeside/assets/lake.scene' }); assert.ok(!r.bad, r.text); assert.doesNotMatch(r.text, /not a block/); assert.match(r.text, /0 errors/)
  assert.match((await tool('scene', { do: 'blocks', what: 'lakeside' })).text, /fishing_spot/); assert.doesNotMatch((await tool('scene', { do: 'blocks' })).text, /fishing_spot/)
  // The blocks are a table that fits one reading: every block with a line to copy and every field with its default; one block in sentences by its name.
  // 0.9 brought ten blocks (gear, video, planet, rings, asteroids, nebula, stars, moon among them): 35 blocks with 289 fields were 10,892 letters. What was said twice
  // is said once now: a moon has the fields of a planet, fields side by side that differ only in name stand together, a million is 1e6. That left 9,900. 0.10 brought a
  // few fields more, and took out the range of an angle that may be any. Below 9,000
  // it comes only by leaving out names a maker chooses from (the 23 skies, the 24 plants, the 17 kinds of planet) or the line to copy, and those are what the table is read for.
  const table = (await tool('scene', { do: 'blocks' })).text; assert.ok(table.length < 10000, `${table.length} letters`)
  for (const w of ['fields as planet, but kind=rock · radius=60', 'haze, clouds, sea, ice=0..1', 'seed=1 0..1e6', 'tilt, lean=0 deg', 'height=45 -90..90 deg', 'a, b=x: both are so']) assert.ok(table.includes(w), w)
  for (const w of ['misty_night', 'mushroom', 'neptune', 'planet: ', 'gear: ', 'video: ', 'asteroids: ']) assert.ok(table.includes(w), w)
  for (const w of ['mesh: A simple solid   e.g. mesh box size=2,1,2', 'kind=box(box|sphere|cylinder', 'power=20 0..100000 cd', 'candle 1, hand lantern 8, torch 20', 'lies=floor(floor|front)', 'pickup: ', 'what=coin', 'This is every block and field']) assert.ok(table.includes(w), w)
  const one = (await tool('scene', { do: 'blocks', name: 'light,pickup' })).text; assert.match(one, /^light: A lamp\./); assert.match(one, /power number \[cd\] 0\.\.100000 = 20  A candle is 1/); assert.match(one, /pickup: /); assert.doesNotMatch(one, /^mesh:/m)
  assert.ok((await tool('scene', { do: 'blocks', name: 'lamp' })).bad)
})
test('organs are listed with what they may touch, and refusals say what to do', async () => {
  assert.match((await tool('organ', { do: 'list' })).text, /weather[\s\S]*used by[\s\S]*may touch/); const r = await tool('organ', { do: 'remove', what: 'nothing_like_it' }); assert.ok(r.bad); assert.match(r.text, /Do: bones organ list/)
})
test('2D art is drawn from a recipe, as one picture and as a sheet of named frames', async () => {
  const f = 'build/make-test/gem.draw'; writeFileSync(join(ROOT, f), 'picture gem view=(20,20) size=40\nparam r=8\ncolor ruby = #c01f34\nrepeat i 1..4\n  frame ruby i*2-1\n    g: polygon i+2 r ruby at=(10,10)\n')
  const d = await tool('sprite', { do: 'draw', what: f, with: 'r=6 ruby=#1030c0', transparent: true, save: 'build/make-test/gems.png', out: 'build/make-test/bare.png' }); assert.ok(!d.bad, d.text); assert.equal(d.pictures, 1); assert.match(d.text, /3 pictures of 40 x 40: ruby-1, ruby-3, ruby-5/)
  assert.deepEqual(Object.keys(JSON.parse(readFileSync(join(dir, 'gems.json'), 'utf8')).frames), ['ruby-1', 'ruby-3', 'ruby-5']); assert.ok(readFileSync(join(dir, 'gems.png')).equals(readFileSync(join(dir, 'bare.png'))))
  // Numbers at the end of a name do not make a clip of them.
  assert.match((await tool('sprite', { do: 'show', what: 'build/make-test/gems.json' })).text, /static, each a still of its own: ruby-1, ruby-3, ruby-5/)
  writeFileSync(join(ROOT, f), 'picture gem view=(20,20)\ng: polygn 5 8\n'); const r = await tool('sprite', { do: 'draw', what: f }); assert.ok(r.bad); assert.match(r.text, /line 2: there is no shape `polygn`; did you mean `polygon`/)
  assert.match((await tool('sprite', { do: 'guide', what: 'frames' })).text, /frame/)
  // A list of variants: with their own settings, and with the frames of the recipe behind their names.
  const list = 'build/make-test/gems.txt', all = a => tool('sprite', { do: 'draw', what: f, variants: list, save: 'build/make-test/many.png', ...a }); writeFileSync(join(ROOT, f), 'picture gem view=(20,20)\nparam sides=5 \ncolor ruby = #c01830\ng: polygon sides 8 at=(10,10) ruby\n')
  writeFileSync(join(ROOT, list), '# gems\nred-1\nred-3 sides=3\nblue-3 sides=3 ruby=blue size=30\n'); const v = await all({ with: 'size=40' }); assert.ok(!v.bad, v.text); const j = JSON.parse(readFileSync(join(dir, 'many.json'), 'utf8')); assert.equal(j.meta.static, true); assert.deepEqual(Object.entries(j.frames).map(([k, x]) => k + x.sourceSize.w), ['red-140', 'red-340', 'blue-330'])
  writeFileSync(join(ROOT, f), 'picture gem view=(20,20)\nparam sides=5\ncolor ruby = #c01830\nrepeat i 2\n  frame i\n    g: polygon sides 8 at=(10,10) ruby\n'); assert.match((await all({})).text, /3 variants: 6 pictures of several sizes: red-1-0, red-1-1, red-3-0/)
  writeFileSync(join(ROOT, list), 'red-1\nred-3 sieds=3\n'); const w = await all({ save: 'build/make-test/none.png' }); assert.ok(w.bad); assert.match(w.text, /gems\.txt, line 2, variant red-3: .*did you mean sides/); assert.ok(!existsSync(join(dir, 'none.png')))
  assert.match((await tool('sprite', { do: 'pack', what: f, variants: list, save: 'build/make-test/none.png' })).text, /takes no --variants/); assert.match((await all({ variants: 'build/none.txt' })).text, /no file build\/none\.txt/)
})
test('the paint guide draws with the library and each part takes a colour', async () => {
  const guide = await tool('sprite', { do: 'guide', what: 'paint' })
  const recipe = guide.text.match(/^  picture lamp[\s\S]*?(?=^Draw )/m)[0].replace(/^  /gm, '')
  const what = 'build/make-test/paint.draw', save = 'build/make-test/paint.png'
  for (const text of [recipe, 'picture gallery view=(400,200) size=400 palette=lagoon finish=ink\nuse brush\n' +
    ['hand skin', 'eye iris', 'sprig green', 'cloud mist', 'flame hot', 'wave deep', 'drape silk', 'finial metal']
      .map((part, i) => `part: ${part}=main at=(${50 + i % 4 * 100},${i < 4 ? 50 : 150})`).join('\n')]) {
    writeFileSync(join(ROOT, what), text)
    const r = await tool('sprite', { do: 'draw', what, save })
    assert.ok(!r.bad, r.text)
    assert.doesNotMatch(r.text, /note:/)
    const im = decode(readFileSync(join(ROOT, save)))
    assert.equal(im.w, text === recipe ? 256 : 400)
  }
})
test('2D art is shown, checked and packed, and a wrong file says what to do', async () => {
  const hero = 'games/show_sprites/assets/hero.aseprite', s = await tool('sprite', { do: 'show', what: hero }); assert.ok(!s.bad, s.text); assert.equal(s.pictures, 1); assert.match(s.text, /clip run: 8 pictures[\s\S]*step@3/)
  const c = await tool('sprite', { do: 'check', what: 'show_sprites' }); assert.ok(!c.bad, c.text); assert.match(c.text, /village\.tmx: 120 x 17 cells/); assert.match(c.text, /moth\.clips/)
  const p = await tool('sprite', { do: 'pack', what: `${hero},games/show_sprites/assets/fox.aseprite`, save: 'build/make-test/all.png' }); assert.ok(!p.bad, p.text); assert.ok(existsSync(join(dir, 'all.json')))
  assert.ok(!(await tool('sprite', { do: 'show', what: 'build/make-test/all.json' })).bad)
  writeFileSync(join(dir, 'a.aseprite'), 'no'); const r = await tool('sprite', { do: 'check', what: 'build/make-test/a.aseprite' }); assert.ok(r.bad); assert.match(r.text, /a\.aseprite/)
  assert.match((await tool('sprite', { do: 'show', what: 'build/none.png' })).text, /no file/); assert.match((await tool('sprite', { do: 'pack', what: hero, save: 'games/a.png' })).text, /not a place/)
})
test('stills are packed as stills, and one model recipe gives a sheet or files of all variants', async () => {
  const fox = 'games/show_sprites/assets/', pack = await tool('sprite', { do: 'pack', what: `${fox}house_a.png,${fox}house_b.png`, with: 'static pivot=0.5,0.5', save: 'build/make-test/houses.png' }); assert.ok(!pack.bad, pack.text)
  const j = JSON.parse(readFileSync(join(dir, 'houses.json'), 'utf8')); assert.equal(j.meta.static, true); assert.deepEqual(Object.keys(j.frames), ['house_a', 'house_b']); assert.equal(j.frames.house_a.pivot.y, 0.5)
  assert.match((await tool('sprite', { do: 'check', what: 'build/make-test/houses.json' })).text, /static, each a still of its own: house_a, house_b/)
  const list = 'build/make-test/crates.txt', model = a => tool('model', { what: 'crate', variants: list, ...a }); writeFileSync(join(dir, 'crates.txt'), '# crates\n\nsmall size=0.5\nfew planks=3   # wide ones\nside planks=3 view="90 5"\n')
  const v = await model({ do: 'view', size: '64x48', save: 'build/make-test/crates.png' }); assert.ok(!v.bad, v.text); assert.equal(v.pictures, 1); assert.match(v.text, /3 variants, 2 models built from 2 shapes, 64 x 48 each, all in one scale/)
  const k = JSON.parse(readFileSync(join(dir, 'crates.json'), 'utf8')); assert.deepEqual(Object.keys(k.frames), ['small', 'few', 'side']); assert.equal(k.meta.image, 'crates.png')
  assert.ok(!(await model({ do: 'view', size: '64x48', transparent: true, save: 'build/make-test/clear.png' })).bad); assert.ok(JSON.parse(readFileSync(join(dir, 'clear.json'), 'utf8')).frames.small.trimmed)
  const e = await model({ do: 'export', save: 'build/make-test/crates' }); assert.ok(!e.bad, e.text); assert.deepEqual(readdirSync(join(dir, 'crates')).sort(), ['few.glb', 'side.glb', 'small.glb'])
  // The same list is checked, and seen from two sides at the size of a board.
  const c = await model({ do: 'check' }); assert.ok(!c.bad, c.text); assert.match(c.text, /3 of 3 variants sound, 2 shapes built: small, few, side/)
  const b = await model({ do: 'view', view: '35 11; map=35 54', base: 38, transparent: true, save: 'build/make-test/board.png' }); assert.ok(!b.bad, b.text); assert.equal(b.pictures, 2); assert.match(b.text, /the widest base 38 pixels/); assert.deepEqual(Object.keys(JSON.parse(readFileSync(join(dir, 'board.json'), 'utf8')).frames), ['small-35-11', 'small-map', 'few-35-11', 'few-map', 'side'])
  const o = await tool('model', { do: 'view', what: 'crate', view: 'front; back' }); assert.ok(!o.bad, o.text); assert.equal(o.pictures, 1); assert.match(o.text, /crate-front, crate-back/)
  assert.match((await model({ do: 'view', base: 60, size: '40x30' })).text, /note: cut off by the edge of the picture: small/); assert.ok((await tool('model', { do: 'look', what: 'crate', base: 38 })).bad); assert.ok((await model({ do: 'view', base: 38, fit: 'each' })).bad)
  writeFileSync(join(dir, 'crates.txt'), 'small size=0.5\nfew plancks=3\n')
  for (const a of [{ do: 'view', save: 'build/make-test/none.png' }, { do: 'export', save: 'build/make-test/none' }]) { const r = await model(a); assert.ok(r.bad); assert.match(r.text, /crates\.txt, line 2, variant few: .*did you mean planks/) }
  assert.ok(!readdirSync(dir).some(f => f.startsWith('none'))); assert.match((await model({ do: 'look' })).text, /takes no --variants/); assert.match((await model({ do: 'export', save: 'engine/art' })).text, /not a place/)
})
test('sound render says where the file to write belongs', async () => {
  for (const w of ['door.wav', 'build/door.wav', 'steps.ogg']) await assert.rejects(async () => OPS.sound.run({}, { do: 'render', what: w }), e => e.refusal && /--save build\/door\.wav/.test(e.message) && /in words/.test(e.message))
})
