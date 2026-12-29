// node --test tools/agent/test/tools.test.mjs: everything that needs no game.
import { test } from 'node:test'
import { PassThrough } from 'node:stream'
import { messages } from '../mcp.mjs'
import { start, Runs, Link, remedy, Heard, logged, loggedOnPage } from '../link.mjs'
import { spawn, spawnSync } from 'node:child_process'
import assert from 'node:assert/strict'
import { cpSync, symlinkSync, mkdirSync,mkdtempSync, rmSync, writeFileSync, readFileSync, readdirSync, realpathSync, existsSync, statSync, renameSync, appendFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { pathToFileURL } from 'node:url'
import { dirname, join, relative } from 'node:path'
import { ROOT, inside, output, settings, game, lock, Session, sleep, exec } from '../core.mjs'
import { unheard } from '../web-start.mjs'
import { compile, toFile, fromFile, isFile, chunks, EV, PADS, PAD_NUMBERS, padName, KEYS, keyName, shown } from '../script.mjs'
import { encode, decode, compare, sheet, suspicious, shrink } from '../png.mjs'
import { items, search, signature } from '../docs.mjs'
import { plan, techniques } from '../gameplay.mjs'
import { shorten, refusals, create, kinds, lost, turn, test as tested, lacking, native, strangers, linked, ALONE } from '../build.mjs'
import { digest, report, regressions, saveBaseline, trace } from '../profile.mjs'
import { checked, OPS, TROUBLE, unmet, moment } from '../ops.mjs'
import { placing, helping, declaring, wording } from '../playtest.mjs'
import { difference, address, stepsOf } from '../browser.mjs'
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
// A game being written, or broken on purpose, must never become a member of the workspace under test.
function workshop(t, ...games) {
  const root = mkdtempSync(join(tmpdir(), 'bones-games-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  for (const f of ['tools/bones', 'tools/browser.mjs', 'tools/libs.mjs', 'tools/windows.mjs', 'tools/videos.mjs', 'tools/wasm/held.mjs', 'tools/agent', 'package.json', 'workspace.blood', 'skills/bones/references/gameplay.md', ...games.map(g => 'games/' + g)]) cpSync(join(ROOT, f), join(root, f), { recursive: true })
  return root
}
test('before `npm ci` every command works that needs no browser, and the others name it', t => {
  // A copy outside the checkout, for Node looks for node_modules in every folder above.
  const dir = workshop(t, 'starter', 'start_tiles'), bones = (...a) => spawnSync(join(dir, 'tools/bones'), a, { encoding: 'utf8', env: { ...process.env, NODE_PATH: '' } })
  const help = bones('help'); assert.equal(help.status, 0, help.stderr); assert.match(help.stdout, /\n  profile +Measures a game/)
  const plain = bones('new', 'first_try'); assert.equal(plain.status, 0, plain.stderr); assert.ok(existsSync(join(dir, 'games/first_try/first_try.blood')))
  const kind = bones('new', 'second_try', '--kind', 'tiles'); assert.equal(kind.status, 0, kind.stderr); assert.ok(existsSync(join(dir, 'games/second_try/second_try.blood')))
  for (const a of ['screenshot', 'run', 'profile', 'playtest']) { const r = bones(a, 'second_try', '--web'); assert.equal(r.status, 1, a + r.stdout); assert.equal(r.stderr.trim(), 'playwright-core, which drives the browser, is not installed\nDo: npm ci', a) }
})
test('lighting settings in generated scenes leave a bake for the finished layout', t => {
  const root = workshop(t, 'start_first'), name = 'test_light', dir = join(root, 'games', name)
  const idea = 'first person, baked lighting, dark interiors, soft shadows, contact shadows, no ambient occlusion'
  const result = spawnSync(join(root, 'tools/bones'), ['new', name, '--idea', idea], { encoding: 'utf8' })
  assert.equal(result.status, 0, result.stderr)
  assert.match(result.stdout, /bones scene bake/)
  const scene = readFileSync(join(dir, 'assets/ruin.scene'), 'utf8')
  assert.match(scene, /sun azimuth=292 .* width=3 contact=0.3\n  sky ao=0\n/)
  assert.doesNotMatch(scene, /bake=|roofs=/)
})
test('the tiles starter takes only known settings from an idea', t => {
  const root = workshop(t, 'start_tiles'), name = 'test_idea', dir = join(root, 'games', name)
  const idea = 'isometric heavy hits, no camera shake. code_from_prompt()'
  const result = spawnSync(join(root, 'tools/bones'), ['new', name, '--idea', idea], { encoding: 'utf8' })
  assert.equal(result.status, 0, result.stderr)
  assert.match(result.stdout, /from tiles/)
  assert.match(result.stdout, /Applied .*HIT_STOP = 3/)
  const source = readFileSync(join(dir, name + '.blood'), 'utf8')
  assert.match(source, /const HIT_STOP: u32 = 3/)
  assert.match(source, /const SHAKE: f32 = 0.0/)
  assert.doesNotMatch(source, /code_from_prompt/)
})
test('explicit kind overrides a suggestion and early and late jump settings are independent', t => {
  const root = workshop(t, 'start_side'), name = 'test_side_idea', dir = join(root, 'games', name)
  const result = spawnSync(join(root, 'tools/bones'), ['new', name, '--kind', 'side', '--idea', 'first person game with forgiving jumps, no coyote time, no shake'], { encoding: 'utf8' })
  assert.equal(result.status, 0, result.stderr)
  assert.match(result.stdout, /from side/)
  const source = readFileSync(join(dir, name + '.blood'), 'utf8')
  assert.match(source, /const COYOTE: f32 = 0\.0$/m)
  assert.match(source, /const JUMP_BUFFER: f32 = 0\.12$/m)
  assert.match(source, /const SHAKE: f32 = 0\.0$/m)
})
test('an idea without a known technique makes the game, ends well and says what was not matched', t => {
  const root = workshop(t, 'starter'), result = spawnSync(join(root, 'tools/bones'), ['new', 'test_plain', '--idea', 'a lonely gardener who revives withered glimmerstones'], { encoding: 'utf8' })
  assert.equal(result.status, 0, result.stderr); assert.ok(existsSync(join(root, 'games/test_plain/test_plain.blood')))
  assert.match(result.stdout, /Not matched, which is no fault: .*glimmerstones.*plain starter.*bones guide "a lonely gardener/); assert.doesNotMatch(result.stdout, /No technique matches/)
})
test('an idea that asks for a screen is answered with the ready ones', t => {
  const root = workshop(t, 'starter'), made = (name, idea) => { const r = spawnSync(join(root, 'tools/bones'), ['new', name, '--idea', idea], { encoding: 'utf8' }); assert.equal(r.status, 0, r.stderr); return r.stdout }
  assert.match(made('test_shop', 'a shop where I buy three potions with coins and see them in my bag'), /Ready screens for it.*bones ui add test_shop shop, bones ui add test_shop bag/)
  assert.doesNotMatch(made('test_coins', 'a lonely gardener gathers coins'), /ui add test_coins shop/)
})
test('NAME guide is guide NAME, and the browser build is found under every word for it', () => {
  const run = (...w) => { const r = spawnSync(process.execPath, ['tools/bones', ...w], { cwd: ROOT, encoding: 'utf8' }); return { code: r.status, text: r.stdout + r.stderr } }
  for (const [name, head] of [['terrain', /^terrain\n/], ['character', /^characters\n/], ['vfx', /^effects\n/], ['kit', /^start\n/], ['build', /^browser\n/]]) { const r = run(name, 'guide'); assert.equal(r.code, 0, `${name}: ${r.text.slice(0, 200)}`); assert.match(r.text, head) }
  // A guide of its own stays, and a command without one explains itself.
  assert.match(run('model', 'guide').text, /^A recipe is text/); assert.match(run('font', 'guide').text, /^bones font DO/)
  assert.equal(run('blubb', 'guide').code, 2); no(() => checked('terrain', { do: 'guide' }), /bones guide terrain/)
  for (const w of ['web', 'build', 'publish', 'html']) { const t = run('guide', w, '--short').text; for (const x of ['bones build GAME --web', 'tools/build-web.sh', 'tools/pack.sh']) assert.ok(t.includes(x), `guide ${w} lacks ${x}`) }
})
test('a game that says nothing to tools is refused at once, with the reason, and never waited for', async t => {
  const root = workshop(t, 'starter', 'start_third')
  const { mute } = await import(pathToFileURL(join(root, 'tools/agent/core.mjs')))
  const { OPS } = await import(pathToFileURL(join(root, 'tools/agent/ops.mjs')))
  assert.equal(mute('start_third'), null); assert.match(mute('starter')[0], /neither engine\/kit nor engine\/agent/)
  const g = 'zz_mute', d = join(root, 'games', g); mkdirSync(d, { recursive: true })
  writeFileSync(join(d, 'package.blood'), 'Package { name: "zz_mute" entry: "zz_mute.main" deps: [Dep { name: "kit" }] }'); writeFileSync(join(d, 'zz_mute.blood'), 'namespace zz_mute\n// let k = kit.Kit.open(d)\n')
  assert.match(mute(g)[0], /lists kit in package.blood, but never calls kit.Kit.open/)
  for (const op of ['playtest', 'profile']) await assert.rejects(async () => OPS[op].run({}, { game: g }), e => e.refusal && /never calls kit.Kit.open/.test(e.message))
  writeFileSync(join(d, 'zz_mute.blood'), 'namespace zz_mute\nfn f() { let k = kit.Kit.open(d) }\n'); assert.equal(mute(g), null)
  let n = 0; assert.match(await unheard(async () => n += 60, () => false, 30, 5), /draws, but nothing in it has read/)
  let said = false; setTimeout(() => said = true, 60); assert.equal(await unheard(async () => 5, () => said, 20, 5), '')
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
test('play, screenshot and the page playtest take the same words: a key alone is pressed, and a shot has a name', () => {
  const both = 'Enter, hold W 2s, Space, move 320 180, click, wait 500ms, shot finish', c = compile(both), kinds = c.events.map(e => e.kind)
  assert.deepEqual(kinds, [EV.down, EV.up, EV.down, EV.up, EV.down, EV.up, EV.move, EV.press, EV.release]); assert.deepEqual(c.shots, [{ t: c.frames, name: 'finish' }])
  assert.deepEqual(compile('Enter').events, compile('press Enter').events); assert.deepEqual(compile('W+Shift 0.5s').events, compile('press W+Shift 0.5s').events)
  // `up` and `down` alone are the arrow keys; with a key after them they are the steps of that name.
  assert.deepEqual(compile('Up').events.map(e => e.code), [KEYS.up, KEYS.up]); assert.deepEqual(compile('down W, up W').events.map(e => [e.kind, e.code]), [[EV.down, KEYS.w], [EV.up, KEYS.w]])
  no(() => compile('shot a, shot A'), /give every shot a different name/); no(() => compile('shot'), /is not a shot/); no(() => compile('Enter 2'), /is not a step/)
  // The page is played with a real keyboard and mouse: the same steps, and those it cannot do are named as such.
  const page = stepsOf(both); assert.equal(page.length, 7); assert.deepEqual(page.at(-1), { shot: 'finish' }); assert.equal(stepsOf('press Enter, hold W 1s, down W, up W, wheel -1').length, 5)
  no(() => stepsOf('look left 90'), /"look left 90" is a step for bones play and playtest --play: the page is played with a real keyboard and a real mouse/); no(() => stepsOf('dance'), /unknown step "dance"/)
})
test('what a game logged is told with its time, and the engine\'s own lines of every start are left out', () => {
  const f = join(tmpdir(), `bones-heard-${process.pid}.log`), r = { log: f, game: 'my_game' }; writeFileSync(f, '[bones] no graphics card\nlevel: 45 things, 45 built\ntheme Meadow: picked for this game\nearly line\n')
  try {
    const h = new Heard(r); assert.deepEqual(h.lines, [], 'what stood there before the play is not of the play')
    writeFileSync(f, readFileSync(f, 'utf8') + 'door open\n[bones] a note of the engine\nhalf a li'); h.take(120); writeFileSync(f, readFileSync(f, 'utf8') + 'ne\nmistake: sound "x" is not there\n'); h.take(300)
    assert.deepEqual(h.lines, [[120, 'door open'], [300, 'half a line'], [300, 'mistake: sound "x" is not there']])
    assert.equal(logged(h.lines, r, null), '\nlogged by the game, with the time of the game:\n  2.0 s  door open\n  5.0 s  half a line\n  5.0 s  mistake: sound "x" is not there\nall of it: bones log my_game')
    const many = Array.from({ length: 9 }, (_, i) => [i * 60, `line ${i}`]), keep = f + '.kept', t = logged(many, r, keep); assert.match(t, /the last 6 of 9 lines/); assert.ok(!t.includes('line 2\n') && t.includes('line 3\n')); assert.ok(t.endsWith('the whole log: ' + relative(ROOT, keep))); assert.equal(readFileSync(keep, 'utf8'), readFileSync(f, 'utf8')); rmSync(keep)
    assert.equal(logged([], r, keep), '')
    assert.equal(loggedOnPage('+12ms info first picture\n+812ms log door open\n+900ms log [bones] x\n+1500ms warning w\n+2100ms log won', 'c.txt'), 'logged by the game (by the time since the page was opened):\n  0.8 s  door open\n  2.1 s  won')
  } finally { rmSync(f, { force: true }) }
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
test('a mouse button is held and drags, a finger too, and all of the way is drawn', () => {
  const show = t => compile(t).events.map(e => [e.t, e.kind, e.code, e.x, e.y])
  assert.deepEqual(show('mouse down 10 20, move 30 40, mouse up'), [[0, EV.move, 0, 10, 20], [1, EV.press, 1, 10, 20], [3, EV.move, 0, 30, 40], [4, EV.release, 1, 30, 40]]); assert.deepEqual(show('mouse down right')[0], [0, EV.press, 3, 0, 0])
  const d = show('drag 10 20 to 110 40 10f'); assert.deepEqual([d[1], d.at(-1)], [[2, EV.press, 1, 10, 20], [22, EV.release, 1, 110, 40]]); assert.equal(d.filter(e => e[1] === EV.move).length, 11); assert.deepEqual(d[6].slice(3), [60, 30])
  const f = show('drag finger 10 20 to 110 40 10f'); assert.deepEqual([f[0], f[10], f.at(-1)], [[0, EV.touch, 1, 10, 20], [39, EV.drag, 1, 110, 40], [46, EV.lift, 1, 110, 40]])
  assert.deepEqual(show('tap 5 6 0.5s').map(e => e[0]), [0, 30]); assert.deepEqual(shown(compile('wait 1s, drag 10 20 to 110 40 2s').events), [[50, 199]])
  assert.deepEqual(shown(compile('wait 1s, move 10 20, wait 2s').events), [[58, 105]], 'a tooltip has time to come')
  no(() => compile('drag 1 2 3 4'), /drag 400 300 to 600 300/); no(() => compile('mouse 1 2'), /mouse down 400 300/); no(() => compile('down mouse'), /"mouse" is not a key[\s\S]*mouse down/)
})
test('buttons are laid out for the input that a person wrote, and the text of a playtest says which that was', async () => {
  const a = compile('hold W 1s, click 640 380, wait 2s, press Enter, wait 1s'), lit = shown(a.events); assert.deepEqual(lit, [[48, 71], [174, 197]].map(([x, y], i) => [lit[i][0], lit[i][1]])); assert.ok(lit[0][0] <= 60 && lit[0][1] > 64)
  assert.deepEqual(shown(compile('hold W 1s').events), []); assert.deepEqual(shown(a.events.map(({ ui, ...e }) => e)), [], 'the automatic player presses where nothing is drawn')
  assert.deepEqual(shown(fromFile(toFile(a.events)).events), lit); assert.deepEqual(shown(fromFile(toFile(a.events.map(({ ui, ...e }) => e))).events), []); assert.deepEqual(shown(fromFile('60 5 1 640 380\n64 6 1 640 380').events), [[48, 71]])
  const said = []; await Link.prototype.play.call({ ask: async l => { said.push(l.split(' ')); return {} } }, a.events, a.frames)
  assert.equal(said.reduce((n, s) => n + +s[1], 0), a.frames); const at = said.map((s, i) => [said.slice(0, i).reduce((n, x) => n + +x[1], 0), s[2]]); assert.equal(at.find(([t]) => t === 60)[1], 'all'); assert.equal(at[0][1], 'none'); assert.equal(at.at(-1)[1], 'all')
})
test('a hint about goals is written in the words of the game at hand', () => {
  // Who speaks and where: a game on the kit, one with a link of its own, and one that is not there.
  assert.equal(wording('start_third').voice, 'g.k.agent'); assert.equal(wording('agent_demo').voice, 'g.agent'); assert.equal(wording('no_such_game').voice, 'agent'); assert.match(wording('agent_demo').where.file, /^games\/agent_demo\/agent_demo\.blood$/)
  // A place: a thing of the scene whose name is near, a place the game names already, and what a flat game writes.
  assert.match(placing('reach the mill', 'start_third'), /^say where it is, every tick, in games\/start_third\/start_third\.blood:\d+: g\.k\.agent\.marker\("reach the mill", g\.level\.find\("mill"\) \?\? math\.Vec3\.ZERO\) \("mill" stands in your scene\)/)
  assert.match(placing('lever pulled', 'agent_demo'), /: g\.agent\.marker\("lever pulled", lever_pos\(\)\) \(as the line for "lever" has it\).*g\.agent\.probe\("lever pulled distance", WHAT_IS_LEFT\); or $/)
  assert.match(placing('survive', 'start_tiles'), /\.k\.agent\.marker\("survive", PLACE\) \(PLACE as the game has it for .*: math\.Vec3\.new\(.*, 0\.0, .*\)\)/)
  // No goal at all: both lines, where they go, and how two steps follow each other. No place is guessed from the word "won".
  assert.match(declaring('start_third'), /^no goals declared, so nothing was played towards\. Every tick, in games\/start_third\/start_third\.blood:\d+: g\.k\.agent\.goal\("won", DONE\) .* g\.k\.agent\.marker\("won", g\.level\.find\("NAME"\) \?\? math\.Vec3\.ZERO\) \(NAME: an entity of your scene, such as \w+.*First this, then that/)
  assert.match(helping('start_third', 'lever', true), /^say in `frame` what completes it: g\.k\.agent\.note\("lever by", "hold use 3s"\)/)
})
test('a picture can wait for a moment: the end of a round, a value, a note, a goal, a time', () => {
  const was = { tick: 10, values: { lives: 3, Score: 0 }, notes: { phase: 'day' }, goals: { door: false } }, now = { tick: 12, values: { lives: 2, Score: 0 }, notes: { phase: 'Night', 'last round': '1: Lost in the dark, 0 stars' }, goals: { door: true } }
  const met = t => moment(t).met(now, was)
  assert.equal(met('lost'), 'the round ended: "Lost in the dark, 0 stars"'); assert.equal(met('over'), met('lost')); assert.equal(met('won'), null); assert.equal(moment('lost').met(now, now), null, 'the same round is not a new end')
  assert.equal(moment('won').met({ notes: { 'last round': '2: Home, 2 stars' } }, now), 'the round ended: "Home, 2 stars"'); assert.equal(moment('won').met({ notes: { 'last round': '2: Home by dawn, won' } }, now), 'the round ended: "Home by dawn, won"')
  assert.equal(met('lives < 3'), 'lives is 2'); assert.equal(met('lives<3'), 'lives is 2'); assert.equal(met('lives >= 3'), null); assert.equal(met('lives changes'), 'lives went from 3 to 2'); assert.equal(met('score changes'), null)
  assert.equal(met('goal Door'), 'goal "door" is done'); assert.equal(met('phase = night'), 'phase is "Night"'); assert.equal(met('"phase" != "night"'), null); assert.equal(met('time >= 0.2'), 'time is 0.2'); assert.equal(met('time > 5'), null)
  assert.equal(moment('lives < 3').known(was), true); assert.equal(moment('livs < 3').known(was), false); assert.equal(moment('goal gate').known(was), false)
  for (const bad of ['nonsense', 'lives < three', '']) assert.throws(() => moment(bad), e => e.refusal && /write: lost, won or over/.test(e.message), bad)
  // `Enter` and `press Enter` are one step, for the title as for anything else.
  assert.deepEqual(compile('Enter, wait 1s'), compile('press Enter, wait 1s'))
})
test('a press on the closing screen, which tools leave out, is told with the way that has it', () => {
  const over = { t: 100, text: 'Rung, 3 stars' }, at = s => compile(s).events
  assert.match(unmet('moor', at('wait 2s, press Enter'), over, { jump: 44 }), /^the round ended by frame 100 \("Rung, 3 stars"\).*: the Enter of frame 120 met no button\. .*bones screenshot moor --menus --play "press Enter, …"$/); assert.match(unmet('moor', at('wait 2s, click 3 4'), over), /the click of frame 120/)
  assert.ok(unmet('moor', at('hold W 3s'), over).note); assert.ok(unmet('moor', at('wait 2s, press Enter'), over, { fire: 40 }).note, 'a key of the game'); assert.ok(unmet('moor', at('click 1 1, wait 3s, click 3 4'), over).note, 'a game of clicks')
})
test('a known trap says what to change in the game', () => {
  const trap = 'blood trap: bounds_check in ui:ui.Ui.add at engine/ui/kit.blood:585: index 0 out of bounds for len 0'; assert.match(remedy(`loading\n${trap}\nbye`), /behind `if !g\.k\.drawing\(\) \{ return \}`/); assert.equal(remedy('blood trap: bounds_check in my_game:my_game.step at x.blood:5: index 3 out of bounds for len 3'), '')
  for (const l of ['page error: unreachable', '+2668ms error unreachable', 'The game stopped: unreachable', 'page error: RuntimeError: unreachable']) assert.match(remedy(`loading\n${l}\nbye`), /Play the same natively[^]*`if g\.level\.ready`/, l)
  assert.equal(remedy('the tower is unreachable from here'), ''); assert.equal(remedy('blood trap: unreachable in my_game:my_game.step at x.blood:5'), '')
})
test('settings go into the address of the page that --keys visits', () => {
  assert.equal(address({ game: 'agent_demo', env: { BUG: 'dead' } }), 'BUG=dead'); assert.equal(address({ game: 'agent_demo' }), ''); assert.equal(address({ folder: true, game: '/x', env: { START: 'a b' } }), 'START=a+b'); no(() => address({ game: 'agent_demo', env: { BUGG: '1' } }), /reads no setting named BUGG/)
})
test('a checkout without the fetched libraries is told so before anything is compiled', () => {
  const d = mkdtempSync(join(tmpdir(), 'bones-bare-')); try {
    assert.equal(lacking(d).length, 2); assert.match(lacking(d)[0], /^engine\/rhi\/third_party\/wgpu\/\w/); assert.match(lacking(d)[1], /^engine\/plat\/third_party\/sdl3\/\w/)
    assert.throws(() => native(d), e => e.refusal && /are not in this checkout yet: engine\/rhi\/third_party\/wgpu\/[\w-]+ and engine\/plat\/third_party\/sdl3\/[\w-]+ are missing\nDo: sh tools\/fetch-native\.sh/.test(e.message))
    mkdirSync(join(d, lacking(d)[0]), { recursive: true }); assert.equal(lacking(d).length, 1); assert.throws(() => native(d), /sdl3\/[\w-]+ is missing/)
    mkdirSync(join(d, lacking(d)[0]), { recursive: true }); assert.deepEqual(lacking(d), []); native(d)
  } finally { rmSync(d, { recursive: true, force: true }) }
  // `check GAME` and every tool that draws ask this first: here the libraries are in place, and nothing is said.
  assert.deepEqual(lacking(), []); const src = readFileSync(join(ROOT, 'tools/agent/ops.mjs'), 'utf8'); assert.match(src, /if \(a\.game\) \{ game\(a\.game\); blood\.native\(\) \}\n\s+const text = await blood\.check/)
})
test('the page playtest refuses a game that is not there with the nearest one', () => {
  const r = spawnSync(join(ROOT, 'tools/bones'), ['playtest', 'agent_dem', '--quick', '--keys', 'Enter'], { encoding: 'utf8' })
  assert.equal(r.status, 1); assert.match(r.stderr, /^there is no game "agent_dem"; near it: agent_demo/); assert.match(r.stderr, /Do: write agent_demo/); assert.doesNotMatch(r.stderr, /at \w+ \(/)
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
  const most = m => `(at most ${m * (process.platform === 'win32' ? 2 : 1)} minutes)\n`  // Windows gets twice the time
  const docs = m => ['first', 'more', 'rest'].map(p => `docs:${p} ${most(m)}`).join('')
  assert.equal(list('docs', 'host', 'kinds', '--no-gpu'), `kinds ${most(40)}${docs(30)}host ${most(15)}`); assert.equal(list('docs'), docs(40))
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
    for (const f of ['game.wasm', 'game.threads.wasm']) writeFileSync(join(web, f), 'old') // the second: of a build by 0.9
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
test('models need no graphics driver, and a program that does names the command that fetches it', () => {
  // What the packages of a program ask for, down to the last.
  const all = new Set(), take = n => {
    if (all.has(n)) return; all.add(n); const f = ['engine', 'games', 'organs'].map(d => join(ROOT, d, n, 'package.blood')).find(existsSync)
    if (f) for (const m of readFileSync(f, 'utf8').matchAll(/Dep \{ name: "(\w+)"/g)) take(m[1])
  }
  take('model_demo'); assert.ok(all.has('gltf') && all.has('model')); for (const n of ['rhi', 'plat', 'app', 'gfx', 'kit']) assert.ok(!all.has(n), `model_demo needs ${n}, so nobody without the driver can export a model`)
  for (const t of ["engine/rhi/native/gpu.c:2:10: fatal error: 'webgpu/webgpu.h' file not found", 'clang: error: no such file or directory: \'engine/rhi/third_party/wgpu/linux/lib/libwgpu_native.a\'\nengine/plat/third_party/sdl3: not found', 'ld: cannot find -lSDL3']) {
    const r = refusals(`error: native link failed for studio.main\n${t}`); assert.equal(r.length, 1); assert.match(r[0], /fix: sh tools\/fetch-native\.sh/)
  }
  assert.doesNotMatch(refusals("error: native link failed\nmy.c:2:10: fatal error: 'mine.h' file not found").join(), /fetch-native/)
})

test('a page for the Home Screen has the game\'s own title, and its icon where there is one', async () => {
  const { app, title } = await import('../../web-app.mjs'), dir = mkdtempSync(join(tmpdir(), 'bones-app-'))
  try { writeFileSync(join(dir, 'a_tests.blood'), 'kit.KitDesc { title: "Of a test" }'); assert.equal(title(dir, 'moon_base_2'), 'Moon Base 2')
    writeFileSync(join(dir, 'moon.blood'), 'kit.Page { title: "Mods" }\nkit.Kit.open(kit.KitDesc {\n  sky: false, title: "Moon Garden", tagline: "x" })'); assert.equal(title(dir, 'moon'), 'Moon Garden') } finally { rmSync(dir, { recursive: true, force: true }) }
  const [html, json] = app('<title>Bones</title>', 'Moon "9"', [512, 512]), told = JSON.parse(json)
  assert.match(html, /<link rel="manifest" href="\.\/web-app\.json">.*apple-touch-icon.*<title>Bones<\/title>/); assert.equal(told.name, 'Moon "9"'); assert.equal(told.display, 'fullscreen'); assert.equal(told.icons[0].sizes, '512x512')
  const bare = app('<title>Bones</title>', 'Moon'); assert.ok(!bare[0].includes('icon')); assert.equal(JSON.parse(bare[1]).icons, undefined)
})
test('the picture while a page loads has the hour of the game, and every look of the sky has one', async () => {
  const { HOURS, hour, look, paint } = await import('../../wasm/evening.mjs'), dir = mkdtempSync(join(tmpdir(), 'bones-evening-'))
  const names = [...readFileSync(join(ROOT, 'engine/sky/look.blood'), 'utf8').matchAll(/^ {4}\("(\w+)", "/gm)].map(m => m[1]); assert.ok(names.length > 15)
  for (const n of names) assert.ok(hour(n) !== 'evening' || ['golden_hour', 'autumn', 'noir', 'black'].includes(n), `${n} loads with the evening`)
  const page = readFileSync(join(ROOT, 'engine/rhi/web/index.html'), 'utf8'); assert.equal(page.split(HOURS.evening).length, 2); assert.equal(paint(page, dir), page)
  writeFileSync(join(dir, 'g.blood'), '    // sky.Look.named("desert")\n    let l = sky.Look.named("overcast")\n'); assert.equal(look(dir), 'overcast')
  mkdirSync(join(dir, 'assets')); writeFileSync(join(dir, 'assets/world.scene'), '# sky look=dawn\nsky fog=0.1 look=moonlit\n'); assert.equal(look(dir), 'moonlit'); assert.ok(paint(page, dir).includes(HOURS.night)); rmSync(dir, { recursive: true })
})
test('a build that a newer one cancelled waits for it and has its turn', async () => {
  const other = spawn(process.execPath, ['-e', 'setTimeout(() => {}, 600)']), over = new Promise(ok => other.on('exit', () => ok(true))); let n = 0, free = false; over.then(() => { free = true })
  const r = await turn(async () => n++ ? { code: 0, all: 'built', free } : { code: 1, all: `error: source was superseded by a newer owner (pid ${other.pid}, build)` })
  assert.deepEqual([r.code, r.free, n], [0, true, 2])
  n = 0; assert.equal((await turn(async () => { n++; return { code: 1, all: 'error: something else' } })).code, 1); assert.equal(n, 1)
})
test('a build is asked again when another game was deleted or written while the compiler read it, but not for ever', async () => {
  const gone = { code: 1, all: '[load] rejected store_error: cannot read this file (games/other/other.blood)' }; let n = 0
  assert.equal((await turn(async () => n++ ? { code: 0, all: 'built' } : gone)).code, 0); assert.equal(n, 2)
  n = 0; assert.equal((await turn(async () => { n++; return gone })).code, 1); assert.equal(n, 3)
})
test('tests are asked for a second time only where the compiler lost track of them', () => {
  const wide = { name: 'selection', why: 'over 500 tests; pass --all-reaching' }, gap = { name: 'selection', why: 'incomplete K2 dependency evidence' }
  for (const refusals of [[wide], [gap], [gap, wide]]) assert.ok(lost({ refusals }))
  for (const refusals of [[], [{ name: '', why: 'no matching tests' }], [wide, { name: 'my_game', why: 'unknown name `foo`' }]]) assert.ok(!lost({ refusals }))
  assert.ok(!lost(undefined))
})
test('compiler errors shrink to place, reason and fix', () => {
  const s = shorten('[check] rejected type_mismatch: expected `str`, found `u64` (hello.init) at games/hello/hello.blood:38:25 (expr 7)\n  --> games/hello/hello.blood:38:25\n   |\n38 |     let sh = rhi.shader(3)\nerror: 1 definition(s) refused')
  assert.match(s, /^games\/hello\/hello\.blood:38:25 type_mismatch: expected `str`, found `u64`\n {4}let sh = rhi\.shader\(3\)\n {4}fix: .*\n {4}takes: fn shader\(wgsl: str\) -> Shader/)
  no(() => create('Bad-Name'), /small letters/); no(() => create('starter'), /taken/); no(() => create('math'), /taken/)
})
test('a name that is not there comes with the nearest that are, in each of the compiler\'s ways of saying so', () => {
  const said = (why, src) => shorten(`[check] rejected ${why} at games/g/g.blood:83:14 (expr 7)\n  --> games/g/g.blood:83:14\n   |\n83 |     ${src}\nerror: 1 definition(s) refused`)
  // Another form of the word, on the type and on a value of it. The signature of another type's `translate` is not shown.
  for (const why of ['trait_impl: no trait impl providing `translate` for `math.Mat4`', 'trait_impl: no trait impl providing `translation` for `math.Mat4`', 'dot_call: no method `.translate` on `math.Mat4`']) { const s = said(why, 'let m = math.Mat4.translate(v)'); assert.match(s, /\n {4}near it: math\.Mat4\.from_translation\(translation: Vec3\) -> Mat4\n/, s); assert.doesNotMatch(s, /takes:|Solid/) }
  // A slip, a shorter word, a field; and where the compiler names no type.
  assert.match(said('dot_call: no method `.lenght` on `math.Vec3`', 'v.lenght()'), /near it: math\.Vec3\.length\(\) -> f32/); assert.match(said('dot_call: no method `.dist` on `math.Vec3`', 'a.dist(b)'), /near it: math\.Vec3\.distance\(b: Vec3\) -> f32/)
  assert.match(said('unknown_field: no `jump_hight` field on phys.CharacterDesc: it has `a`, `b`, ... (25 fields)', 'd.jump_hight = 2.0'), /near it: phys\.CharacterDesc\.jump_height: f32 = /)
  assert.match(said('dot_call: captoin', 'g.k.captoin("x")'), /dot_call: nothing here has a `captoin`\n.*\n {4}near it: kit\.Kit\.caption\(text: str\)/); assert.match(said('dot_call: dist', 'p.dist(q)'), /near it: math\.Vec\d\.distance\(/)
  // Nothing near: the type's own page, and for a type of the game or a word that is like nothing, no guess.
  assert.match(said('dot_call: no method `.fly` on `kit.Hero`', 'g.hero.fly()'), /\n {4}what it has: bones api kit\.Hero$/); assert.doesNotMatch(said('dot_call: no method `.frobnicate` on `Game`', 'g.frobnicate()'), /near it|what it has/); assert.doesNotMatch(said('dot_call: zzqq', 'g.zzqq()'), /near it|what it has/)
})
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
test('profiles name the worst offender and find regressions', () => {
  const raw = k => ({ names: ['draw', 'inner', 'sim'], slots: { 1: 'opaque' }, rss: 1 << 20, frames: Array.from({ length: 100 }, (_, i) => [i, i * 16000, 5 * k, 10, 1000, 2, 0, 5, [1], [[1, 0, 1000, 1], [0, 0, 4000 * k, 0], [2, 4000, 500, 0]]]) })
  const a = digest(raw(1)); assert.equal(a.zones.draw.avg, 4); assert.equal(a.own.draw.avg, 3); assert.match(report(a, 'x', raw(1)), /worst offender: CPU zone "draw", 3\.00 ms/); assert.equal(JSON.parse(trace(raw(1), 'x')).traceEvents.filter(e => e.name === 'sim').length, 100)
  const key = 'test-' + process.pid; assert.match(regressions(key, a).text, /no baseline/); const f = saveBaseline(key, a); assert.equal(regressions(key, a).bad, 0); assert.match(regressions(key, digest(raw(2))).text, /REGRESSED.*CPU draw 3\.00 -> 7\.00/); rmSync(join(ROOT, f))
})

test('every folder games/start_KIND is a kind of new game', async t => {
  const root = workshop(t, 'start_third', 'start_world')
  const { create } = await import(pathToFileURL(join(root, 'tools/agent/build.mjs')))
  assert.ok(Object.keys(kinds()).includes('third')); assert.ok(!Object.keys(kinds()).some(k => k.endsWith('_api')), 'what grafts may do is no game'); for (const [k, t] of Object.entries(kinds())) assert.ok(t.length > 10, k); no(() => create('fine_name', 'cooking'), /no kind/)
  const name = 'zz_new_test', at = join(root, 'games', name)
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
  // Every web build asks for the drawn looks and the files of the library that its game names, also a game that names none.
  for (const d of demos) for (const f of ['web-styles', 'library-files']) { const g = d.split('/').pop(), files = await exec('node', [`tools/${f}.mjs`, f === 'web-styles' ? g : `${d}/assets`, join(store, f, g)], { cwd: to }); assert.equal(files.code, 0, `${f} ${g}: ${files.all}`) }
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
  for (const l of ['asset: hero.fbx: the FBX is cut short', 'asset: a/hero.FBX: "a/hero.FBX" was not found below the assets folder', 'asset: hero.fbx: warning: texture "skin.png" was not found beside the model', 'asset: crate.fbx: the model has no skeleton', 'mistake: level: a.fbx cannot be read: it is empty']) assert.match(l, TROUBLE)
  for (const l of ['asset: textures/skin.png: "textures/skin.png" was not found below the assets folder', 'asset: hero.fbx: warning: some points follow more than 4 bones', 'level: a.fbx: mesh "x" is shown subdivided']) assert.doesNotMatch(l, TROUBLE)
})
test('every key has one name in the code, one in scripts, and both stand in one table', () => {
  const code = new Map([...readFileSync(join(ROOT, 'engine/input/input.blood'), 'utf8').matchAll(/^pub const KEY_(\w+): u32 = (\d+)$/gm)].map(m => [m[1], +m[2]])), paper = readFileSync(join(ROOT, 'engine/input/README.md'), 'utf8')
  const row = (from, to) => Array.from({ length: to.charCodeAt() - from.charCodeAt() + 1 }, (_, i) => String.fromCharCode(from.charCodeAt() + i)), runs = [...row('A', 'Z'), ...row('0', '9'), ...Array.from({ length: 12 }, (_, i) => `F${i + 1}`)]
  for (const k of runs) assert.equal(code.get(k), KEYS[k.toLowerCase()], k)
  for (const [k, n] of code) { const word = keyName(n).toLowerCase(); assert.equal(KEYS[word], n, `scripts have no word for KEY_${k}`); if (!runs.includes(k)) { assert.ok(paper.includes(`KEY_${k}\``), `KEY_${k} is not in the table`); assert.ok(paper.toLowerCase().includes(`\`${word}\``), `${word} is not in the table`) } }
  assert.equal(new Set(code.values()).size, code.size); for (const n of new Set(Object.values(KEYS))) assert.ok([...code.values()].includes(n), `no constant for ${keyName(n)}`)
})

// The compiler reads every game that can be started before it looks at one. A game that does not parse so stopped the check of all the others, and
// the answer named only that one: a maker was told of seven games that were not theirs and of nothing in their own.
test('a fault that stops the compiler in another game is told apart from one of the game at hand', () => {
  const d = (code, file, line) => `[load] rejected ${code}: x (${file}) at ${file}:${line}:3\n --> ${file}:${line}:3\n  |\n${line} | x`
  const other = { stage: 'load', ok: false, diagnostics: [d('unbound_name', 'games/zz_bad/start.blood', 6), d('syntax_error', 'games/zz_bad/zz_bad.blood', 88), d('syntax_error', 'grafts/old/old.blood', 3)] }
  // The cause first: what does not parse, not the names that are missing because of it. One line for each folder.
  assert.deepEqual(strangers(other, 'games/mine'), [{ folder: 'games/zz_bad', file: 'games/zz_bad/zz_bad.blood', line: '88', why: 'syntax_error' }, { folder: 'grafts/old', file: 'grafts/old/old.blood', line: '3', why: 'syntax_error' }])
  // A fault of one's own or of the engine among them, a later stage, the whole workspace, a package of the engine, a fault without a place: the ordinary answer.
  const mine = d('syntax_error', 'games/mine/mine.blood', 2)
  for (const [j, dir] of [[{ ...other, diagnostics: [...other.diagnostics, mine] }, 'games/mine'], [{ ...other, diagnostics: [d('syntax_error', 'engine/kit/kit.blood', 2)] }, 'games/mine'], [{ ...other, stage: 'check' }, 'games/mine'], [other, undefined], [other, 'engine/kit'], [{ stage: 'load', diagnostics: ['[load] rejected store_error: cannot read this file'] }, 'games/mine'], [null, 'games/mine']]) assert.deepEqual(strangers(j, dir), [], `${dir}: ${j?.diagnostics?.at(-1)}`)
  // `games/mine_too` is not `games/mine`.
  assert.equal(strangers({ stage: 'load', diagnostics: [d('syntax_error', 'games/mine_too/a.blood', 1)] }, 'games/mine').length, 1)
})
test('the copy in which a game is checked alone is made anew each time, of links to the files as they are now', () => {
  const root = mkdtempSync(join(tmpdir(), 'bones-alone-')), put = (f, t) => { mkdirSync(dirname(join(root, f)), { recursive: true }); writeFileSync(join(root, f), t) }, at = f => join(root, ALONE, f), ino = f => statSync(f).ino
  try {
    put('workspace.blood', 'Workspace { toolchain: "0.0.26", members: ["engine/*", "games/*", "organs/*", "grafts/*", "tools/bench"] }\n'); put('package.lock', 'lock\n')
    put('engine/kit/kit.blood', 'kit'); put('engine/rhi/third_party/wgpu/lib.a', 'large'); put('organs/moss/moss.blood', 'moss'); put('grafts/old/old.blood', 'x'); put('games/zz_bad/package.blood', 'Package {}\n')
    put('games/mine/package.blood', 'Package {\n    deps: [Dep { name: "kit" }, Dep { name: "parts" }]\n}\n'); put('games/mine/mine.blood', 'one'); put('games/mine/assets/world.scene', 'sky')
    put('games/parts/package.blood', 'Package {\n    deps: [Dep { name: "deep" }]\n}\n'); put('games/deep/package.blood', 'Package {}\n')
    // The engine, the organs, the game and the games it is made of; no other game, no graft, no fetched library.
    assert.equal(linked('games/mine', root), 7)
    for (const f of ['engine/kit/kit.blood', 'organs/moss/moss.blood', 'games/mine/mine.blood', 'games/mine/assets/world.scene', 'games/parts/package.blood', 'games/deep/package.blood']) assert.equal(ino(at(f)), ino(join(root, f)), `${f} is a link, not a copy`)
    for (const f of ['games/zz_bad', 'grafts', 'engine/rhi/third_party', 'tools']) assert.ok(!existsSync(at(f)), f)
    assert.equal(readFileSync(at('workspace.blood'), 'utf8'), 'Workspace { toolchain: "0.0.26", members: ["engine/*", "games/*", "organs/*"] }\n')
    // What the compiler may write is a file of the copy's own.
    assert.notEqual(ino(at('package.lock')), ino(join(root, 'package.lock'))); assert.equal(readFileSync(at('package.lock'), 'utf8'), 'lock\n')
    // An editor replaces a file by a new one, a file is deleted, one is added, and something old lies in the copy: the next copy is the checkout of that moment.
    writeFileSync(join(root, 'games/mine/mine.tmp'), 'two'); renameSync(join(root, 'games/mine/mine.tmp'), join(root, 'games/mine/mine.blood')); rmSync(join(root, 'games/mine/assets/world.scene')); put('games/mine/more.blood', 'more'); writeFileSync(at('games/mine/stale.blood'), 'old')
    assert.equal(readFileSync(at('games/mine/mine.blood'), 'utf8'), 'one', 'the old copy still holds the replaced file: it must not be checked again')
    assert.equal(linked('games/mine', root), 7); assert.equal(readFileSync(at('games/mine/mine.blood'), 'utf8'), 'two'); assert.ok(existsSync(at('games/mine/more.blood')))
    for (const f of ['games/mine/assets/world.scene', 'games/mine/stale.blood']) assert.ok(!existsSync(at(f)), f)
    // Taking the copy away takes nothing of the checkout.
    rmSync(join(root, ALONE), { recursive: true }); for (const [f, t] of [['engine/kit/kit.blood', 'kit'], ['games/mine/mine.blood', 'two'], ['games/parts/package.blood', 'Package {\n    deps: [Dep { name: "deep" }]\n}\n']]) assert.equal(readFileSync(join(root, f), 'utf8'), t)
  } finally { rmSync(root, { recursive: true, force: true }) }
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
