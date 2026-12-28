// Levels seen from the side: a small hero of the bench's own (not the engine's), who can get where, the fastest way, and what the bench counts on it.
// The hero has the numbers of the platform starter: 7.33 cells a second, a jump of 3.4 cells in 0.38 s, a body of 0.67 x 0.83 cells. It is rougher than
// the engine's (no speeding up, no steering in the air beyond a fixed speed), so "cannot be won" here is weaker than the engine's proof; "can be won" holds for this hero.
export const HERO = { speed: 7.33, jump: 18, g: 47.3, w: 0.667, h: 0.833, dt: 1 / 60 }
const at = (L, x, y) => y < 0 ? '.' : y >= L.h ? '.' : x < 0 || x >= L.w ? '#' : L.rows[y][x]
export const stand = (L, x, y) => x >= 0 && x < L.w && y >= 0 && y + 1 < L.h && !'#^'.includes(at(L, x, y)) && '#='.includes(at(L, x, y + 1))
/// One flight from feet at px, py (py is the lower edge) until it lands or dies. Returns { x, y, t, cells } or null.
export function flight(L, px, py, vx, vy, skip = -1) {
  const H = L.hero ?? HERO, cells = new Set(); let t = 0
  for (let n = 0; n < 400; n++) {
    vy = Math.min(vy + H.g * H.dt, 30); t += H.dt
    const nx = px + vx * H.dt, top = py - H.h
    let hit = false
    for (let cy = Math.floor(top + 0.01); cy <= Math.floor(py - 0.01); cy++) for (const cx of [Math.floor(nx - H.w / 2), Math.floor(nx + H.w / 2)]) if (at(L, cx, cy) === '#') hit = true
    if (!hit) px = nx
    const ny = py + vy * H.dt, x0 = Math.floor(px - H.w / 2 + 0.01), x1 = Math.floor(px + H.w / 2 - 0.01)
    if (vy < 0) { let bump = false; for (let cx = x0; cx <= x1; cx++) if (at(L, cx, Math.floor(ny - H.h)) === '#') bump = true; if (bump) vy = 0; else py = ny }
    else { const r = Math.floor(ny)
      if (r > Math.floor(py - 1e-4)) { let best = -1; for (let cx = x0; cx <= x1; cx++) { const c = at(L, cx, r); if ((c === '#' || (c === '=' && r !== skip)) && r < L.h) if (best < 0 || Math.abs(cx + .5 - px) < Math.abs(best + .5 - px)) best = cx }
        if (best >= 0) { if (at(L, best, r - 1) === '^' || !stand(L, best, r - 1)) return null; return { x: best, y: r - 1, t, cells } } }
      py = ny }
    if (py > L.h + 1) return null
    for (let cy = Math.floor(py - H.h + 0.1); cy <= Math.floor(py - 0.1); cy++) for (let cx = Math.floor(px - H.w / 2 + 0.1); cx <= Math.floor(px + H.w / 2 - 0.1); cx++) { if (at(L, cx, cy) === '^') return null; cells.add(cy * L.w + cx) }
  }
  return null
}
/// All places to stand and what leads from each to others: { nodes: Map(key -> [edges]) }, an edge is { to, t, jump, cells }.
export function graph(L) {
  const H = L.hero ?? HERO, nodes = new Map()
  for (let y = 0; y < L.h; y++) for (let x = 0; x < L.w; x++) if (stand(L, x, y)) nodes.set(y * L.w + x, [])
  for (const [k, e] of nodes) { const x = k % L.w, y = (k - x) / L.w, add = (f, jump) => { if (f && (f.x !== x || f.y !== y)) e.push({ to: f.y * L.w + f.x, t: f.t, jump, cells: f.cells }) }
    for (const d of [-1, 1]) {
      if (stand(L, x + d, y)) e.push({ to: y * L.w + x + d, t: 1 / H.speed, jump: false, cells: null })
      else if (at(L, x + d, y) !== '#') for (const v of [H.speed, 2]) add(flight(L, x + .5 + d * (.5 + H.w / 2 - 0.05), y + 1, d * v, 0), false)
      for (const j of [H.jump, H.jump * 0.75, H.jump * 0.5]) for (const v of [1.8, 3.7, 5.5, H.speed]) add(flight(L, x + .5 + d * 0.3, y + 1, d * v, -j), true)
    }
    for (const j of [H.jump, H.jump * 0.75]) add(flight(L, x + .5, y + 1, 0, -j), true)
    if (at(L, x, y + 1) === '=') add(flight(L, x + .5, y + 1.02, 0, 0, y + 1), false)
  }
  return nodes
}
const key = (L, p) => { for (let dy = 0; dy < 6; dy++) if (stand(L, p[0], p[1] + dy)) return (p[1] + dy) * L.w + p[0]; return -1 }
/// Fastest way by time: { won, way: [cells as numbers], jumps: [index of each jump on it], seen: who can be reached, back: from where the goal can be reached }
export function solve(L, nodes = graph(L)) {
  const s = key(L, L.start); let g = -1
  const dist = new Map([[s, 0]]), from = new Map(), done = new Set(), q = [[0, s]]
  while (q.length) { let bi = 0; for (let i = 1; i < q.length; i++) if (q[i][0] < q[bi][0]) bi = i; const [d, u] = q.splice(bi, 1)[0]; if (done.has(u)) continue; done.add(u)
    for (const e of nodes.get(u) ?? []) if (!done.has(e.to) && (dist.get(e.to) ?? 1e9) > d + e.t + (e.jump ? LAZY : 0)) { dist.set(e.to, d + e.t + (e.jump ? LAZY : 0)); from.set(e.to, [u, e]); q.push([d + e.t + (e.jump ? LAZY : 0), e.to]) } }
  // The goal counts as reached from the nearest place to stand beside it.
  let best = 1e9; for (const u of done) { const x = u % L.w, y = (u - x) / L.w; if (Math.abs(x - L.goal[0]) <= 1 && y >= L.goal[1] - 1 && y <= L.goal[1] + 3 && dist.get(u) < best) { best = dist.get(u); g = u } }
  const way = [], jumps = [], edges = []
  if (g >= 0) { let u = g; while (u !== s) { const [p, e] = from.get(u); way.push(u); edges.push(e); u = p } way.push(s); way.reverse(); edges.reverse(); edges.forEach((e, i) => { if (e.jump) jumps.push(i) }) }
  // From where the goal can still be reached: the same edges, walked backwards.
  const rev = new Map(); for (const [u, es] of nodes) for (const e of es) { if (!rev.has(e.to)) rev.set(e.to, []); rev.get(e.to).push(u) }
  const back = new Set(g >= 0 ? [g] : []), bq = [...back]; for (let i = 0; i < bq.length; i++) for (const p of rev.get(bq[i]) ?? []) if (!back.has(p)) { back.add(p); bq.push(p) }
  return { won: g >= 0, way, edges, jumps, seen: done, back, time: edges.reduce((p, e) => p + e.t, 0) }
}
// A jump costs the bench's hero a little more than its time, so that it jumps only where the level asks for it.
const LAZY = 0.4
const NEAR = new Set(['foe', 'guard'])
/// Everything the bench counts for one level from the side.
export function count(L) {
  const W = L.w, nodes = graph(L), s = solve(L, nodes), o = { id: L.id, maker: L.maker, won: s.won, time: +s.time.toFixed(1), jumps: s.jumps.length, places: s.seen.size }
  // Pits: places one gets to and never out of.
  o.traps = [...s.seen].filter(u => !s.back.has(u)).length
  const touched = new Set(s.seen); for (const u of s.seen) if (s.back.has(u)) for (const e of nodes.get(u)) if (e.cells && s.back.has(e.to)) for (const c of e.cells) touched.add(c)
  const can = t => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (touched.has((t[2] + dy) * W + t[1] + dx)) return true; return false }
  const coins = L.things.filter(t => t[0] === 'coin'), loot = L.things.filter(t => t[0] === 'loot'), foes = L.things.filter(t => NEAR.has(t[0]))
  o.coins = coins.length; o.coins_off = coins.filter(t => !can(t)).length; o.loot = loot.length; o.loot_off = loot.filter(t => !can(t)).length; o.foes = foes.length
  let thorns = 0, gaps = 0, planks = 0; for (let x = 0; x < W; x++) { let ground = false; for (let y = 0; y < L.h; y++) { const c = L.rows[y][x]; if (c === '#') ground = true; if (c === '^') thorns++; if (c === '=') planks++ } if (!ground) gaps++ }
  o.thorns = thorns; o.gap_cols = gaps; o.planks = planks
  if (!s.won) return o
  // Column by column along the way: is something asked of the player here?
  const col = new Array(W).fill(null); s.way.forEach((u, i) => { const x = u % W; col[x] ??= { y: (u - x) / W, jump: false }; if (i < s.edges.length && s.edges[i].jump) { const a = Math.min(x, s.edges[i].to % W), b = Math.max(x, s.edges[i].to % W); for (let c = a; c <= b; c++) { col[c] ??= { y: (u - x) / W, jump: true }; col[c].jump = true } } })
  let last = null; for (let x = 0; x < W; x++) { if (col[x]) last = col[x]; else if (last) col[x] = { y: last.y, jump: last.jump, air: true } }
  const x0 = Math.min(L.start[0], L.goal[0]), x1 = Math.max(L.start[0], L.goal[0]); let run = 0, hard = 0, runAll = 0, all = 0, none = 0
  const busy = []
  for (let x = x0; x <= x1; x++) { const c = col[x]; if (!c) continue
    const foe = foes.some(t => Math.abs(t[1] - x) <= 3 && Math.abs(t[2] - c.y) <= 3), coin = L.things.some(t => (t[0] === 'coin' || t[0] === 'loot') && Math.abs(t[1] - x) <= 1 && Math.abs(t[2] - c.y) <= 4)
    const act = c.jump || foe; busy.push(act ? 1 : 0)
    if (act) run = 0; else { run++; none++; hard = Math.max(hard, run) }
    if (act || coin) runAll = 0; else { runAll++; all = Math.max(all, runAll) } }
  o.nothing = hard; o.nothing_all = all; o.nothing_share = +(none / Math.max(busy.length, 1)).toFixed(3)
  // Rhythm: how much is asked in each tenth of the way, and how often that turns from more to less.
  const tenth = []; for (let i = 0; i < 10; i++) { const a = busy.slice((i * busy.length / 10) | 0, ((i + 1) * busy.length / 10) | 0); tenth.push(+(a.reduce((p, c) => p + c, 0) / Math.max(a.length, 1)).toFixed(2)) }
  o.tension = tenth; let turns = 0; for (let i = 1; i < 9; i++) if ((tenth[i] - tenth[i - 1]) * (tenth[i + 1] - tenth[i]) < -0.001) turns++; o.turns = turns
  // Choice: columns where one can go on at two heights, both leading to the goal.
  const levels = new Map(); for (const u of s.seen) if (s.back.has(u)) { const x = u % W; if (!levels.has(x)) levels.set(x, []); levels.get(x).push((u - x) / W) }
  let two = 0; for (const [, ys] of levels) if (Math.max(...ys) - Math.min(...ys) >= 2) two++
  o.two_ways = +(two / Math.max(levels.size, 1)).toFixed(3)
  o.climb = Math.max(...s.way.map(u => (u / W) | 0)) - Math.min(...s.way.map(u => (u / W) | 0))
  return o
}
/// The line of the ground: for each column the highest place to stand, -1 for none; and a word for each column, for windows that repeat.
export function profile(L) { const p = []; for (let x = 0; x < L.w; x++) { let y = -1; for (let j = 0; j < L.h; j++) if (stand(L, x, j) && L.rows[j + 1][x] === '#') { y = j; break } p.push(y) } return p }
export function words(L) { const p = profile(L), out = []; for (let x = 1; x < L.w; x++) { let t = p[x] < 0 ? 'g' : p[x - 1] < 0 ? 'l' : String(Math.max(-4, Math.min(4, p[x] - p[x - 1]))); let k = false, h = false; for (let j = 0; j < L.h; j++) { if (L.rows[j][x] === '=') k = true; if (L.rows[j][x] === '^') h = true } out.push(t + (k ? 'p' : '') + (h ? 't' : '')) } return out }
/// Share of columns in which two levels differ in the height of the ground, each measured from its own start.
export function apart(A, B) { const a = profile(A), b = profile(B), a0 = a.find(v => v >= 0), b0 = b.find(v => v >= 0); let d = 0; const n = Math.min(a.length, b.length); for (let x = 0; x < n; x++) if ((a[x] < 0) !== (b[x] < 0) || (a[x] >= 0 && a[x] - a0 !== b[x] - b0)) d++; return d / n }
