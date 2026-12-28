#!/usr/bin/env node
// The judging sheet for effects: every effect the way it has to be judged, from any state of the engine.
//   node tools/research/effects/sheet.mjs fire explosion library/effects/frost_burst.vfx
//   node tools/research/effects/sheet.mjs --all            every preset and everything in library/effects
//   node tools/research/effects/sheet.mjs --out build/fx-sheet --jobs 4 --raw
//   --demo build/vfx_demo_old   another build of the demo, to lay an older state beside this one
// Needs build/vfx_demo (tools/blood build vfx_demo.main -o build/vfx_demo). Changes nothing: it prints the effect,
// rewrites only its `stage`, `view` and `show` lines in a scratch copy and asks the demo for frames.
// One PNG per effect, 1216 wide:
//   rows 1-4  up to 24 moments near by, in the effect's own light: every frame or two at the start, then the whole life
//   row 5     six of them as an outline, black on white: the effect without its light, flash and shake layers,
//             where it differs from the empty set by more than 40 of 255
//   row 6     three moments at play distance by day, as large as in a 960x540 window (no scaling)
//   row 7     the same by night
// key.txt beside them: name, camera, the seconds of every cell. With --raw the single frames stay in OUT/raw/NAME/.
// What the outline is not: a matte. Smoke as dark as the floor behind it is missed, a decal on the floor counts.
import { spawn } from 'node:child_process'
import { readFileSync, writeFileSync, mkdirSync, rmSync, readdirSync, existsSync } from 'node:fs'
import { dirname, join, resolve, basename, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { tmpdir } from 'node:os'
import { decode, encode } from '../../agent/png.mjs'

const here = dirname(fileURLToPath(import.meta.url)), root = resolve(here, '../../..')
const argv = process.argv.slice(2), flag = k => argv.includes('--' + k)
const arg = (k, d) => { const i = argv.indexOf('--' + k); return i < 0 ? d : argv[i + 1] }
const demo = resolve(root, arg('demo', 'build/vfx_demo'))
const out = resolve(root, arg('out', 'build/fx-sheet')), jobs = +arg('jobs', 4)
if (!/^build[\\/][^.]/.test(relative(root, out))) { console.error('--out must be a folder inside build/'); process.exit(2) }
if (!existsSync(demo)) { console.error('build it first: tools/blood build vfx_demo.main -o build/vfx_demo'); process.exit(2) }
mkdirSync(out, { recursive: true })

const run = (env, cwd) => new Promise(done => {
  const p = spawn(demo, [], { cwd, env: { ...process.env, BONES_HEADLESS: '1', ...env } }); let o = ''
  p.stdout.on('data', d => o += d); p.stderr.on('data', d => o += d); p.on('close', () => done(o))
})
const presets = async () => (await run({ VFX_DO: 'list' }, root)).split('\n').find((l, i, a) => a[i - 1]?.trim() === 'presets')?.trim().split(/\s+/) ?? []

let names = argv.filter((a, i) => !a.startsWith('--') && !['--out', '--jobs', '--demo'].includes(argv[i - 1]))
if (flag('all')) names = [...await presets(), ...readdirSync(join(root, 'library/effects')).filter(f => f.endsWith('.vfx')).sort().map(f => 'library/effects/' + f)]
if (!names.length) { console.error('name effects, or --all'); process.exit(2) }

// ---- pictures
const blank = (w, h, c = [18, 18, 20]) => { const px = Buffer.alloc(w * h * 4); for (let i = 0; i < px.length; i += 4) { px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; px[i + 3] = 255 } return { w, h, px } }
function scale(im, w, h) {
  const o = blank(w, h)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const x0 = Math.floor(x * im.w / w), x1 = Math.max(x0 + 1, Math.floor((x + 1) * im.w / w)), y0 = Math.floor(y * im.h / h), y1 = Math.max(y0 + 1, Math.floor((y + 1) * im.h / h)); let r = 0, g = 0, b = 0, n = 0
    for (let v = y0; v < y1; v++) for (let u = x0; u < x1; u++) { const i = (v * im.w + u) * 4; r += im.px[i]; g += im.px[i + 1]; b += im.px[i + 2]; n++ }
    const k = (y * w + x) * 4; o.px[k] = r / n; o.px[k + 1] = g / n; o.px[k + 2] = b / n
  }
  return o
}
const crop = (im, x0, y0, w, h) => { const o = blank(w, h); for (let y = 0; y < h; y++) im.px.copy(o.px, y * w * 4, ((y + y0) * im.w + x0) * 4, ((y + y0) * im.w + x0 + w) * 4); return o }
const paste = (to, im, x, y) => { for (let r = 0; r < im.h && y + r < to.h; r++) im.px.copy(to.px, ((y + r) * to.w + x) * 4, r * im.w * 4, (r * im.w + Math.min(im.w, to.w - x)) * 4) }
/// Black where the frame differs from the empty set, white elsewhere.
function outline(im, empty) {
  const o = blank(im.w, im.h, [255, 255, 255])
  for (let i = 0; i < im.px.length; i += 4) if (Math.max(Math.abs(im.px[i] - empty.px[i]), Math.abs(im.px[i + 1] - empty.px[i + 1]), Math.abs(im.px[i + 2] - empty.px[i + 2])) > 40) o.px[i] = o.px[i + 1] = o.px[i + 2] = 0
  return o
}
const G = { '0': 'xxx x.x x.x x.x xxx', '1': '.x. xx. .x. .x. xxx', '2': 'xxx ..x xxx x.. xxx', '3': 'xxx ..x .xx ..x xxx', '4': 'x.x x.x xxx ..x ..x', '5': 'xxx x.. xxx ..x xxx', '6': 'xxx x.. xxx x.x xxx', '7': 'xxx ..x .x. .x. .x.', '8': 'xxx x.x xxx x.x xxx', '9': 'xxx x.x xxx ..x xxx', '.': '... ... ... ... .x.', 's': '... .xx .x. ..x xx.', 'D': 'xx. x.x x.x x.x xx.', 'N': 'x.x xxx xxx x.x x.x', ' ': '... ... ... ... ...', 'm': '... xxx xxx x.x x.x' }
function text(to, s, x, y, k = 2) {
  for (let yy = -k; yy < 5 * k + k; yy++) for (let xx = -k; xx < s.length * 4 * k; xx++) { const i = ((y + yy) * to.w + x + xx) * 4; if (i >= 0 && i < to.px.length) { to.px[i] = to.px[i + 1] = to.px[i + 2] = 0 } }
  ;[...s].forEach((c, n) => (G[c] ?? G[' ']).split(' ').forEach((row, r) => [...row].forEach((d, q) => { if (d === 'x') for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) { const i = ((y + r * k + a) * to.w + x + (n * 4 + q) * k + b) * 4; to.px[i] = 255; to.px[i + 1] = 240; to.px[i + 2] = 200 } })))
}

