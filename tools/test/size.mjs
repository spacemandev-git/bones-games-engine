// node tools/test/size.mjs [GAME…]: builds games for browsers and fails when one is a tenth larger than it was, so that no engine change makes every
// download longer unseen. Larger on purpose? Say so in the change log and write the new number here; smaller by a tenth asks for that too.
// Then what keeps parts of the engine out of a game (tools/wasm/held.mjs) against small games of its own, and what takes the comments out of shaders (tools/wasm/lean.mjs).
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, statSync, rmSync } from 'node:fs'; import { spawn } from 'node:child_process'; import { tmpdir } from 'node:os'; import { join, dirname } from 'node:path'
import { PARTS, named } from '../wasm/held.mjs'; import { shader, lean, seeks } from '../wasm/lean.mjs'
/** Thousands of bytes of game.wasm. */
const WAS = { start_race: 3691, start_third: 7368, start_first: 6554, start_side: 6558, start_top: 10511, start_party: 8153, starter: 5165, show_players: 6888, start_tiles: 1930, start_boat: 3575 }
const bad = [], fail = s => { bad.push(s); console.error(`size: ${s}`) }

const home = mkdtempSync(join(tmpdir(), 'bones-size-'))
try {
  const game = (name, files, deps = '') => { for (const [f, text] of Object.entries({ 'package.blood': `Package { name: "${name}", deps: [${deps}] }`, ...files })) { const p = join(home, 'games', name, f); mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, text) } }
  const expect = (name, want) => { const got = Object.keys(PARTS).filter(p => named(name, home)[p]).join(' '); if (got !== want) fail(`held.mjs keeps "${got}" for ${name}, not "${want}"`) }
  game('bare', { 'bare.blood': '// a building, npc, x.glb in a comment\nfn main() {}', 'bare_tests.blood': 'let s = "vehicle name=truck"' })
  expect('bare', '')
  game('level', { 'assets/a.scene': 'entity a\n  building kind=house\n  npc who=smith-1\n', 'assets/bell.WAV': '' })
  expect('level', 'houses people sounds making dressing')
  game('code', { 'main.blood': 'let s = "entity b\\n  vehicle name=truck"; let m = "tower.glb"; let h = town.House { kind: "castle", ruined: 0.5 }' })
  expect('code', 'castles ruined wheels models making')
  game('parts', { 'main.blood': '' }, 'Dep { name: "code" }'); expect('parts', 'castles ruined wheels models making')
  game('folder', { 'package.blood': 'Package { name: "inside" }', 'main.blood': 'let s = "npc"' }); game('named', { 'main.blood': '' }, 'Dep { name: "inside" }'); expect('named', 'people dressing')
  game('sport', { 'contest.blood': 'let s = "vehicle name=truck"', 'tests.blood': 'let s = "npc"' }); expect('sport', 'wheels')
  // What draws scenes is compiled at the start unless no file opens one: each way to open one has to count.
  game('tiles', { 'main.blood': 'fn show(n: u32) {}\nif k.app.frame > 2 { k.show_flat(mut c) }' }); expect('tiles', '')
  for (const [i, way] of ['k.show()', 'kit.Kit.show(mut k)', 'let c = k.open_view(v)', 'let c = k.open_scene()', 'land.show(mut k)', 'let f = k.frame', 'gfx.Frame.new()'].entries()) { game(`scene${i}`, { 'main.blood': way }); expect(`scene${i}`, 'scenes') }
  for (const [g, has] of [['start_tiles', false], ['show_sprites', false], ['start_side', true], ['start_top', true], ['show_worlds', true]]) if (!!named(g).scenes !== has) fail(`held.mjs ${has ? 'takes' : 'does not take'} ${g} for a 2D game: ${named(g).scenes}`)
  expect('elsewhere', Object.keys(PARTS).join(' '))
  game('mods', { 'assets/grafts/list.txt': '' }); expect('mods', Object.keys(PARTS).filter(p => p !== 'serif' && p !== 'heavy').join(' '))
  // Letters come as files when they are drawn after all; these are the ways to have them in the game from the start.
  for (const [i, [code, parts]] of [['font: ui.BOLD, size: 3.0', ''], ['font: 1', ''], ['font: ui.SERIF', 'serif'], ['let d = draw.pictures(text, "")?', 'serif heavy'], ['draw.paint_in(r, s, c)', 'serif heavy'], ['g.draw.paint(1)', ''], ['theme: "Parchment"', 'serif'], ['theme: "Redline"', 'heavy'], ['letters: "Parchment"', ''], ['font: 2', 'heavy'], ['font: pick(k)', 'serif heavy'], ['ui.themes()', 'serif heavy'],
    ['let c = style.Choice {}', 'styles'], ['style.gather(t)', 'styles'], ['model.build(r) // art=x', ''], ['let m = k.model(r, "")', 'making'], ['g.k.models.ask(mut b, mut s, m)', 'making'], ['let t = Track.build(mut k)\nfn Track.build(mut k: kit.Kit) {}\na.entity("rival", at)', ''], ['kit.Kit.model(mut k, R, "")', 'making'], ['k.actor(n, o)', 'dressing']].entries()) { game(`word${i}`, { 'main.blood': code }); expect(`word${i}`, parts) }
  game('staged', { 'main.blood': 'let m = s.build(R, "")' }, 'Dep { name: "stage" }'); expect('staged', 'making')
  game('theme', { 'main.blood': '', 'assets/own.txt': 'theme Mine\nstrong 3\ndisplay 1\n' }); expect('theme', 'serif')
} finally { rmSync(home, { recursive: true }) }

