// node --test tools/agent/test/shaders.test.mjs: what a tool says of a shader that was refused, of a picture that is taken too early, and of the lines of a log that nobody would see.
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ROOT, exec } from '../core.mjs'
import { browserRules, shown, troubles, TROUBLE } from '../shaders.mjs'
import { load, suspicious } from '../png.mjs'
import { start, Link, forget } from '../link.mjs'
import { named, shelved, twins, unheld, worded } from '../../library-files.mjs'

const DIR = 'build/shaders-test', GAME = `../${DIR}/game`, at = f => join(ROOT, DIR, f)
const OWN = `namespace game

pub const LIGHT: str = """
fn band(x: f32) -> f32 { let w = fwidth(x) * 0.75; return smoothstep(0.5 - w, 0.5 + w, x); }
fn my_light(rough: f32, world: vec3f) -> vec3f {
  var c = vec3f(1.0);
  if (rough > 0.9) { c *= 0.5 + band(world.y); }
  return c;
}
fn my_other(world: vec3f) -> vec3f {
  let c: vec3f = world.xy;
  return c;
}
"""
`
const bare = OWN.split('"""')[1]
before(() => { rmSync(at(''), { recursive: true, force: true }); mkdirSync(at('game'), { recursive: true }); writeFileSync(at('game/package.blood'), 'Package { name: "game" }\n'); writeFileSync(at('game/light.blood'), OWN) })
after(() => rmSync(at(''), { recursive: true, force: true }))

