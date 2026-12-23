// node games/globe_demo/make_data.mjs: writes the example data set, an island that does not exist, into games/globe_demo/assets.
// Heights as one raw 16-bit grid and as web map tiles, pictures from above as web map tiles, and a map extract of its harbour town.
import { deflateSync } from 'node:zlib'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const out = join(dirname(fileURLToPath(import.meta.url)), 'assets')
const LAT = 27.5, LON = 97.6 // the summit
const AREA = { south: 27.32, west: 97.4, north: 27.68, east: 97.8 }
const TOWN = { lat: 27.5436, lon: 97.6852 }
const RAD = Math.PI / 180, M = 111195, EAST = M * Math.cos(LAT * RAD)

const hash = (x, y, s) => { let h = Math.imul(x, 0x8da6b343) ^ Math.imul(y, 0xd8163841) ^ Math.imul(s, 0xcb1ab31f); h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); return ((h ^ (h >>> 13)) >>> 0) / 4294967295 }
const smooth = (a, b, x) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t) }
const mix = (a, b, t) => a + (b - a) * t
function noise(x, y, s) { const i = Math.floor(x), j = Math.floor(y), u = smooth(0, 1, x - i), v = smooth(0, 1, y - j); return mix(mix(hash(i, j, s), hash(i + 1, j, s), u), mix(hash(i, j + 1, s), hash(i + 1, j + 1, s), u), v) * 2 - 1 }
function layers(x, y, s, n, gain = 0.5) { let sum = 0, a = 1; for (let i = 0; i < n; i++) { sum += noise(x, y, s + i) * a; x = x * 2.03 + 11.7; y = y * 2.03 - 5.3; a *= gain } return sum }
const place = (lat, lon) => [(lon - LON) * EAST, (lat - LAT) * M]
const [tx, ty] = place(TOWN.lat, TOWN.lon)

/// Metres over the sea, x east and y north of the summit.
function height(x, y) {
  const r = Math.hypot(x, y), a = Math.atan2(y, x)
  const coast = 9300 + 2300 * Math.sin(a * 2 + 0.6) + 1300 * Math.sin(a * 5 + 2) + 1500 * layers(x / 5200, y / 5200, 3, 6)
  const inland = 1 - r / coast
  // Gullies run down the flanks of the cone.
  const gully = Math.abs(noise(a * 7 + layers(x / 2500, y / 2500, 20, 3) * 0.6, r / 9000, 30)) * 260 + Math.abs(noise(a * 17, r / 3000, 31)) * 90
  let h = inland < 0 ? Math.max(inland * 2600, -900) : 20 * smooth(0, 0.05, inland) + 1500 * Math.pow(inland, 1.7) - gully * smooth(0.12, 0.4, inland) * smooth(700, 2500, r) + layers(x / 900, y / 900, 40, 6) * 70 * smooth(0.02, 0.3, inland)
  // A crater with a lake's worth of flat floor.
  h = mix(h, 1030 + layers(x / 300, y / 300, 60, 4) * 14, 1 - smooth(560, 1150, r + layers(x / 700, y / 700, 50, 3) * 160))
  // The plain that the town stands on.
  const d = Math.hypot(x - tx, y - ty)
  return h > 0 ? mix(9 + (h - 9) * 0.02, h, smooth(700, 2400, d)) : h
}
const slope = (x, y) => { const e = 25; return Math.hypot(height(x + e, y) - height(x - e, y), height(x, y + e) - height(x, y - e)) / (2 * e) }
/// Colour from above, sRGB, and cover: the open sea is left to the globe.
function color(x, y) {
  const h = height(x, y), s = slope(x, y), n = layers(x / 160, y / 160, 70, 4)
  if (h < -14) return [0, 0, 0, 0]
  let c = h < 0 ? [70, 128, 128] : [62, 88, 40]
  const over = (d, t) => { c = c.map((v, i) => mix(v, d[i], Math.min(Math.max(t, 0), 1))) }
  if (h >= 0) {
    over([88, 104, 50], smooth(-0.2, 0.5, layers(x / 1100, y / 1100, 80, 3)))
    over([38, 60, 30], smooth(0.0, 0.35, n + smooth(80, 500, h) - smooth(700, 950, h) * 1.6 - 0.35))
    over([96, 88, 78], smooth(780, 1050, h + n * 90)); over([74, 66, 60], smooth(0.55, 0.95, s + n * 0.12))
    // Fields around the town.
    const d = Math.hypot(x - tx, y - ty), u = (x * 0.9 + y * 0.42) / 170, v = (y * 0.9 - x * 0.42) / 260
    const crop = [[120, 116, 58], [84, 104, 46], [148, 132, 84], [110, 92, 70], [72, 98, 44]][Math.floor(hash(Math.floor(u), Math.floor(v), 90) * 4.99)]
    if (d < 2900 + 500 * hash(Math.floor(u), Math.floor(v), 91) && h > 5 && s < 0.12) over(Math.min(u - Math.floor(u), v - Math.floor(v)) < 0.05 ? [46, 64, 34] : crop, 0.9)
    // Meadow like the town's own ground, well past its edge.
    if (h > 5 && s < 0.12 && d < 1050 + 700 * hash(Math.floor(u), Math.floor(v), 92)) over([90, 99, 58], 1)
    over([206, 192, 158], smooth(4.5, 1.8, h + n))
  }
  // Two tones less for every step keep the files small.
  return [...c.map(v => Math.round((v * (1 + n * 0.07)) / 4) * 4), h < 0 ? Math.round(smooth(-14, -1, h) * 12) * 20 : 255]
}

