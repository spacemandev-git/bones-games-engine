// Things for a bare layout, the same way for every maker that gives only walls and floor: start and goal far apart, a key down the deepest side way,
// a gate in a narrow place before the goal, foes away from the start, a guard at the goal, three chests. It is the bench's, not Bones'.
import * as walk from './walk.mjs'
export function rng(seed) { let a = Number(BigInt(seed) % 4294967291n) >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
export function dress(L, seed) {
  const r = rng(seed), W = L.w, cells = []; L.things ??= []
  for (let y = 0; y < L.h; y++) for (let x = 0; x < W; x++) if (walk.openAt(L, x, y)) cells.push([x, y])
  const far = d => { let b = 0; for (let k = 0; k < d.length; k++) if (d[k] > d[b]) b = k; return [b % W, (b / W) | 0] }
  if (!L.start) { const a = far(walk.steps(L, [cells[(r() * cells.length) | 0]])); L.start = a; L.goal = far(walk.steps(L, [a])) }
  const d = walk.steps(L, [L.start]), tour = walk.wayBack(L, d, ...L.goal), on = walk.live(L, d), free = new Set()
  const put = (what, x, y) => { L.things.push([what, x, y]); free.add(y * W + x) }, taken = (x, y) => free.has(y * W + x) || (x === L.start[0] && y === L.start[1]) || (x === L.goal[0] && y === L.goal[1])
  // The deepest cell that lies off every way from start to goal.
  let key = null, deep = -1; if (on) for (const [x, y] of cells) { const k = y * W + x; if (d[k] >= 0 && !on[k]) { const off = d[k]; if (off > deep) { deep = off; key = [x, y] } } }
  if (key) for (let i = tour.length - 4; i > tour.length / 2; i--) { const [x, y] = tour[i], n = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => walk.openAt(L, x + dx, y + dy)).length
    if (n !== 2) continue; const s = walk.steps(L, [L.start], new Set([y * W + x])); if (s[L.goal[1] * W + L.goal[0]] < 0 && s[key[1] * W + key[0]] >= 0) { put('key', ...key); put('gate', x, y); break } }
  const pick = ok => { for (let n = 0; n < 400; n++) { const c = cells[(r() * cells.length) | 0]; if (d[c[1] * W + c[0]] >= 0 && !taken(...c) && ok(c)) return c } return null }
  const foes = []; for (let i = 0, n = 4 + ((r() * 5) | 0); i < n; i++) { const c = pick(c => d[c[1] * W + c[0]] >= 8 && foes.every(f => Math.max(Math.abs(f[0] - c[0]), Math.abs(f[1] - c[1])) >= 4)); if (c) { foes.push(c); put('foe', ...c) } }
  const g = pick(c => Math.max(Math.abs(c[0] - L.goal[0]), Math.abs(c[1] - L.goal[1])) <= 3); if (g) put('guard', ...g)
  for (let i = 0; i < 3; i++) { const c = pick(c => on && !on[c[1] * W + c[0]]) ?? pick(() => true); if (c) put('loot', ...c) }
  return L
}