// Comments: what goes, what stays, and nothing moves.
{ const same = (what, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) fail(`lean.mjs: ${what}: ${JSON.stringify(got)}, not ${JSON.stringify(want)}`) }, b = n => ' '.repeat(n)
  same('a comment', lean('a; // b\n// c\nd'), `a; ${b(4)}\n${b(4)}\nd`)
  same('a block, one inside the other, over two lines', lean('a /* b /* // c */\n d */ e // f\n}'), `a ${b(15)}\n${b(5)} e ${b(4)}\n}`)
  same('marks that host.js reads', lean('//#later fs\n  //#more\nx // y\n  //#end\n'), `//#later fs\n  //#more\nx ${b(4)}\n  //#end\n`)
  same('a comment that ends the text, which may be another text too', lean('a; // b\n} // see below'), `a; ${b(4)}\n} // see below`)
  same('a block that never ends', lean('a; // b\n/* c'), `a; ${b(4)}\n/* c`)
  same('a comment that code looks for', lean('x // glow here\ny // other\n', ['// glow here']), `x // glow here\ny ${b(8)}\n`)
  same('what is looked for', seeks('let a = wgsl.replace("// my\\n", "x")\nlet b = "${t.split("  // cut").len()}"\nconst AT: str = "PUT_HERE"\nt.replace(AT, "y")\nt.find("hand")\n// t.replace("// no")\nlet u = "https://x.org"\n"""\n// nor this\n"""').sort(), ['  // cut', '// my', 'PUT_HERE'])
  for (const [t, is] of [['@fragment fn f() {}', true], ['fn half(x: f32) -> f32 { return x * 0.5; } // half', true], ['fn half(x: f32) -> f32 { x * 0.5 } // Blood, on a page about Blood', false], ['see https://bones.example // or not', false], ['entity a // a scene\n  at 1 2 3;', false]]) same(`a shader? ${t}`, shader(t), is) }

const asked = process.argv.slice(2), odd = asked.filter(g => !WAS[g]); if (odd.length) { console.error(`size: no number for ${odd.join(', ')}; there are ${Object.keys(WAS).join(', ')}`); process.exit(2) }
const left = asked.length ? asked : Object.keys(WAS)
// Each lane has a store of its own: builds in one store cancel each other, and other suites build at the same time.
const build = (g, out, env) => new Promise(done => { let said = ''; const p = spawn('tools/build-web.sh', [g, out], { env }); for (const s of [p.stdout, p.stderr]) s.on('data', d => said += d); p.on('close', code => done([code, said])) })
const next = async lane => { const env = { ...process.env, BONES_THREADS: '0', BONES_STORE: `size-${lane}` }; delete env.BONES_WITHOUT
  for (let g; (g = left.shift());) {
  const out = `build/test/size/${g}`, [code, said] = await build(g, out, env)
  if (code) { fail(`${g} does not build:\n${said}`); continue }
  const talk = readFileSync(`${out}/game.wasm`, 'latin1').split('\0').filter(t => shader(t) && /\/\/(?!#)[^\n]*\n/.test(t)); if (talk.length) fail(`${g} has ${talk.length} shaders with comments, one with ${/\/\/(?!#).*/.exec(talk[0])[0].slice(0, 80)}`)
  const now = Math.round(statSync(`${out}/game.wasm`).size / 1000), by = now / WAS[g] - 1, sum = `${g} has ${now} kB of wasm, ${Math.abs(by * 100).toFixed(1)} % ${by < 0 ? 'less' : 'more'} than the ${WAS[g]} kB in tools/test/size.mjs`
  if (by > 0.1) fail(`${sum}. If Blood is a new one, "node tools/wasm/held.mjs --make" comes first; else see docs/PERFORMANCE.md, Size`)
  else if (by < -0.1) fail(`${sum}. Good: write the new number there`)
  else console.log(sum)
} }
await Promise.all([1, 2, 3].map(next))
// A scene that names its first house changes no code, only the list of parts. The game must be linked again for it. The same shows whether a part is asked for in a way that
// the linker can answer: Blood keeps a function that only one of its objects calls inside that object, where held/PART.o never comes in its place.
if (!asked.length) { const env = { ...process.env, BONES_THREADS: '0', BONES_STORE: 'size-1' }, out = 'build/test/size/parts'
  for (const [g, parts, what] of [['start_side', 'houses castles', 'houses'], ['start_tiles', 'scenes', 'scenes'], ['start_boat', 'making dressing', 'making'], ['start_boat', 'dressing', 'dressing']]) { const sizes = []
    for (const without of [parts, '']) { const [code, said] = await build(g, out, { ...env, BONES_WITHOUT: without }); if (code) fail(`${g} does not build:\n${said}`); else sizes.push(statSync(`${out}/game.wasm`).size) }
    if (!(sizes[1] > sizes[0])) fail(`${g} with ${what} has ${sizes[1]} bytes, without them ${sizes[0]}: an old file came back, or only one object asks for held.${parts.split(' ')[0]}`) } }
console.log(bad.length ? `size: ${bad.length} wrong` : 'size: ok'); process.exit(bad.length ? 1 : 0)
