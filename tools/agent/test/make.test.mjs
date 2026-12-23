// node --test --test-force-exit tools/agent/test/make.test.mjs: the creation tools over the protocol. Needs no display.
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { createInterface } from 'node:readline'
import { ROOT } from '../core.mjs'
import { named, flickering } from '../preflight.mjs'
import { topics } from '../guide.mjs'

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
test('the commands in the guides exist', async () => {
  const { tools } = (await ask('tools/list')).result, text = Object.values(topics()).map(t => t.text).join('\n')
  for (const [, name, action] of text.matchAll(/\bbones ([a-z]+) ([a-z]+)?/g)) { if (name === 'help') continue; const t = tools.find(t => t.name === name); assert.ok(t, name); const all = t.inputSchema.properties.do?.enum; if (all) assert.ok(all.includes(action), `${name} ${action}`) }
})
test('recording is a tool, and says what it needs', async () => {
  const t = (await ask('tools/list')).result.tools.find(t => t.name === 'record'); assert.ok(t.inputSchema.properties.layers); assert.match((await tool('record', {})).text, /one of game, check and again/)
  assert.ok((await tool('record', { game: 'no_such_game' })).bad); assert.ok((await tool('record', { check: '/etc' })).bad)
})
test('a model, a material and a sound come back as pictures and words', async () => {
  const m = await tool('model', { do: 'look', what: 'games/start_third/assets/crate.txt' }); assert.ok(!m.bad, m.text); assert.match(m.text, /triangles/); assert.equal(m.pictures, 1)
  const a = await tool('mat', { do: 'show', what: 'old mossy brick', size: 64, save: 'build/make-test/a.mat' }); assert.ok(!a.bad, a.text); assert.equal(a.pictures, 1)
  assert.ok(!(await tool('mat', { do: 'show', what: 'build/make-test/a.mat', size: 64 })).bad)
  const s = await tool('sound', { do: 'render', what: 'heavy wooden door slams', save: 'build/make-test/a.wav' }); assert.match(s.text, /LUFS/); assert.equal(s.pictures, 1); assert.match((await tool('sound', { do: 'analyse', what: 'build/make-test/a.wav' })).text, /problems/)
})
test('a scene is checked, edited, and the edit taken back', async () => {
  const f = join(dir, 'a.scene'), text = 'scene a\nentity floor\n  mesh kind=box size=8,0.2,8\nentity crate at=1,0.2,1\n  mesh kind=box size=1,1,1\n'; writeFileSync(f, text); const what = 'build/make-test/a.scene'
  assert.equal((await tool('scene', { do: 'map', what })).pictures, 1); const e = await tool('scene', { do: 'edit', what, say: 'move crate by 2,0,0' }); assert.ok(!e.bad, e.text); assert.match(readFileSync(f, 'utf8'), /3,0\.2,1/)
  assert.ok((await tool('scene', { do: 'edit', what, say: 'move nobody by 1,0,0' })).bad); const now = readFileSync(f, 'utf8')
  writeFileSync(f, now + '\n'); const r = await tool('scene', { do: 'undo', what }); assert.ok(r.bad); assert.match(r.text, /changed by somebody else/); writeFileSync(f, now)
  assert.ok(!(await tool('scene', { do: 'undo', what })).bad); assert.equal(readFileSync(f, 'utf8'), text); assert.ok(!(await tool('scene', { do: 'redo', what })).bad); assert.equal(readFileSync(f, 'utf8'), now)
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
