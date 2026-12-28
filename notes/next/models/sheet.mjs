#!/usr/bin/env node
// The judging sheet for models: the same fixed set from any state of the engine, without names, with a key beside it.
//   node notes/next/models/sheet.mjs                     everything, into build/models-sheet/
//   node notes/next/models/sheet.mjs --only props        props (library and the six recipes) alone; also beasts, people
//   node notes/next/models/sheet.mjs --seed 4            another order (default 9); the key follows
//   node notes/next/models/sheet.mjs --out build/round2  another folder under build/
// What comes out (PNG, and nothing else is written):
//   props-N.png      every prop as the tool shows it, 48 a page, numbered           judge form, colour, hand
//   facets-N.png     the same in `--style low-poly`                                 judge what the style makes of them
//   small.png        every prop 40 pixels on its longer side, each pixel doubled    "what is this?"
//   outline.png      every prop as a black shape, 96 pixels                         "what is this?" by outline alone
//   beasts.png       animals and creatures of `character describe` in the facet look
//   people.png       bodies and hands in the facet look (heads are another critic's)
//   key.txt          number, name, size, parts, triangles, materials, and the numbers of the measure
// The set is set.txt beside this file. A subject the engine no longer has is left out and named in key.txt.
import { spawn } from 'node:child_process'
import { readFileSync, writeFileSync, mkdirSync, existsSync, rmSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { decode, encode } from '../../../tools/agent/png.mjs'

const here = dirname(fileURLToPath(import.meta.url)), root = resolve(here, '../../..'), bones = join(root, 'tools/bones')
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1] }
const out = resolve(root, arg('out', 'build/models-sheet')), seed = +arg('seed', 9), only = arg('only', ''), jobs = +arg('jobs', 8)
if (!/^build[\\/][^.]/.test(relative(root, out))) { console.error('--out must be a folder inside build/, such as build/models-sheet: it is emptied first'); process.exit(2) }
rmSync(out, { recursive: true, force: true }); mkdirSync(join(out, 'raw'), { recursive: true })
const rel = f => relative(root, f)

// ---- the set
const set = { model: [], beast: [], person: [] }
for (const l of readFileSync(join(here, 'set.txt'), 'utf8').split('\n')) {
  const m = l.replace(/\s+#.*$/, '').match(/^(model|recipe|beast|person)\s+(.+)$/); if (!m) continue
  if (m[1] === 'model') set.model.push({ name: m[2].trim(), what: m[2].trim(), from: 'library' })
  else if (m[1] === 'recipe') set.model.push({ name: 'own/' + m[2].trim().replace(/\.txt$/, ''), what: rel(join(here, 'recipes', m[2].trim())), from: 'recipe' })
  else set[m[1]].push({ name: m[2].trim() })
}
// One order for everybody who holds the same seed; names say nothing about it.
let s = seed >>> 0 || 1; const rnd = () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 2 ** 32 }
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1));[a[i], a[j]] = [a[j], a[i]] } return a }
shuffle(set.model).forEach((m, i) => m.n = i + 1); shuffle(set.beast); shuffle(set.person)

// ---- running the tool
const run = (args) => new Promise(done => {
  const p = spawn(bones, args, { cwd: root }); let o = ''
  p.stdout.on('data', d => o += d); p.stderr.on('data', d => o += d); p.on('close', code => done({ code, o }))
})
async function all(tasks) { let i = 0; await Promise.all(Array.from({ length: jobs }, async () => { while (i < tasks.length) await tasks[i++]() })) }
const png = f => { try { return decode(readFileSync(f)) } catch { return null } }

