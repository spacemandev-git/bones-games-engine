// node --test --test-force-exit tools/agent/test/recipes.test.mjs: a wrong word in a recipe that a game holds as text is told before the game runs.
import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync, rmSync, readdirSync, existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { ROOT, Session } from '../core.mjs'
import { literals, kindOf, recipesOf, misread, mended } from '../recipes.mjs'
import { troubles } from '../ops.mjs'

const Q = '"""', G = `words_test_${process.pid}`, dir = join(ROOT, 'games', G), ctx = { session: new Session('test-recipes') }; after(() => rmSync(dir, { recursive: true, force: true }))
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
