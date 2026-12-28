// What the bench counts in pictures: detail by its size, where a surface is busy and where it rests, how colour is used, and how far two outlines agree.

/// Light of each pixel, 0 to 1, and which pixels belong to the model: alpha full, and `rim` pixels away from the outline.
export function inside(img, rim = 3) {
  const n = img.w * img.h, L = new Float32Array(n), M = new Uint8Array(n)
  for (let i = 0; i < n; i++) { L[i] = (0.2126 * img.d[i * 4] + 0.7152 * img.d[i * 4 + 1] + 0.0722 * img.d[i * 4 + 2]) / 255; M[i] = img.d[i * 4 + 3] > 250 ? 1 : 0 }
  for (let r = 0; r < rim; r++) {
    const o = M.slice()
    for (let y = 0; y < img.h; y++) for (let x = 0; x < img.w; x++) { const i = y * img.w + x; if (o[i] && (x === 0 || y === 0 || x === img.w - 1 || y === img.h - 1 || !o[i - 1] || !o[i + 1] || !o[i - img.w] || !o[i + img.w])) M[i] = 0 }
  }
  return { L, M }
}
function box(src, w, h, r) {
  const tmp = new Float32Array(w * h), out = new Float32Array(w * h), k = 2 * r + 1
  for (let y = 0; y < h; y++) { let s = 0; for (let x = -r; x <= r; x++) s += src[y * w + Math.min(w - 1, Math.max(0, x))]; for (let x = 0; x < w; x++) { tmp[y * w + x] = s / k; s += src[y * w + Math.min(w - 1, x + r + 1)] - src[y * w + Math.max(0, x - r)] } }
  for (let x = 0; x < w; x++) { let s = 0; for (let y = -r; y <= r; y++) s += tmp[Math.min(h - 1, Math.max(0, y)) * w + x]; for (let y = 0; y < h; y++) { out[y * w + x] = s / k; s += tmp[Math.min(h - 1, y + r + 1) * w + x] - tmp[Math.max(0, y - r) * w + x] } }
  return out
}
/// Three box blurs make a Gaussian one of about this sigma, in pixels.
function soft(src, w, h, sigma) { const r = Math.max(1, Math.round(sigma * 0.98)); return sigma < 0.4 ? src : box(box(box(src, w, h, r), w, h, r), w, h, r) }
/// The light blurred inside the model only: what lies outside neither darkens nor brightens it.
export function softIn(L, M, w, h, sigma) {
  const a = new Float32Array(w * h), m = new Float32Array(w * h)
  for (let i = 0; i < a.length; i++) { a[i] = L[i] * M[i]; m[i] = M[i] }
  const A = soft(a, w, h, sigma), B = soft(m, w, h, sigma), o = new Float32Array(w * h)
  for (let i = 0; i < o.length; i++) o[i] = B[i] > 1e-4 ? A[i] / B[i] : 0
  return o
}
/// Fine detail stronger than BUSY, in a neighbourhood of a fiftieth of the model, is a busy place; weaker than REST a place of rest.
export const BUSY = 0.07, REST = 0.03
/// Detail by size. `size` is the larger side of the model in pixels. Bands are told in shares of that size:
/// fine 0.4 to 1.5 % (rivets, seams, stitches, scratches), middle 1.5 to 6 % (plate edges, straps, pouches, windows), large 6 to 25 % (limbs, colour blocks).
/// Each number is the root mean square of that band's light, 0 to 1. `busy` and `rest`: shares of the surface where fine detail is strong, or nearly absent.
export function detail(img, size) {
  const { L, M } = inside(img), w = img.w, h = img.h
  const s = [size / 512, size / 128, size / 32, size / 8].map(x => softIn(L, M, w, h, x))
  const rms = (a, b) => { let q = 0, n = 0; for (let i = 0; i < L.length; i++) if (M[i]) { const d = a[i] - b[i]; q += d * d; n++ } return n ? Math.sqrt(q / n) : 0 }
  const fineSq = new Float32Array(L.length)
  for (let i = 0; i < L.length; i++) { const d = s[0][i] - s[1][i]; fineSq[i] = d * d }
  const local = softIn(fineSq, M, w, h, size / 48)
  let busy = 0, rest = 0, n = 0
  const spread = new Array(20).fill(0)
  for (let i = 0; i < L.length; i++) if (M[i]) { const e = Math.sqrt(local[i]); if (e > BUSY) busy++; if (e < REST) rest++; spread[Math.min(19, Math.floor(e * 100))]++; n++ }
  return { fine: rms(s[0], s[1]), middle: rms(s[1], s[2]), large: rms(s[2], s[3]), busy: n ? busy / n : 0, rest: n ? rest / n : 0, spread: spread.map(x => n ? x / n : 0), pixels: n }
}
/// How colour is used, from a picture of the colour map without light: the light it spans, how strong its colours are, and how many families of hue it has.
export function colour(img) {
  const { M } = inside(img), lum = [], hue = new Float64Array(12)
  let sat = 0, strong = 0, n = 0, tinted = 0
  for (let i = 0; i < M.length; i++) if (M[i]) {
    const r = img.d[i * 4] / 255, g = img.d[i * 4 + 1] / 255, b = img.d[i * 4 + 2] / 255, hi = Math.max(r, g, b), lo = Math.min(r, g, b), c = hi - lo
    lum.push(0.2126 * r + 0.7152 * g + 0.0722 * b)
    const s = hi > 0.02 ? c / hi : 0
    sat += s; n++
    if (s > 0.5 && hi > 0.25) strong++
    if (s > 0.2 && hi > 0.15) { let H = c === 0 ? 0 : hi === r ? ((g - b) / c + 6) % 6 : hi === g ? (b - r) / c + 2 : (r - g) / c + 4; hue[Math.floor(H * 2) % 12]++; tinted++ }
  }
  lum.sort((a, b) => a - b)
  const at = q => lum.length ? lum[Math.min(lum.length - 1, Math.floor(q * lum.length))] : 0
  return { dark: at(0.05), mid: at(0.5), light: at(0.95), saturation: n ? sat / n : 0, strong: n ? strong / n : 0, tinted: n ? tinted / n : 0, hues: [...hue].filter(x => tinted && x / tinted > 0.08).length }
}
/// The outline of a picture as a square of `side` cells: the model's larger side fills the square, it stands on the lower edge (a thing wider
/// than tall lies in the middle of the height instead), its weight in the middle from left to right.
export function outline(img, side = 256) {
  const b = img.box()
  const o = new Uint8Array(side * side)
  if (!b) return o
  const w = b[2] - b[0], h = b[3] - b[1], k = Math.max(w, h) / side
  let sx = 0, n = 0
  for (let y = b[1]; y < b[3]; y++) for (let x = b[0]; x < b[2]; x++) if (img.d[(y * img.w + x) * 4 + 3] > 127) { sx += x; n++ }
  const mid = sx / n, top = h >= w ? b[1] : (b[1] + b[3]) / 2 - side * k / 2
  for (let y = 0; y < side; y++) for (let x = 0; x < side; x++) {
    const X = Math.round(mid + (x + 0.5 - side / 2) * k), Y = Math.floor(top + (y + 0.5) * k)
    if (X >= 0 && X < img.w && Y >= 0 && Y < img.h && img.d[(Y * img.w + X) * 4 + 3] > 127) o[y * side + x] = 1
  }
  return o
}
/// Shared cells of two outlines over the cells of either: 1 is the same outline, 0 nothing in common.
export function overlap(a, b) { let both = 0, any = 0; for (let i = 0; i < a.length; i++) { both += a[i] & b[i]; any += a[i] | b[i] } return any ? both / any : 0 }
/// How far two outlines lie apart: from each cell on the rim of one the way to the nearest cell on the rim of the other, the mean of both
/// directions, as a share of the model's larger side. 0 is the same outline; two strangers of one kind lie some hundredths apart.
export function apart(a, b) {
  const side = Math.round(Math.sqrt(a.length)), rim = m => { const r = []; for (let y = 0; y < side; y++) for (let x = 0; x < side; x++) { const i = y * side + x; if (m[i] && (x === 0 || y === 0 || x === side - 1 || y === side - 1 || !m[i - 1] || !m[i + 1] || !m[i - side] || !m[i + side])) r.push(i) } return r }
  const far = r => { const d = new Float32Array(side * side).fill(1e9); for (const i of r) d[i] = 0
    const pass = (from, to, step) => { for (let y = from; y !== to; y += step) for (let x = from; x !== to; x += step) { const i = y * side + x; let v = d[i]
      for (const [dx, dy, c] of [[-step, 0, 1], [0, -step, 1], [-step, -step, 1.4142], [step, -step, 1.4142]]) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < side && Y < side) v = Math.min(v, d[Y * side + X] + c) } d[i] = v } }
    pass(0, side, 1); pass(side - 1, -1, -1); return d }
  const ra = rim(a), rb = rim(b)
  if (!ra.length || !rb.length) return 1
  const da = far(ra), db = far(rb), mean = (r, d) => r.reduce((s, i) => s + d[i], 0) / r.length
  return (mean(ra, db) + mean(rb, da)) / 2 / side
}
export const middle = v => { const s = [...v].sort((a, b) => a - b); return s.length ? (s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2 : 0 }
/// A pattern that comes again evenly, as a tiled map does: the picture's fine detail (lines and marks up to 3 % of the model) laid over itself at every shift from
/// 3 to 33 % of the model's size, and the best agreement found, -1 to 1, with the shift as a share of the size. Painted work that does not repeat
/// stays low; even bricks, weave or scales on a flat face stand out.
export function repeats(img) {
  const { L, M } = inside(img), w = img.w, h = img.h, b = img.box()
  if (!b) return { peak: 0, shift: 0 }
  const size = Math.max(b[2] - b[0], b[3] - b[1]), near = softIn(L, M, w, h, size / 256), far = softIn(L, M, w, h, size / 96)
  const G = 192, k = size / G, x0 = (b[0] + b[2]) / 2 - size / 2, y0 = (b[1] + b[3]) / 2 - size / 2, v = new Float32Array(G * G), ok = new Uint8Array(G * G)
  for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) {
    let s = 0, n = 0, all = 0
    for (let j = Math.floor(y0 + y * k); j < y0 + (y + 1) * k; j++) for (let i = Math.floor(x0 + x * k); i < x0 + (x + 1) * k; i++) { all++; if (i >= 0 && j >= 0 && i < w && j < h && M[j * w + i]) { s += near[j * w + i] - far[j * w + i]; n++ } }
    if (n * 2 > all) { v[y * G + x] = s / n; ok[y * G + x] = 1 }
  }
  let peak = 0, shift = 0
  for (let dy = -64; dy <= 64; dy++) for (let dx = 0; dx <= 64; dx++) {
    if (dx * dx + dy * dy < 36 || (dx === 0 && dy < 0)) continue
    let ab = 0, aa = 0, bb = 0, n = 0
    for (let y = Math.max(0, -dy); y < Math.min(G, G - dy); y++) for (let x = 0; x < G - dx; x++) { const i = y * G + x, j = (y + dy) * G + x + dx; if (ok[i] && ok[j]) { ab += v[i] * v[j]; aa += v[i] * v[i]; bb += v[j] * v[j]; n++ } }
    if (n < 1500 || aa <= 0 || bb <= 0) continue
    const r = ab / Math.sqrt(aa * bb)
    if (r > peak) { peak = r; shift = Math.hypot(dx, dy) / G }
  }
  return { peak, shift }
}
/// Light with a direction that is painted into the colour: how far the light of the unlit colour goes with the way a place faces, as three
/// correlations, -1 to 1: to the model's left (x), up (y) and to its front (z). Both are taken as changes within a neighbourhood of a
/// sixteenth of the model, so that a dark cloak behind a bright breastplate does not count, only a plate whose top is lighter than its side.
/// `colours` and `facings` are pictures of the same views. Shade that belongs to a place (hollows, seams) goes with no direction.
export function painted(colours, facings) {
  const n = [0, 0, 0], sll = [0, 0, 0], snn = [0, 0, 0], sln = [0, 0, 0]
  const lin = c => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 }
  colours.forEach((img, v) => {
    const { L, M } = inside(img), f = facings[v], w = img.w, h = img.h, b = img.box()
    if (!b) return
    const size = Math.max(b[2] - b[0], b[3] - b[1]), near = size / 256, far = size / 16
    for (let i = 0; i < M.length; i++) if (f.d[i * 4 + 3] <= 250) M[i] = 0
    const l = softIn(L, M, w, h, near), lf = softIn(L, M, w, h, far)
    for (let k = 0; k < 3; k++) {
      const x = new Float32Array(w * h)
      for (let i = 0; i < x.length; i++) x[i] = lin(f.d[i * 4 + k]) * 2 - 1
      const a = softIn(x, M, w, h, near), af = softIn(x, M, w, h, far)
      for (let i = 0; i < x.length; i++) if (M[i]) { const dl = l[i] - lf[i], dx = a[i] - af[i]; n[k]++; sll[k] += dl * dl; snn[k] += dx * dx; sln[k] += dl * dx }
    }
  })
  const r = k => sll[k] > 1e-9 && snn[k] > 1e-9 ? sln[k] / Math.sqrt(sll[k] * snn[k]) : 0
  return { left: r(0), up: r(1), front: r(2) }
}
