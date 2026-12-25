// node --test --test-force-exit tools/agent/test/style.test.mjs: art styles over the protocol. A small game has a cyberpunk map, a
// medieval deck and the troops of two factions; its styles.txt changes, and only what it is about may change with it.
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync, rmSync, copyFileSync } from 'node:fs'
import { join } from 'node:path'
import { createInterface } from 'node:readline'
import { ROOT } from '../core.mjs'
import { decode } from '../png.mjs'

const game = `test_styles_${process.pid}`, home = join(ROOT, 'games', game), assets = join(home, 'assets'), own = `games/${game}`, tmp = join(ROOT, 'build/style-test'), wait = new Map(); let p, id = 0
const ask = (method, params) => new Promise(ok => { wait.set(++id, ok); p.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n') })
const tool = async (name, args) => { const r = (await ask('tools/call', { name, arguments: args })).result; return { bad: r.isError, text: r.content[0].text, pictures: r.content.filter(c => c.type === 'image').length } }
const good = async (name, args) => { const r = await tool(name, args); assert.ok(!r.bad, r.text); return r }
const project = lines => writeFileSync(join(assets, 'styles.txt'), lines.join('\n') + '\n')
const sums = () => Object.fromEntries(readdirSync(assets, { recursive: true }).filter(f => /\.(png|json|glb)$/.test(f)).sort().map(f => [f.replaceAll('\\', '/'), createHash('sha256').update(readFileSync(join(assets, f))).digest('hex')]))
const changed = (a, b) => Object.keys(b).filter(f => a[f] !== b[f])
const extras = f => { const b = readFileSync(f); return JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12))).asset.extras }
/// Makes every picture and model of the game again, each into its own collection.
async function make() {
  await good('sprite', { do: 'draw', what: `${own}/art/city.draw`, save: `${own}/assets/maps/city.png` })
  await good('sprite', { do: 'draw', what: `${own}/art/deck.draw`, save: `${own}/assets/cards/deck.png` })
  for (const side of ['red', 'blue']) {
    await good('model', { do: 'export', what: `${own}/art/troops.txt`, with: 'n=3', save: `${own}/assets/units/${side}/three.glb` })
    await good('model', { do: 'view', what: `${own}/art/troops.txt`, variants: `${own}/art/troops.list`, size: '38', transparent: true, view: '20 40', save: `${own}/assets/units/${side}/troops.png` })
  }
  return sums()
}
const COMIC = ['default comic-ink', 'units/red/* comic-ink main=#d8343f second=#8f1d2c', 'units/blue/* comic-ink main=#2f7de0 second=#1d4a8f']
/// The part of a sheet that belongs to one name.
function cut(file, name) { const s = decode(readFileSync(file)), f = JSON.parse(readFileSync(file.replace('.png', '.json'))).frames[name].frame, out = []; for (let y = 0; y < f.h; y++) out.push(s.px.subarray(((f.y + y) * s.w + f.x) * 4, ((f.y + y) * s.w + f.x + f.w) * 4)); return { ...f, px: Buffer.concat(out) } }

