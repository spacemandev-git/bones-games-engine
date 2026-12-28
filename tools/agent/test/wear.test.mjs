// node --test --test-force-exit tools/agent/test/wear.test.mjs: ordinary words for clothes, jewellery, tools, hair and beards are answered with a line that the look of the recipe can build.
import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT, Session } from '../core.mjs'
import { program } from '../make.mjs'
import { told } from '../told.mjs'
import { LOOKS, ONE, advised, meant, told as wearing, unbuilt, wear } from '../wear.mjs'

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
