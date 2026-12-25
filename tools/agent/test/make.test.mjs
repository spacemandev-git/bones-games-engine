// node --test --test-force-exit tools/agent/test/make.test.mjs: the creation tools over the protocol. Needs no display.
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync, rmSync, symlinkSync } from 'node:fs'
import { join } from 'node:path'
import { createInterface } from 'node:readline'
import { ROOT } from '../core.mjs'
import { named, flickering } from '../preflight.mjs'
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
  for (const n of ['model', 'mat', 'sound', 'vfx', 'terrain', 'town', 'scene', 'seq', 'sprite']) { const t = tools.find(t => t.name === n); assert.ok(t, n); assert.ok(t.inputSchema.properties.do.enum.length, n); assert.deepEqual(t.inputSchema.required, ['do']) }
  for (const n of ['guide', 'preflight']) assert.ok(tools.some(t => t.name === n), n)
})
test('guides answer by topic, by package and by a common word', async () => {
  for (const [k, t] of Object.entries(topics())) { assert.ok(t.about && t.text.length > 60, k); for (const q of t.packages) assert.ok(existsSync(join(ROOT, 'engine', q)), `${k}: ${q}`) }
  assert.match((await tool('guide', {})).text, /scenes: /); assert.match((await tool('guide', { topic: 'particles' })).text, /bones vfx describe[\s\S]*vfx/); assert.match((await tool('guide', { topic: 'nav' })).text, /nav/)
  const r = await tool('guide', { topic: 'cooking' }); assert.ok(r.bad); assert.match(r.text, /Do: pick a topic/)
})
test('game descriptions reach the same guide through MCP', async () => {
  const r = await tool('guide', { idea: 'heavy hits, no shake, jump just before landing' })
  assert.ok(!r.bad, r.text)
  assert.match(r.text, /Leave out  Screen shake/)
  assert.match(r.text, /logic.HitStop.hold/)
  assert.match(r.text, /sprite.Feel.buffer/)
  assert.doesNotMatch(r.text, /Camera.kick/)
})
// `share` is for a shell alone: it goes on until somebody stops it.
test('the commands in the guides exist', async () => {
  const { tools } = (await ask('tools/list')).result, text = Object.values(topics()).map(t => t.text).join('\n')
  for (const [, name, action] of text.matchAll(/\bbones ([a-z]+) ([a-z]+)?/g)) { if (name === 'help' || name === 'share') continue; const t = tools.find(t => t.name === name); assert.ok(t, name); const all = t.inputSchema.properties.do?.enum; if (all) assert.ok(all.includes(action), `${name} ${action}`) }
})
test('recording is a tool, and says what it needs', async () => {
  const t = (await ask('tools/list')).result.tools.find(t => t.name === 'record'); assert.ok(t.inputSchema.properties.layers); assert.match((await tool('record', {})).text, /one of game, check and again/)
  assert.ok((await tool('record', { game: 'no_such_game' })).bad); assert.ok((await tool('record', { check: '/etc' })).bad)
})
test('a model, a material and a sound come back as pictures and words', async () => {
  const m = await tool('model', { do: 'look', what: 'games/start_third/assets/crate.txt' }); assert.ok(!m.bad, m.text); assert.match(m.text, /triangles/); assert.equal(m.pictures, 1)
  const c = await tool('model', { do: 'view', what: 'crate', transparent: true, out: 'build/make-test/clear.png' }); assert.ok(!c.bad, c.text); const px = decode(readFileSync(join(dir, 'clear.png'))); assert.equal(px.px[3], 0); assert.equal(px.px[(px.h / 2 * px.w + px.w / 2) * 4 + 3], 255)
  assert.match((await tool('model', { do: 'lods', what: 'crate', transparent: true })).text, /no transparent picture/)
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
  rmSync(join(dir, 'link.png'), { force: true }); symlinkSync('/etc/hostname', join(dir, 'link.png'))
  for (const [art, why] of [['../../../far.png', /line 3: .*outside the project/], ['link.png', /line 3: .*link/], ['none.png', /line 3: there is no file/]]) { const r = await tool('model', { do: 'check', what: recipe('bad.txt', `print=${art} face=top`) }); assert.ok(r.bad, art); assert.match(r.text, why) }
})
test('a scene is checked, edited, and the edit taken back', async () => {
  const f = join(dir, 'a.scene'), text = 'scene a\nentity floor\n  mesh kind=box size=8,0.2,8\nentity crate at=1,0.2,1\n  mesh kind=box size=1,1,1\n'; writeFileSync(f, text); const what = 'build/make-test/a.scene'
  assert.equal((await tool('scene', { do: 'map', what })).pictures, 1); const e = await tool('scene', { do: 'edit', what, say: 'move crate by 2,0,0' }); assert.ok(!e.bad, e.text); assert.match(readFileSync(f, 'utf8'), /3,0\.2,1/)
  assert.ok((await tool('scene', { do: 'edit', what, say: 'move nobody by 1,0,0' })).bad); const now = readFileSync(f, 'utf8')
  writeFileSync(f, now + '\n'); const r = await tool('scene', { do: 'undo', what }); assert.ok(r.bad); assert.match(r.text, /changed by somebody else/); writeFileSync(f, now)
  assert.ok(!(await tool('scene', { do: 'undo', what })).bad); assert.equal(readFileSync(f, 'utf8'), text); assert.ok(!(await tool('scene', { do: 'redo', what })).bad); assert.equal(readFileSync(f, 'utf8'), now)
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
test('nothing is written outside the places for assets, and refusals help', async () => {
  for (const save of ['engine/kit/a.wav', '../a.wav', 'games/start_third/start_third.wav', '/tmp/a.wav']) { const r = await tool('sound', { do: 'render', what: 'coin', save }); assert.ok(r.bad, save); assert.match(r.text, /not a place|outside/); assert.ok(!existsSync(join(ROOT, save))) }
  for (const [n, a, re] of [['model', { do: 'look', what: 'no_such_model' }, /no model/], ['model', { do: 'look' }, /needs what/], ['scene', { do: 'check', what: 'build' }, /no game/], ['vfx', { do: 'describe' }, /needs say/], ['town', { do: 'burn' }, /must be one of/], ['preflight', { game: 'start_third', only: 'soul' }, /no part/]]) { const r = await tool(n, a); assert.ok(r.bad, n); assert.match(r.text, re) }
})
test('preflight lists each flickering model once', () => { const l = '[model] crate flickers: a and b lie in one plane'; assert.deepEqual(flickering(`fps 60\n${l}\n${l}`), ['crate flickers: a and b lie in one plane']); assert.equal(flickering(Array.from({ length: 20 }, (_, i) => `[model] m${i} flickers: x`).join('\n')).length, 13) })
test('preflight finds what a game names', () => { const n = named('start_third'); assert.ok(n.files.includes('well.txt')); assert.ok(n.sounds.some(([k, w]) => k === 'step' && /gravel/.test(w))) })
test('a character comes from words, is drawn, checked, and a slip is named with its line', async () => {
  const who = 'look facet\nhair crop\nwear tshirt color=teal\nwear jeans', c = args => tool('character', args)
  const s = await c({ do: 'sheet', what: who, view: 'three:2,portrait', out: 'build/make-test/who.png' }); assert.ok(!s.bad, s.text); assert.equal(s.pictures, 1)
  assert.match((await c({ do: 'check', what: who, move: 'idle' })).text, /triangles near, middle and far, \d+ joints, [\d.]+ m, 7\.\d heads tall/)
  const slip = await c({ do: 'sheet', what: 'look facet\nhair cropp' }); assert.ok(slip.bad); assert.match(slip.text, /line 2, "hair cropp".*did you mean "crop"/)
  assert.match((await c({ do: 'words', what: 'belt' })).text, /buckle=/); assert.match((await c({ do: 'list', look: 'painted' })).text, /wardrobe \(wear NAME\):.*tunic/)
  const r = await c({ do: 'random', what: '2', look: 'facet', seed: 5, save: 'build/make-test/folk.txt' }); assert.ok(!r.bad, r.text); assert.equal(r.pictures, 1); assert.match(readFileSync(join(dir, 'folk.txt'), 'utf8'), /=== [\s\S]*look facet[\s\S]*=== /)
  assert.match((await c({ do: 'text', what: 'ranger' })).text, /cloak/); assert.ok((await c({ do: 'film', what: 'nobody_here' })).bad)
})
test('a character leaves as a file and is taken in again under other names', async () => {
  const c = args => tool('character', args), glb = 'build/make-test/guest.glb', e = await c({ do: 'export', what: 'look facet\nhair crop\nwear tshirt\nwear jeans', move: 'wave', save: glb }); assert.ok(!e.bad, e.text); assert.match(e.text, /1 clips/)
  // As another program would name and scale it.
  const f = join(dir, 'guest.glb'), b = readFileSync(f), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n)), other = { arm: 'Arm', fore: 'ForeArm', hand: 'Hand', thigh: 'UpLeg', shin: 'Leg', foot: 'Foot', clavicle: 'Shoulder' }
  for (const q of j.nodes) { const m = /^(.*)_([lr])$/.exec(q.name); if (m) q.name = `rig:${m[2] === 'l' ? 'Left' : 'Right'}${other[m[1]] ?? m[1]}` } const s = j.scenes[0]; j.nodes.push({ name: 'Armature', scale: [100, 100, 100], children: s.nodes }); s.nodes = [j.nodes.length - 1]
  const t = Buffer.from(JSON.stringify(j).padEnd(Math.ceil(Buffer.byteLength(JSON.stringify(j)) / 4) * 4)), h = Buffer.from(b.subarray(0, 20)); h.writeUInt32LE(b.length - n + t.length, 8); h.writeUInt32LE(t.length, 12); writeFileSync(f, Buffer.concat([h, t, b.subarray(20 + n)]))
  const a = await c({ do: 'adopt', what: glb, save: 'build/make-test/guest.map', out: 'build/make-test/guest.png' }); assert.ok(!a.bad, a.text); assert.equal(a.pictures, 1); assert.match(a.text, /centimetres/); assert.match(a.text, /its own clips: wave/)
  const l = await c({ do: 'film', what: 'wayfarer', move: glb, frames: 2, out: 'build/make-test/learned.png' }); assert.ok(!l.bad, l.text); assert.match(l.text, /moves of the file: wave/); assert.match((await c({ do: 'film', what: 'wayfarer', move: `${glb}:wive` })).text, /there are wave/)
  const map = join(dir, 'guest.map'); assert.match(readFileSync(map, 'utf8'), /^arm_l = rig:LeftArm$/m); writeFileSync(map, 'arm_l = rig:LeftArmm\n')
  const wrong = await c({ do: 'sheet', what: glb, view: 'three' }); assert.ok(wrong.bad); assert.match(wrong.text, /line 1 of the table.*did you mean "rig:LeftArm"/)
})
test('a new character is a game that compiles', async () => {
  const g = 'make_test_hero', d = join(ROOT, 'games', g); assert.ok(!existsSync(d)); try {
    const n = await tool('character', { do: 'new', what: g, look: 'painted' }); assert.ok(!n.bad, n.text); assert.match(readFileSync(join(d, 'hero.blood'), 'utf8'), /look painted/); assert.ok(!(await tool('check', {})).bad)
    assert.ok((await tool('character', { do: 'new', what: g })).bad)
  } finally { rmSync(d, { recursive: true, force: true }) }
})
test('scenes may hold the blocks of the organs a game uses', async () => {
  const r = await tool('scene', { do: 'check', what: 'games/lakeside/assets/lake.scene' }); assert.ok(!r.bad, r.text); assert.doesNotMatch(r.text, /not a block/); assert.match(r.text, /0 errors/)
  assert.match((await tool('scene', { do: 'blocks', what: 'lakeside' })).text, /fishing_spot/); assert.doesNotMatch((await tool('scene', { do: 'blocks' })).text, /fishing_spot/)
})
test('organs are listed with what they may touch, and refusals say what to do', async () => {
  assert.match((await tool('organ', { do: 'list' })).text, /weather[\s\S]*used by[\s\S]*may touch/); const r = await tool('organ', { do: 'remove', what: 'nothing_like_it' }); assert.ok(r.bad); assert.match(r.text, /Do: bones organ list/)
})
test('2D art is shown, checked and packed, and a wrong file says what to do', async () => {
  const hero = 'games/show_sprites/assets/hero.aseprite', s = await tool('sprite', { do: 'show', what: hero }); assert.ok(!s.bad, s.text); assert.equal(s.pictures, 1); assert.match(s.text, /clip run: 8 pictures[\s\S]*step@3/)
  const c = await tool('sprite', { do: 'check', what: 'show_sprites' }); assert.ok(!c.bad, c.text); assert.match(c.text, /village\.tmx: 120 x 17 cells/); assert.match(c.text, /moth\.clips/)
  const p = await tool('sprite', { do: 'pack', what: `${hero},games/show_sprites/assets/fox.aseprite`, save: 'build/make-test/all.png' }); assert.ok(!p.bad, p.text); assert.ok(existsSync(join(dir, 'all.json')))
  assert.ok(!(await tool('sprite', { do: 'show', what: 'build/make-test/all.json' })).bad)
  writeFileSync(join(dir, 'a.aseprite'), 'no'); const r = await tool('sprite', { do: 'check', what: 'build/make-test/a.aseprite' }); assert.ok(r.bad); assert.match(r.text, /a\.aseprite/)
  assert.match((await tool('sprite', { do: 'show', what: 'build/none.png' })).text, /no file/); assert.match((await tool('sprite', { do: 'pack', what: hero, save: 'games/a.png' })).text, /not a place/)
})
