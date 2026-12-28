// Levels seen from above: who can get where, the way that wins, and what the bench counts on it. The same for every maker.
import { solid } from './plain.mjs'
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]], ONE = new WeakMap()
export const openAt = (L, x, y) => x >= 0 && y >= 0 && x < L.w && y < L.h && !solid(L.rows[y][x]) && L.rows[y][x] !== '^'
/// Steps from some cells to every cell, -1 where nobody gets; `shut` is a set of cell numbers that are closed.
export function steps(L, from, shut) {
  const d = new Int32Array(L.w * L.h).fill(-1), q = [], par = new Int32Array(L.w * L.h).fill(-1)
  // A one-way door lets in only who walks its way: 1 north, 2 east, 3 south, 4 west.
  let one = ONE.get(L); if (!one) ONE.set(L, one = new Map(L.things.filter(t => t[0] === 'oneway').map(t => [t[2] * L.w + t[1], [[0, -1], [1, 0], [0, 1], [-1, 0]][t[3] - 1]])))
  for (const [x, y] of from) if (openAt(L, x, y)) { d[y * L.w + x] = 0; q.push(y * L.w + x) }
  for (let i = 0; i < q.length; i++) { const k = q[i], x = k % L.w, y = (k - x) / L.w
    for (const [dx, dy] of DIRS) { const nx = x + dx, ny = y + dy, n = ny * L.w + nx; if (openAt(L, nx, ny) && d[n] < 0 && !(shut && shut.has(n))) { const w = one.get(n); if (w && (w[0] !== dx || w[1] !== dy)) continue; d[n] = d[k] + 1; par[n] = k; q.push(n) } } }
  d.par = par
  return d
}
export function wayBack(L, d, x, y) {
  const out = []; let k = y * L.w + x; if (d[k] < 0) return out
  while (k >= 0) { out.push([k % L.w, (k / L.w) | 0]); k = d.par[k] }
  return out.reverse()
}
/// The way of somebody who wins: keys first where gates are shut. { won, tour, order }
export function solve(L) {
  const gates = L.things.filter(t => t[0] === 'gate').map(t => t[2] * L.w + t[1]), keys = L.things.filter(t => t[0] === 'key').map(t => [t[1], t[2]])
  let at = L.start, shut = new Set(gates), tour = [], have = 0; const order = [], left = [...keys]
  for (let n = 0; n < 20; n++) {
    const d = steps(L, [at], shut)
    if (d[L.goal[1] * L.w + L.goal[0]] >= 0) { tour.push(...wayBack(L, d, ...L.goal)); order.push('goal'); return { won: true, tour, order } }
    // The nearest key one can get to, then the gates open.
    let best = -1; for (let i = 0; i < left.length; i++) { const v = d[left[i][1] * L.w + left[i][0]]; if (v >= 0 && (best < 0 || v < d[left[best][1] * L.w + left[best][0]])) best = i }
    if (best < 0) return { won: false, tour, order }
    tour.push(...wayBack(L, d, ...left[best])); at = left[best]; left.splice(best, 1); order.push('key'); shut = new Set()
  }
  return { won: false, tour, order }
}
/// Cells that lie on a way from start to goal which never crosses itself (blocks of the graph between the two); the rest are side ways one must walk back from.
export function live(L, reach) {
  const N = L.w * L.h, num = new Int32Array(N).fill(-1), low = new Int32Array(N), blocks = [], of = Array.from({ length: N }, () => null)
  const s = L.start[1] * L.w + L.start[0], g = L.goal[1] * L.w + L.goal[0]
  if (reach[s] < 0 || reach[g] < 0) return null
  const nb = k => { const x = k % L.w, y = (k - x) / L.w, o = []; for (const [dx, dy] of DIRS) { const nx = x + dx, ny = y + dy; if (nx >= 0 && ny >= 0 && nx < L.w && ny < L.h && reach[ny * L.w + nx] >= 0) o.push(ny * L.w + nx) } return o }
  let t = 0; const st = [[s, -1, nb(s), 0]], es = []; num[s] = low[s] = t++
  while (st.length) { const f = st[st.length - 1], u = f[0]
    if (f[3] < f[2].length) { const v = f[2][f[3]++]; if (v === f[1]) continue
      if (num[v] < 0) { es.push([u, v]); num[v] = low[v] = t++; st.push([v, u, nb(v), 0]) } else if (num[v] < num[u]) { es.push([u, v]); low[u] = Math.min(low[u], num[v]) }
    } else { st.pop(); if (st.length) { const p = st[st.length - 1][0]; low[p] = Math.min(low[p], low[u])
        if (low[u] >= num[p]) { const set = new Set(); while (es.length) { const e = es.pop(); set.add(e[0]); set.add(e[1]); if (e[0] === p && e[1] === u) break } const id = blocks.length; blocks.push(set); for (const v of set) (of[v] ??= []).push(id) } } }
  }
  const on = new Uint8Array(N); on[s] = on[g] = 1
  if (s === g || !of[s] || !of[g]) return on
  // The tree of blocks and the cells that join them: from the blocks of the start to a block of the goal.
  const from = new Map(), q = [...of[s]]; for (const b of q) from.set(b, -1)
  let end = -1
  for (let i = 0; i < q.length && end < 0; i++) { const b = q[i]; if (of[g].includes(b)) { end = b; break }
    for (const v of blocks[b]) if (of[v].length > 1) for (const c of of[v]) if (!from.has(c)) { from.set(c, b); q.push(c) } }
  for (let b = end; b >= 0; b = from.get(b)) for (const v of blocks[b]) on[v] = 1
  return on
}
const NEAR = new Set(['foe', 'guard', 'key', 'gate', 'loot', 'oneway'])
/// Everything the bench counts for one level from above.
export function count(L) {
  const W = L.w, N = L.w * L.h, reach = steps(L, [L.start]), s = solve(L), o = { id: L.id, maker: L.maker }
  let open = 0, got = 0; for (let k = 0; k < N; k++) { if (openAt(L, k % W, (k / W) | 0)) { open++; if (reach[k] >= 0) got++ } }
  o.open = +(open / N).toFixed(3); o.unreached = open - got; o.won = s.won
  o.things_off = L.things.filter(t => t[0] !== 'light' && reach[t[2] * W + t[1]] < 0).length
  o.way = reach[L.goal[1] * W + L.goal[0]]; o.tour = s.tour.length
  // Loops: lumps of rock with open ground all round, large enough to be walked round; small ones are pillars.
  const seen = new Uint8Array(N); o.loops = 0; o.pillars = 0
  for (let k = 0; k < N; k++) { if (seen[k] || openAt(L, k % W, (k / W) | 0)) continue
    const q = [k]; seen[k] = 1; let edge = false
    for (let i = 0; i < q.length; i++) { const x = q[i] % W, y = (q[i] / W) | 0; if (x === 0 || y === 0 || x === W - 1 || y === L.h - 1) edge = true
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const nx = x + dx, ny = y + dy, n = ny * W + nx; if (nx >= 0 && ny >= 0 && nx < W && ny < L.h && !seen[n] && !openAt(L, nx, ny)) { seen[n] = 1; q.push(n) } } }
    if (!edge) { if (q.length >= 6) o.loops++; else o.pillars++ } }
  // Side ways: parts that lie on no way from start to goal without turning back.
  const on = live(L, reach); o.sides = 0; o.sides_empty = 0; o.side_cells = 0; o.side_deep = 0
  if (on) { const mark = new Uint8Array(N), depth = steps(L, s.tour.length ? s.tour : [L.start])
    for (let k = 0; k < N; k++) { if (reach[k] < 0 || on[k] || mark[k]) continue
      const q = [k]; mark[k] = 1; let deep = 0, full = false, base = 1e9
      for (let i = 0; i < q.length; i++) { const x = q[i] % W, y = (q[i] / W) | 0
        for (const [dx, dy] of DIRS) { const n = (y + dy) * W + x + dx; if (x + dx >= 0 && y + dy >= 0 && x + dx < W && y + dy < L.h && reach[n] >= 0) { if (on[n]) base = Math.min(base, reach[n]); else if (!mark[n]) { mark[n] = 1; q.push(n) } } } }
      for (const c of q) deep = Math.max(deep, reach[c] - base)
      if (q.length < 6) continue
      for (const t of L.things) if (t[0] !== 'light' && mark[t[2] * W + t[1]] && q.includes(t[2] * W + t[1])) full = true
      o.sides++; o.side_cells += q.length; if (!full) o.sides_empty++; o.side_deep = Math.max(o.side_deep, deep) } }
  o.side_share = +(o.side_cells / Math.max(got, 1)).toFixed(3)
  // Along the way that wins: how long nothing is near, and where the foes are.
  const things = L.things.filter(t => NEAR.has(t[0])), foes = L.things.filter(t => t[0] === 'foe' || t[0] === 'guard')
  let run = 0, longest = 0, none = 0; const bins = [0, 0, 0, 0, 0], T = s.tour
  T.forEach(([x, y], i) => { const near = things.some(t => Math.max(Math.abs(t[1] - x), Math.abs(t[2] - y)) <= 4); if (near) run = 0; else { run++; none++; longest = Math.max(longest, run) }
    if (foes.some(t => Math.max(Math.abs(t[1] - x), Math.abs(t[2] - y)) <= 4)) bins[Math.min(4, (i * 5 / T.length) | 0)]++ })
  o.nothing = longest; o.nothing_share = +(none / Math.max(T.length, 1)).toFixed(3); o.tension = bins.map(b => +(b / Math.max(T.length / 5, 1)).toFixed(2))
  o.foes = foes.length; o.foes_start = foes.filter(t => reach[t[2] * W + t[1]] >= 0 && reach[t[2] * W + t[1]] <= 6).length
  o.foes_way = foes.filter(t => T.some(([x, y]) => Math.max(Math.abs(t[1] - x), Math.abs(t[2] - y)) <= 2)).length
  o.slow = +(T.filter(([x, y]) => ',~'.includes(L.rows[y][x])).length / Math.max(T.length, 1)).toFixed(3)
  o.loot = L.things.filter(t => t[0] === 'loot').length; o.loot_way = L.things.filter(t => t[0] === 'loot' && T.some(([x, y]) => Math.max(Math.abs(t[1] - x), Math.abs(t[2] - y)) <= 2)).length
  return o
}
/// Of the cells that are open in one of two levels, the share that is open in one only.
export function apart(A, B) { let any = 0, one = 0; for (let y = 0; y < Math.min(A.h, B.h); y++) for (let x = 0; x < Math.min(A.w, B.w); x++) { const a = openAt(A, x, y), b = openAt(B, x, y); if (a || b) { any++; if (a !== b) one++ } } return one / Math.max(any, 1) }
/// Windows of n x n cells, as texts, that hold both rock and open ground.
export function windows(L, n = 7) { const out = []; for (let y = 0; y + n <= L.h; y++) for (let x = 0; x + n <= L.w; x++) { let t = '', o = 0; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const c = openAt(L, x + i, y + j); t += c ? '.' : '#'; if (c) o++ } if (o >= 10 && o <= n * n - 10) out.push(t) } return out }
