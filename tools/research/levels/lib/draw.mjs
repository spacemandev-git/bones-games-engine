// One plain way to draw every level, whoever made it: the map, a storyboard of a playthrough, and sheets of many.
import { Pic } from './png.mjs'
import * as walk from './walk.mjs'
import * as jump from './jump.mjs'
const TOP = { '#': 0x3b4252, '.': 0xe5e0d5, ',': 0xb9ad98, '~': 0x8fbfe0, '+': 0xb5763a, '=': 0xb07a44, '^': 0xd2403a, '%': 0x2f6a9c, T: 0x3f6b3c, M: 0x857a72, H: 0x9c5444, '"': 0xa9c58a, ':': 0x9a7b55, _: 0xdcc890 }
const SIDE = { ...TOP, '#': 0x5d5148, '.': 0xcfe3ee }
const INK = { start: 0x2f9e5a, goal: 0xb0267a, foe: 0xc8322e, guard: 0x7a1512, key: 0x2f7fd0, gate: 0x101418, oneway: 0x101418, loot: 0xd99a1c, coin: 0xe8b520, mark: 0x7a55c0 }
/// The map with `c` pixels a cell. `to`: only the first so many cells of the way are drawn, with the hero at its end.
export function map(L, c, { way = null, to = -1, x0 = 0, y0 = 0, w = L.w, h = L.h } = {}) {
  const side = L.view === 'side', col = side ? SIDE : TOP, p = new Pic(w * c, h * c, col['#'])
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const X = x + x0, Y = y + y0, ch = X < 0 || Y < 0 || X >= L.w || Y >= L.h ? (side && Y < L.h ? '.' : '#') : L.rows[Y][X]
    if (ch === '=') { p.rect(x * c, y * c, c, c, col['.']); p.rect(x * c, y * c, c, Math.max(2, c / 3 | 0), col['=']) } else p.rect(x * c, y * c, c, c, col[ch] ?? 0xff00ff)
    if (ch === '^') { p.rect(x * c, y * c, c, c, col['.']); for (let i = 0; i < c; i++) p.rect(x * c + i, y * c + c - 1 - Math.round((c - 1) * (1 - Math.abs(i - (c - 1) / 2) / ((c - 1) / 2))), 1, c, col['^']) } }
  const px = (x, y) => [(x - x0 + .5) * c, (y - y0 + .5) * c], r = Math.max(c * 0.42, 3)
  if (way) { const n = to < 0 ? way.length : Math.min(to, way.length); for (let i = 1; i < n; i++) p.line(...px(...way[i - 1]), ...px(...way[i]), 0xe8a400, Math.max(1, c / 5 | 0)) }
  for (const t of L.things) { const [cx, cy] = px(t[1], t[2]), k = INK[t[0]]; if (k === undefined) continue
    if (t[0] === 'coin') p.disc(cx, cy, Math.max(r * 0.5, 2), k)
    else if (t[0] === 'key') { p.diamond(cx, cy, r + 1, 0xffffff); p.diamond(cx, cy, r, k) }
    else if (t[0] === 'gate') { p.rect(cx - r, cy - r, 2 * r, 2 * r, k); p.rect(cx - r + 2, cy - r + 2, 2 * r - 4, 2 * r - 4, INK.key) }
    else if (t[0] === 'oneway') { p.rect(cx - r, cy - r, 2 * r, 2 * r, k); const d = [[0, -1], [1, 0], [0, 1], [-1, 0]][t[3] - 1] ?? [0, 0]; p.disc(cx + d[0] * r * 0.5, cy + d[1] * r * 0.5, Math.max(1.5, r * 0.4), 0xffffff) }
    else if (t[0] === 'loot') { p.rect(cx - r, cy - r, 2 * r, 2 * r, 0xffffff); p.rect(cx - r + 1, cy - r + 1, 2 * r - 2, 2 * r - 2, k) }
    else if (t[0] === 'mark') { p.rect(cx - 1, cy - r, 2, 2 * r, k); p.rect(cx, cy - r, r, r, k) }
    else { p.disc(cx, cy, r * (t[0] === 'guard' ? 1.25 : 1) + 1, 0xffffff); p.disc(cx, cy, r * (t[0] === 'guard' ? 1.25 : 1), k) } }
  for (const [name, at] of [['start', L.start], ['goal', L.goal]]) { const [cx, cy] = px(...at); p.disc(cx, cy, r + 2, 0xffffff); p.disc(cx, cy, r + 1, INK[name]); if (name === 'goal') p.disc(cx, cy, r * 0.45, 0xffffff) }
  if (way && to >= 0 && way.length) { const [cx, cy] = px(...way[Math.min(to, way.length) - 1] ?? way[0]); p.disc(cx, cy, r + 3, 0x000000); p.disc(cx, cy, r + 1, 0x35e07a) }
  return p
}
/// The way of the bench's own player through a level, as cells (from the side: with parts of a cell), the same for every maker.
export function wayOf(L) {
  if (L.view === 'top') return walk.solve(L).tour
  const s = jump.solve(L), out = []
  s.way.forEach((u, i) => { const x = u % L.w, y = (u - x) / L.w; out.push([x, y]); const e = s.edges[i]
    if (e && e.jump) { const tx = e.to % L.w, ty = (e.to - tx) / L.w, n = 6; for (let k = 1; k < n; k++) { const f = k / n; out.push([x + (tx - x) * f, y + (ty - y) * f - 4 * f * (1 - f) * Math.min(3.4, 1 + Math.abs(tx - x) * 0.5)]) } } })
  return out
}
/// From the side only the rows that hold something, with two of air above.
export function rowsUsed(L) { if (L.view !== 'side') return [0, L.h]; let top = L.h; for (let y = 0; y < L.h; y++) if (/[^.]/.test(L.rows[y]) && y < top) top = y; for (const t of L.things) top = Math.min(top, t[2]); top = Math.max(0, Math.min(top, L.start[1], L.goal[1]) - 3); return [top, L.h - top] }
/// The whole level as one picture; from the side cut into strips that lie one below the other.
export function whole(L, { c = 0, way = null, wide = 1200 } = {}) {
  if (L.view === 'top') { c ||= Math.max(4, Math.min(14, wide / L.w | 0)); return map(L, c, { way }) }
  const [y0, h] = rowsUsed(L), per = Math.ceil(L.w / Math.ceil(L.w / 100)); c ||= Math.max(4, wide / per | 0)
  const n = Math.ceil(L.w / per), p = new Pic(per * c, n * (h * c + 8) - 8, 0xffffff)
  for (let i = 0; i < n; i++) p.paste(map(L, c, { way, x0: i * per, y0, w: per, h }), 0, i * (h * c + 8))
  return p
}
/// Six moments of a playthrough: what is around the player then, and the way so far.
export function storyboard(L, { n = 6, c = 12 } = {}) {
  const way = wayOf(L), side = L.view === 'side', vw = side ? 34 : 27, vh = side ? 16 : 19
  const p = new Pic(3 * (vw * c + 6) + 6, Math.ceil(n / 3) * (vh * c + 6) + 6, 0xffffff)
  for (let i = 0; i < n; i++) { const to = Math.max(1, Math.round((way.length - 1) * i / (n - 1)) + 1), at = way[to - 1] ?? L.start
    const x0 = Math.round(Math.max(0, Math.min(L.w - vw, at[0] - vw / 2))), y0 = Math.round(Math.max(side ? -4 : 0, Math.min(L.h - vh, at[1] - vh / 2 - (side ? 2 : 0))))
    const f = map(L, c, { way, to, x0, y0, w: vw, h: vh }); f.rect(0, 0, 4 * 2 + 6, 5 * 2 + 6, 0x000000); f.text(3, 3, i + 1, 0xffffff, 2)
    p.paste(f, 6 + (i % 3) * (vw * c + 6), 6 + (i / 3 | 0) * (vh * c + 6)) }
  return p
}
/// Many pictures on one sheet, each under its label.
export function sheet(pics, labels, cols) {
  const w = Math.max(...pics.map(p => p.w)), h = Math.max(...pics.map(p => p.h)), rows = Math.ceil(pics.length / cols), out = new Pic(cols * (w + 8) + 8, rows * (h + 22) + 8, 0xffffff)
  pics.forEach((p, i) => { const x = 8 + (i % cols) * (w + 8), y = 8 + (i / cols | 0) * (h + 22); out.text(x, y, labels[i], 0x000000, 2); out.paste(p, x, y + 14) })
  return out
}