const FOLLOWS = n => `[bones gpu] Validation Error\n\nCaused by:\n  In wgpuDeviceCreateRenderPipeline\n    Error matching ShaderStages(VERTEX) shader requirements against the pipeline\n      ShaderModule with '' label is invalid\n\n[bones gpu] submit: command ${n} at word 12 names a pipeline that does not exist\n`
const NAGA = `[bones gpu] Validation Error

Caused by:
  In wgpuDeviceCreateShaderModule
    
Shader '' parsing error: the type of \`c\` is expected to be \`vec3<f32>\`, but got \`vec2<f32>\`
    ┌─ wgsl:733:7
    │
733 │   let c: vec3f = world.xy;
    │       ^ definition of \`c\`


`
test('natively: the cause comes first, at the line of the game, whatever was said before it', () => {
  const said = troubles(`driver: hello\n${FOLLOWS(1)}${NAGA}${FOLLOWS(2)}${NAGA.replaceAll('733', '801')}`, GAME); assert.equal(said.length, 1, said.join('\n---\n'))
  assert.match(said[0], new RegExp(`^${DIR}/game/light\\.blood:11: shader refused: .*\`c\` is expected to be`)); assert.match(said[0], /\n {4}let c: vec3f = world\.xy;\n/); assert.match(said[0], /3 other GPU errors only follow from this/)
})
const TINT = `[bones gpu] Error while parsing WGSL: :812:34 error: 'fwidth' must only be called from uniform control flow
fn band(x: f32) -> f32 { let w = fwidth(x) * 0.75; return smoothstep(0.5 - w, 0.5 + w, x); }
                                 ^^^^^^^^^

:815:33 note: called by 'band' from 'my_light'
  if (rough > 0.9) { c *= 0.5 + band(world.y); }
                                ^^^^^^^^^^^^^

 - While validating [ShaderModuleDescriptor]
 - While calling [Device].CreateShaderModule([ShaderModuleDescriptor]).
`
test('in a browser: the cause is found though thousands of lines follow it, and says what to write instead', () => {
  const after = Array.from({ length: 300 }, (_, i) => `[bones gpu] [Invalid RenderPipeline (unlabeled)] is invalid due to a previous error.\n - While encoding [RenderPassEncoder].SetPipeline(${i}).\n\n`).join(''), said = troubles(TINT + after, GAME); assert.equal(said.length, 1)
  assert.match(said[0], new RegExp(`^${DIR}/game/light\\.blood:4: shader refused: 'fwidth' must only be called`)); assert.match(said[0], /light\.blood:7: called by 'band'/); assert.match(said[0], /write instead: .*before the `if`/); assert.match(said[0], /300 other GPU errors only follow/)
})
test('errors without a cause are shown as they are', () => { const said = troubles(FOLLOWS(3), GAME); assert.equal(said.length, 2); assert.match(said.join(), /command 3 at word 12/) })
test('what the engine says of the files and the names of a game is a problem; news are none', () => {
  for (const l of ['[bones] shader refused: line 3: unknown word', 'mistake: level: a.txt cannot be built: line 1: there is no style', 'mistake: levels/one.scene: line 4: error: `modle` is no block. Write model', 'mistake: no sound is called jmup; there are jump']) assert.match(l, TROUBLE)
  for (const l of ['level: 12 things, 4 built, 31 ms (ground 0)', 'one.scene: line 4: warning: far from the ground', 'error: XDG_RUNTIME_DIR is invalid or not set in the environment.', 'effect puff: not understood: blorp; see it with `bones vfx describe "blorp"`', 'TU: error: failed to open device', 'level: a.bgi lights the scene with 2 probe cascades', '[bones] without WebGPU it is plainer']) assert.doesNotMatch(l, TROUBLE)
})
const asLeft = texts => texts.map(t => `${Buffer.byteLength(t)}\n${t}`).join('')
const entry = body => `${bare}@group(0) @binding(0) var<uniform> r: vec4f;\n@fragment fn f(@location(0) p: vec3f) -> @location(0) vec4f { ${body} }\n`
test('a shader that only a browser refuses is named after a native run, and a good one is tried once', async () => {
  const file = at('left'), keep = at('good.json'), good = 'fn my_plain(world: vec3f) -> vec3f { return world * 0.25 + 0.125; }\n'; writeFileSync(at('game/plain.blood'), `const PLAIN: str = "${good.trim()}"\n`)
  const fine = `${good}@fragment fn f(@location(0) p: vec3f) -> @location(0) vec4f { return vec4f(my_plain(p), 1.0); }\n`, engine = 'fn nobody() -> f32 { return nothing; } // é\n'
  writeFileSync(file, asLeft([engine, fine, fine])); assert.deepEqual(shown(file), [engine, fine]); assert.deepEqual(await browserRules(GAME, file, keep), []); assert.equal(Object.keys(JSON.parse(readFileSync(keep)).good).length, 1, 'what is not the game\'s own is left to the engine')
  // `my_other` is wrong everywhere; without it only the rule about `fwidth` is left.
  const text = entry('return vec4f(my_light(p.x, p), 1.0);').replace(/fn my_other[^]*?\n}\n/, ''); writeFileSync(file, asLeft([fine, text])); const said = await browserRules(GAME, file, keep); assert.equal(said.length, 1, JSON.stringify(said))
  assert.match(said[0], new RegExp(`^${DIR}/game/light\\.blood:4: natively this shader runs, but a browser refuses it: 'fwidth' must only be called from uniform control flow`)); assert.match(said[0], /write instead/)
})
test('a picture of a page waits for the shaders that are being made, and an error with 404 in it is no missing file', { skip: process.platform === 'win32' && 'the program that holds the page is reached by a Unix socket in a folder, which Node on Windows refuses (EACCES)' }, async () => {
  mkdirSync(at('page'), { recursive: true })
  writeFileSync(at('page/index.html'), `<!doctype html><body style="margin:0;height:100vh;background:#f0f"><script>
    let asked = 0; const late = () => asked > 30   // made once it has been asked for some time whether they are: a picture that does not ask is taken too early
    const draw = () => { if (late()) document.body.style.background = 'linear-gradient(90deg, #024, #fc8)'; requestAnimationFrame(draw) }; draw()
    window.bones = { frames: 9, busy: () => { asked++; return !late() }, errors: () => 0, text: () => '', device: {} }; console.error('[bones gpu] Error while parsing WGSL: :404:12 error: unresolved value'); fetch('nothing.png')
  </script>`)
  const dir = mkdtempSync(join(tmpdir(), 'bones-shaders-')), session = { dir, path: (...p) => { const f = join(dir, ...p); mkdirSync(join(f, '..'), { recursive: true }); return f } }, p = start(session, 'wgsl_lab', { web: at('page'), size: '320x180' })
  try {
    const l = await Link.open(p.r, { dead: () => p.code !== undefined }); await l.ask('picture ' + at('page.png')); const f = await l.ask('frames 1'); l.close()
    const im = load(at('page.png')); assert.ok(!(im.px[0] > 200 && im.px[1] < 50 && im.px[2] > 200), 'the picture shows what stands in'); assert.ok(!suspicious(im)); assert.equal(f.errors, 1); assert.match(readFileSync(p.r.log, 'utf8'), /:404:12/); assert.doesNotMatch(readFileSync(p.r.log, 'utf8'), /nothing\.png|Failed to load/)
  } finally { forget(p.r); rmSync(dir, { recursive: true, force: true }) }
})
test('what recipes take from the library by name goes along with a game that has scenes', async () => {
  const put = (f, t) => { mkdirSync(join(at(f), '..'), { recursive: true }); writeFileSync(at(f), t) }, a = at('lib')
  put('lib/one.txt', 'model one\nstyle art=low-poly@1 main=red\nuse barrel   # of the library\nuse "own"\nuse parts/leg\nb: barrel\n'); put('lib/own.txt', 'model own\na: box 1\n'); put('lib/two.txt', '  style art="ours"\n# style art=real\nuse nothing_like_it\n')
  assert.deepEqual(named(a), []); put('lib/a.scene', 'scene a\n'); assert.deepEqual(named(a), ['library/models/barrel.txt', 'library/styles/low-poly.style', 'library/styles/low-poly@1.style'])
  // The engine asks for the game's own too: a copy keeps a 404 out of the player's console. A style that only the game has is copied the other way.
  put('lib/styles/ours.style', 'style ours version=1\nfor 3d\n')
  assert.deepEqual(twins(a), [[at('lib/styles/ours.style'), 'library/styles/ours.style'], [join(ROOT, 'library/styles/low-poly.style'), 'styles/low-poly.style'], [join(ROOT, 'library/styles/low-poly@1.style'), 'styles/low-poly@1.style']])
  const r = await exec('node', ['tools/library-files.mjs', a, at('out')]); assert.equal(r.code, 0, r.all); assert.equal(readFileSync(at('out/library/models/barrel.txt'), 'utf8'), readFileSync(join(ROOT, 'library/models/barrel.txt'), 'utf8'))
})
test('a style that a recipe in the code of a game names goes along, also with a game without scenes', () => {
  const put = (f, t) => { mkdirSync(join(at(f), '..'), { recursive: true }); writeFileSync(at(f), t) }
  put('coded/a.blood', '// style art=real\nconst GEM: str = "model gem\\nstyle art=low-poly main=red\\ng: ball 1"\nconst CUP: str = """\n    model cup\n    style art=comic-ink\n    """\n'); put('coded/a_tests.blood', '"style art=pencil"')
  assert.deepEqual(named(at('coded')), ['library/styles/comic-ink.style', 'library/styles/low-poly.style']); assert.deepEqual(twins(at('coded')).map(t => t[1]), ['styles/comic-ink.style', 'styles/low-poly.style'])
})
test('a build without the art style that a recipe asks for is refused, with the style and the file', async () => {
  const put = (f, t) => { mkdirSync(join(at(f), '..'), { recursive: true }); writeFileSync(at(f), t) }, a = at('bare'), run = env => exec('node', ['tools/library-files.mjs', a, at('bare-out')], { env })
  put('bare/a.scene', 'scene a\n'); put('bare/pine.txt', 'model pine\nstyle art=low-poly\na: box 1\n'); put('bare/a.blood', '// style art=real\n'); put('bare/a_tests.blood', '"style art=real"')
  assert.deepEqual(unheld(a, 'houses drawn'), []); assert.deepEqual(unheld(a, 'houses styles').map(([s, f]) => [s, f.split('/').pop()]), [['low-poly', 'pine.txt']])
  assert.equal((await run({ BONES_WITHOUT: 'houses' })).code, 0)
  const r = await run({ BONES_WITHOUT: 'houses styles' }); assert.equal(r.code, 1, r.all); assert.match(r.all, /pine\.txt asks for the art style low-poly.*BONES_WITH=styles/)
  // One that nobody has is named, too; one of the game's own is there.
  put('bare/pine.txt', 'model pine\nstyle art=low-polly\n'); assert.match((await run({ BONES_WITHOUT: '' })).all, /low-polly.*tools\/bones style list/); put('bare/styles/low-polly.style', 'style low-polly version=1\nfor 3d\n'); assert.deepEqual(unheld(a), [])
})
test('the effects of the library go along with a game whose words lead to them', () => {
  const src = readFileSync(join(ROOT, 'engine/vfx/senses.blood'), 'utf8'), files = readdirSync(join(ROOT, 'library/effects')).filter(f => f.endsWith('.vfx')).map(f => f.slice(0, -4)).sort()
  // A new file of the library gets a row in LIBRARY, or nobody can name it.
  assert.deepEqual([...src.slice(src.indexOf('const LIBRARY'), src.indexOf('\n]')).matchAll(/\("(\w+)", "/g)].map(m => m[1]).sort(), files)
  for (const m of src.matchAll(/lib:(\w+)/g)) if (m[1] !== 'NAME') assert.ok(files.includes(m[1]), m[1])
  for (const f of files) { assert.ok(shelved([f]).includes(f)); assert.ok(shelved([f.replaceAll('_', ' ')]).includes(f), f) }
  for (const [say, f] of [['the boss lands', 'ground_slam'], ['the hero picks up a coin', 'pickup_glint'], ['a laser beam hits a wall', 'laser_hit'], ['the acid eats through the floor', 'acid_splash']]) assert.ok(shelved([say]).includes(f), say)
  assert.deepEqual(shelved(['small burst of golden sparks', 'purple portal', 'blue explosion']), [])
  const put = (f, t) => { mkdirSync(join(at(f), '..'), { recursive: true }); writeFileSync(at(f), t) }
  put('fx/a.scene', 'scene a\nentity x\n  effect name=boom say="the boss lands" play=no\n  effect name=own file=own.vfx\n'); assert.deepEqual(worded(at('fx')), ['boom "the boss lands" '])
})
