// node --test tools/agent/test/loads.test.mjs: the compiler in workspaces of its own, begun with nothing. Each takes a minute or more, so they stand apart from tools.test.mjs, whose tests need no compiler.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { appendFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { ROOT, exec } from '../core.mjs'
import { test as tested, ALONE } from '../build.mjs'

test('a game without tests is told from one that does not compile, and from a title that no test has', async t => {
  const tmp = mkdtempSync(join(tmpdir(), 'bones-no-tests-')), cwd = join(tmp, 'work')
  t.after(() => rmSync(tmp, { recursive: true, force: true }))
  const n = `no_tests_${process.pid}`, dir = join(cwd, 'games', n), g = `games/${n}`, ctx = { cwd, env: { BLOOD_DB: join(tmp, 'db') } }, put = (f, t) => writeFileSync(join(dir, f), t), says = (name, re) => assert.rejects(() => tested(ctx, g, name), e => { assert.ok(e.refusal, e.stack); assert.match(e.message, re); return true })
  mkdirSync(dir, { recursive: true })
  writeFileSync(join(cwd, 'workspace.blood'), readFileSync(join(ROOT, 'workspace.blood'), 'utf8').replace(/members: \[.*\]/, 'members: ["games/*"]'))
  put('package.blood', `Package { name: "${n}" }\n`); put('a.blood', `namespace ${n}\npub fn one() -> u8 { 1 }\n`); const said = await tested(ctx, g); assert.match(said, new RegExp(`^${g} compiles and has no tests yet\\. A first one goes into ${g}/${n}_tests\\.blood:\n`))
  // What it shows is a test that runs.
  put(`${n}_tests.blood`, said.split('\n').slice(1).map(l => l.trim()).join('\n') + '\n'); assert.equal(await tested(ctx, g), `ok: 1 tests pass in ${g}`); await says('moon', /^no test of \S+ has "moon" in its title, so none ran\. It has 1:\n {4}two and two make four$/)
  rmSync(join(dir, `${n}_tests.blood`)); put('a.blood', `namespace ${n}\npub fn one() -> u8 { "one" }\n`); await says(undefined, /^games\/no_tests_\d+ does not compile, .*\n.*type_mismatch.*expected `u8`, found `str`/)
})
test('the demos of the site type check in the small workspace they are built in', async () => {
  const to = join(ROOT, 'build/test/site-ws'), demos = readFileSync(join(ROOT, 'site/demos.txt'), 'utf8').split('\n').filter(l => l.trim() && !l.startsWith('#')).map(l => l.split('|')[0].trim()); assert.equal(demos.length, 5)
  const store = mkdtempSync(join(tmpdir(), 'bones-store-')); try {
  const made = await exec('tools/small-ws.sh', [to, ...demos]); assert.equal(made.code, 0, made.all)
  const r = await exec('tools/blood', ['check'], { cwd: to, env: { BLOOD_DB: join(store, 'db') } }); assert.equal(r.code, 0, r.all)
  const web = await exec('tools/wgsl-wasm.sh', [], { cwd: to, env: { BLOOD_DB: join(store, 'db') } }); assert.equal(web.code, 0, web.all)
  // Every web build asks for the drawn looks and the files of the library that its game names, also a game that names none.
  for (const d of demos) for (const f of ['web-styles', 'library-files']) { const g = d.split('/').pop(), files = await exec('node', [`tools/${f}.mjs`, f === 'web-styles' ? g : `${d}/assets`, join(store, f, g)], { cwd: to }); assert.equal(files.code, 0, `${f} ${g}: ${files.all}`) }
  // A level that cannot be baked stops no build, so nothing else tells that a demo went out without it.
  const out = mkdtempSync(join(store, 'baked-')), baked = await exec('tools/bake.sh', ['games/show_players/assets', out], { cwd: to, env: { BLOOD_DB: join(store, 'db') } }); assert.equal(baked.code, 0, baked.all); assert.ok(existsSync(join(out, 'garden.scene.baked')), baked.all)
  } finally { rmSync(store, { recursive: true, force: true }) }
})
// In a small workspace of its own, with its own store: a broken game in this checkout would stop every other test that builds.
test('beside a game that does not load, a game is checked alone: its own fault is told, a clean one passes, and the broken one tells its own', { timeout: 1500000 }, async () => {
  const to = join(ROOT, 'build/test/alone-ws'), store = mkdtempSync(join(tmpdir(), 'bones-store-')), bones = (...a) => exec(join(to, 'tools/bones'), a, { env: { BLOOD_DB: join(store, 'db') }, timeout: 900000 })
  try {
    const made = await exec('tools/small-ws.sh', [to, 'games/agent_demo']); assert.equal(made.code, 0, made.all); cpSync(join(ROOT, 'package.json'), join(to, 'package.json'))
    const bad = join(to, 'games/zz_bad'), good = join(to, 'games/agent_demo/agent_demo.blood'); rmSync(bad, { recursive: true, force: true }); rmSync(join(to, ALONE), { recursive: true, force: true })
    // The other game is one that can be started, and what it starts with needs a file that does not parse: so it is with a game from `new` whose
    // own file is half written. (A file that nothing started needs is not read at all, and stops nobody.)
    mkdirSync(bad); for (const f of readdirSync(dirname(good))) writeFileSync(join(bad, f.replace('agent_demo', 'zz_bad')), readFileSync(join(dirname(good), f), 'utf8').replaceAll('agent_demo', 'zz_bad'))
    const line = readFileSync(join(bad, 'course.blood'), 'utf8').split('\n').length + 1; appendFileSync(join(bad, 'course.blood'), '\nfn broken( {\n')
    const where = `games/zz_bad/course\\.blood:${line}`
    // A clean game: said at once on the other channel what is left out and how long it takes, then that it passes, and by which way.
    const clean = await bones('check', 'agent_demo'); assert.equal(clean.code, 0, clean.all)
    assert.match(clean.err, new RegExp(`^another game does not load, and the compiler stops there before it looks at agent_demo: ${where} \\(syntax_error\\)\\. It is left out: agent_demo is checked alone, in a copy under build/agent/alone\\. The first such check of a checkout takes about a minute`))
    assert.match(clean.out, new RegExp(`^ok: agent_demo type checks \\([\\d.]+ s\\), alone: games/zz_bad does not load \\(${where}\\) and was left out`))
    assert.ok(!existsSync(join(to, ALONE, 'games/zz_bad')) && existsSync(join(to, ALONE, 'games/agent_demo/agent_demo.blood')))
    // A fault of its own: that one, and nothing of the other game below it.
    appendFileSync(good, '\nfn wrong() -> u32 { "text" }\n'); const own = await bones('check', 'agent_demo'); assert.equal(own.code, 1, own.all)
    assert.match(own.err, new RegExp(`\\nchecked alone: games/zz_bad does not load \\(${where}\\) and was left out; these are its own:\\n1 error\\ngames/agent_demo/agent_demo\\.blood:\\d+:\\d+ type_mismatch: expected \`u32\`, found \`str\``)); assert.doesNotMatch(own.err.split('these are its own:')[1], /zz_bad/)
    // The broken one, asked for by its name, tells its own fault as ever.
    const self = await bones('check', 'zz_bad'); assert.equal(self.code, 1); assert.match(self.err, new RegExp(`^1 error\\n${where}:\\d+ syntax_error: `)); assert.doesNotMatch(self.all, /alone|left out/)
    // The steps that build say whose fault it is and what to do; they do not call the game at hand broken.
    const tests = await bones('test', 'agent_demo'); assert.equal(tests.code, 1); assert.match(tests.err, new RegExp(`because games/zz_bad does not load: the compiler reads every game before it builds one\\n${where}:\\d+ syntax_error[^]*\\nDo: mend that, or move its folder out of games/ for the time\\. bones check agent_demo looks at agent_demo alone meanwhile`)); assert.doesNotMatch(tests.err, /agent_demo does not compile/)
    // Mended: the ordinary check again, and no word of a copy.
    rmSync(bad, { recursive: true }); const again = await bones('check', 'agent_demo'); assert.equal(again.code, 1); assert.match(again.err, /^1 error\ngames\/agent_demo\/agent_demo\.blood/); assert.doesNotMatch(again.all, /alone|left out/)
  } finally { rmSync(store, { recursive: true, force: true }); rmSync(join(to, 'games/zz_bad'), { recursive: true, force: true }) }
})