// ---- pictures: RGBA buffers
const blank = (w, h, c = [46, 48, 52]) => { const px = Buffer.alloc(w * h * 4); for (let i = 0; i < px.length; i += 4) { px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; px[i + 3] = 255 } return { w, h, px } }
/// Area average of `im` into w x h, alpha kept (colours are weighted by it).
function scale(im, w, h) {
  const px = Buffer.alloc(w * h * 4)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const x0 = Math.floor(x * im.w / w), x1 = Math.max(x0 + 1, Math.floor((x + 1) * im.w / w)), y0 = Math.floor(y * im.h / h), y1 = Math.max(y0 + 1, Math.floor((y + 1) * im.h / h)); let r = 0, g = 0, b = 0, a = 0, n = 0
    for (let v = y0; v < y1; v++) for (let u = x0; u < x1; u++) { const i = (v * im.w + u) * 4, k = im.px[i + 3]; r += im.px[i] * k; g += im.px[i + 1] * k; b += im.px[i + 2] * k; a += k; n++ }
    const o = (y * w + x) * 4; if (a) { px[o] = r / a; px[o + 1] = g / a; px[o + 2] = b / a } px[o + 3] = a / n
  }
  return { w, h, px }
}
function paste(to, im, ox, oy) {
  for (let y = 0; y < im.h; y++) for (let x = 0; x < im.w; x++) {
    const X = ox + x, Y = oy + y; if (X < 0 || Y < 0 || X >= to.w || Y >= to.h) continue
    const i = (y * im.w + x) * 4, o = (Y * to.w + X) * 4, a = im.px[i + 3] / 255
    for (let k = 0; k < 3; k++) to.px[o + k] = im.px[i + k] * a + to.px[o + k] * (1 - a)
  }
}
const crop = (im, x, y, w, h) => { const px = Buffer.alloc(w * h * 4); for (let v = 0; v < h; v++) im.px.copy(px, v * w * 4, ((y + v) * im.w + x) * 4, ((y + v) * im.w + x + w) * 4); return { w, h, px } }
/// The box of what is not clear.
function box(im) { let x0 = im.w, y0 = im.h, x1 = -1, y1 = -1, n = 0; for (let y = 0; y < im.h; y++) for (let x = 0; x < im.w; x++) if (im.px[(y * im.w + x) * 4 + 3] > 127) { n++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y } return n ? { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1, n } : null }
const double = (im, k) => { const px = Buffer.alloc(im.w * k * im.h * k * 4); for (let y = 0; y < im.h * k; y++) for (let x = 0; x < im.w * k; x++) im.px.copy(px, (y * im.w * k + x) * 4, ((y / k | 0) * im.w + (x / k | 0)) * 4, ((y / k | 0) * im.w + (x / k | 0)) * 4 + 4); return { w: im.w * k, h: im.h * k, px } }
/// The share of a shape that is under three pixels thick: what an opening with a 3 x 3 square takes away.
function thin(im) {
  const { w, h } = im, on = (a, x, y) => x >= 0 && y >= 0 && x < w && y < h && a[y * w + x], src = new Uint8Array(w * h), er = new Uint8Array(w * h); let all = 0, kept = 0
  for (let i = 0; i < w * h; i++) if (im.px[i * 4 + 3] > 127) { src[i] = 1; all++ }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let k = 1; for (let v = -1; v <= 1 && k; v++) for (let u = -1; u <= 1; u++) if (!on(src, x + u, y + v)) { k = 0; break } er[y * w + x] = k }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (src[y * w + x]) { let k = 0; for (let v = -1; v <= 1 && !k; v++) for (let u = -1; u <= 1; u++) if (on(er, x + u, y + v)) { k = 1; break } kept += k }
  return all ? 1 - kept / all : 0
}
const DIGITS = ['111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001', '111100111001111', '111100111101111', '111001010010010', '111101111101111', '111101111001111']
function number(to, n, ox, oy, k = 2) {
  const t = String(n); for (let y = -k; y < 5 * k + k; y++) for (let x = -k; x < t.length * 4 * k; x++) { const o = ((oy + y) * to.w + ox + x) * 4; if (ox + x >= 0 && oy + y >= 0 && ox + x < to.w && oy + y < to.h) { to.px[o] = to.px[o + 1] = to.px[o + 2] = 16 } }
  ;[...t].forEach((d, j) => { for (let y = 0; y < 5 * k; y++) for (let x = 0; x < 3 * k; x++) if (DIGITS[+d][(y / k | 0) * 3 + (x / k | 0)] === '1') { const o = ((oy + y) * to.w + ox + j * 4 * k + x) * 4; to.px[o] = to.px[o + 1] = to.px[o + 2] = 245 } })
}
const save = (name, im) => { writeFileSync(join(out, name), encode(im)); made.push(name) }
const made = [], notes = []