const table = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0 })
function png(w, h, n, px) {
  const rows = []
  for (let y = 0; y < h; y++) {
    // Each row as differences to the left or to the row above, whichever is smaller.
    const best = [1, 2].map(f => { const r = Buffer.alloc(w * n + 1); r[0] = f; let sum = 0; for (let i = 0; i < w * n; i++) { const from = f === 1 ? (i >= n ? px[y * w * n + i - n] : 0) : (y ? px[(y - 1) * w * n + i] : 0); r[i + 1] = px[y * w * n + i] - from; sum += Math.min(r[i + 1], 256 - r[i + 1]) } return [sum, r] }).sort((a, b) => a[0] - b[0])[0][1]
    rows.push(best)
  }
  const chunk = (name, data) => { const b = Buffer.concat([Buffer.from(name), data]); let c = 0xffffffff; for (const v of b) c = table[(c ^ v) & 255] ^ (c >>> 8); const o = Buffer.alloc(b.length + 8); o.writeUInt32BE(data.length, 0); b.copy(o, 4); o.writeUInt32BE((c ^ 0xffffffff) >>> 0, b.length + 4); return o }
  const head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = n === 4 ? 6 : 2
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(Buffer.concat(rows), { level: 9 })), chunk('IEND', Buffer.alloc(0))])
}
let bytes = 0
function save(file, data) { const p = join(out, file); mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, data); bytes += data.length }
const row = (lat, z) => (0.5 - Math.log(Math.tan(Math.PI / 4 + lat * RAD / 2)) / (2 * Math.PI)) * 2 ** z
/// All tiles of a level over an area; `f` gives the bytes of a pixel from metres east and north.
function tiles(dir, z, a, n, f) {
  for (let x = Math.floor((a.west + 180) / 360 * 2 ** z); x <= Math.floor((a.east + 180) / 360 * 2 ** z); x++) for (let y = Math.floor(row(a.north, z)); y <= Math.floor(row(a.south, z)); y++) {
    const px = Buffer.alloc(65536 * n)
    for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) {
      const lon = (x + (i + 0.5) / 256) / 2 ** z * 360 - 180, lat = Math.atan(Math.sinh(Math.PI * (1 - 2 * (y + (j + 0.5) / 256) / 2 ** z))) / RAD
      f(...place(lat, lon)).forEach((v, k) => { px[(j * 256 + i) * n + k] = v })
    }
    save(`${dir}/${z}/${x}/${y}.png`, png(256, 256, n, px))
  }
}
/// The harbour town as a map extract: streets on a bent grid with houses along them.
function town() {
  const nodes = [], ways = []
  const at = (x, y) => { nodes.push(`<node id="${nodes.length + 1}" lat="${(TOWN.lat + y / M).toFixed(7)}" lon="${(TOWN.lon + x / EAST).toFixed(7)}"/>`); return nodes.length }
  const way = (refs, tags) => ways.push(`<way id="${ways.length + 1}">${refs.map(r => `<nd ref="${r}"/>`).join('')}${Object.entries(tags).map(([k, v]) => `<tag k="${k}" v="${v}"/>`).join('')}</way>`)
  const bend = (u, v) => [u + 0.00035 * v * v, v + 40 * Math.sin(u / 260)]
  const us = [-420, -290, -170, -50, 70, 190, 310, 430], vs = [-240, -130, -20, 90, 200, 310]
  const grid = us.map(u => vs.map(v => at(...bend(u, v))))
  vs.forEach((v, j) => way(us.map((_, i) => grid[i][j]), { highway: j === 2 ? 'secondary' : 'residential' }))
  us.forEach((u, i) => way(vs.map((_, j) => grid[i][j]), { highway: i === 3 ? 'secondary' : 'residential' }))
  for (let i = 0; i + 1 < us.length; i++) for (let j = 0; j + 1 < vs.length; j++) {
    const [u0, u1, v0, v1] = [us[i] + 13, us[i + 1] - 13, vs[j] + 13, vs[j + 1] - 13]
    const ring = (a, b, c, d) => { const q = [[a, b], [c, b], [c, d], [a, d]].map(p => at(...bend(...p))); return [...q, q[0]] }
    if (i === 3 && j === 2) { way(ring(u0, v0, u1, v1), { place: 'square' }); continue }
    if ((i * 7 + j * 3) % 11 === 4) { way(ring(u0, v0, u1, v1), { leisure: 'park' }); continue }
    const near = Math.hypot(i - 3, j - 2)
    for (const [b, d] of [[v0, v0 + 13], [v1 - 13, v1]]) for (let u = u0; u + 12 < u1;) {
      const w = 12 + Math.floor(hash(i * 31 + u, j, 7) * 9), end = u + w > u1 - 12 ? u1 : u + w
      way(ring(u, b, end, d), { building: near < 2 ? 'retail' : 'house', 'building:levels': Math.max(1, Math.round(4 - near + hash(u, b, 8) * 1.5)) }); u = end + (near < 2 ? 0 : 5)
    }
  }
  return `<?xml version="1.0" encoding="UTF-8"?>\n<osm version="0.6" generator="make_data.mjs">\n${nodes.join('\n')}\n${ways.join('\n')}\n</osm>\n`
}

