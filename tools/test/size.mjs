// node tools/test/size.mjs [GAME…|kits|parts] [--of=GAME,…]: builds games for browsers and fails when one is a tenth larger than it was, so that no engine change makes every
// download longer unseen. Larger on purpose? Say so in the change log and write the new number here; smaller by a tenth asks for that too.
// `kits` is that, `parts` whether what a game does without (tools/wasm/held.mjs) is really gone from it; without a word both; `--of` leaves out every other game. What needs no build is in tools/test/held.mjs.
import '../windows.mjs'
import { existsSync, readFileSync, statSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import { spawn } from 'node:child_process'; import { shader } from '../wasm/lean.mjs'
/** Thousands of bytes of game.wasm in 0.10. What stays of the growth since 0.9.0, by the join that brought it, measured in start_tiles and start_third:
 *  every game: menus and dialogs for screen readers (20), a phone finds the size of its picture and keeps it (9);
 *  3D games: only what is seen is drawn, plainer when far (63), moves of people with a beginning and an end (12), meadows drawn only where something grows (12), marks, shots and shadows of effects (10),
 *  worlds without air (10), the loading picture of an iPhone stays until all stands (10), what lies nearest is drawn first (32 when it came, less since `sorting` puts it in order).
 *  start_top takes grafts, which may name nearly anything, so it holds most parts. */
const WAS = { start_race: 3849, start_third: 8220, start_first: 6939, start_side: 6958, start_top: 11626, start_party: 8529, starter: 5330, show_players: 7302, start_tiles: 1668, start_boat: 3889, start_rogue: 2247, start_platform: 2160 }
/** How many shaders a phone's first picture waits for (`game.first`, tools/web-first.mjs): an iPhone makes them one after the other. */
const FIRST = { starter: 33, start_boat: 45, start_race: 37, start_side: 33 }
const bad = [], fail = s => { bad.push(s); console.error(`size: ${s}`) }

const args = process.argv.slice(2), of = args.find(a => a.startsWith('--of='))?.slice(5).split(','), only = g => !of || of.includes(g), what = args.filter(a => !a.startsWith('--')), asked = what.filter(w => w !== 'kits' && w !== 'parts'), does = w => !asked.length && (!what.length || what.includes(w)), odd = asked.filter(g => !WAS[g]); if (odd.length) { console.error(`size: no number for ${odd.join(', ')}; there are ${Object.keys(WAS).join(', ')}`); process.exit(2) }
const left = asked.length ? asked : does('kits') ? Object.keys(WAS).filter(only) : []
// Each lane has a store of its own: builds in one store cancel each other, and other suites build at the same time.
const build = (g, out, env) => new Promise(done => { let said = ''; const p = spawn('tools/build-web.sh', [g, out], { env }); for (const s of [p.stdout, p.stderr]) s.on('data', d => said += d); p.on('close', code => done([code, said])) })
const next = async lane => { const env = { ...process.env, BONES_THREADS: '0', BONES_STORE: `size-${lane}` }; delete env.BONES_AGENT; delete env.BONES_WITHOUT
  for (let g; (g = left.shift());) {
  const out = `build/test/size/${g}`, [code, said] = await build(g, out, env)
  if (code) { fail(`${g} does not build:\n${said}`); continue }
  const shaders = readFileSync(`${out}/game.wasm`, 'latin1').split('\0').filter(shader)
  // `bones_lit` is in every 3D scene's shader and in none of the interface's; the length finds what has another name.
  if (['start_tiles', 'start_platform', 'start_rogue'].includes(g)) { const long = shaders.join('').length
    if (shaders.some(t => t.includes('fn bones_lit('))) fail(`${g} carries shaders for a 3D scene`)
    else if (long > 40000) fail(`${g} has ${long} letters of shaders, and a flat game needs at most 40000 (the interface alone is 13000)`) }
  if (FIRST[g] && process.env.BONES_BAKE !== '0') { const n = existsSync(`${out}/game.first`) ? JSON.parse(gunzipSync(readFileSync(`${out}/game.first`))).pipes.length : 0
    if (!n) fail(`${g} has no list of the shaders of its first picture`); else if (n > FIRST[g] + 1) fail(`the first picture of ${g} waits for ${n} shaders on a phone, and ${FIRST[g]} were enough: what comes late asks rhi.ready or is marked //#later`) }
  const talk = shaders.filter(t => /\/\/(?!#)[^\n]*\n/.test(t)); if (talk.length) fail(`${g} has ${talk.length} shaders with comments, one with ${/\/\/(?!#).*/.exec(talk[0])[0].slice(0, 80)}`)
  const now = Math.round(statSync(`${out}/game.wasm`).size / 1000), by = now / WAS[g] - 1, sum = `${g} has ${now} kB of wasm, ${Math.abs(by * 100).toFixed(1)} % ${by < 0 ? 'less' : 'more'} than the ${WAS[g]} kB in tools/test/size.mjs`
  if (by > 0.1) fail(`${sum}. If Blood is a new one, "node tools/wasm/held.mjs --make" comes first; else see docs/PERFORMANCE.md, Size`)
  else if (by < -0.1) fail(`${sum}. Good: write the new number there`)
  else console.log(sum)
} }
await Promise.all([1, 2, 3].map(next))
// A scene that names its first house changes no code, only the list of parts. The game must be linked again for it. The same shows whether a part is asked for in a way that
// the linker can answer: Blood keeps a function that only one of its objects calls inside that object, where held/PART.o never comes in its place.
/** The games of the second half, each with the parts it is built without and the word for them. Two lanes, each with a store and a folder of its own; a game stays in one, and is built whole only once there. */
const PARTS = { start_tiles: [['scenes', 'scenes']], starter: [['facets', 'facets']], start_third: [['tuning link', 'tuning'], ['beings', 'beings'], ['streams', 'streams'], ['tunes', 'tunes'], ['reveals', 'reveals']], start_side: [['houses castles', 'houses'], ['takes', 'takes'], ['woods', 'plants'], ['space', 'space']],
  start_boat: [['making dressing', 'making'], ['dressing', 'dressing']], gltf_demo: [['packs', 'packs'], ['obj ply', 'obj']] }
const gone = async (lane, todo) => { const env = { ...process.env, BONES_THREADS: '0', BONES_STORE: `parts-${lane}` }, out = `build/test/size/parts-${lane}`; let last = null
  /** The program as it is built with these settings, or null. No two builds after one another in this folder may be the same: then an old file came back. */
  const wasm = async (g, own) => { const [code, said] = await build(g, out, { ...env, ...own }); if (code) { fail(`${g} does not build:\n${said}`); return null }
    const b = readFileSync(`${out}/game.wasm`); if (last?.equals(b)) fail(`${g} with ${JSON.stringify(own)} is what was built before it: an old file came back`); return last = b }
  for (let g; (g = todo.shift());) {
    // A second build in the same folder must change both the imports and the explanation a driver gets.
    if (g === 'start_tiles') { let plain = 0
      for (const on of [false, true]) { const b = await wasm(g, { BONES_AGENT: on ? '1' : '0', BONES_WITHOUT: undefined }); if (!b) continue
        const names = WebAssembly.Module.imports(new WebAssembly.Module(b)).map(i => i.name)
        if (['bones_plat_link_recv', 'bones_plat_link_send'].some(k => names.includes(k) !== on)) fail(`tool imports with BONES_AGENT=${+on}`)
        if (readFileSync(`${out}/host.js`, 'utf8').includes('BONES_AGENT=1 tools/build-web.sh start_tiles') === on) fail(`link advice with BONES_AGENT=${+on}`)
        if (!on) plain = b.length; else if (b.length < plain + 50000) fail('the tool link no longer leaves the player build') } }
    const whole = (await wasm(g, { BONES_WITHOUT: '' }))?.length
    for (const [without, what] of PARTS[g]) { const less = (await wasm(g, { BONES_WITHOUT: without }))?.length
      if (whole && less && !(whole > less)) fail(`${g} with ${what} has ${whole} bytes, without them ${less}: only one object asks for held.${without.split(' ')[0]}`) }
    // Smaller is not enough: one call that does not ask first keeps a whole part. The names of the functions tell what is in.
    if (g === 'start_third') for (const without of ['', 'castles']) { const b = await wasm(g, { BONES_WITHOUT: without, BONES_KEEP_NAMES: '1' }); if (!b) continue
      const odd = ['House.castle', 'keep', 'castle', 'palace'].filter(f => b.includes(`town_town.${f}$`) === (without !== ''))
      if (odd.length) fail(`start_third ${without ? 'without castles still holds' : 'with castles does not hold'} town.${odd.join(', town.')}${without ? ': something calls it without asking held.castles() first' : ', or it has another name now'}`) }
  } }
if (does('parts')) await Promise.all([gone(1, ['start_third', 'start_tiles', 'starter'].filter(only)), gone(2, ['start_side', 'start_boat', 'gltf_demo'].filter(only))])
console.log(bad.length ? `size: ${bad.length} wrong` : 'size: ok'); process.exit(bad.length ? 1 : 0)
