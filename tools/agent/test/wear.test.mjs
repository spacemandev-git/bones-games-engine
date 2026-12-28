// node --test --test-force-exit tools/agent/test/wear.test.mjs: ordinary words for clothes, jewellery, tools, hair and beards are answered with a line that the look of the recipe can build.
import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT, Session } from '../core.mjs'
import { program } from '../make.mjs'
import { told } from '../told.mjs'
import { LOOKS, ONE, SAID, advised, meant, told as wearing, unbuilt, wear } from '../wear.mjs'

const ctx = { session: new Session('test-wear') }, files = []; after(() => { for (const f of files) rmSync(f, { force: true }) })
const person = (look, lines) => `look ${look}\nbody age=30 height=1.76\ncolours main=#4a6a86 second=#3a3d4a\nface\nhair crop\nwear tunic\nwear trousers\nwear shoes\n${lines.join('\n')}\n`
/// What the engine says of a recipe: '' when it builds. Nothing is drawn.
const built = async (look, lines) => {
  const f = ctx.session.path('work', `wear-${process.pid}-${files.length}.txt`); files.push(f); writeFileSync(f, `=== it\n${person(look, lines)}`)
  const r = await program(ctx, 'character', [], { BONES_HEADLESS: '1', BONES_DRAW: '0', BONES_FRAMES: '100000', RECIPE: f, ASK: 'check', MOVES: 'idle' }); assert.ok(!r.sig, r.text); return /^wrong\t(.*)$/m.exec(r.text)?.[1] ?? (/^(ok|look|fault)\t/m.test(r.text) ? '' : r.text.slice(-300))
}
const pool = async (list, f, n = 2) => { const left = [...list]; await Promise.all(Array.from({ length: n }, async () => { while (left.length) await f(left.pop()) })) }