before(async () => {
  assert.ok(!existsSync(home)); mkdirSync(join(home, 'art'), { recursive: true }); mkdirSync(join(assets, 'styles'), { recursive: true }); mkdirSync(tmp, { recursive: true })
  writeFileSync(join(home, 'package.blood'), `/// A game for one test.\nPackage {\n    name: "${game}"\n    entry: "${game}.main"\n}\n`); writeFileSync(join(home, 'main.blood'), `namespace ${game}\n\nfn main() {}\n`)
  for (const f of ['city.draw', 'deck.draw', 'troops.txt']) copyFileSync(join(ROOT, 'tools/agent/test/styles', f), join(home, 'art', f)); writeFileSync(join(home, 'art/troops.list'), 'one n=1\nthree n=3\n')
  p = spawn(join(ROOT, 'tools/bones'), ['mcp'], { stdio: ['pipe', 'pipe', 'inherit'] }); createInterface(p.stdout).on('line', l => { const m = JSON.parse(l); wait.get(m.id)?.(m) })
  await ask('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'test', version: '1' } })
})
after(() => { p.stdin.end(); rmSync(home, { recursive: true, force: true }); rmSync(tmp, { recursive: true, force: true }) })

test('one collection takes another style, and nothing else changes by a byte', async () => {
  project(COMIC); const comic = await make(); assert.ok(Object.keys(comic).length >= 10, Object.keys(comic).join())
  assert.deepEqual(await make(), comic, 'the same files again')
  assert.equal(JSON.parse(readFileSync(join(assets, 'units/red/troops.json'))).meta.image, 'troops.png')
  const card = n => cut(join(assets, 'cards/deck.png'), n), before = card('cross-3').px
  project([COMIC[0], 'cards/* cut-paper', ...COMIC.slice(1)]); const paper = await make()
  assert.deepEqual(changed(comic, paper), ['cards/deck.json', 'cards/deck.png']); assert.ok(!card('cross-3').px.equals(before)); assert.ok(!card('back-battle').px.equals(card('back-fate').px))
  assert.equal(JSON.parse(readFileSync(join(assets, 'cards/deck.json'))).meta.style.id, 'cut-paper'); assert.equal(JSON.parse(readFileSync(join(assets, 'maps/city.json'))).meta.style.id, 'comic-ink')
  // Then one player takes another style.
  project([COMIC[0], 'cards/* cut-paper', 'units/red/* low-poly main=#d8343f', COMIC[2]]); const low = await make(), of = changed(paper, low)
  assert.ok(of.length >= 2 && of.every(f => f.startsWith('units/red/')), of.join())
  for (const side of ['red', 'blue']) { const [one, three] = ['one', 'three'].map(n => cut(join(assets, `units/${side}/troops.png`), n)); assert.ok(one.w <= 38 && one.h <= 38); assert.ok(!one.px.equals(three.px)) }
  assert.deepEqual([extras(join(assets, 'units/red/three.glb')).style.id, extras(join(assets, 'units/blue/three.glb')).style.id], ['low-poly', 'comic-ink'])
  const blue = extras(join(assets, 'units/blue/three.glb')).style; assert.equal(blue.own.main, '#2f7de0'); assert.ok(blue.shader.includes('silhouette line'), JSON.stringify(blue))
})
test('without a style the bytes are those of a game that has no styles.txt', async () => {
  const f = `build/style-test/plain.draw`; writeFileSync(join(ROOT, f), 'picture p view=(20,20) size=40\na: circle 8 at=(10,10) #c02030\n')
  await good('sprite', { do: 'draw', what: f, save: 'build/style-test/a.png' }); await good('sprite', { do: 'draw', what: f, style: 'none', save: 'build/style-test/b.png' }); assert.ok(readFileSync(join(tmp, 'a.png')).equals(readFileSync(join(tmp, 'b.png'))))
  assert.equal(JSON.parse(readFileSync(join(tmp, 'a.json'))).meta.style, undefined)
  const r = await good('sprite', { do: 'draw', what: f, style: 'comic-ink contour=2', save: 'build/style-test/c.png' }); assert.match(r.text, /style comic-ink@1 with contour=2 \(command\)/); assert.ok(!readFileSync(join(tmp, 'a.png')).equals(readFileSync(join(tmp, 'c.png'))))
})
test('styles are listed in short, shown, seen side by side, and explained', async () => {
  const l = (await good('style', { do: 'list' })).text; for (const n of ['comic-ink', 'cut-paper', 'low-poly']) assert.match(l, new RegExp(`^${n}@\\d+  2d 3d.*: .+$`, 'm')); assert.ok(l.length < 900, l)
  assert.match((await good('style', { do: 'show', what: 'comic-ink contour=2' })).text, /main=#[\s\S]*in a model file: .*needs a shader/)
  const s = await good('style', { do: 'sheet', what: 'cut-paper', out: 'build/style-test/sheet.png' }); assert.equal(s.pictures, 1)
  assert.match((await good('style', { do: 'guide', what: 'make' })).text, /bones style check/); assert.match((await good('guide', { topic: 'comic' })).text, /styles\.txt/)
})
test('a style of the game counts there, and mistakes say what to do', async () => {
  const mine = (await good('style', { do: 'show', what: 'cut-paper' })).text.split('\nin a drawing:')[0].replace('style cut-paper version=1', 'style felt version=1'); writeFileSync(join(assets, 'styles/felt.style'), mine)
  await good('style', { do: 'check', what: `${own}/assets/styles/felt.style` }); assert.match((await good('style', { do: 'list', game })).text, /^felt@1/m); assert.doesNotMatch((await good('style', { do: 'list' })).text, /felt/)
  project(['default felt', 'cards/* cut-papr']); const r = await tool('style', { do: 'check', what: `${own}/assets/styles.txt` }); assert.ok(r.bad); assert.match(r.text, /cards\/\*: there is no style `cut-papr`; did you mean `cut-paper`/)
  const d = await tool('sprite', { do: 'draw', what: `${own}/art/deck.draw`, style: 'comic' }); assert.ok(d.bad); assert.match(d.text, /no style `comic`/)
  const e = await tool('model', { do: 'look', what: `${own}/art/troops.txt`, style: 'comic-ink line=99' }); assert.ok(e.bad); assert.match(e.text, /line is a number from 0 to 12/)
  writeFileSync(join(assets, 'styles/felt.style'), mine.replace('shadow=soft', 'shadw=soft')); const b = await tool('style', { do: 'check', what: `${own}/assets/styles/felt.style` }); assert.ok(b.bad); assert.match(b.text, /line \d+: a style has no setting `shadw`; did you mean/)
})
