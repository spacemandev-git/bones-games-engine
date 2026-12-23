// Paints reference films for `VFX_DO=fit` that share nothing with engine/vfx: flat pictures out of noise and lines,
// some over a photograph-like backdrop. `node paint.mjs NAME OUTDIR` writes OUTDIR/00.png and on; `meteor`, `chimney`,
// `orb` and `spiral` exist. Needs ffmpeg.
import { execFileSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const [W, H] = [480, 270]
const here = dirname(fileURLToPath(import.meta.url))
const hash = (x, y, z) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647 - 61); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296 }
const ease = f => f * f * (3 - 2 * f)
const mix = (a, b, k) => a + (b - a) * k
const clamp = (x, a = 0, b = 1) => Math.min(Math.max(x, a), b)
function noise(x, y, z) {
  const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)], [u, v, w] = [ease(x - i), ease(y - j), ease(z - k)]
  const at = (a, b, c) => hash(i + a, j + b, k + c)
  return mix(mix(mix(at(0, 0, 0), at(1, 0, 0), u), mix(at(0, 1, 0), at(1, 1, 0), u), v), mix(mix(at(0, 0, 1), at(1, 0, 1), u), mix(at(0, 1, 1), at(1, 1, 1), u), v), w)
}
const fbm = (x, y, z) => noise(x, y, z) * 0.5 + noise(x * 2.1, y * 2.1, z * 1.7 + 9) * 0.27 + noise(x * 4.3, y * 4.3, z * 2.3 + 31) * 0.15 + noise(x * 8.7, y * 8.7, z * 3 + 55) * 0.08
const linear = v => { v /= 255; return v < 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }
const coded = v => { v = 1 - Math.exp(-v * 1.25); return v < 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055 }
const undone = v => -Math.log(1 - Math.min(linear(v), 0.98)) / 1.25

function backdrop(file) {
  const raw = execFileSync('ffmpeg', ['-v', 'error', '-i', join(here, file), '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { maxBuffer: 1 << 24 })
  return Float32Array.from(raw, undone)
}
const bricks = () => { const b = new Float32Array(W * H * 3); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const row = Math.floor(y / 15), q = (x + (row % 2) * 18) % 36, edge = q < 2 || y % 15 < 2, k = edge ? 0.02 : 0.045 + 0.05 * hash(Math.floor((x + (row % 2) * 18) / 36), row, 5) + 0.015 * noise(x / 3, y / 3, 1); b.set([k * 1.3, k * 0.8, k * 0.65], (y * W + x) * 3) } return b }
const fade = () => { const b = new Float32Array(W * H * 3); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) b.set([0.05 + 0.1 * y / H, 0.07 + 0.06 * y / H, 0.16 - 0.05 * y / H], (y * W + x) * 3); return b }

/** Covers a pixel with colour `c` and opacity `a`; `light` is added on top. */
function put(p, x, y, c, a, light = [0, 0, 0]) { if (x < 0 || y < 0 || x >= W || y >= H) return; const i = (y * W + x) * 3; for (let k = 0; k < 3; k++) p[i + k] = p[i + k] * (1 - a) + c[k] * a + light[k] }
function dot(p, x, y, r, c, power) { for (let j = Math.floor(y - r * 3); j <= y + r * 3; j++) for (let i = Math.floor(x - r * 3); i <= x + r * 3; i++) { const g = Math.exp(-((i - x) ** 2 + (j - y) ** 2) / (r * r)) * power; put(p, i, j, c, 0, c.map(v => v * g)) } }
function line(p, x0, y0, x1, y1, r, c, power) { const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / r)); for (let k = 0; k <= n; k++) dot(p, mix(x0, x1, k / n), mix(y0, y1, k / n), r, c, power) }