// ---- one effect
const header = (src, set) => {
  const lines = src.split('\n'), at = lines.findIndex(l => /^layer\b/.test(l)), head = lines.slice(0, at < 0 ? lines.length : at).filter(l => l.trim() && !Object.keys(set).includes(l.trim().split(/\s+/)[0]))
  return [...head, ...Object.entries(set).filter(([, v]) => v !== null).map(([k, v]) => `${k} ${v}`), '', ...lines.slice(at < 0 ? lines.length : at)].join('\n')
}
async function frames(name, src, set, size, dir) {
  rmSync(dir, { recursive: true, force: true }); mkdirSync(join(dir, 'build'), { recursive: true })
  writeFileSync(join(dir, 'e.vfx'), header(src, set))
  const o = await run({ VFX_DO: 'frames', VFX: join(dir, 'e.vfx'), BONES_SIZE: size }, dir)
  const m = o.match(/VFX_TIMES="([^"]+)" VFX_CAMERA="([\d.e-]+) ([\d.e-]+)"/); if (!m) throw new Error(`${name}: no frames\n${o.slice(-600)}`)
  const id = src.match(/^effect\s+(\S+)/m)?.[1] ?? 'effect', times = m[1].split(' ').map(Number)
  return { times, far: +m[2], high: +m[3], shots: times.map((_, i) => decode(readFileSync(join(dir, `build/${id}_${String(i).padStart(2, '0')}.png`)))), empty: decode(readFileSync(join(dir, `build/${id}_empty.png`))), log: o }
}
const CW = 200, CH = 112, GAP = 2, W = 6 * (CW + GAP) + GAP
async function one(name, n) {
  const id = basename(name).replace(/\.vfx$/, ''), dir = join(tmpdir(), `fx-sheet-${process.pid}-${n}`)
  const src = name.endsWith('.vfx') ? readFileSync(resolve(root, name), 'utf8') : (await run({ VFX_DO: 'print', VFX: name }, root)).split('\n').filter(l => !/^TU: |^\s*$/.test(l) || l === '').join('\n').replace(/^[^]*?(?=^effect )/m, '')
  const loop = /^loop\s+yes/m.test(src), stage = src.match(/^stage\s+(\S+)/m)?.[1] ?? 'dusk'
  const whole = await frames(id, src, {}, '480x270', dir + 'a')
  const view = `${whole.far} ${whole.high}`
  // The outline: the same effect without the layers that only light the set or move the camera, so that the particles alone are left.
  const bare = src.split(/^(?=layer\b)/m).filter(b => !/^layer\s+\S+\s+(light|flash|shake)\b/.test(b)).join('')
  const far = Math.min(Math.max(whole.far * 2.5, 12), 34), show = whole.times[whole.times.length - 1]
  // The other five do not need each other.
  const [early, lw, le, day, night] = await Promise.all([
    frames(id, src, { view, show: loop ? 0.4 : 0.35 }, '480x270', dir + 'b'),
    frames(id, bare, { view }, '480x270', dir + 'e'), frames(id, bare, { view, show: loop ? 0.4 : 0.35 }, '480x270', dir + 'f'),
    frames(id, src, { stage: 'day', view: `${far} ${whole.high}`, show }, '960x540', dir + 'c'),
    frames(id, src, { stage: 'night', view: `${far} ${whole.high}`, show }, '960x540', dir + 'd')])
  const all = [...early.times.map((t, i) => ({ t, im: early.shots[i] })), ...whole.times.map((t, i) => ({ t, im: whole.shots[i] }))].sort((a, b) => a.t - b.t).filter((c, i, a) => !i || Math.round(c.t * 60) !== Math.round(a[i - 1].t * 60))
  const mats = [...le.times.map((t, i) => ({ t, im: le.shots[i] })), ...lw.times.map((t, i) => ({ t, im: lw.shots[i] }))].sort((a, b) => a.t - b.t).filter((c, i, a) => !i || Math.round(c.t * 60) !== Math.round(a[i - 1].t * 60))
  const pick = loop ? [1, 5, 10] : [0, 2, 5]
  const rows = Math.ceil(all.length / 6), H = GAP + rows * (CH + GAP) + (CH + GAP) + 2 * (2 * CH + GAP + GAP)
  const sheet = blank(W, H)
  all.forEach((c, i) => { const x = GAP + (i % 6) * (CW + GAP), y = GAP + Math.floor(i / 6) * (CH + GAP); paste(sheet, scale(c.im, CW, CH), x, y); text(sheet, c.t.toFixed(2) + 's', x + 3, y + 3) })
  const lines = all.length > 6 ? [1, 3, 6, 10, 15, all.length - 3].filter(i => i < all.length) : all.map((_, i) => i)
  lines.forEach((k, i) => { const x = GAP + i * (CW + GAP), y = GAP + rows * (CH + GAP); paste(sheet, scale(outline((mats[k] ?? all[k]).im, lw.empty), CW, CH), x, y); text(sheet, all[k].t.toFixed(2) + 's', x + 3, y + 3) })
  for (const [r, f, tag] of [[0, day, 'D'], [1, night, 'N']]) pick.forEach((k, i) => {
    const x = GAP + i * (2 * CW + 2 * GAP), y = GAP + (rows + 1) * (CH + GAP) + r * (2 * CH + 2 * GAP)
    paste(sheet, crop(f.shots[k], 480 - CW, 270 - CH, 2 * CW + GAP, 2 * CH + GAP), x, y); text(sheet, `${tag} ${Math.round(far)}m ${f.times[k].toFixed(2)}s`, x + 3, y + 3)
  })
  writeFileSync(join(out, id + '.png'), encode(sheet))
  if (flag('raw')) { const d = join(out, 'raw', id); mkdirSync(d, { recursive: true }); all.forEach((c, i) => writeFileSync(join(d, `near_${String(i).padStart(2, '0')}.png`), encode(c.im))); writeFileSync(join(d, 'empty.png'), encode(whole.empty)); day.shots.forEach((m, i) => writeFileSync(join(d, `day_${String(i).padStart(2, '0')}.png`), encode(m))); night.shots.forEach((m, i) => writeFileSync(join(d, `night_${String(i).padStart(2, '0')}.png`), encode(m))) }
  for (const s of 'abcdef') rmSync(dir + s, { recursive: true, force: true })
  return `${id}\t${loop ? 'loop' : 'once'}\tstage ${stage}\tnear ${whole.far.toFixed(1)} m at ${whole.high.toFixed(2)}\tplay ${far.toFixed(1)} m\tmoments ${all.map(c => c.t.toFixed(2)).join(' ')}\toutline ${lines.map(k => all[k].t.toFixed(2)).join(' ')}\tfar ${pick.map(k => day.times[k].toFixed(2)).join(' ')}`
}

const key = []; let next = 0, bad = 0
await Promise.all(Array.from({ length: jobs }, async () => { while (next < names.length) { const n = next++; try { key[n] = await one(names[n], n) } catch (e) { bad++; key[n] = `${names[n]}\tFAILED ${String(e.message).split('\n')[0]}`; console.error(e.message) } } }))
writeFileSync(join(out, 'key.txt'), key.join('\n') + '\n')
console.log(`${names.length - bad} sheets in ${relative(root, out)}/, ${bad} failed; key.txt beside them`)
