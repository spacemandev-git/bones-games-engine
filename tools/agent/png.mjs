// Pictures without dependencies: PNG in and out, scaling, comparison, contact sheets with captions.
import { inflateSync, deflateSync, crc32 } from 'node:zlib'
import { readFileSync, writeFileSync } from 'node:fs'
import { Refusal } from './core.mjs'

const MAGIC = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
/// { w, h, px } with px as tightly packed RGBA. 8 bits per channel, not interlaced: what games and browsers write.
export function decode(b) {
  if (b.length < 33 || !b.subarray(0, 8).equals(MAGIC)) throw new Refusal('this is not a PNG file')
  let w, h, type, pal, trns; const data = []
  for (let i = 8; i + 8 <= b.length;) {
    const n = b.readUInt32BE(i), k = b.toString('latin1', i + 4, i + 8), d = b.subarray(i + 8, i + 8 + n); i += 12 + n
    if (k === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); type = d[9]; if (d[8] !== 8 || d[12] || !(type in { 0: 1, 2: 1, 3: 1, 4: 1, 6: 1 })) throw new Refusal('only 8-bit PNG files without interlacing are supported'); if (!w || !h || w * h > 1 << 26) throw new Refusal(`a ${w}x${h} picture is too large`) }
    else if (k === 'PLTE') pal = d; else if (k === 'tRNS') trns = d; else if (k === 'IDAT') data.push(d); else if (k === 'IEND') break
  }
  const c = [1, 0, 3, 1, 2, 0, 4][type], row = w * c, px = Buffer.alloc(w * h * 4); let z
  try { z = inflateSync(Buffer.concat(data), { maxOutputLength: (row + 1) * h }) } catch { throw new Refusal('the PNG data is damaged') }
  if (z.length < (row + 1) * h) throw new Refusal('the PNG file is cut short')
  let prev = Buffer.alloc(row)
  for (let y = 0; y < h; y++) {
    const f = z[y * (row + 1)], cur = z.subarray(y * (row + 1) + 1, (y + 1) * (row + 1))
    for (let i = 0; i < row; i++) {
      const a = i >= c ? cur[i - c] : 0, u = prev[i], q = i >= c ? prev[i - c] : 0; let p = 0
      if (f === 1) p = a; else if (f === 2) p = u; else if (f === 3) p = (a + u) >> 1; else if (f === 4) { const t = a + u - q, pa = Math.abs(t - a), pb = Math.abs(t - u), pc = Math.abs(t - q); p = pa <= pb && pa <= pc ? a : pb <= pc ? u : q }
      cur[i] += p
    }
    prev = cur
    for (let x = 0, i = 0, o = y * w * 4; x < w; x++, i += c, o += 4) {
      if (type === 3) { const k = cur[i]; px[o] = pal[k * 3]; px[o + 1] = pal[k * 3 + 1]; px[o + 2] = pal[k * 3 + 2]; px[o + 3] = trns && k < trns.length ? trns[k] : 255 }
      else if (c < 3) { px[o] = px[o + 1] = px[o + 2] = cur[i]; px[o + 3] = c === 2 ? cur[i + 1] : 255 }
      else { px[o] = cur[i]; px[o + 1] = cur[i + 1]; px[o + 2] = cur[i + 2]; px[o + 3] = c === 4 ? cur[i + 3] : 255 }
    }
  }
  return { w, h, px }
}
/// Opaque RGB, filtered against the row above, which suits rendered pictures. `plain` leaves the filter out: smaller for pictures of few colours.
export function encode({ w, h, px }, plain) {
  const row = w * 3, z = Buffer.alloc((row + 1) * h)
  for (let y = 0; y < h; y++) { const o = y * (row + 1); const up = y && !plain; z[o] = up ? 2 : 0; for (let x = 0; x < w; x++) for (let k = 0; k < 3; k++) { const i = (y * w + x) * 4 + k; z[o + 1 + x * 3 + k] = px[i] - (up ? px[i - w * 4] : 0) } }
  const chunk = (k, d) => { const b = Buffer.alloc(12 + d.length); b.writeUInt32BE(d.length, 0); b.write(k, 4, 'latin1'); d.copy(b, 8); b.writeUInt32BE(crc32(b.subarray(4, 8 + d.length)), 8 + d.length); return b }
  const head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = 2
  return Buffer.concat([MAGIC, chunk('IHDR', head), chunk('IDAT', deflateSync(z, { level: plain ? 9 : 6 })), chunk('IEND', Buffer.alloc(0))])
}
export const load = f => { try { return decode(readFileSync(f)) } catch (e) { if (e.refusal) throw new Refusal(`${f}: ${e.message}`); throw new Refusal(`cannot read ${f}`, 'check the path') } }
export const save = (f, im) => writeFileSync(f, encode(im))

