// node --test --test-force-exit tools/agent/test/faces.test.mjs: the studio shows what a face does (a named face, a blink, a look aside, a spoken line) at a chosen size, without captions.
import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { rmSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT } from '../core.mjs'
import { load } from '../png.mjs'

const out = join(ROOT, 'build', `faces-test-${process.pid}.png`); after(() => rmSync(out, { force: true }))
const bones = (...a) => { const r = spawnSync(join(ROOT, 'tools/bones'), ['character', ...a], { cwd: ROOT, encoding: 'utf8' }); return { code: r.status, text: `${r.stdout}${r.stderr}` } }
/// How many pixels of two cells of one row differ clearly.
const differ = (im, w, a, b) => { let n = 0; for (let y = 0; y < im.h; y++) for (let x = 0; x < w; x++) { const p = (y * im.w + a * w + x) * 4, q = (y * im.w + b * w + x) * 4; if (Math.abs(im.px[p] - im.px[q]) + Math.abs(im.px[p + 1] - im.px[q + 1]) + Math.abs(im.px[p + 2] - im.px[q + 2]) > 40) n++ } return n }

test('a face is shown doing what it is asked, at the size asked for', () => {
  const r = bones('sheet', 'ranger', '--view', 'face,face:0:face.laugh:0.5,face:0:blink:0.1,face:0:gaze.-40.0:0.7,face:0:say.Oh_no:0.25,quarter', '--size', '160x160', '--cols', '6', '--bare', '--out', out); assert.equal(r.code, 0, r.text)
  const im = load(out); assert.deepEqual([im.w, im.h], [960, 160])
  // Each differs from the face at rest, and the same face drawn twice would not.
  for (const [i, what] of [[1, 'laugh'], [2, 'blink'], [3, 'gaze'], [4, 'speech'], [5, 'quarter']]) assert.ok(differ(im, 160, 0, i) > 30, `${what} looks like the face at rest`)
})

test('a size or a face that there is not is refused with what there is', () => {
  const small = bones('sheet', 'ranger', '--view', 'face', '--size', '10x10', '--out', out); assert.notEqual(small.code, 0); assert.match(small.text, /32 to 2000/)
  const none = bones('sheet', 'ranger', '--view', 'face:0:face.grimace:0.5', '--out', out); assert.notEqual(none.code, 0); assert.match(none.text, /brow_up/)
})
