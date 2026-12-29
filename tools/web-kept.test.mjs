// node --test tools/web-kept.test.mjs
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { createHash } from 'node:crypto'; import { gunzipSync } from 'node:zlib'; import { bare, named, pack, steps, worth } from './web-kept.mjs'
const key = c => c.repeat(32), noise = n => Buffer.concat(Array.from({ length: Math.ceil(n / 32) }, (_, i) => createHash('sha256').update(String(i)).digest())).subarray(0, n), module = Buffer.from([0, 0x61, 0x73, 0x6d, 1, 0, 0, 0, 1, 4, 1, 0x60, 0, 0])
test('a game takes a name, another one in its place, and is itself again without', () => {
  const one = named(module, key('a')), two = named(one, key('b')), of = b => WebAssembly.Module.customSections(new WebAssembly.Module(b), 'bones.kept').map(s => Buffer.from(s).toString())
  assert.deepEqual([of(module), of(one), of(two)], [[], [key('a')], [key('b')]]); assert.deepEqual(bare(two), module); assert.deepEqual(bare(module), module)
})
test('steps keep every bit, also of what is no whole number of words', () => {
  for (const n of [0, 3, 4, 1001, 4096]) { const x = noise(n), y = steps(x), m = n >> 2, out = Buffer.from(y); let last = 0
    for (let k = 0; k < m; k++) { const z = y[k] | y[m + k] << 8 | y[2 * m + k] << 16 | y[3 * m + k] << 24; last = last + (z >>> 1 ^ -(z & 1)) | 0; out.writeInt32LE(last, k * 4) } assert.deepEqual(out, x) }
})
test('only what is the same in both rounds and comes sooner than it is made goes in', () => {
  const slow = noise(1000), large = noise(1 << 20), r = (k, b, ms) => [key(k), b, ms]
  const got = worth([[r('a', slow, 90), r('b', slow, 90), r('c', slow, 90), r('d', large, 90), r('e', slow, 90), r('f', slow, 1), r('g', large, 230), r('h', large, 330)], [r('a', slow, 80), r('b', noise(1000).reverse(), 80), r('d', large, 80), r('e', slow, 2), r('f', slow, 80), r('g', large, 230), r('h', large, 330)]])
  assert.deepEqual(got.map(g => [g[0][0], g[3]]), [['a', 80], ['h', 330]]) // g takes about as long as its way: no clear gain, and the choice would hang on how busy the machine is
})
test('the file holds its mark, the name, and all results one after the other', () => {
  const [a, b] = [noise(10), noise(400)], f = gunzipSync(pack(key('n'), [[key('a'), a, 0], [key('b'), b, 1]])); assert.equal(f.toString('latin1', 0, 40), 'BONESKPT' + key('n')); assert.equal(f.readUInt32LE(40), 2)
  assert.equal(f.toString('latin1', 84, 116), key('b')); assert.deepEqual([f.readUInt32LE(76), f.readUInt32LE(116), f.readUInt32LE(120)], [10, 400, 1]); assert.deepEqual(f.subarray(124, 134), a); assert.deepEqual(f.subarray(134), steps(b))
})