const films = {
  // A strike in a street: flash, rolling orange ball that turns to brown smoke, thin bright splinters.
  meteor: { back: () => backdrop('night.jpg'), fps: 20, count: 28, start: 3, draw(p, t) {
    const [cx, cy] = [250, 176], r = 74 * (1 - Math.exp(-t * 6)) + 14 * t
    if (t < 0.12) dot(p, cx, cy, 60, [1, 0.85, 0.6], 3 * (1 - t / 0.12))
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const [dx, dy] = [(x - cx) / r, (y - cy + 26 * t) / (r * 0.86)], d = Math.hypot(dx, dy); if (d > 1.3) continue
      const n = fbm(dx * 2.4 + 5, dy * 2.4, t * 0.8 + d * 1.4), body = clamp((n * 1.5 - d * 1.05 + 0.32 - t * 0.17) * 4) * clamp(1.5 - t)
      if (body <= 0) continue
      const hot = clamp(1.15 - t * 2.6 - d * 0.45 + (n - 0.5) * 1.6), lift = 0.05 + 0.1 * clamp(-dy * 0.5 + n)
      put(p, x, y, [lift, lift * 0.82, lift * 0.66], body, [hot * hot * 5 * body, hot ** 3 * 2.4 * body, hot ** 5 * body])
    }
    for (let i = 0; i < 46; i++) { const a = hash(i, 1, 7) * 6.283, v = 90 + 210 * hash(i, 2, 7), life = 0.4 + 0.6 * hash(i, 3, 7); if (t > life) continue; const far = s => [cx + Math.cos(a) * v * (1 - Math.exp(-s * 2)) / 1.6, cy - Math.abs(Math.sin(a)) * v * (1 - Math.exp(-s * 2)) / 1.6 + 70 * s * s]; line(p, ...far(Math.max(t - 0.035, 0)), ...far(t), 0.8, [1, 0.6, 0.2], 2 * (1 - t / life)) }
  } },
  // Grey smoke from a pipe that is always there, leaning in the wind, in front of trees.
  chimney: { back: () => backdrop('forest.jpg'), fps: 6, count: 16, start: 0, loop: true, draw(p, t) {
    for (let y = 0; y < 236; y++) for (let x = 0; x < W; x++) {
      const up = (236 - y) / 200, mid = 210 + 120 * up * up + 9 * Math.sin(up * 7 - t * 2.2), wide = 7 + 52 * up ** 0.9, d = Math.abs(x - mid) / wide; if (d > 1.4) continue
      const n = fbm(x / 26 - t * 0.25, y / 26 + t * 1.5, t * 0.3), a = clamp((n * 1.7 - d * 0.75 - 0.22 - up * 0.32) * 3) * clamp(up * 9) * 0.85; if (a <= 0) continue
      const k = 0.16 + 0.24 * clamp(0.4 + (n - 0.4) * 1.6 + (mid - x) / wide * 0.3); put(p, x, y, [k, k * 0.97, k * 0.95], a)
    }
  } },
  // A ball of lightning on a brick wall: white heart, blue skin, forked arms that jump about.
  orb: { back: bricks, fps: 12, count: 18, start: 2, draw(p, t) {
    const k = clamp(t * 4) * clamp((1.25 - t) * 5), [cx, cy] = [226, 128]; if (k <= 0) return
    dot(p, cx, cy, 44 * k, [0.1, 0.3, 1], 0.5 * k); dot(p, cx, cy, 13 * k, [0.7, 0.85, 1], 6 * k)
    const step = Math.floor(t * 12)
    for (let i = 0; i < 9; i++) { let [x, y, a] = [cx, cy, hash(i, step, 3) * 6.283]; const n = 5 + Math.floor(5 * hash(i, step, 4)); for (let j = 0; j < n; j++) { const b = a + (hash(i * 31 + j, step, 5) - 0.5) * 1.7, [u, v] = [x + Math.cos(b) * 13, y + Math.sin(b) * 13]; line(p, x, y, u, v, 1.1, [0.35, 0.6, 1], 1.7 * k * (1 - j / n * 0.7)); x = u; y = v } }
  } },
  // Pink sparks winding upwards round nothing, on a plain wall.
  spiral: { back: fade, fps: 25, count: 45, start: 6, draw(p, t) {
    for (let i = 0; i < 170; i++) { const born = i / 170 * 0.95, s = t - born, life = 0.45 + 0.4 * hash(i, 1, 1); if (s < 0 || s > life) continue
      const a = born * 15 + s * 3.4, rise = born * 110 + s * 60, r = 62 * (1 - born * 0.45) + 10 * hash(i, 2, 1), z = Math.sin(a), k = 1 - s / life
      dot(p, 262 + Math.cos(a) * r, 212 - rise + z * 9, (1.3 + 1.5 * hash(i, 3, 1)) * (1 + z * 0.25), [1, 0.22 + 0.4 * k, 0.75], 2.2 * k) }
  } },
}

const [name, out] = process.argv.slice(2), film = films[name]
if (!film) { console.error(`paint.mjs: no film "${name}"; there are ${Object.keys(films).join(', ')}`); process.exit(1) }
mkdirSync(out, { recursive: true })
const back = film.back(), bytes = Buffer.alloc(W * H * 3 * film.count)
for (let f = 0; f < film.count; f++) {
  const p = back.slice(), t = (f - film.start) / film.fps
  if (t >= 0) film.draw(p, film.loop ? t + 3 : t)
  for (let i = 0; i < p.length; i++) bytes[f * p.length + i] = Math.round(clamp(coded(p[i])) * 255)
}
execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${W}x${H}`, '-r', String(film.fps), '-i', '-', '-start_number', '0', join(out, '%02d.png')], { input: bytes })