rmSync(join(out, 'heights'), { recursive: true, force: true }); rmSync(join(out, 'imagery'), { recursive: true, force: true })
const N = 385, LOW = -1000, HIGH = 1600, raw = Buffer.alloc(N * N * 2)
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) raw.writeUInt16LE(Math.round((height(...place(mix(AREA.north, AREA.south, j / (N - 1)), mix(AREA.west, AREA.east, i / (N - 1)))) - LOW) / (HIGH - LOW) * 65535), (j * N + i) * 2)
save('heights/island.raw', raw)
const inner = { south: 27.46, west: 97.57, north: 27.57, east: 97.71 }
tiles('heights/tiles', 12, inner, 3, (x, y) => { const v = Math.round((height(x, y) + 32768) * 8) / 8; return [v >> 8, v & 255, (v % 1) * 256] })
for (const z of [9, 10, 11]) tiles('imagery', z, { south: 27.38, west: 97.48, north: 27.62, east: 97.72 }, 4, color)
tiles('imagery', 12, inner, 4, color)
tiles('imagery', 13, { south: 27.53, west: 97.67, north: 27.557, east: 97.70 }, 4, color)
save('town.osm', Buffer.from(town()))
save('globe.txt', Buffer.from(`# An island that does not exist, made by make_data.mjs. See engine/globe/data.blood for every kind of line.
heights raw heights/island.raw ${N} ${N} ${LOW} ${HIGH} ${AREA.south} ${AREA.west} ${AREA.north} ${AREA.east}
heights tiles heights/tiles/{z}/{x}/{y}.png terrarium 12 12 ${inner.south} ${inner.west} ${inner.north} ${inner.east}
imagery tiles imagery/{z}/{x}/{y}.png 9 13 ${AREA.south} ${AREA.west} ${AREA.north} ${AREA.east}
city town.osm ${TOWN.lat} ${TOWN.lon}
credit Example island, made up
`))
console.log(`${(bytes / 1048576).toFixed(2)} MB`)
