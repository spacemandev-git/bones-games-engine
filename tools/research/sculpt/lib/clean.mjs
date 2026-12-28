// "Too clean, too even": what the unlit colour and the bare shape of a model hold, as numbers that can be laid beside those of released models.
// Everything is read from pictures that `shoot` drew: colour and clay from two sides, the model with its maps, and its front.
import { pic } from './shots.mjs'
import { inside, softIn, detail } from './measure.mjs'

const mean = v => v.reduce((a, b) => a + b, 0) / (v.length || 1)
/// One view: the unlit colour, the clay, and what they say together.
function view(col, clay) {
  const w = col.w, h = col.h, b = col.box(); if (!b) return null
  const size = Math.max(b[2] - b[0], b[3] - b[1]), C = inside(col, 4), K = inside(clay, 4), M = C.M
  for (let i = 0; i < M.length; i++) if (!K.M[i]) M[i] = 0
  let n = 0; for (let i = 0; i < M.length; i++) n += M[i]
  if (n < 500) return null
  const blur = (L, s) => softIn(L, M, w, h, size * s)
  const c0 = blur(C.L, 1 / 400), c1 = blur(C.L, 1 / 100), c2 = blur(C.L, 1 / 20), c3 = blur(C.L, 1 / 4)
  const k0 = blur(K.L, 1 / 400), k1 = blur(K.L, 1 / 100), k2 = blur(K.L, 1 / 20)
  const rms = (a, c) => { let q = 0; for (let i = 0; i < M.length; i++) if (M[i]) q += (a[i] - c[i]) ** 2; return Math.sqrt(q / n) }
  const corr = (a, c, d, e) => { let ab = 0, aa = 0, bb = 0; for (let i = 0; i < M.length; i++) if (M[i]) { const x = a[i] - c[i], y = d[i] - e[i]; ab += x * y; aa += x * x; bb += y * y } return aa > 0 && bb > 0 ? ab / Math.sqrt(aa * bb) : 0 }
  // Lightness over the whole, and how much of the surface is very dark or very light.
  let s = 0, ss = 0, dark = 0, light = 0, sat = 0, sats = 0
  const hue = []
  for (let i = 0; i < M.length; i++) if (M[i]) { const l = C.L[i]; s += l; ss += l * l; if (l < 0.1) dark++; if (l > 0.9) light++
    const r = col.d[i * 4] / 255, g = col.d[i * 4 + 1] / 255, bl = col.d[i * 4 + 2] / 255, hi = Math.max(r, g, bl), lo = Math.min(r, g, bl), sa = hi > 0.02 ? (hi - lo) / hi : 0; sat += sa; sats += sa * sa }
  // Paint on plain surface: where the clay is smooth within a hundredth of the model, how much does the colour still change there?
  const kq = new Float32Array(M.length); for (let i = 0; i < M.length; i++) kq[i] = (k0[i] - k1[i]) ** 2
  const kl = blur(kq, 1 / 60); let pn = 0, pf = 0, pm = 0, edge = 0
  for (let i = 0; i < M.length; i++) if (M[i]) { if (Math.sqrt(kl[i]) < 0.012) { pn++; pf += (c0[i] - c1[i]) ** 2; pm += (c1[i] - c2[i]) ** 2 } if (Math.abs(k0[i] - k1[i]) > 0.03) edge++ }
  // How unevenly the paint's detail lies: its strength in each neighbourhood of a twentieth of the model, and how far those differ
  // (spread over mean). Work by hand is busy here and quiet there; wear laid on by rule is the same everywhere.
  const cq = new Float32Array(M.length); for (let i = 0; i < M.length; i++) cq[i] = (c0[i] - c1[i]) ** 2
  const cl = blur(cq, 1 / 20); let es = 0, ess = 0, quiet = 0
  for (let i = 0; i < M.length; i++) if (M[i]) { const e = Math.sqrt(cl[i]); es += e; ess += e * e }
  const em = es / n, uneven = em > 0 ? Math.sqrt(Math.max(0, ess / n - em * em)) / em : 0
  for (let i = 0; i < M.length; i++) if (M[i] && Math.sqrt(cl[i]) < em * 0.5) quiet++
  // The same for light itself at the size of parts: how far the mean light of neighbourhoods of a tenth differs over the model.
  const c10 = blur(C.L, 1 / 10); let ps = 0, pss = 0; for (let i = 0; i < M.length; i++) if (M[i]) { ps += c10[i]; pss += c10[i] * c10[i] }
  const partSpread = Math.sqrt(Math.max(0, pss / n - (ps / n) ** 2))
  // Light against height: the lowest third against the upper two.
  let lowS = 0, lowN = 0, upS = 0, upN = 0
  for (let y = b[1]; y < b[3]; y++) for (let x = b[0]; x < b[2]; x++) { const i = y * w + x; if (!M[i]) continue; if (y > b[1] + (b[3] - b[1]) * 2 / 3) { lowS += C.L[i]; lowN++ } else { upS += C.L[i]; upN++ } }
  // Pieces of the clay: stretches of smooth surface between edges, each larger than a 2,500th of the model's picture.
  const lab = new Int32Array(M.length), flat = i => M[i] && Math.abs(k0[i] - k1[i]) <= 0.02, stack = []
  let pieces = 0
  for (let i0 = 0; i0 < M.length; i0++) { if (lab[i0] || !flat(i0)) continue; let area = 0; lab[i0] = 1; stack.push(i0)
    while (stack.length) { const i = stack.pop(); area++; const x = i % w; for (const j of [i - 1, i + 1, i - w, i + w]) { if (j < 0 || j >= M.length || lab[j] || Math.abs(j % w - x) > 1 || !flat(j)) continue; lab[j] = 1; stack.push(j) } }
    if (area > n / 2500) pieces++ }
  // The outline against its hull.
  const rim = []; let per = 0
  for (let y = b[1]; y < b[3]; y++) for (let x = b[0]; x < b[2]; x++) { const i = y * w + x; if (col.d[i * 4 + 3] > 127 && (x === 0 || y === 0 || x === w - 1 || y === h - 1 || col.d[(i - 1) * 4 + 3] <= 127 || col.d[(i + 1) * 4 + 3] <= 127 || col.d[(i - w) * 4 + 3] <= 127 || col.d[(i + w) * 4 + 3] <= 127)) { rim.push([x, y]); per++ } }
  rim.sort((p, q) => p[0] - q[0] || p[1] - q[1]); const cross = (o, a, c) => (a[0] - o[0]) * (c[1] - o[1]) - (a[1] - o[1]) * (c[0] - o[0]), half = pts => { const o = []; for (const p of pts) { while (o.length > 1 && cross(o.at(-2), o.at(-1), p) <= 0) o.pop(); o.push(p) } return o }
  const hull = [...half(rim).slice(0, -1), ...half([...rim].reverse()).slice(0, -1)]; let hp = 0; hull.forEach((p, i) => { const q = hull[(i + 1) % hull.length]; hp += Math.hypot(p[0] - q[0], p[1] - q[1]) })
  return { spread: Math.sqrt(Math.max(0, ss / n - (s / n) ** 2)), dark: dark / n, light: light / n, saturation: sat / n, saturationSpread: Math.sqrt(Math.max(0, sats / n - (sat / n) ** 2)),
    grainFine: rms(c0, c1), grainMiddle: rms(c1, c2), grainCoarse: rms(c2, c3), plainFine: pn ? Math.sqrt(pf / pn) : 0, plainMiddle: pn ? Math.sqrt(pm / pn) : 0, plainShare: pn / n,
    lowerToUpper: upN && lowN ? (lowS / lowN) / (upS / upN) : 1, withHollows: corr(c1, c2, k1, k2), withEdges: corr(c0, c1, k0, k1),
    uneven, quietShare: quiet / n, partSpread, pieces, edgeShare: edge / n, outlineToHull: hp ? per / hp : 1 }
}
/// The numbers of one model: the middle of its two sides, the sizes of its forms as clay, the difference of left and right in its front, and what is left of it at 200 pixels.
export function clean(dir) {
  const v = ['', '-back'].map(s => view(pic(dir, 'colour' + s), pic(dir, 'clay' + s))).filter(Boolean), o = {}
  for (const k of Object.keys(v[0] || {})) o[k] = mean(v.map(x => x[k]))
  const clay = pic(dir, 'clay'), cb = clay.box(), d = detail(clay, cb ? Math.max(cb[2] - cb[0], cb[3] - cb[1]) : clay.w), all = d.fine + d.middle + d.large || 1
  o.formsSmall = d.fine / all; o.formsMiddle = d.middle / all; o.formsLarge = d.large / all
  // Left against right, in the front view with its maps: the picture laid over its own mirror image about the model's middle.
  try { const f = pic(dir, 'turn-0'), b = f.box(); if (b) { const { L, M } = inside(f, 2), mid = (b[0] + b[2]) / 2; let q = 0, n = 0
    for (let y = b[1]; y < b[3]; y++) for (let x = b[0]; x < mid; x++) { const X = Math.round(2 * mid - x), i = y * f.w + x, j = y * f.w + X; if (X < f.w && M[i] && M[j]) { q += Math.abs(L[i] - L[j]); n++ } } o.leftRight = n ? q / n : 0 } } catch { o.leftRight = 0 }
  // At 200 pixels: how strong light and dark still are, and how many separate light and dark patches there are.
  const full = pic(dir, 'full'), fb = full.box()
  if (fb) { const k = 200 / Math.max(fb[2] - fb[0], fb[3] - fb[1]), small = full.crop(fb[0], fb[1], fb[2] - fb[0], fb[3] - fb[1]).scaled(Math.max(1, Math.round((fb[2] - fb[0]) * k)), Math.max(1, Math.round((fb[3] - fb[1]) * k)))
    const { L, M } = inside(small, 1), w = small.w; let s = 0, ss = 0, n = 0; for (let i = 0; i < M.length; i++) if (M[i]) { s += L[i]; ss += L[i] * L[i]; n++ }
    const m = s / (n || 1), sd = Math.sqrt(Math.max(0, ss / (n || 1) - m * m)), cls = i => !M[i] ? 0 : L[i] < m - sd * 0.6 ? 1 : L[i] > m + sd * 0.6 ? 2 : 3, lab = new Uint8Array(M.length), st = []; let patches = 0
    for (let i0 = 0; i0 < M.length; i0++) { const c = cls(i0); if (lab[i0] || c === 0 || c === 3) continue; let a = 0; lab[i0] = 1; st.push(i0)
      while (st.length) { const i = st.pop(); a++; const x = i % w; for (const j of [i - 1, i + 1, i - w, i + w]) if (j >= 0 && j < M.length && !lab[j] && Math.abs(j % w - x) <= 1 && cls(j) === c) { lab[j] = 1; st.push(j) } }
      if (a >= 12) patches++ }
    o.at200Contrast = sd; o.at200Patches = patches }
  return o
}
