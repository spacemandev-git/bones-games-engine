// node --test tools/web-first.test.mjs
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { copyFileSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path'; import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'
import { pack } from './web-first.mjs'; import { stage } from './wasm/stage.mjs'
if (!isMainThread && workerData?.stage) await play(workerData); else {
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
test('the first picture is the first of the game itself, however many a loading screen shows before', async () => {
  // Nine for a quick machine, and more than the stage waits for anything new.
  const dir = mkdtempSync(join(tmpdir(), 'stage-')); try { copyFileSync(new URL('../engine/rhi/web/host.js', import.meta.url), join(dir, 'host.js')); writeFileSync(join(dir, 'game.wasm'), Buffer.from([0, 0x61, 0x73, 0x6d, 1, 0, 0, 0]))
    for (const wait of [0, 9, 40, 200]) assert.equal(await new Promise((yes, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { stage: dir, wait } }); w.once('message', m => { w.terminate(); yes(m) }); w.once('error', no) }), wait ? 'wait world | wood' : 'world | wood', wait + ' loading pictures') } finally { rmSync(dir, { recursive: true, force: true }) }
})
test('what is marked for later waits behind the first picture, also where a loading screen has asked for it', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'stage-')); try { copyFileSync(new URL('../engine/rhi/web/host.js', import.meta.url), join(dir, 'host.js')); writeFileSync(join(dir, 'game.wasm'), Buffer.from([0, 0x61, 0x73, 0x6d, 1, 0, 0, 0]))
    for (const wait of [0, 9]) assert.equal(await new Promise((yes, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { stage: dir, wait, late: true } }); w.once('message', m => { w.terminate(); yes(m) }); w.once('error', no) }), wait ? 'wait world | late wood' : 'world | late wood', wait + ' loading pictures') } finally { rmSync(dir, { recursive: true, force: true }) }
})
test('what gets a stand-in only when it is asked for again waits behind the first picture, as if that had been known', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'stage-')); try { copyFileSync(new URL('../engine/rhi/web/host.js', import.meta.url), join(dir, 'host.js')); writeFileSync(join(dir, 'game.wasm'), Buffer.from([0, 0x61, 0x73, 0x6d, 1, 0, 0, 0]))
    assert.equal(await new Promise((yes, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { stage: dir, wait: 0, coat: true } }); w.once('message', m => { w.terminate(); yes(m) }); w.once('error', no) }), 'world coat | plain wood') } finally { rmSync(dir, { recursive: true, force: true }) }
})
test('a game that reads back what it gave the card gets it, also from an index buffer that was drawn from and then written to again, for which Safari gets a fresh one', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'stage-')); try { copyFileSync(new URL('../engine/rhi/web/host.js', import.meta.url), join(dir, 'host.js')); writeFileSync(join(dir, 'game.wasm'), Buffer.from([0, 0x61, 0x73, 0x6d, 1, 0, 0, 0]))
    assert.equal(await new Promise((yes, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { stage: dir, wait: 40, back: true } }); w.once('message', m => { w.terminate(); yes(m) }); w.once('error', no) }), 'wait world kept | wood') } finally { rmSync(dir, { recursive: true, force: true }) }
})
}
/// A game of one shader for its loading screen, one for its world and one that its fortieth picture draws: says what the stage put into the first part of the list and what into the second.
async function play({ stage: dir, wait, late, coat, back }) {
  const memory = new WebAssembly.Memory({ initial: 4 }), words = (at, w) => { new Uint32Array(memory.buffer, at, w.length).set(w); return [at, w.length] }, text = (at, s) => { const e = new TextEncoder().encode(s); new Uint8Array(memory.buffer, at, e.length).set(e); return [at, e.length] }, up = x => (0x80000000 | x) >>> 0, pipes = {}; let H, one, group, layout, n = 0, asked = 0, kept = false, ink = 0
  const pipe = (name, ...stand) => pipes[name] ??= (s => H.bones_gpu_render_pipeline(...words(400, [s, s, 1, layout, 0, 0, 0, 0, 0, 0, 0, 0, coat ? 4 : 1, 2, 1, 5, 0, 15, 0, ...stand]), ...text(600, `vs ${name}`)))(H.bones_gpu_shader(...text(4000, `${name === 'late' ? '//#later\n' : ''}@vertex fn vs(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f { return vec4f(f32(i), 0, 0, 1); }\n@fragment fn ${name}() -> @location(0) vec4f { return vec4f(1); }`)))
  const draw = (...names) => H.bones_gpu_submit(...words(8000, [1, 1, up(one), 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, ...names.flatMap(k => [2, pipe(k), ...ink ? [5, ink, 0, 0] : [], 3, 0, group, 0, 8, 3, 1, 0, 0]), 12]))
  const bones_start = () => { one = H.bones_gpu_texture(...words(400, [2, 4, 4, 1, 1, 1, 5, 21])); layout = H.bones_gpu_layout(...words(400, [0, 2, 0, 0, 0, 0])); group = H.bones_gpu_group(layout, ...words(400, [0, 0, H.bones_gpu_buffer(16, 0x4c), 0, 0])); if (coat) { H.bones_gpu_single(1) /* the twins for pictures of one sample get it as well */; const old = pipe('plain'); delete pipes.plain; pipe('plain', pipe('coat')); H.bones_gpu_destroy(8, old) } return 0 }
  const read = () => { if (!n) { ink = H.bones_gpu_buffer(16, 0x1c); H.bones_gpu_write_buffer(ink, 0, ...text(9000, 'here it is again')) } else if (n === 5) { H.bones_gpu_write_buffer(ink, 8, ...text(9000, 'as new')); H.bones_gpu_write_buffer(ink, 12, ...text(9000, 'ever')); asked = H.bones_gpu_read(ink, 4, 12) } else if (asked && H.bones_gpu_read_poll(asked, 0, 9100, 12) === 1) { asked = 0; kept = new TextDecoder().decode(new Uint8Array(memory.buffer, 9100, 12)) === ' it as never' } }
  const bones_frame = () => { if (back) read(); if (n++ < wait) { H.bones_plat_loading(0); draw('wait', ...late ? ['late'] : []) } else draw('world', ...late ? ['late'] : [], ...kept ? ['kept'] : [], ...coat ? ['coat', 'plain'] : [], ...n > wait + 40 ? ['wood'] : []); H.bones_plat_present() }
  WebAssembly.instantiate = async (m, i) => { H = i.env; return { exports: { memory, bones_start, bones_frame } } }
  const send = parentPort.postMessage.bind(parentPort), { made, bad } = await stage(dir), named = after => made.filter(e => e.drawn && !e.after === !after && e.layout !== 'auto').map(e => e.fragment.entryPoint).join(' '); send(bad ? String(bad) : `${named(false)} | ${named(true)}`)
}