test('every line that is written instead of a word is one that this look builds', async () => {
  const sockets = new Set([...readFileSync(join(ROOT, 'docs/CHARACTER_WORDS.md'), 'utf8').split('### Sockets')[1].split('### Colours')[0].matchAll(/^\| `(\w+)` \|/gm)].map(m => m[1])); assert.ok(sockets.size > 20)
  await pool(LOOKS, async look => {
    const lines = new Set(); for (const [w, e] of wear()) { const l = meant(w.split(' ').at(-1), look, w.includes(' ') ? w.split(' ')[0] : '').line, own = /^mesh \w+ at=(\w+)$/.exec(l); assert.ok(e[look], w); if (own) assert.ok(sockets.has(own[1]), l); else lines.add(l) }
    // One figure wears many of them at once: each is still read and built by itself.
    const all = [...lines]; for (let i = 0; i < all.length; i += 45) assert.equal(await built(look, all.slice(i, i + 45)), '', look)
  })
})
test('the parts that only some looks build are those that the engine refuses elsewhere', async () => {
  for (const look of LOOKS) assert.equal(await built(look, [...ONE].filter(([, of]) => of.includes(look)).map(([w]) => w)), '', look)
  // One mistake ends a reading, so each is asked for by itself, and two looks take turns.
  await pool([...ONE].map(([w, of], i) => [w, LOOKS.filter(k => !of.includes(k))[i % (3 - of.length)]]), async ([w, look]) => assert.match(await built(look, [w]), new RegExp(`nothing builds "${w}" in this look`), `${w} in ${look}`))
  for (const [w, of] of ONE) for (const look of LOOKS) assert.ok(of.includes(look) || meant(w, look), `${w} in ${look}`)
})
test('a complaint names the line for the look, or for all, and leaves alone what it does not know', () => {
  const said = 'it: line 9, "hood": nothing builds "hood" in this look'
  assert.equal(advised(said, 'real'), said + '; write in look real: `headwear kind=hood`')
  assert.equal(advised('line 3, "hair mohawk": no cut called "mohawk"; did you mean "bob"?', 'facet'), 'line 3, "hair mohawk": no cut called "mohawk"; nearest in look facet: `hair quiff`')
  assert.equal(advised('line 3, "hair tonsure": no cut called "tonsure"; did you mean "bun"?', 'facet'), 'line 3, "hair tonsure": no cut called "tonsure"; write in look facet: `hair balding`')
  assert.equal(advised('line 2, "wear blouse": no garment called "blouse"; there are tshirt, coat'), 'line 2, "wear blouse": no garment called "blouse"; write in every look: `wear longsleeve`')
  assert.match(advised('line 2, "necklace": nothing builds "necklace" in this look'), /look facet and real has none: .*`mesh necklace at=on_neck`/)
  assert.equal(advised('no gear called "zither"; there are sword'), 'no gear called "zither"; there are sword')
  assert.deepEqual(told(new Map([['cast: line 9, "hood": nothing builds "hood" in this look', 2]])), ['mistake: cast: line 9, "hood": nothing builds "hood" in this look; write in look facet: `hood up=1`; write in look painted and real: `headwear kind=hood` (2 times)'])
  assert.deepEqual(wearing('zither, umbrellas', 'real').length, 1)
})
test('a recipe is told before the run what its look cannot build', () => {
  assert.deepEqual(unbuilt(person('real', ['shawl color=main', 'scarf'])).map(x => x.line), [9]); assert.deepEqual(unbuilt(person('facet', ['shawl', 'hood up=1', 'skirt'])), [])
})
test('a key or a value in ordinary words is answered by what it means, not by its letters', () => {
  const say = (line, why) => advised(`line 4, "${line}": ${why}`, 'real')
  assert.match(say('face mood=furious', 'face has no "mood"; did you mean "odd"?'), /face has no "mood"; `mood` is a line of its own: `mood angry`$/)
  assert.match(say('body pose=shy', 'body has no "pose"; there are age, sex'), /`pose` is a line of its own: `pose shy`$/)
  assert.match(say('body mood=gruff', 'body has no "mood"; there are age, sex'), /`mood NAME`, bones character list moods$/)
  assert.match(say('mood furious', 'name=furious; there are neutral, happy, sad, angry'), /name=furious; by its meaning: `mood angry`; there are neutral, happy, sad, angry$/)
  assert.match(say('mood name=mad', 'name=mad; did you mean "sad"?'), /name=mad; by its meaning: `mood angry`$/)
  assert.match(say('body build=fat', 'build=fat; there are slim, heavy'), /by its meaning: `build=heavy`; there are slim, heavy$/)
  assert.match(say('pose standing', 'no pose called "standing"; there are straight, shy'), /by its meaning: `pose straight`; there are straight, shy$/)
  assert.match(say('body age=old', 'age=old should be a number from 1 to 110'), /from 1 to 110; old is about `age=72`$/)
  assert.match(say('body height=tall', 'height=tall should be a number from 0.2 to 12'), /tall is about `height=1.9`$/)
  // A kind is the first word of the line, or the part has none.
  assert.match(say('hair kind=bald', 'hair has no "kind"; there are cut, color'), /hair has no "kind"; nearest in look real: `hair shaved`$/)
  assert.match(say('hair type=zigzag', 'hair has no "type"; there are cut, color'), /its name is the first word: `hair NAME`, bones character list haircuts$/)
  assert.match(say('hat kind=tophat', 'hat has no "kind"; did you mean "band"?'), /`hat` comes in one kind, its keys: bones character words hat$/)
  assert.match(say('beard type=bushy', 'say which beard: beard NAME; there are stubble, short, full'), /beard has no "type"; write in look real: `beard full`$/)
  assert.match(say('gear kind=sword', 'say which gear: gear NAME; there are sword, blade'), /gear has no "kind"; write `gear sword`$/)
  assert.match(say('hair none', 'no cut called "none"; did you mean "long"?'), /nearest in look real: `hair shaved`$/)
  // Another name of a key, a slip of the finger, and a colour key that was taken for a line.
  assert.match(say('hair colour=red', 'hair has no "colour"; there are cut, color, tips'), /hair has no "colour"; write `color=red`$/)
  assert.match(say('wear dress colour=red', 'garment dress has no "colour"; did you mean "color"?'), /garment dress has no "colour"; write `color=red`$/)
  assert.match(say('hair lenght=long', 'hair has no "lenght"; there are cut, color, length'), /hair has no "lenght"; did you mean "length"\?$/)
  assert.match(say('face hair=long', 'no colour called "long"; did you mean "blond"?'), /`hair=` of face is a colour, and "long" is none; the hair itself is a line of its own: `hair NAME`/)
  // A name is listed once, and what the table does not know stays as the engine said it.
  assert.match(say('pose x', 'no pose called "x"; there are a, b, a, c, b'), /there are a, b, c$/)
  for (const why of ['line 2, "body legs=9": legs=9 should be from 0.4 to 1.6', 'line 2, "face skin=purplee": no colour called "purplee"; did you mean "purple"?', 'line 3, "boots zip=1": boots has no "zip"; did you mean "tip"?']) assert.equal(advised(why, 'real'), why)
})
test('the engine reads every line that the table of ordinary words writes for a person', async () => {
  const lines = new Set(); for (const [at, of] of Object.entries(SAID.value)) { const [part, key] = at.split(' '); for (const to of Object.values(of)) lines.add(key === 'name' ? `${part} ${to}` : `${part} ${key}=${to}`) }
  assert.ok(lines.size > 40, String(lines.size)); for (const look of LOOKS) assert.equal(await built(look, [...lines]), '', look)
  // The other names of a key name a key that many parts have, and the lines that people take for a key are lines.
  for (const k of new Set(Object.values(SAID.key))) assert.equal(await built('real', [`boots ${k}=${k === 'of' ? 'leather' : 'red'}`]), '', k)
  assert.equal(await built('real', ['mood happy', 'pose shy', 'gait tempo=1']), '')
})
test('a key that hair does not have, a colour and a stuff that are none are told before anything is built', async () => {
  assert.match(await built('real', ['hair kind=bald']), /"hair kind=bald": hair has no "kind"/)
  assert.match(await built('facet', ['beard style=long']), /"beard style=long": beard has no "style"/)
  assert.match(await built('real', ['boots color=purplee']), /no colour called "purplee"; did you mean "purple"\?/)
  assert.match(await built('painted', ['boots of=lether']), /of=lether: materials are skin, linen, wool, leather/)
  // What is right passes: a colour of the recipe's own, one made darker, a plain word, and a cut with the keys of the lines behind it.
  assert.equal(await built('real', ['boots color=main*0.7 trim=second', 'boots color=navy of=leather', 'hair bob color=#553311 length=chin']), '')
})
