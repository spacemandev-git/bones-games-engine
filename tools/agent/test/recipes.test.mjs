// node --test --test-force-exit tools/agent/test/recipes.test.mjs: a wrong word in a recipe that a game holds as text is told before the game runs.
import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync, rmSync, readdirSync, existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { ROOT, Session } from '../core.mjs'
import { scratch, sweep } from './scratch.mjs'
import { literals, kindOf, recipesOf, misread, mended } from '../recipes.mjs'
import { meanings, COLOURS } from '../names.mjs'
import { troubles } from '../ops.mjs'

const Q = '"""', G = scratch('words'), dir = join(ROOT, 'games', G), ctx = { session: new Session('test-recipes') }; after(() => { rmSync(dir, { recursive: true, force: true }); sweep() })
const write = files => { rmSync(dir, { recursive: true, force: true }); for (const [f, t] of Object.entries(files)) { mkdirSync(dirname(join(dir, f)), { recursive: true }); writeFileSync(join(dir, f), t) } }

test('text is found in source with its line, past comments, quotes and what is filled in', () => {
  const l = literals(`// "not this"\nlet a = "x \\"y\\" $n" + 'c'\nlet b = ${Q}\n    one\n      two\n    ${Q}\nlet c = "\${if n > 0 { "in" } else { "}" }} end"\nlet d = '"'\nlet e = "last"`)
  assert.deepEqual(l.map(x => [x.text.trimEnd(), x.line, x.open]), [['x "y" \u0002', 2, true], ['one\n  two', 4, false], ['\u0002 end', 7, true], ['last', 9, false]])
})
test('a text is a recipe by the call it stands in or by its first words, and other text is left alone', () => {
  for (const [kind, text, before] of [['terrain', 'terrain size=4\nlevel height=0'], ['terrain', 'hills', 'kit.land_from('], ['model', '# a hut\nmodel hut\nbox (1,1,1)'], ['effect', 'effect puff\nlayer a sprites'], ['sound', 'sound hum gain 1\nsine freq 2'], ['move', '0 idle; 0.4 arm_r up 9'], ['sound words', 'soft knock', 'k.sound("hit", '], ['effect words', 'dust', 'g.k.effect("puff", '], ['actor', 'fox', 'k.actor('], ['person', 'colours skin=#fff\nbody height=1.8'],
    [undefined, 'terrain'], [undefined, 'model of a car'], [undefined, '0 points'], [undefined, 'sound off\nmusic on', 'k.ui.text('], ['model', 'model hut\nuse door'], ['model', 'model hut\nstyle art=print']]) if (!(kind === undefined && /^sound off/.test(text))) assert.equal(kindOf({ text, before, open: false }), kind, text)
  assert.equal(kindOf({ text: 'model hut\nbox \u0002', open: true }), undefined, 'a text with gaps is whole only when the game runs')
})
test('one wrong word in each kind of recipe is told with file, line and the words that exist', async () => {
  write({
    'land.blood': `pub const LAND: str = ${Q}\n    terrain size=512\n    # hills\n    noise kind=hills height=30\n    ${Q}\nfn wet(n: u32) -> str { "terrain size=$n\\nlevel hight=2" }\n`,
    'rest.blood': `const HUT: str = ${Q}\n    model hut\n    wall: boxx (1,1,1)\n    ${Q}\nconst PUFF: str = "effect puff\\nlayer a sprites\\n wobble 3"\nconst HUM: str = "sound hum\\nsaww freq 9"\nfn f() { h.learn("wave", "0 idle; 0.4 armm_r up 90")\n k.actor("rangr", o)\n k.sound("win", "loud flugelhorn") }\n`,
    'good.blood': `const OK: str = "terrain size=512\\nnoise kind=ridged height=30 scale=90"\nfn g() { k.sound("win", "fanfare")\n k.sound("hit", "heavy wood thud") }`, 'land_tests.blood': 'let bad = "terrain size=512\\nnoise kind=wrong"',
    'assets/a.scene': 'entity stone at=1,0,1\n  modle file=a.txt\n', 'assets/b.mat': 'about bricks\ncolour = nothing_like_it(1)\n',
    'assets/c.level': '// two faults\nlevel crypt view=top size=40x26\nkind # wall solid\nkind . floor\nplann\n  start stairs_up\nroom way sise=6x4..9x7\n',
    'assets/d.pieces': 'pieces harbour cell=5 high=3 levels=8\nside path open\nsied wall\n', 'assets/styles/e.style': 'style mine version=1\nfor 3d\nneeds shadr\nwobble\n'
  })
  const { count, wrong } = await misread(ctx, G), at = (f, what) => { const l = wrong.find(l => l.startsWith(`games/${G}/${f} `)); assert.ok(l, `${f} is not among\n${wrong.join('\n')}`); assert.match(l, what) }
  at('land.blood:4', /terrain: noise: kind=hills is unknown; use one of smooth, billow, ridged/); at('land.blood:6', /line 2.*hight/); at('rest.blood:3', /`boxx`; did you mean `box`/); at('rest.blood:5', /effect: line 3: `wobble` is not a field/); at('rest.blood:6', /'saww' is not a layer/)
  at('rest.blood:7', /"armm_r" is neither/); at('rest.blood:8', /person: no character called "rangr"; near it: ranger/); at('rest.blood:9', /not understood: flugelhorn/); at('assets/a.scene:2', /`modle` is not a block.*`model`/); at('assets/b.mat:2', /material: /)
  // Levels and styles tell all their faults at once: each has its own line.
  at('assets/c.level:5', /level: .*plann.*plan/); at('assets/c.level:7', /level: .*sise.*size/); at('assets/d.pieces:3', /pieces: .*sied.*side/); at('assets/styles/e.style:3', /style: needs takes shape and shader, not `shadr`/); at('assets/styles/e.style:4', /style: `wobble` is no setting/)
  assert.equal(wrong.length, 15, wrong.join('\n')); assert.equal(count, 16)
})
test('a scene tells each mistake on its own line, with the word by meaning and the line put right; words of its sounds are read', async () => {
  write({ 'g.blood': 'fn g() { k.sound("ding", "ding")\n k.sound("meow", "cat meows") }\n',
    'assets/w.scene': 'scene w\nentity air\n  sky look=sunset\nentity ground\n  terrain size=60\n  cover heather\nentity hut at=3,0,3\n  mesh cube size=1,1,1 colour=#ff0000\n  light power=20 ofset=0,1.4,0\n  sound say="zorblax flurp" range=30\n  sound say="wind in tall grass" range=30\n' })
  const { wrong } = await misread(ctx, G), at = (f, what) => { const l = wrong.filter(l => l.startsWith(`games/${G}/${f} `)); assert.ok(l.some(x => what.test(x)), `${what} at ${f} is not among\n${wrong.join('\n')}`) }
  at('assets/w.scene:3', /^\S+ scene: `sunset` is not a look\. Did you mean `golden_hour`\?\n  write: sky look=golden_hour$/); at('assets/w.scene:6', /scene: `heather` is not a kind\. Did you mean `meadow`\?\n  write: cover meadow$/)
  // Two mistakes of one line: each is told, and the line stands once, with both put right.
  at('assets/w.scene:8', /scene: `cube` is not a kind\. Did you mean `box`\?$/); at('assets/w.scene:8', /scene: `mesh` has no field `colour`\. Did you mean `color`\?\n  write: mesh box size=1,1,1 color=#ff0000$/)
  at('assets/w.scene:9', /`ofset`\. Did you mean `offset`\?\n  write: light power=20 offset=0,1\.4,0$/); at('assets/w.scene:10', /sound words: not understood: zorblax, flurp/)
  at('g.blood:1', /sound words: not understood: ding; the engine's word: bell/); at('g.blood:2', /sound words: not understood: cat, meows\. Recorded in the library: cat_meow \(bones assets use "sound cat_meow" /)
  assert.equal(wrong.length, 8, wrong.join('\n'))
  assert.deepEqual(mended('  sky look=sunset', '`sunset` is not a look. Did you mean `dust`?'), { why: '`sunset` is not a look. Did you mean `golden_hour`?', line: '  sky look=golden_hour' })
  assert.deepEqual(mended('  npc who=baker-1 does=dance', '`dance` is not a does. Choose from: stand, wander'), { why: '`dance` is not a does. Choose from: stand, wander', line: '  npc who=baker-1 does=dance' })
})
// The rule for every line under "write:": it passes the reader itself. Held over every word the table of meanings knows for a scene,
// each on a line of its own, and over lines with several mistakes at once.
test('every line that check writes out for a scene is read without a mistake', async () => {
  const VALUE = { offset: '1,0,1', color: '#ff0000', size: '1,2,1', rot: '0,45,0', range: '8', power: '5', glow: '1', alpha: '0.5', rough: '0.5', metal: '0.5', say: '"hello"', who: 'baker-1', file: 'crate.txt' }
  const HOLDS = { range: 'light', power: 'light', say: 'npc who=baker-1', who: 'npc', file: 'model' }
  const lines = ['scene w', 'entity ground', '  terrain size=60'], add = l => { lines.push(`entity e${lines.length}`, `  ${l}`); return lines.length }
  const made = []
  for (const [kind, said, right] of meanings()) {
    if (kind === 'look') made.push([add(`sky look=${said}`), `sky look=${right}`])
    else if (kind === 'shape') made.push([add(`mesh ${said} size=1,1,1`), `mesh ${right} size=1,1,1`], [add(`${said} size=1,1,1`), `mesh ${right} size=1,1,1`])
    else if (kind === 'cover') { lines.push(`entity e${lines.length}`, '  terrain size=60', `  cover ${said}`); made.push([lines.length, `cover ${right}`]) }
    else if (kind === 'block') made.push([add(said), right])
    else if (kind === 'field') made.push([add(`${HOLDS[right] ?? 'mesh box'} ${said}=${VALUE[right]}`), `${HOLDS[right] ?? 'mesh box'} ${right}=${VALUE[right]}`])
  }
  for (const [name, hex] of Object.entries(COLOURS)) made.push([add(`mesh box colour=${name}`), `mesh box color=${hex}`])
  // What a first reader wrote: several mistakes on one line, mended one after another.
  made.push([add('mesh cube at=1,0,1 size=1,1,1'), 'mesh box offset=1,0,1 size=1,1,1'], [add('lamp at=2,2,2 colour=orange'), `light offset=2,2,2 color=${COLOURS.orange}`], [add('mesh box scale=2 rotation=0,45,0'), 'mesh box size=2,2,2 rot=0,45,0'])
  // What cannot be put right gets no line: a field that the block does not have by any name.
  const none = add('mesh cube wobble=3')
  write({ 'g.blood': 'fn g() {}\n', 'assets/w.scene': lines.join('\n') + '\n' })
  const { wrong } = await misread(ctx, G), written = new Map(); for (const w of wrong) { const m = /^\S+\/assets\/w\.scene:(\d+) scene: [\s\S]*\n  write: (.*)$/.exec(w); if (m) written.set(+m[1], m[2]) }
  assert.ok(!written.has(none), wrong.filter(w => w.includes(`:${none} `)).join('\n')); assert.ok(wrong.some(w => w.includes(`w.scene:${none} scene: \`cube\` is not a kind. Did you mean \`box\`?`)))
  // Nearly every word of the table leads to a line, and each line is the one expected.
  const lost = made.filter(([n]) => !written.has(n)); assert.ok(lost.length <= made.length * 0.1, `${lost.length} of ${made.length} get no line:\n${lost.map(([n, want]) => `${lines[n - 1].trim()}  (wanted: ${want})\n${wrong.filter(w => w.includes(`w.scene:${n} `)).join('\n')}`).join('\n')}`)
  for (const [n, want] of made) if (written.has(n)) assert.equal(written.get(n), want, lines[n - 1])
  // The rule itself: with every written line in its place, the reader finds no mistake on any of them.
  const mendedScene = lines.map((l, i) => written.has(i + 1) ? `  ${written.get(i + 1)}` : l)
  write({ 'g.blood': 'fn g() {}\n', 'assets/w.scene': mendedScene.join('\n') + '\n' })
  const after = (await misread(ctx, G)).wrong, still = [...written.keys()].filter(n => after.some(w => w.includes(`w.scene:${n} `)))
  assert.deepEqual(still.map(n => `${mendedScene[n - 1].trim()}: ${after.filter(w => w.includes(`w.scene:${n} `)).join(' | ')}`), [])
})
test('a person in the source of a game is told what its builder would leave out, by meaning, and an animal is not read as a person', async () => {
  const one = lines => `fn p() { let t = ${Q}\nlook real\nbody height=1.8\nface\n${lines.join('\n')}\n${Q}\n}\n`
  write({ 'a.blood': one(['hair kind=bald']), 'b.blood': one(['hair bob', 'boots color=purplee']), 'c.blood': one(['hair bob', 'mood furious']), 'd.blood': one(['hair bob color=main*0.6', 'boots color=navy of=leather', 'mood angry']),
    'e.blood': `fn q() { let t = ${Q}\ncolours coat=#6d5a42 under=#d8642a\nfledgling height=0.6\nbody length=1.1\n${Q}\n}\n` })
  const { wrong } = await misread(ctx, G), at = (f, re) => assert.ok(wrong.some(w => w.includes(`${G}/${f}`) && re.test(w)), `${f}: ${wrong.join(' | ')}`)
  at('a.blood:5', /person: "hair kind=bald": hair has no "kind"; (write|nearest) in look real: `hair bald`/); at('b.blood:6', /no colour called "purplee"; did you mean "purple"\?/); at('c.blood:6', /by its meaning: `mood angry`/)
  assert.ok(!wrong.some(w => /\/[de]\.blood/.test(w)), wrong.join(' | '))
})
test('a model is read with what it uses and the art style it names, from the files of the game or the library', async () => {
  const box = 'param s=1\nshape crest\n  a: box (s,1,1)\n'
  write({
    'src.blood': `const A: str = ${Q}\n    model a\n    use parts/crest.txt\n    x: crest\n    y: boxx (1,1,1)\n    ${Q}\nconst B: str = ${Q}\n    model b\n    use made/in_code.txt\n    x: shield\n    ${Q}\nconst C: str = ${Q}\n    model c\n    style art=comic-inc\n    x: box (1,1,1)\n    ${Q}\nconst D: str = ${Q}\n    model d\n    use barrel\n    style art=mine line=2\n    x: barrel\n    ${Q}\nconst E: str = ${Q}\n    model e\n    use made/in_code.txt\n    x: box (1,1\n    ${Q}\n`,
    'assets/parts/crest.txt': box, 'assets/parts/bad.txt': 'shape bad\n  a: box (1,1,1) matt=oak\n', 'assets/styles/mine.style': readFileSync(join(ROOT, 'library/styles/comic-ink.style'), 'utf8').replace('style comic-ink', 'style mine'),
    'assets/things/f.txt': 'model f\nuse ../parts/crest.txt\nx: crest\n', 'assets/things/g.txt': 'model g\nuse nowhere.txt\nx: nowhere\n', 'assets/things/h.txt': 'model h\nuse ../parts/bad.txt\nx: bad\n', 'assets/letter.txt': 'model of a letter\nto nobody\n', 'keys.txt': 'model k\nboxx\n'
  })
  const { count, wrong } = await misread(ctx, G), at = (f, what) => { const l = wrong.find(l => l.startsWith(`games/${G}/${f} `)); assert.ok(l, `${f} is not among\n${wrong.join('\n')}`); assert.match(l, what) }
  at('src.blood:5', /model: .*`boxx`; did you mean `box`/); at('src.blood:14', /model: the style `comic-inc` is not here/); at('src.blood:26', /model: /); at('assets/things/g.txt:2', /model: there is no file things\/nowhere.txt/); at('assets/parts/bad.txt:2', /model, used by .*things\/h.txt: .*matt/)
  assert.equal(wrong.length, 5, wrong.join('\n')); assert.equal(count, 9)
})
test('the recipes of all starters and show games read well', async () => {
  for (const g of readdirSync(join(ROOT, 'games')).filter(g => /^(start|show_|lakeside|dogfight$)/.test(g) && existsSync(join(ROOT, 'games', g, 'package.blood')))) { const { wrong } = await misread(ctx, g); assert.deepEqual(wrong.filter(l => !/ effect words: /.test(l)), [], g) }
})
test('a game that runs with a mistake says so in every answer about it', () => {
  const l = 'mistake: terrain: line 3, noise: kind=hills is unknown; use one of smooth'; assert.deepEqual(troubles(`hello\n${l}\n${l}\nbye`), [l + ' (2 times)'])
})
test('a slip in TELLS is told by the reader of the engine, with its line, and one that is well with its calls passes', async () => {
  const src = (tells, call = 'died') => ({ 'a.blood': `const TELLS: str = ${Q}\n    to https://tell.example.org${tells}\n    ${Q}\nfn f(mut g: Game) {\n    kit.KitDesc { tells: TELLS }\n    g.k.tell.event("${call}", "level=$n")\n}\n` }), at = `games/${G}/a.blood`
  write(src('/v1/logs\n    died level by where you lost\n    died level  where')); const bad = await misread(ctx, G); assert.equal(bad.wrong.length, 2, bad.wrong.join('\n')); assert.match(bad.wrong[0], new RegExp(`^${at}:2 TELLS: leave out what stands behind`)); assert.match(bad.wrong[1], new RegExp(`^${at}:3 TELLS: .died. has no words for the player`)); assert.deepEqual(bad.untold, [])
  write(src('\n    died level  where you lost')); const good = await misread(ctx, G); assert.deepEqual([good.wrong, good.untold, good.notes], [[], [], []])
})
