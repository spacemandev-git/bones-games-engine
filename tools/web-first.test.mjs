// node --test tools/web-first.test.mjs
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { pack } from './web-first.mjs'
const buffer = (binding, type) => ({ binding, visibility: 4, buffer: { type } }), one = [buffer(0, 'uniform')], two = [buffer(0, 'uniform'), buffer(1, 'storage')], base = 'struct A { x: f32 };\nfn help() {}'
const paint = (code, layout, more = {}) => ({ k: 'createRenderPipeline', layout, drawn: true, vertex: { entryPoint: 'vs', code, buffers: [] }, fragment: { entryPoint: 'fs', code, targets: [{ format: 'rgba8unorm' }] }, primitive: { topology: 'triangle-list' }, ...more })
/// As host.js puts it together again.
const whole = (all, list = all.pipes) => list.map(({ ...p }) => { p.layout = p.layout.map(i => all.layouts[i]); for (const k of ['vertex', 'fragment', 'compute']) if (p[k]) { const { text, ...s } = p[k]; p[k] = { ...s, code: all.texts[text].map(i => all.lines[i]).join('\n') } } return p })
test('the list holds what was drawn with, in its order, and gives every word back', () => {
  const made = [paint(base + '\nfn a() {}', [one, two]), { k: 'createComputePipeline', layout: [two], drawn: true, compute: { entryPoint: 'go', code: base + '\n\nfn b() {}' } }, paint(base, [one], { drawn: false }), paint(base, 'auto'), paint(base + '\nfn a() {}', [one], { multisample: { count: 4 } })]
  const all = pack(made), want = [made[0], made[1], made[4]].map(({ drawn, ...e }) => e); assert.deepEqual(whole(all), want)
  assert.equal(all.layouts.length, 2); assert.equal(all.texts.length, 2); assert.equal(all.lines.length, new Set(all.lines).size)
})
test('what comes after the first picture stands beside it, with the same words and lines', () => {
  const made = [paint(base + '\nfn a() {}', [one]), paint(base + '\nfn wood() {}', [one, two], { after: true }), paint(base + '\nfn a() {}', [two], { after: false }), paint(base + '\nfn never() {}', [one], { after: true, drawn: false })]
  const all = pack(made), bare = ({ drawn, after, ...e }) => e; assert.deepEqual(whole(all), [made[0], made[2]].map(bare)); assert.deepEqual(whole(all, all.after), [bare(made[1])])
  assert.equal(all.texts.length, 2); assert.equal(all.lines.length, new Set(all.lines).size)
})
