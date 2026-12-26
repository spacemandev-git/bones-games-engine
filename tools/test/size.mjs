// node tools/test/size.mjs [GAME…]: builds games for browsers and fails when one is a tenth larger than it was, so that no engine change makes every
// download longer unseen. Larger on purpose? Say so in the change log and write the new number here; smaller by a tenth asks for that too.
// Then what keeps parts of the engine out of a game (tools/wasm/held.mjs) against small games of its own.
import { mkdtempSync, mkdirSync, writeFileSync, statSync, rmSync } from 'node:fs'; import { spawn } from 'node:child_process'; import { tmpdir } from 'node:os'; import { join, dirname } from 'node:path'
import { PARTS, named } from '../wasm/held.mjs'
/** Thousands of bytes of game.wasm. */
const WAS = { start_third: 7406, start_first: 6575, start_side: 6574, start_top: 10745, start_party: 8158, starter: 5196, show_players: 6976, start_tiles: 2045 }
const bad = [], fail = s => { bad.push(s); console.error(`size: ${s}`) }

const home = mkdtempSync(join(tmpdir(), 'bones-size-'))
try {
  const game = (name, files, deps = '') => { for (const [f, text] of Object.entries({ 'package.blood': `Package { name: "${name}", deps: [${deps}] }`, ...files })) { const p = join(home, 'games', name, f); mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, text) } }
  const expect = (name, want) => { const got = Object.keys(PARTS).filter(p => named(name, home)[p]).join(' '); if (got !== want) fail(`held.mjs keeps "${got}" for ${name}, not "${want}"`) }
  game('bare', { 'bare.blood': '// a building, npc, x.glb in a comment\nfn main() {}', 'bare_tests.blood': 'let s = "vehicle name=truck"' })
  expect('bare', '')
  game('level', { 'assets/a.scene': 'entity a\n  building kind=house\n  npc who=smith-1\n', 'assets/bell.WAV': '' })
  expect('level', 'houses people actors sounds')
  game('code', { 'main.blood': 'let s = "entity b\\n  vehicle name=truck"; let m = "tower.glb"; let h = town.House { kind: "castle", ruined: 0.5 }' })
  expect('code', 'castles ruined wheels models')
  game('parts', { 'main.blood': '' }, 'Dep { name: "code" }'); expect('parts', 'castles ruined wheels models')
  game('folder', { 'package.blood': 'Package { name: "inside" }', 'main.blood': 'let s = "npc"' }); game('named', { 'main.blood': '' }, 'Dep { name: "inside" }'); expect('named', 'people actors')
  game('crew', { 'main.blood': 'let a = g.k.actor("ranger", cast.Options {})' }); expect('crew', 'actors')
  game('sport', { 'contest.blood': 'let s = "vehicle name=truck"', 'tests.blood': 'let s = "npc"' }); expect('sport', 'wheels')
  // What draws scenes is compiled at the start unless no file opens one: each way to open one has to count.
  game('tiles', { 'main.blood': 'fn show(n: u32) {}\nif k.app.frame > 2 { k.show_flat(mut c) }' }); expect('tiles', '')
  for (const [i, way] of ['k.show()', 'kit.Kit.show(mut k)', 'let c = k.open_view(v)', 'let c = k.open_scene()', 'land.show(mut k)', 'let f = k.frame', 'gfx.Frame.new()'].entries()) { game(`scene${i}`, { 'main.blood': way }); expect(`scene${i}`, 'scenes') }
  for (const [g, has] of [['start_tiles', false], ['show_sprites', false], ['start_side', true], ['start_top', true], ['show_worlds', true]]) if (!!named(g).scenes !== has) fail(`held.mjs ${has ? 'takes' : 'does not take'} ${g} for a 2D game: ${named(g).scenes}`)
  expect('elsewhere', Object.keys(PARTS).join(' '))
  game('mods', { 'assets/grafts/list.txt': '' }); expect('mods', Object.keys(PARTS).join(' '))
} finally { rmSync(home, { recursive: true }) }

const asked = process.argv.slice(2), odd = asked.filter(g => !WAS[g]); if (odd.length) { console.error(`size: no number for ${odd.join(', ')}; there are ${Object.keys(WAS).join(', ')}`); process.exit(2) }
const left = asked.length ? asked : Object.keys(WAS)
// Each lane has a store of its own: builds in one store cancel each other, and other suites build at the same time.
const build = (g, out, env) => new Promise(done => { let said = ''; const p = spawn('tools/build-web.sh', [g, out], { env }); for (const s of [p.stdout, p.stderr]) s.on('data', d => said += d); p.on('close', code => done([code, said])) })
const next = async lane => { const env = { ...process.env, BONES_THREADS: '0', BONES_STORE: `size-${lane}` }; delete env.BONES_WITHOUT
  for (let g; (g = left.shift());) {
  const out = `build/test/size/${g}`, [code, said] = await build(g, out, env)
  if (code) { fail(`${g} does not build:\n${said}`); continue }
  const now = Math.round(statSync(`${out}/game.wasm`).size / 1000), by = now / WAS[g] - 1, sum = `${g} has ${now} kB of wasm, ${Math.abs(by * 100).toFixed(1)} % ${by < 0 ? 'less' : 'more'} than the ${WAS[g]} kB in tools/test/size.mjs`
  if (by > 0.1) fail(`${sum}. If Blood is a new one, "node tools/wasm/held.mjs --make" comes first; else see docs/PERFORMANCE.md, Size`)
  else if (by < -0.1) fail(`${sum}. Good: write the new number there`)
  else console.log(sum)
} }
await Promise.all([1, 2, 3].map(next))
// A scene that names its first house changes no code, only the list of parts. The game must be linked again for it. The same shows whether a part is asked for in a way that
// the linker can answer: Blood keeps a function that only one of its objects calls inside that object, where held/PART.o never comes in its place.
if (!asked.length) { const env = { ...process.env, BONES_THREADS: '0', BONES_STORE: 'size-1' }, out = 'build/test/size/parts'
  for (const [g, parts, what] of [['start_side', 'houses castles', 'houses'], ['start_tiles', 'scenes', 'scenes']]) { const sizes = []
    for (const without of [parts, '']) { const [code, said] = await build(g, out, { ...env, BONES_WITHOUT: without }); if (code) fail(`${g} does not build:\n${said}`); else sizes.push(statSync(`${out}/game.wasm`).size) }
    if (!(sizes[1] > sizes[0])) fail(`${g} with ${what} has ${sizes[1]} bytes, without them ${sizes[0]}: an old file came back, or only one object asks for held.${parts.split(' ')[0]}`) } }
console.log(bad.length ? `size: ${bad.length} wrong` : 'size: ok'); process.exit(bad.length ? 1 : 0)