/// Averages down to `w` pixels wide; never scales up.
export function shrink(im, w) {
  if (im.w <= w) return im
  const h = Math.max(1, Math.round(im.h * w / im.w)), px = Buffer.alloc(w * h * 4, 255)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const x0 = Math.floor(x * im.w / w), x1 = Math.max(x0 + 1, Math.floor((x + 1) * im.w / w)), y0 = Math.floor(y * im.h / h), y1 = Math.max(y0 + 1, Math.floor((y + 1) * im.h / h)); let r = 0, g = 0, b = 0, n = 0
    for (let v = y0; v < y1; v++) for (let u = x0; u < x1; u++) { const i = (v * im.w + u) * 4; r += im.px[i]; g += im.px[i + 1]; b += im.px[i + 2]; n++ }
    const o = (y * w + x) * 4; px[o] = r / n; px[o + 1] = g / n; px[o + 2] = b / n
  }
  return { w, h, px }
}
/// How two pictures differ: share of changed pixels (any channel by more than `tolerance`), mean difference 0..255, the box
/// around the changes, and a picture with the changes in red over a dimmed copy.
export function compare(a, b, tolerance = 8) {
  if (a.w !== b.w || a.h !== b.h) throw new Refusal(`the pictures are ${a.w}x${a.h} and ${b.w}x${b.h}`, 'take both at the same size')
  const px = Buffer.alloc(a.px.length, 255); let n = 0, sum = 0, x0 = a.w, y0 = a.h, x1 = -1, y1 = -1
  for (let y = 0, i = 0; y < a.h; y++) for (let x = 0; x < a.w; x++, i += 4) {
    const d = Math.max(Math.abs(a.px[i] - b.px[i]), Math.abs(a.px[i + 1] - b.px[i + 1]), Math.abs(a.px[i + 2] - b.px[i + 2])), l = (b.px[i] + b.px[i + 1] + b.px[i + 2]) / 9; sum += d
    if (d > tolerance) { n++; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); px[i] = 155 + Math.min(100, d); px[i + 1] = px[i + 2] = l / 2 } else px[i] = px[i + 1] = px[i + 2] = l
  }
  return { changed: n / (a.w * a.h), mean: sum / (a.w * a.h), box: n ? [x0, y0, x1 + 1, y1 + 1] : null, image: { w: a.w, h: a.h, px } }
}
/// A sentence when the picture is almost certainly broken, else ''.
export function suspicious(im) {
  let n = 0, s = 0, q = 0; const seen = new Set()
  for (let i = 0; i < im.px.length; i += 4 * 7) { const l = im.px[i] * 0.3 + im.px[i + 1] * 0.59 + im.px[i + 2] * 0.11; n++; s += l; q += l * l; if (seen.size < 64) seen.add(im.px[i] << 16 | im.px[i + 1] << 8 | im.px[i + 2]) }
  const mean = s / n, dev = Math.sqrt(Math.max(0, q / n - mean * mean))
  return mean < 2 ? 'the picture is black' : seen.size < 4 || dev < 0.8 ? 'the picture is one flat colour' : mean > 250 ? 'the picture is blown out to white' : ''
}

// A 3x5 letter is 15 bits, rows from the top, left pixel first.
const GLYPH = {}; for (const w of ('0:757 555 757,1:26227 ,A:25755,B:65656,C:34443,D:65556,E:74647,F:74644,G:34553,H:55755,I:72227,J:11152,K:55655,L:44447,M:57755,N:65555,O:25552,P:65644,Q:25563,R:65655,S:34216,T:72222,U:55557,V:55552,W:55775,X:55255,Y:55222,Z:71247,2:61247,3:71717,4:55711,5:74616,6:74757,7:71122,8:75757,9:75717,.:00002,-:00700,::02020,/:11244,+:02720,=:07070,%:51245,(:12221,):42224,_:00007,#:57575,>:42124,<:12421').split(',')) { const k = w[0]; GLYPH[k] = w.slice(2) } GLYPH[0] = '75557'; GLYPH[1] = '26227'; GLYPH[','] = '00024'
function caption(im, text, s = 2) {
  const t = text.toUpperCase().slice(0, Math.floor((im.w - 8) / (4 * s))), put = (x, y, v) => { if (x < im.w && y < im.h) { const i = (y * im.w + x) * 4; im.px[i] = im.px[i + 1] = im.px[i + 2] = v } }
  for (let y = 0; y < 5 * s + 6; y++) for (let x = 0; x < t.length * 4 * s + 6; x++) put(x, y, 16)
  for (let c = 0; c < t.length; c++) { const g = GLYPH[t[c]]; if (g) for (let r = 0; r < 5; r++) for (let k = 0; k < 3; k++) if (+g[r] >> (2 - k) & 1) for (let a = 0; a < s; a++) for (let b = 0; b < s; b++) put(4 + (c * 4 + k) * s + a, 3 + r * s + b, 240) }
  return im
}
/// Tiles pictures of one shape into a grid; `labels` go in the corners, `across` sets the columns.
export function sheet(images, labels, tile = 480, across = 0) {
  const t = images.map((im, i) => caption(shrink({ ...im, px: Buffer.from(im.px) }, tile), labels[i] || '')), cols = across || (t.length < 4 ? Math.min(t.length, 2) : t.length < 10 ? Math.ceil(t.length / Math.ceil(t.length / 3)) : 4), rows = Math.ceil(t.length / cols), gap = 4, tw = Math.max(...t.map(x => x.w)), th = Math.max(...t.map(x => x.h))
  const w = cols * tw + (cols - 1) * gap, h = rows * th + (rows - 1) * gap, px = Buffer.alloc(w * h * 4, 255); for (let i = 0; i < px.length; i += 4) px[i] = px[i + 1] = px[i + 2] = 32
  t.forEach((im, i) => { const ox = (i % cols) * (tw + gap), oy = Math.floor(i / cols) * (th + gap); for (let y = 0; y < im.h; y++) im.px.copy(px, ((oy + y) * w + ox) * 4, y * im.w * 4, (y + 1) * im.w * 4) })
  return { w, h, px }
}
