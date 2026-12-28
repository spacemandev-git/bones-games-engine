// node --test --test-force-exit tools/agent/test/scale.test.mjs: `bones model check` doubts sizes that were most likely meant otherwise, leaves the models that are shipped alone, and the guide
// says of every basic shape what its numbers are.
import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import { ROOT, Session, rel } from '../core.mjs'
import { MAKE, program } from '../make.mjs'
import { choiceFile } from '../style.mjs'
import { SIZES, boxes, hints, shapes } from '../scale.mjs'

const ctx = { session: new Session('test-scale') }, dir = join(ROOT, 'build', `scale-test-${process.pid}`), file = join(dir, 'it.txt'); mkdirSync(dir, { recursive: true }); after(() => rmSync(dir, { recursive: true, force: true }))
const model = a => MAKE.model.run(ctx, a), checked = async text => { writeFileSync(file, text); return (await model({ do: 'check', what: rel(file) })).text }
const made = async f => { const o = join(dir, `${basename(f)}.obj`); rmSync(o, { force: true }); await program(ctx, 'model_demo', ['obj', f, o, `--choice=${choiceFile(ctx, {})}`], { BONES_PROJECT: ROOT }); return boxes(readFileSync(o, 'utf8')) }
const BASE = 'model it\nbase: box (0.4,0.1,0.4) at=(0,0.05,0)\npost: cylinder 0.02 0.8 at=(0,0.5,0)\n'

test('a part whose numbers were most likely meant otherwise is told with what was read and what to write', async () => {
  for (const [line, said] of [
    ['hat: cone 0.2 0.3 at=(0,0.9,0)', /- half sunk: `hat` \(line 4\): its middle is at y=0\.9, the top of `post` \(line 3\).*y=1\.05, or on=post\.top/],
    ['wheel: cylinder 0.4 0.1 at=(0,0.05,0)', /- twice as wide: `wheel` \(line 4\): `cylinder 0\.4 0\.1` is 0\.8 across and 0\.1 long, and `base` \(line 2\) is 0\.4 wide; the first number is the radius: for the same width write 0\.2/],
    ['leg: cylinder 0.5 0.03 at=(0,0.4,0)', /- wider than long: `leg` \(line 4\).*write cylinder 0\.03 0\.5/],
    ['flag: cylinder 0.05 0.4 at=(0.1,0.5,0)', /- half as high: `flag` \(line 4\).*0\.4 is the whole height, and it hangs 0\.2 above `base` \(line 2\): write 0\.8/],
    ['rail: cylinder 2 90 at=(0,45,0)', /- out of scale: `rail` \(line 4\): `cylinder 2 90` is 4 across and 90 long, 100 times all other parts together; sizes are metres, 5 cm is 0\.05/]
  ]) assert.match(await checked(BASE + line + '\n'), said)
  assert.doesNotMatch(await checked(BASE + 'hat: cone 0.2 0.3 on=post.top\nknob: ball 0.03 at=(0,1.22,0)\n'), /^- (half|twice|wider|out)/m)
})
test('no model of the library is doubted', async () => {
  const home = join(ROOT, 'library/models'), said = []
  const left = readdirSync(home).filter(f => f.endsWith('.txt')), some = async () => { for (let f; (f = left.pop());) said.push(...hints(readFileSync(join(home, f), 'utf8'), await made(join(home, f))).map(h => `${f}: ${h}`)) }
  await Promise.all([some(), some(), some(), some()])
  assert.deepEqual(said, [])
})
test('the guide has a line for each basic shape, and the shapes are as large as it says', async () => {
  const text = (await model({ do: 'guide' })).text; for (const l of Object.values(SIZES)) assert.ok(text.includes('\n  ' + l), l)
  const f = join(dir, 'all.txt'), D = Math.SQRT2 / 2; writeFileSync(f, 'model all\nstyle new\nbox: box (1,2,3)\nball: ball 1\nballs: ball (1,2,3)\ncylinder: cylinder 1 3\ncone: cone 1 3\ncapsule: capsule 1 3\ntube: tube 1 0.5 3\ntorus: torus 1 0.2\nprism: prism 4 1 3\npyramid: pyramid 1 3\nwedge: wedge (1,2,3)\n')
  assert.equal(shapes(readFileSync(f, 'utf8')).length, 11)
  const half = { box: [0.5, 1, 1.5], ball: [1, 1, 1], balls: [1, 2, 3], cylinder: [1, 1.5, 1], cone: [1, 1.5, 1], capsule: [1, 1.5, 1], tube: [1, 1.5, 1], torus: [1.2, 0.2, 1.2], prism: [D, 1.5, D], pyramid: [D, 1.5, D], wedge: [0.5, 1, 1.5] }
  for (const [n, b] of Object.entries(await made(f))) for (let i = 0; i < 3; i++) for (const s of [0, 1]) assert.ok(Math.abs(Math.abs(b[s][i]) - half[n][i]) < 0.08, `${n}: ${b[s]}`)
})