// ---- props
async function props() {
  const ms = set.model, t0 = Date.now()
  await all(ms.flatMap(m => [
    async () => { const r = await run(['model', 'check', m.what]); const k = r.o.match(/size ([\d.]+) x ([\d.]+) x ([\d.]+) m.*?(\d+) parts, (\d+) triangles, (\d+) materials/); if (k) Object.assign(m, { size: [+k[1], +k[2], +k[3]], parts: +k[4], tris: +k[5], mats: +k[6], faults: (r.o.match(/^! /gm) || []).length }); else m.gone = r.o.trim().split('\n')[0] },
    async () => { await run(['model', 'view', m.what, '--size', '192', '--out', rel(join(out, 'raw', `p${m.n}.png`))]) },
    async () => { await run(['model', 'view', m.what, '--size', '192', '--style', 'low-poly', '--out', rel(join(out, 'raw', `f${m.n}.png`))]) },
    async () => { await run(['model', 'view', m.what, '--size', '256', '--transparent', '--out', rel(join(out, 'raw', `t${m.n}.png`))]) },
    async () => { const r = await run(['model', 'check', m.what, '--style', 'low-poly']); const k = r.o.match(/(\d+) triangles/); if (k) m.facets = +k[1] },
  ]))
  const pages = (tag, name) => {
    const per = 48, cols = 8, c = 192
    for (let p = 0; p * per < ms.length; p++) {
      const part = ms.slice(p * per, (p + 1) * per), sh = blank(cols * c, Math.ceil(part.length / cols) * c)
      part.forEach((m, i) => { const im = png(join(out, 'raw', `${tag}${m.n}.png`)), x = (i % cols) * c, y = Math.floor(i / cols) * c; if (im) paste(sh, im.w === c ? im : scale(im, c, c), x, y); number(sh, m.n, x + 5, y + 5) })
      save(`${name}-${p + 1}.png`, sh)
    }
  }
  pages('p', 'props'); pages('f', 'facets')
  // small and outline, from the clear pictures; and the covered pixels for the key
  const cols = 14, c = 56, small = blank(cols * c * 2, Math.ceil(ms.length / cols) * c * 2, [128, 131, 136]), oc = 16, o = 96, outline = blank(oc * o, Math.ceil(ms.length / oc) * o, [236, 236, 232])
  ms.forEach((m, i) => {
    const im = png(join(out, 'raw', `t${m.n}.png`)), b = im && box(im); if (!b) return
    m.covered = b.n; m.fill = b.n / (b.w * b.h)
    const cut = crop(im, b.x, b.y, b.w, b.h), k = 40 / Math.max(b.w, b.h), w = Math.max(1, Math.round(b.w * k)), h = Math.max(1, Math.round(b.h * k))
    const at40 = scale(cut, w, h); m.thin = thin(at40)
    const tile = blank(c, c, [128, 131, 136]); paste(tile, at40, (c - w) >> 1, c - 6 - h); const big = double(tile, 2); number(big, m.n, 3, 3, 1)
    paste(small, big, (i % cols) * c * 2, Math.floor(i / cols) * c * 2)
    const k2 = 80 / Math.max(b.w, b.h), w2 = Math.max(1, Math.round(b.w * k2)), h2 = Math.max(1, Math.round(b.h * k2)), sil = scale(cut, w2, h2)
    for (let j = 0; j < sil.px.length; j += 4) sil.px[j] = sil.px[j + 1] = sil.px[j + 2] = 20
    const ox = (i % oc) * o, oy = Math.floor(i / oc) * o; paste(outline, sil, ox + ((o - w2) >> 1), oy + o - 6 - h2); number(outline, m.n, ox + 3, oy + 3, 1)
  })
  save('small.png', small); save('outline.png', outline)
  notes.push(`props: ${ms.length} in ${((Date.now() - t0) / 1000).toFixed(1)} s`)
}

// ---- animals and people: the pictures of the character tool, names cut off
// `describe` draws four seeds side by side with a name in the corner: keep the first cell only.
async function beasts() {
  const t0 = Date.now(), tiles = []
  await all(set.beast.map((b, i) => async () => {
    const f = join(out, 'raw', `beast${i}.png`), r = await run(['character', 'describe', b.name, '--look', 'facet', '--out', rel(f)]), im = png(f)
    if (!im) { b.gone = r.o.trim().split('\n')[0]; return }
    b.recipe = r.o.split('\n').filter(l => /^(beast|body|head|legs|tail|ears|coat|colours) /.test(l)).join(' | ')
    const w = Math.min(im.w, 320), top = 18; tiles[i] = crop(im, 0, top, w, Math.min(im.h, 440) - top)
  }))
  const ok = set.beast.map((b, i) => [b, tiles[i]]).filter(x => x[1]); if (!ok.length) return
  const cw = 256, across = 6, sc = ok.map(([, im]) => scale(im, cw, Math.round(im.h * cw / im.w))), ch = Math.max(...sc.map(x => x.h)), sh = blank(across * cw, Math.ceil(sc.length / across) * ch)
  sc.forEach((im, i) => { ok[i][0].n = i + 1; const x = (i % across) * cw, y = Math.floor(i / across) * ch; paste(sh, im, x, y); number(sh, i + 1, x + 5, y + 5) })
  save('beasts.png', sh); notes.push(`beasts: ${ok.length} in ${((Date.now() - t0) / 1000).toFixed(1)} s`)
}

