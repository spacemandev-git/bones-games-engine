// node --test tools/agent/test/tools.test.mjs: everything that needs no game.
import { test } from 'node:test'
import { PassThrough } from 'node:stream'
import { messages } from '../mcp.mjs'
import { start, Runs } from '../link.mjs'
import { spawnSync } from 'node:child_process'
import assert from 'node:assert/strict'
import { cpSync, symlinkSync, mkdirSync,mkdtempSync, rmSync, writeFileSync, readFileSync, readdirSync, realpathSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { ROOT, inside, output, settings, game, lock, Session, sleep, exec } from '../core.mjs'
import { compile, toFile, fromFile, isFile, chunks, EV, PADS, PAD_NUMBERS, padName } from '../script.mjs'
import { encode, decode, compare, sheet, suspicious, shrink } from '../png.mjs'
import { items, search, signature } from '../docs.mjs'
import { plan, techniques } from '../gameplay.mjs'
import { shorten, create, kinds } from '../build.mjs'
import { digest, report, regressions, saveBaseline, trace } from '../profile.mjs'
import { checked, OPS, TROUBLE } from '../ops.mjs'
import { difference } from '../browser.mjs'
import { tables, lacks } from '../words.mjs'
import { calm, checkpoints, lostText } from '../playtest.mjs'

// Windows lets everybody make junctions, links from folder to folder, but links to files only with special rights. Elsewhere the word says nothing.
const WIN = process.platform === 'win32', AWAY = WIN ? tmpdir() : '/etc', link = (to, at) => symlinkSync(to, at, 'junction')

const no = (f, re) => assert.throws(f, e => { assert.ok(e.refusal, `not a refusal: ${e.stack}`); assert.match(e.message, re); return true })

test('each technique is searchable and the named APIs still exist', () => {
  const rows = techniques()
  assert.equal(rows.findIndex(t => t.name === 'Baked lighting'), 39)
  assert.equal(new Set(rows.map(t => t.name)).size, 39 + 14)
  const apis = new Map()
  for (const { name, how } of rows) {
    assert.ok(plan(name).hits.some(t => t.name === name), name)
    const names = [...how.matchAll(/`([a-z]+\.\w+(?:\.\w+)?)`/g)].map(m => m[1])
    assert.ok(names.length, name)
    for (const symbol of names) {
      const [pkg, type, field] = symbol.split('.')
      if (!apis.has(pkg)) {
        const dir = join(ROOT, 'engine', pkg)
        apis.set(pkg, readdirSync(dir).filter(f => f.endsWith('.blood')).flatMap(f => items(readFileSync(join(dir, f), 'utf8'), f)))
      }
      const all = apis.get(pkg)
      assert.ok(all.some(i => i.name === symbol || (field && i.name === pkg + '.' + type && (i.body + i.sig).includes(' ' + field + ':'))), symbol)
    }
  }
})
test('ideas map player language to several techniques and respect exclusions', () => {
  const names = s => plan(s).hits.map(t => t.name)
  assert.deepEqual(names('a forgiving platformer with heavy hits but no camera shake'), ['Hit stop', 'Coyote time', 'Input buffering', 'Acceleration and friction'])
  assert.deepEqual(names('baked lighting with a moving flashlight, no ambient occlusion'), ['Baked lighting', 'Mixed lighting', 'Spotlights'])
  assert.deepEqual(names('a warm bulb with an IES profile'), ['Point lights', 'Lamp profiles'])
  assert.deepEqual(names('soft shadows in dark rooms, wet streets'), ['Soft sun shadows', 'Dark interiors', 'Screen reflections'])
  assert.deepEqual(names('A* pathfinding'), ['A* pathfinding'])
  assert.deepEqual(names('shakespeare gardens'), [])
  assert.ok(names('bullets going through thin walls').includes('Tunneling'))
  assert.deepEqual(names('avoid tunneling, no z-fighting'), ['Tunneling', 'Z-fighting'])
  assert.ok(names('punchy combat with reduced motion').includes('Hit stop'))
  assert.ok(!names('punchy combat with reduced motion').includes('Screen shake'))
  assert.ok(!names('no hit-stop or camera shake').length)
  no(() => plan('  '), /empty/)
  no(() => plan('x'.repeat(4097)), /too long/)
})
test('before `npm ci` every command works that needs no browser, and the others name it', () => {
  // A copy outside the checkout, for Node looks for node_modules in every folder above.
  const dir = mkdtempSync(join(tmpdir(), 'bones-no-npm-')), bones = (...a) => spawnSync(join(dir, 'tools/bones'), a, { encoding: 'utf8', env: { ...process.env, NODE_PATH: '' } })
  try {
    for (const f of ['tools/bones', 'tools/browser.mjs', 'tools/libs.mjs', 'tools/agent', 'games/starter', 'games/start_tiles', 'package.json', 'workspace.blood']) cpSync(join(ROOT, f), join(dir, f), { recursive: true })
    const help = bones('help'); assert.equal(help.status, 0, help.stderr); assert.match(help.stdout, /\n  profile +Measures a game/)
    const plain = bones('new', 'first_try'); assert.equal(plain.status, 0, plain.stderr); assert.ok(existsSync(join(dir, 'games/first_try/first_try.blood')))
    const kind = bones('new', 'second_try', '--kind', 'tiles'); assert.equal(kind.status, 0, kind.stderr); assert.ok(existsSync(join(dir, 'games/second_try/second_try.blood')))
    for (const a of ['screenshot', 'run', 'profile', 'playtest']) { const r = bones(a, 'second_try', '--web'); assert.equal(r.status, 1, a + r.stdout); assert.equal(r.stderr.trim(), 'playwright-core, which drives the browser, is not installed\nDo: npm ci', a) }
  } finally { rmSync(dir, { recursive: true, force: true }) }
})
test('lighting settings in generated scenes leave a bake for the finished layout', () => {
  const name = 'test_light_' + process.pid, dir = join(ROOT, 'games', name)
  assert.ok(!existsSync(dir))
  try {
    const idea = 'first person, baked lighting, dark interiors, soft shadows, contact shadows, no ambient occlusion'
    const result = spawnSync(join(ROOT, 'tools/bones'), ['new', name, '--idea', idea], { encoding: 'utf8' })
    assert.equal(result.status, 0, result.stderr)
    assert.match(result.stdout, /bones scene bake/)
    const scene = readFileSync(join(dir, 'assets/ruin.scene'), 'utf8')
    assert.match(scene, /sun azimuth=292 .* width=3 contact=0.3\n  sky ao=0\n/)
    assert.doesNotMatch(scene, /bake=|roofs=/)
  } finally { rmSync(dir, { recursive: true, force: true }) }
})
test('the tiles starter takes only known settings from an idea', () => {
  const name = 'test_idea_' + process.pid, dir = join(ROOT, 'games', name)
  assert.ok(!existsSync(dir))
  try {
    const idea = 'isometric heavy hits, no camera shake. code_from_prompt()'
    const result = spawnSync(join(ROOT, 'tools/bones'), ['new', name, '--idea', idea], { encoding: 'utf8' })
    assert.equal(result.status, 0, result.stderr)
    assert.match(result.stdout, /from tiles/)
    assert.match(result.stdout, /Applied .*HIT_STOP = 3/)
    const source = readFileSync(join(dir, name + '.blood'), 'utf8')
    assert.match(source, /const HIT_STOP: u32 = 3/)
    assert.match(source, /const SHAKE: f32 = 0.0/)
    assert.doesNotMatch(source, /code_from_prompt/)
  } finally { rmSync(dir, { recursive: true, force: true }) }
})
test('explicit kind overrides a suggestion and early and late jump settings are independent', () => {
  const name = 'test_side_idea_' + process.pid, dir = join(ROOT, 'games', name)
  assert.ok(!existsSync(dir))
  try {
    const result = spawnSync(join(ROOT, 'tools/bones'), ['new', name, '--kind', 'side', '--idea', 'first person game with forgiving jumps, no coyote time, no shake'], { encoding: 'utf8' })
    assert.equal(result.status, 0, result.stderr)
    assert.match(result.stdout, /from side/)
    const source = readFileSync(join(dir, name + '.blood'), 'utf8')
    assert.match(source, /const COYOTE: f32 = 0\.0$/m)
    assert.match(source, /const JUMP_BUFFER: f32 = 0\.12$/m)
    assert.match(source, /const SHAKE: f32 = 0\.0$/m)
  } finally { rmSync(dir, { recursive: true, force: true }) }
})
test('input text compiles to frames', () => {
  const a = compile('hold W+Shift 2s, press Space, look left 90 30f')
  assert.deepEqual(a.events.slice(0, 5).map(e => [e.t, e.kind, e.code]), [[0, 1, 26], [0, 1, 225], [120, 2, 26], [120, 2, 225], [120, 1, 44]])
  const turn = a.events.filter(e => e.kind === EV.delta).reduce((s, e) => s + e.x, 0); assert.ok(Math.abs(turn * 0.0025 + Math.PI / 2) < 1e-9)
  assert.equal(a.frames, 120 + 6 + 30); assert.equal(compile('hold D 1s').frames, 61, 'the last release has a frame')
  assert.equal(compile('3x(press E, wait 0.5s) # three times').events.length, 6); assert.equal(compile('type "Hi, you"').events.length, 7)
  assert.deepEqual(compile('down W\nwait 1s\nup W').events.map(e => e.t), [0, 60]); assert.deepEqual(compile('click right 10 20').events.map(e => [e.kind, e.code]), [[3, 0], [5, 3], [6, 3]])
})
test('the texts a language lacks are found', () => {
  const t = tables('const A: str = """\n[en]\nhi = Hi {who}\nfish = {n} fish | {n} fish\nui.play = Sail\n[ar]\nhi = X\nfish = Y | Z\n"""\nlet x = 3\nconst B: str = """[ar]\n# no = No\nui.quit = Q\n"""\n'), ready = { 'ui.play': 'Play', 'ui.quit': 'Quit' }
  assert.deepEqual(t, { en: { hi: 'Hi {who}', fish: '{n} fish | {n} fish', 'ui.play': 'Sail' }, ar: { hi: 'X', fish: 'Y | Z', 'ui.quit': 'Q' } })
  assert.deepEqual(lacks(t, ready, 'ar'), { all: 4, missing: [['ui.play', 'Sail']], lost: [['hi', '{who}']] })
  assert.deepEqual(lacks(t, ready, 'en').missing, []); assert.equal(lacks(t, ready, 'ja').missing.length, 4); assert.equal(lacks({}, ready, 'ja').missing.length, 2)
})
test('bad input says what is wrong', () => {
  no(() => compile('hold Q9 1s'), /"Q9" is not a key/); no(() => compile('dance'), /"dance" is not a step[\s\S]*hold W 2s/); no(() => compile('hold W soon'), /"soon" is not a time/)
  no(() => compile('look north 3'), /look left 90/); no(() => compile('3x(press E'), /not closed/); no(() => compile('type "x'), /quote/); no(() => compile('99999x(press E)'), /repeats/); no(() => compile('wait 9999999s'), /30 minutes/); no(() => compile('100x(100x(100x(press E)))'), /100000 events|30 minutes/)
})
test('gamepad words become pad events', () => {
  const show = t => compile(t).events.map(e => [e.t, e.kind, e.code, e.x]); assert.deepEqual(show('pad A 0.5s'), [[0, EV.pad, 0, 1], [30, EV.pad, 0, 0]]); assert.deepEqual(show('pad down L1, wait 1s, pad up L1'), [[0, EV.pad, 9, 1], [60, EV.pad, 9, 0]])
  assert.deepEqual(show('stick left 0,1 1s').filter(e => e[3]), [[0, EV.axis, 1, -1]], 'ahead is up'); assert.deepEqual(show('pad2 A 0.5s')[0], [0, EV.pad, 256, 1]); no(() => compile('pad Q 1s'), /"Q"/)
  assert.deepEqual([show('pad3 Start')[0], show('stick4 right 1,0 1s')[0], show('trigger3 left 1 1s')[0]], [[0, EV.pad, 518, 1], [0, EV.axis, 770, 1], [0, EV.axis, 516, 1]]); no(() => compile('pad5 A'), /not a step/)
  const guide = readFileSync(new URL('../../../docs/CONTROLLERS.md', import.meta.url), 'utf8'); PADS.forEach((_, i) => { assert.ok(PAD_NUMBERS.includes(`${padName(i)} ${i}`)); assert.ok(guide.includes(`| ${padName(i)} | ${i} |`), `${padName(i)} is ${i} in docs/CONTROLLERS.md`) })
})
test('a browser and a native state are compared by meaning', () => {
  const s = { player: [0, 1, 2, 0], values: { coins: 1 }, notes: {}, markers: { gate: [1, 2, 3, ''] }, cues: { gate: [1, 60, 0.2] } }; assert.equal(difference({ ...s, cues: { gate: [1, 60, 0.4] }, notes: { extra: 'x' } }, s), null); assert.equal(difference({ ...s, values: { coins: 2 } }, s), 'the value "coins" is 2 in the browser and 1 natively')
})
test('scripts survive the trip through a file', () => {
  const a = compile('hold W 1s, look up 10, press E'), b = fromFile(toFile(a.events, 'note\nmore')); assert.equal(b.events.length, a.events.length); assert.ok(isFile(toFile(a.events))); assert.ok(!isFile('hold W 1s')); assert.equal(b.frames, a.frames - 1)
  assert.deepEqual(chunks([{ t: 3, kind: 1, code: 4, x: 0, y: 0 }], 10).map(c => c[0]), [3, 7]); assert.equal(chunks(a.events, a.frames).reduce((s, c) => s + c[0], 0), a.frames); no(() => fromFile('1 2 three'), /is not "frame/)
})

const paint = (w, h, f) => { const px = Buffer.alloc(w * h * 4, 255); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = f(x, y); for (let k = 0; k < 3; k++) px[(y * w + x) * 4 + k] = c[k] } return { w, h, px } }
test('pictures round trip, compare and tile', () => {
  const a = paint(64, 40, (x, y) => [x * 4, y * 6, (x * y) & 255]), b = decode(encode(a)); assert.ok(a.px.equals(b.px)); assert.equal(compare(a, b).box, null)
  const c = { ...a, px: Buffer.from(a.px) }; c.px[(10 * 64 + 20) * 4] ^= 128; const d = compare(a, c); assert.deepEqual(d.box, [20, 10, 21, 11]); assert.ok(Math.abs(d.changed - 1 / 2560) < 1e-9)
  const s = sheet([a, b, c], ['0.5 s', 'two', ''], 32); assert.deepEqual([s.w, s.h], [68, 44]); assert.equal(shrink(a, 32).h, 20)
  assert.match(suspicious(paint(64, 64, () => [0, 0, 0])), /black/); assert.match(suspicious(paint(64, 64, () => [90, 90, 90])), /flat/); assert.equal(suspicious(a), '')
  no(() => compare(a, s), /same size/)
})
test('damaged pictures are refused', () => {
  const b = encode(paint(20, 20, x => [x, 0, 0])); no(() => decode(Buffer.from('hello')), /not a PNG/); no(() => decode(b.subarray(0, 60)), /damaged|short/); const c = Buffer.from(b); c.writeUInt32BE(4e9, 16); no(() => decode(c), /too large/); const d = Buffer.from(b); d[24] = 16; no(() => decode(d), /8-bit/)
})

test('README counts what is there', () => {
  const readme = readFileSync(join(ROOT, 'README.md'), 'utf8'), says = re => Number(re.exec(readme)?.[1]), packs = readdirSync(join(ROOT, 'engine')).filter(d => existsSync(join(ROOT, 'engine', d, 'package.blood')))
  assert.equal(says(/^(\d+) packages under `engine\/`/m), packs.length); const table = readme.slice(readme.indexOf('## Packages')), named = new Set([...table.matchAll(/`([a-z0-9]+)`/g)].map(m => m[1]))
  assert.deepEqual(packs.filter(p => !named.has(p)), [], 'not in the table of packages'); assert.deepEqual(packs.filter(p => !readme.includes(`(engine/${p}/README.md)`)), [], 'not among the features')
  const suites = readdirSync(join(ROOT, 'tools/test/suites')).map(f => readFileSync(join(ROOT, 'tools/test/suites', f), 'utf8'))
  assert.equal(says(/all of them and (\d+) other suites/), suites.filter(s => !s.includes('extra: true')).length)
  const there = Object.keys(kinds()), words = readme.slice(readme.indexOf(' kinds are there to copy')).split('\n')[0]; assert.match(readme, there.length === 12 ? /^Twelve kinds/m : new RegExp(`^${there.length} kinds`, 'm'))
  assert.deepEqual(there.filter(k => !words.includes(`\`${k}\``)), []); const lib = JSON.parse(readFileSync(join(ROOT, 'library/index.json'), 'utf8')).entries, of = k => lib.filter(e => e.kind === k).length
  for (const [k, re] of [['models', /(\d+) models, /], ['materials', /models, (\d+) materials/], ['effects', /(\d+) effects and/], ['sounds', /effects and (\d+) sounds/]]) assert.equal(says(re), of(k), k)
})
test('stale game records require the original session, save path and private folder', async t => {
  const s = new Session('test-runs-' + process.pid), other = mkdtempSync(join(tmpdir(), 'bones-'))
  const p = start(s, 'starter', { exe: process.execPath, args: ['-e', 'process.exit(0)'] })
  const r = p.r, file = Runs.file(s, r.id)
  try {
    Runs.keep(s, r); await p.exited
    const warn = t.mock.method(console, 'warn', () => {})
    for (const changes of [{ save: other }, { dir: other, sock: join(other, 's') }, { token: '0'.repeat(48) }, { id: '../other' }]) {
      writeFileSync(file, JSON.stringify({ ...r, ...changes }))
      assert.deepEqual(Runs.list(s), [])
      for (const path of [file, r.dir, r.save, other]) assert.ok(existsSync(path), path)
    }
    assert.equal(warn.mock.callCount(), 4)
    writeFileSync(file, JSON.stringify(r))
    assert.deepEqual(Runs.list(s), [])
    for (const path of [file, r.dir, r.save]) assert.ok(!existsSync(path), path)
    assert.ok(existsSync(other))
  } finally { for (const path of [s.dir, r.dir, other]) rmSync(path, { recursive: true, force: true }) }
})
test('the message limit counts bytes for complete and split lines and accepts the next message', () => {
  const limit = 4 << 20, line = Buffer.from('"' + 'é'.repeat(limit / 2 - 1) + '"')
  for (const split of [0, 2, limit - 1, limit, limit + 1]) {
    const input = new PassThrough(), answers = [], data = Buffer.concat([line, Buffer.from(' \n42\n')])
    messages(input, m => answers.push(typeof m === 'string' ? Buffer.byteLength(m) : m), (_, code) => answers.push(code))
    input.write(data.subarray(0, split)); input.write(data.subarray(split))
    input.write(line); input.end('\n')
    assert.deepEqual(answers, [-32600, 42, limit - 2])
  }
})
test('a suite that takes long on a busy machine has the time for it', () => {
  const list = (...a) => spawnSync(process.execPath, [join(ROOT, 'tools/test.mjs'), ...a, '--fresh', '--list', '-v'], { encoding: 'utf8' }).stdout
  assert.equal(list('docs', 'host', 'kinds', '--no-gpu'), 'kinds (at most 40 minutes)\ndocs (at most 30 minutes)\nhost (at most 15 minutes)\n'); assert.equal(list('docs'), 'docs (at most 40 minutes)\n')
  const serial = list('--jobs=1')
  assert.ok(serial.match(/^cpu\d+ /gm).length > 1)
  for (const graft of ['frost_night', 'sky_whales']) assert.equal(serial.split(/\s+/).filter(s => s === graft).length, 1)
})
test('paths stay inside the workspace', () => {
  for (const p of ['../../etc/passwd', '/etc/passwd', 'build/../../x', '', 'a\0b']) no(() => inside(p), /outside|empty/)
  no(() => output('AGENTS.md', '.png'), /outside build/); no(() => output('engine/x.png', '.png'), /outside build/); no(() => output('build/x.txt', '.png'), /must end in/)
  const d = join(ROOT, 'build/agent/test-links'); rmSync(d, { recursive: true, force: true }); mkdirSync(d, { recursive: true }); link(AWAY, join(d, 'out')); no(() => inside('build/agent/test-links/out/passwd'), /outside/); no(() => output('build/agent/test-links/out/new/x.png', '.png'), /outside/); rmSync(d, { recursive: true })
  no(() => new Session('../x'), /session name/); no(() => game('demo; rm -rf /'), /there is no game/); no(() => game('../engine/app'), /there is no game/)
})
test('a link that leads nowhere is not a way out', () => {
  const d = join(ROOT, 'build/agent/test-dangle'); rmSync(d, { recursive: true, force: true }); mkdirSync(d, { recursive: true }); link('/tmp/bones-not-there.png', join(d, 'x.png'))
  try { no(() => output('build/agent/test-dangle/x.png', '.png'), /leads nowhere/); no(() => inside('build/agent/test-dangle/x.png/y'), /leads nowhere/); assert.ok(output('build/agent/test-dangle/new.png', '.png')) } finally { rmSync(d, { recursive: true, force: true }) }
})
test('long waits are cut to what a game takes, bad script files are refused', () => {
  assert.deepEqual(chunks([{ t: 0, kind: 1, code: 4, x: 0, y: 0 }], 80000).map(c => [c[0], c[1] !== '']), [[36000, true], [36000, false], [8000, false]])
  for (const l of ['-1 1 4', '0.5 1 4', '1 300 4', '1 1 -4', '1 1 1.5', '1 1 1e12']) no(() => fromFile(l), /is not "frame/); no(() => fromFile('999999999 1 4'), /30 minutes/)
})
test('help for a word that is no command', async () => {
  const { code, out, err } = await exec(join(ROOT, 'tools/bones'), ['help', 'constructor']); assert.ok(!/TypeError/.test(out + err), out + err); assert.match(out, /screenshot/); assert.equal(code, 0)
})
test('only settings the game reads get through', () => {
  assert.deepEqual(settings('agent_demo', { BUG: 'dead' }), { BUG: 'dead' }); no(() => settings('agent_demo', { BGU: 'x' }), /reads no setting named BGU[\s\S]*BUG/)
  for (const k of ['PATH', 'DYLD_INSERT_LIBRARIES', 'LD_PRELOAD', 'NODE_OPTIONS']) no(() => settings('agent_demo', { [k]: 'x' }), /reads no setting/); for (const k of ['BONES_LINK', 'BONES_SAVE', 'BONES_SHOT']) no(() => settings('agent_demo', { [k]: 'x' }), /set by the tools/)
})
test('settings cannot name files outside the workspace', () => {
  const d = join(ROOT, 'build/agent/test-env'); rmSync(d, { recursive: true, force: true }); mkdirSync(d, { recursive: true }); link(AWAY, join(d, 'out'))
  try { for (const p of ['/etc/passwd', '../../x.tape', 'build/../../x', 'build/agent/test-env/out/x']) no(() => settings('agent_demo', { BONES_RECORD: p }), /BONES_RECORD "[^"]*" is outside/) } finally { rmSync(d, { recursive: true, force: true }) }
  assert.deepEqual(settings('agent_demo', { BONES_RECORD: 'build/a.tape' }), { BONES_RECORD: 'build/a.tape' })
})
test('no part of a list in a setting names a file outside the workspace', () => {
  const d = join(ROOT, 'build/agent/test-list'); rmSync(d, { recursive: true, force: true }); mkdirSync(d, { recursive: true }); link(AWAY, join(d, 'out'))
  // Taken as one path, "fire,../../x" stays inside: its first ".." only leaves the folder "fire,..".
  try { for (const p of ['fire,../../x.vfx', 'fire,/etc/passwd', 'fire, /etc/passwd', 'a;../../x', 'a|../../x', 'a\n../../x', 'a=../../x', 'a:/etc/passwd', 'fire,build/agent/test-list/out/x', `${ROOT}/a,/etc/passwd`]) no(() => settings('vfx_demo', { VFX: p }), /the value of VFX "[^"]*" is outside/) } finally { rmSync(d, { recursive: true, force: true }) }
  for (const p of ['fire,build/a.vfx', `${ROOT}/build/a.vfx,${ROOT}/build/b.vfx`, '1.5,-2,3', '0..4 / 2', 'blue fire: slower, and more sparks', 'ws://127.0.0.1:8080/room']) assert.equal(settings('vfx_demo', { VFX: p }).VFX, p)
})
test('scripts refuse names that are paths or commands', async () => {
  for (const s of ['pack.sh', 'build-web.sh', 'shot.sh', 'dev.sh', 'play.sh']) for (const g of ['../engine/gfx', '$(id)', 'a b']) { const r = await exec(join(ROOT, 'tools', s), [g, 'build/x.png'], { timeout: 5000 }); assert.equal(r.code, 2, `${s} ${g}: ${r.all}`); assert.match(r.all, /a game name has/) }
})
test('a build that fails leaves no old program and no old page', { skip: WIN }, async () => {
  const d = mkdtempSync(join(tmpdir(), 'bones-fail-')), out = join(d, 'game'), web = join(d, 'web'), blood = join(ROOT, 'tools/blood'), sh = (f, a, env) => exec(f, a, { env: { HOME: d, TMPDIR: d, BONES_THREADS: '0', BONES_WITHOUT: '', ...env }, timeout: 30000 })
  const stand = body => writeFileSync(join(d, '.blood/bin/blood'), `#!/bin/sh\n${body}\n`, { mode: 0o755 }), args = ['build', 'x.main', '-o', out]
  try {
    mkdirSync(join(d, '.blood/bin'), { recursive: true }); mkdirSync(web)
    for (const env of [{}, { BONES_IN_SLOT: '1' }]) {
      stand('echo refused; exit 1'); writeFileSync(out, 'old'); const r = await sh(blood, args, env); assert.equal(r.code, 1); assert.ok(!existsSync(out)); assert.match(r.err, /was from before this error/)
      stand('while [ "$1" != -o ]; do shift; done; echo new > "$2"; exit 1'); writeFileSync(out, 'old'); rmSync(out); writeFileSync(out, 'older one'); await sh(blood, args, env); assert.equal(readFileSync(out, 'utf8'), 'new\n') // somebody else's, from meanwhile
      stand('exit 0'); assert.equal((await sh(blood, args, env)).code, 0); assert.ok(existsSync(out))
      stand('exit 1'); await sh(blood, ['check', '-o', out], env); assert.ok(existsSync(out))
    }
    for (const f of ['game.wasm', 'game.threads.wasm']) writeFileSync(join(web, f), 'old')
    stand('echo refused; exit 1'); assert.notEqual((await sh(join(ROOT, 'tools/build-web.sh'), ['starter', web])).code, 0); for (const f of ['game.wasm', 'game.threads.wasm']) assert.ok(!existsSync(join(web, f)), f)
    // The compiler is content with the game, and a later step fails: `cp` finds a folder where the page should go, and nobody makes the shader translator of this checkout.
    stand('case " $* " in *" wgsl_lab "*) exit 1 ;; esac; while [ "$1" != -o ]; do shift; done; echo new > "$2"'); mkdirSync(join(web, 'host.js/host.js'), { recursive: true }); assert.notEqual((await sh(join(ROOT, 'tools/build-web.sh'), ['starter', web])).code, 0); assert.ok(!existsSync(join(web, 'game.wasm')))
  } finally { rmSync(d, { recursive: true, force: true }) }
})
test('the plugin starts only a checkout of this user', async () => {
  const d = mkdtempSync(join(tmpdir(), 'bones-plugin-')), run = () => exec('sh', [join(ROOT, '.claude-plugin/mcp.sh')], { env: { CLAUDE_PROJECT_DIR: join(d, 'sub'), BONES_HOME: '' }, timeout: 5000 })
  try {
    mkdirSync(join(d, 'sub')); mkdirSync(join(d, 'tools')); mkdirSync(join(d, 'engine/gfx'), { recursive: true }); writeFileSync(join(d, 'tools/bones'), '#!/bin/sh\necho "started $1"\n', { mode: 0o755 }); assert.equal((await run()).out, 'started mcp\n')
    if (WIN || process.getuid() === 0) return; rmSync(join(d, 'tools/bones')); symlinkSync('/bin/echo', join(d, 'tools/bones')); const r = await run(); assert.equal(r.code, 1); assert.match(r.err, /no engine checkout of yours/)
  } finally { rmSync(d, { recursive: true, force: true }) }
})
test('arguments are checked against the table', () => {
  assert.deepEqual(checked('screenshot', { game: 'starter', frame: '3' }, true), { game: 'starter', frame: 3 }); no(() => checked('screenshot', { game: 'starter', frame: '3' }), /must be a number/); no(() => checked('screenshot', {}), /needs "game"/); no(() => checked('screenshot', { game: 'starter', cam: 1 }), /no argument "cam"[\s\S]*camera/)
  no(() => checked('time', { action: 'explode' }), /one of pause, resume/); no(() => checked('check', []), /needs an object/); no(() => checked('screenshot', { game: 'starter', __proto__x: 1 }), /no argument/)
})
test('locks exclude, wait and survive a dead holder', async () => {
  const log = []; await Promise.all([1, 2, 3].map(i => lock('test', async () => { log.push('+' + i); await sleep(30); log.push('-' + i) }))); for (let i = 0; i < 6; i += 2) assert.equal(log[i].slice(1), log[i + 1].slice(1))
  writeFileSync(join(ROOT, 'build/agent/locks/test'), '999999'); await lock('test', async () => {}); assert.ok(!existsSync(join(ROOT, 'build/agent/locks/test')))
  writeFileSync(join(ROOT, 'build/agent/locks/test'), String(process.pid)); await assert.rejects(lock('test', async () => {}, { wait: 150 }), /has held the lock/); rmSync(join(ROOT, 'build/agent/locks/test'))
})

test('the first page and the skill are short, say the same, and lead somewhere', () => {
  const text = f => readFileSync(join(ROOT, f), 'utf8'), rows = f => /\| You want \| Use \|\n(?:\|.*\n)+/.exec(text(f))[0].replaceAll('skills/bones/references/', 'references/'), slug = h => h.trim().toLowerCase().replace(/[^\w\- ]/g, '').replaceAll(' ', '-')
  for (const f of ['AGENTS.md', 'skills/bones/SKILL.md']) assert.ok(text(f).length < 6000, `${f} has ${text(f).length} characters; makers read it before they begin`)
  assert.equal(rows('AGENTS.md'), rows('skills/bones/SKILL.md')); assert.equal(text('CLAUDE.md').trim(), '@AGENTS.md')
  if (!WIN) for (const d of ['.claude', '.agents']) assert.equal(realpathSync(join(ROOT, d, 'skills/bones')), realpathSync(join(ROOT, 'skills/bones')))
  const refs = readdirSync(join(ROOT, 'skills/bones/references')).map(f => 'skills/bones/references/' + f)
  for (const f of ['AGENTS.md', 'docs/README.md', 'docs/ENGINE.md', 'skills/bones/SKILL.md', ...refs]) for (const [, l] of text(f).matchAll(/\]\(([^)\s]+)\)/g)) if (!l.startsWith('http')) {
    const [path, at] = l.split('#'), to = path ? join(dirname(f), path) : f; assert.ok(existsSync(join(ROOT, to)), `${f}: ${l}`); if (at) assert.ok([...text(to).matchAll(/^#+ (.*)/gm)].some(m => slug(m[1]) === at), `${f}: ${l}`)
  }
  for (const f of ['AGENTS.md', 'skills/bones/SKILL.md', 'skills/bones/references/blood.md']) for (const [, c] of text(f).matchAll(/tools\/bones ([a-z]+)/g)) assert.ok(['mcp', 'help'].includes(c) || Object.hasOwn(OPS, c), `${f}: tools/bones ${c}`)
})
test('docs answer a symbol with its signature', () => {
  assert.match(search('gfx.Batch.push'), /fn Batch\.push\(mut b: Batch, model: u32, m: math\.Mat4\)/); assert.match(search('Agent.goal'), /walks\s+to the marker/); assert.match(search('gfx.Camera'), /fov: f32 = 0\.9/); assert.match(search('BONES_SCRIPT'), /docs\/ENGINE\.md/); assert.equal(search('zzzzqq'), '')
  assert.equal(signature('g.app.end'), 'fn App.end(mut a: App) needs { plat.Plat, rhi.Host }')
  const x = items('namespace a\n/// Adds.\n/// Twice.\npub fn T.add(\n    x: u32,\n) -> u32 needs { rhi.Host } { x }\npub const S: str = """\npub fn fake() {}\n"""\n', 'f'); assert.deepEqual(x.map(i => i.name), ['a.T.add', 'a.S']); assert.equal(x[0].doc, 'Adds. Twice.'); assert.match(x[0].sig, /needs \{ rhi\.Host \}$/)
})
test('compiler errors shrink to place, reason and fix', () => {
  const s = shorten('[check] rejected type_mismatch: expected `str`, found `u64` (hello.init) at games/hello/hello.blood:38:25 (expr 7)\n  --> games/hello/hello.blood:38:25\n   |\n38 |     let sh = rhi.shader(3)\nerror: 1 definition(s) refused')
  assert.match(s, /^games\/hello\/hello\.blood:38:25 type_mismatch: expected `str`, found `u64`\n {4}let sh = rhi\.shader\(3\)\n {4}fix: .*\n {4}takes: fn shader\(wgsl: str\) -> Shader/)
  no(() => create('Bad-Name'), /small letters/); no(() => create('starter'), /taken/); no(() => create('math'), /taken/)
})
test('profiles name the worst offender and find regressions', () => {
  const raw = k => ({ names: ['draw', 'inner', 'sim'], slots: { 1: 'opaque' }, rss: 1 << 20, frames: Array.from({ length: 100 }, (_, i) => [i, i * 16000, 5 * k, 10, 1000, 2, 0, 5, [1], [[1, 0, 1000, 1], [0, 0, 4000 * k, 0], [2, 4000, 500, 0]]]) })
  const a = digest(raw(1)); assert.equal(a.zones.draw.avg, 4); assert.equal(a.own.draw.avg, 3); assert.match(report(a, 'x', raw(1)), /worst offender: CPU zone "draw", 3\.00 ms/); assert.equal(JSON.parse(trace(raw(1), 'x')).traceEvents.filter(e => e.name === 'sim').length, 100)
  const key = 'test-' + process.pid; assert.match(regressions(key, a).text, /no baseline/); const f = saveBaseline(key, a); assert.equal(regressions(key, a).bad, 0); assert.match(regressions(key, digest(raw(2))).text, /REGRESSED.*CPU draw 3\.00 -> 7\.00/); rmSync(join(ROOT, f))
})

test('every folder games/start_KIND is a kind of new game', () => {
  assert.ok(Object.keys(kinds()).includes('third')); assert.ok(!Object.keys(kinds()).some(k => k.endsWith('_api')), 'what grafts may do is no game'); for (const [k, t] of Object.entries(kinds())) assert.ok(t.length > 10, k); no(() => create('fine_name', 'cooking'), /no kind/)
  const name = 'zz_new_test', at = join(ROOT, 'games', name)
  try {
    create(name, 'Third-Person'); assert.ok(existsSync(join(at, name + '.blood')) && existsSync(join(at, 'assets/village.scene')))
    for (const f of ['package.blood', name + '.blood']) { const t = readFileSync(join(at, f), 'utf8'); assert.ok(t.includes(name) && !t.includes('start_third'), f) }
  } finally { rmSync(at, { recursive: true, force: true }) }
  // The shared world: its server knows it by the new name, and its README tells the new commands.
  try {
    create(name, 'world'); for (const f of ['package.blood', name + '.blood', 'server.blood', 'rules.blood', 'link.blood', 'hud.blood', name + '_tests.blood', 'README.md']) { const t = readFileSync(join(at, f), 'utf8'); assert.ok(t.includes(name) && !t.includes('start_world'), f) }
    assert.match(readFileSync(join(at, 'server.blood'), 'utf8'), /REALM: str = "zz_new_test"/)
  } finally { rmSync(at, { recursive: true, force: true }) }
})
test('a lost round is told with its time, and the hint names CALM', () => {
  assert.equal(lostText([]), ''); assert.equal(lostText([{ t: 120, text: 'The jellies win, 0 stars' }]), '; the round ended at 2.0 s ("The jellies win, 0 stars") and began again'); assert.match(lostText([{ t: 60, text: 'a' }, { t: 90, text: 'b' }]), /ended 2 times, first at 1\.0 s \("a"\)/)
  assert.match(calm('agent_demo'), /ask `app\.env\("CALM"\) is \.Some\(_\)` first, then run bones playtest agent_demo --env CALM=1/); assert.equal(calm('start_top'), 'let the tester play without losing: bones playtest start_top --env CALM=1'); assert.match(calm('start_top', { CALM: '1' }), /even with CALM/)
})
test('every checkpoint reached gets as much time as the first', () => {
  const clock = checkpoints(100), at = (t, x, mark) => clock({ t, state: { player: [x, 0, 0, 0] } }, mark && [mark, 0, 0]); assert.ok(at(0, 0, 50)); assert.ok(at(90, 49, 50)); assert.ok(at(96, 50, 100), 'the marker has jumped on'); assert.ok(at(190, 60, 100)); assert.ok(!at(196, 61, 100))
  const far = checkpoints(100), jump = (t, mark) => far({ t, state: { player: [0, 0, 0, 0] } }, [mark, 0, 0]); jump(0, 500); jump(50, 560); assert.ok(!jump(100, 500), 'a marker that jumps about far away buys no time')
})
test('the demos of the site type check in the small workspace they are built in', async () => {
  const to = join(ROOT, 'build/test/site-ws'), demos = readFileSync(join(ROOT, 'site/demos.txt'), 'utf8').split('\n').filter(l => l.trim() && !l.startsWith('#')).map(l => l.split('|')[0].trim()); assert.equal(demos.length, 5)
  const store = mkdtempSync(join(tmpdir(), 'bones-store-')); try {
  const made = await exec('tools/small-ws.sh', [to, ...demos]); assert.equal(made.code, 0, made.all)
  const r = await exec('tools/blood', ['check'], { cwd: to, env: { BLOOD_DB: join(store, 'db') } }); assert.equal(r.code, 0, r.all)
  const web = await exec('tools/wgsl-wasm.sh', [], { cwd: to, env: { BLOOD_DB: join(store, 'db') } }); assert.equal(web.code, 0, web.all)
  // A level that cannot be baked stops no build, so nothing else tells that a demo went out without it.
  const out = mkdtempSync(join(store, 'baked-')), baked = await exec('tools/bake.sh', ['games/show_players/assets', out], { cwd: to, env: { BLOOD_DB: join(store, 'db') } }); assert.equal(baked.code, 0, baked.all); assert.ok(existsSync(join(out, 'garden.scene.baked')), baked.all)
  } finally { rmSync(store, { recursive: true, force: true }) }
})
test('the small workspace is never made over a folder with something in it', async () => {
  // In a workspace of its own: were the script wrong, it would delete this one.
  const at = mkdtempSync(join(tmpdir(), 'bones-ws-')), put = (...f) => { for (const x of f) { mkdirSync(join(at, x, '..'), { recursive: true }); writeFileSync(join(at, x), 'here') } }, all = ['ws/engine/a', 'ws/games/wgsl_lab/a', 'ws/games/studio/a', 'ws/tools/a', 'ws/package.lock', 'other/engine/mine']; put(...all)
  try {
    writeFileSync(join(at, 'ws/tools/small-ws.sh'), readFileSync(join(ROOT, 'tools/small-ws.sh'))); const make = to => exec('sh', ['tools/small-ws.sh', to], { cwd: join(at, 'ws') })
    link(join(at, 'ws'), join(at, 'link')); writeFileSync(join(at, 'ws/workspace.blood'), 'Workspace { toolchain: "1.2.3", members: [] }')
    for (const [to, why] of [['.', /holds it/], ['..', /holds it/], ['/', /holds it/], ['../link', /holds it/], ['games', /to be copied/], ['engine/new', /to be copied/], ['../other', /not empty/]]) { const r = await make(to); assert.equal(r.code, 1, `${to}: ${r.all}`); assert.match(r.all, why); for (const f of all) assert.equal(readFileSync(join(at, f), 'utf8'), 'here', `${f} after ${to}`) }
    for (let k = 0; k < 2; k++) { const r = await make('build/new'); assert.equal(r.code, 0, r.all); assert.ok(existsSync(join(at, 'ws/build/new/engine/a'))) }
    assert.match(readFileSync(join(at, 'ws/build/new/workspace.blood'), 'utf8'), /toolchain: "1\.2\.3", members: \["engine/, 'the same compiler')
  } finally { rmSync(at, { recursive: true, force: true }) }
})
test('the copy of P-256 is what the tls of the locked Blood has, and a change in it is named', async () => {
  const good = await exec('node', ['tools/p256.mjs']); assert.equal(good.code, 0, good.all)
  const at = mkdtempSync(join(tmpdir(), 'bones-p256-')), copy = f => writeFileSync(join(at, f), readFileSync(join(ROOT, f)))
  try {
    for (const d of ['tools', 'engine/p256']) mkdirSync(join(at, d), { recursive: true })
    for (const f of ['package.lock', 'tools/p256.mjs', 'tools/libs.mjs', ...readdirSync(join(ROOT, 'engine/p256')).map(f => `engine/p256/${f}`)]) copy(f)
    const p = join(at, 'engine/p256/p256.blood'), was = readFileSync(p, 'utf8'), now = was.replace(/(fn p256_fe_add\([^]*?)mont_adc/, '$1mont_sbb'); assert.notEqual(now, was); writeFileSync(p, now)
    const bad = await exec('node', ['tools/p256.mjs'], { cwd: at }); assert.equal(bad.code, 1); assert.match(bad.all, /engine\/p256\/p256\.blood is not what Blood's tls v[\d.]+ has: `p256_fe_add`\./)
    writeFileSync(p, was); const page = join(at, 'engine/p256/README.md'); writeFileSync(page, readFileSync(page, 'utf8').replace(/(`tls` of Blood )\S+/, '$10.0.1'))
    const old = await exec('node', ['tools/p256.mjs'], { cwd: at }); assert.equal(old.code, 1); assert.match(old.all, /README\.md says that the copy is from Blood 0\.0\.1, but it was compared with/)
  } finally { rmSync(at, { recursive: true, force: true }) }
})
test('a model that is missing, white or without bones is a problem; a remark about one is not', () => {
  for (const l of ['asset: hero.fbx: the FBX is cut short', 'asset: a/hero.FBX: "a/hero.FBX" was not found below the assets folder', 'asset: hero.fbx: warning: texture "skin.png" was not found beside the model', 'asset: crate.fbx: the model has no skeleton', 'level: a.fbx cannot be read: it is empty']) assert.match(l, TROUBLE)
  for (const l of ['asset: textures/skin.png: "textures/skin.png" was not found below the assets folder', 'asset: hero.fbx: warning: some points follow more than 4 bones', 'level: a.fbx: mesh "x" is shown subdivided']) assert.doesNotMatch(l, TROUBLE)
})