/// Bodies and hands: front, side, back and the hands of each recipe, as `character sheet` draws them.
async function people() {
  const t0 = Date.now(), tiles = []
  await all(set.person.map((b, i) => async () => {
    const f = join(out, 'raw', `person${i}.png`), r = await run(['character', 'sheet', b.name.replace(/;\s*/g, '\n'), '--view', 'front,side,back,hands', '--out', rel(f)]), im = png(f)
    if (!im) { b.gone = r.o.trim().split('\n')[0]; return }
    tiles[i] = crop(im, 0, 18, im.w, im.h - 18)
  }))
  const ok = set.person.map((b, i) => [b, tiles[i]]).filter(x => x[1]); if (!ok.length) return
  const cw = 960, sc = ok.map(([, im]) => scale(im, cw, Math.round(im.h * cw / im.w))), ch = Math.max(...sc.map(x => x.h)), sh = blank(2 * cw, Math.ceil(sc.length / 2) * ch)
  sc.forEach((im, i) => { ok[i][0].n = i + 1; const x = (i % 2) * cw, y = Math.floor(i / 2) * ch; paste(sh, im, x, y); number(sh, i + 1, x + 5, y + 5) })
  save('people.png', sh); notes.push(`people: ${ok.length} in ${((Date.now() - t0) / 1000).toFixed(1)} s`)
}

const t0 = Date.now()
await Promise.all([!only || only === 'props' ? props() : 0, !only || only === 'beasts' ? beasts() : 0, !only || only === 'people' ? people() : 0])

// ---- the key
const pad = (v, n) => String(v ?? '-').padEnd(n), num = (v, n) => String(v ?? '-').padStart(n)
const L = [`# key of the sheet, seed ${seed}; do not open before judging`, `# ${notes.join('; ')}; all ${((Date.now() - t0) / 1000).toFixed(1)} s`, '']
if (set.model.some(m => m.n)) {
  L.push('# props: no, name, size x y z (m), parts, triangles, in low-poly style, materials, faults of check, pixels a triangle (covered pixels of the 256 picture * 2 / triangles), share of its box filled, share under 3 pixels thick at 40 pixels')
  for (const m of set.model) L.push(m.gone ? `${num(m.n, 3)}  ${pad(m.name, 18)} LEFT OUT: ${m.gone}` : `${num(m.n, 3)}  ${pad(m.name, 18)} ${pad(m.size?.join(' x '), 22)} ${num(m.parts, 4)} ${num(m.tris, 6)} ${num(m.facets, 6)} ${num(m.mats, 3)} ${num(m.faults, 2)} ${num(m.covered && m.tris ? (m.covered * 2 / m.tris).toFixed(1) : '-', 6)} ${num(m.fill?.toFixed(2), 5)} ${num(m.thin?.toFixed(2), 5)}`)
  const ok = set.model.filter(m => m.tris).map(m => m.tris).sort((a, b) => a - b), mid = a => a[a.length >> 1]
  if (ok.length) L.push('', `# triangles: least ${ok[0]}, middle ${mid(ok)}, most ${ok.at(-1)}, all ${ok.reduce((a, b) => a + b, 0)}; materials, middle: ${mid(set.model.filter(m => m.mats).map(m => m.mats).sort((a, b) => a - b))}`)
}
for (const [k, title] of [['beast', 'animals and creatures (facet)'], ['person', 'people (facet): front, side, back, hands']]) if (set[k].some(b => b.n || b.gone)) { L.push('', `# ${title}`); for (const b of set[k]) L.push(b.gone ? `  -  ${b.name}  LEFT OUT: ${b.gone}` : `${num(b.n, 3)}  ${b.name}${b.tris ? `  (${b.tris} triangles)` : ''}${b.recipe ? `\n       ${b.recipe}` : ''}`) }
writeFileSync(join(out, 'key.txt'), L.join('\n') + '\n')
rmSync(join(out, 'raw'), { recursive: true, force: true })
console.log(`${made.map(f => rel(join(out, f))).join('\n')}\n${rel(join(out, 'key.txt'))}   (the key: after judging)\n${notes.join('; ')}; all ${((Date.now() - t0) / 1000).toFixed(1)} s`)
