// floor.mjs: one crypt floor for a roguelike, seen from above.   node floor.mjs SEED
// Order of work: pack rooms -> choose a graph (main way, second way, branches) -> shape the rooms
// -> route corridors that never touch each other -> furnish -> prove it winnable, or try again.
const W = 64, H = 40;
const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];

// ---------- random numbers (every digit of the seed counts) ----------
function makeRng(text) {
  let a = 0x9e3779b9, b = 0x243f6a88, c = 0xb7e15162, d = 1;
  for (const ch of text) {
    a = Math.imul(a ^ ch.charCodeAt(0), 2654435761); b = Math.imul(b ^ (a >>> 13), 1597334677);
    c = Math.imul(c + a ^ b, 3812015801); a ^= c >>> 15;
  }
  const next = () => {
    const t = (a + b | 0) + d | 0; d = d + 1 | 0;
    a = b ^ (b >>> 9); b = c + (c << 3) | 0; c = (c << 21 | c >>> 11) + t | 0;
    return (t >>> 0) / 4294967296;
  };
  for (let i = 0; i < 20; i++) next();
  const R = {
    f: next, int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)), chance: p => next() < p,
    pick: l => l[Math.floor(next() * l.length)],
    shuffle: l => { const o = [...l]; for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; },
  };
  return R;
}
const at = (x, y) => y * W + x;
const inside = (x, y) => x >= 1 && y >= 1 && x < W - 1 && y < H - 1;

// ---------- 1. rooms, packed snugly ----------
const gapOf = (a, b) => [Math.max(0, a.x - (b.x + b.w), b.x - (a.x + a.w)), Math.max(0, a.y - (b.y + b.h), b.y - (a.y + a.h))];
function packRooms(R) {
  const sizes = [];
  for (let i = 0; i < 3; i++) sizes.push([R.int(9, 13), R.int(6, 9)]);
  for (let i = 0; i < 9; i++) sizes.push([R.int(6, 9), R.int(5, 7)]);
  for (let i = 0; i < 10; i++) sizes.push([R.int(4, 6), R.int(4, 5)]);
  const rooms = [];
  for (const [w, h] of sizes) {
    let best = null, bestScore = 1e9;
    for (let t = 0; t < 60; t++) {
      const r = { x: R.int(2, W - 2 - w), y: R.int(2, H - 2 - h), w, h };
      let near = 99, bad = false;
      for (const o of rooms) {
        const [gx, gy] = gapOf(r, o);
        if (gx < 4 && gy < 4) { bad = true; break; }
        near = Math.min(near, gx + gy);
      }
      if (bad) continue;
      const score = Math.min(near, r.x + 2, r.y + 2, W - r.x - w + 2, H - r.y - h + 2) + R.f() * 3;
      if (score < bestScore) { bestScore = score; best = r; }
    }
    if (best) rooms.push(best);
  }
  rooms.forEach((r, i) => { r.id = i; r.cx = r.x + r.w / 2; r.cy = r.y + r.h / 2; r.role = null; });
  return rooms;
}
function neighbours(rooms) {
  const near = rooms.map(() => []);
  for (const a of rooms) for (const b of rooms) {
    if (b.id <= a.id) continue;
    const [gx, gy] = gapOf(a, b);
    if (gx + gy > 15) continue;
    let clear = true;
    for (const o of rooms) {
      if (o === a || o === b) continue;
      for (let t = 0.05; t < 1 && clear; t += 0.05) {
        const px = a.cx + (b.cx - a.cx) * t, py = a.cy + (b.cy - a.cy) * t;
        if (px > o.x - 1 && px < o.x + o.w + 1 && py > o.y - 1 && py < o.y + o.h + 1) clear = false;
      }
    }
    if (clear) { near[a.id].push(b.id); near[b.id].push(a.id); }
  }
  return near;
}

// ---------- 2. the graph ----------
function findPath(R, near, from, to, len, used) { // a way with exactly len rooms between from and to
  let budget = 1500;
  const seen = new Set(used); seen.add(from);
  const walk = (at_, left) => {
    if (budget-- < 0) return null;
    if (left === 0) return near[at_].includes(to) ? [] : null;
    for (const n of R.shuffle(near[at_])) {
      if (seen.has(n) || n === to) continue;
      seen.add(n);
      const rest = walk(n, left - 1);
      if (rest) return [n, ...rest];
      seen.delete(n);
    }
    return null;
  };
  return walk(from, len);
}
function plan(R, rooms, near) {
  const big = rooms.filter(r => r.w * r.h >= 48 && near[r.id].length);
  if (!big.length) return null;
  const goal = R.pick(big);
  const far = rooms.filter(r => Math.hypot(r.cx - goal.cx, r.cy - goal.cy) > 27 && r.w * r.h >= 20);
  if (!far.length) return null;
  const start = R.pick(far);
  const mid = findPath(R, near, start.id, goal.id, R.int(3, 5), []);
  if (!mid) return null;
  const main = [start.id, ...mid, goal.id], used = new Set(main);
  const from = main[R.chance(0.6) ? 0 : 1], to = main[main.length - 2];
  let loop = null;
  for (const n of R.shuffle([3, 4, 5])) if ((loop = findPath(R, near, from, to, n, used))) break;
  if (!loop) return null;
  loop.forEach(i => used.add(i));
  const edges = [];
  for (let i = main.length - 1; i > 0; i--) edges.push({ a: main[i - 1], b: main[i], way: 'main', gate: i === main.length - 1 });
  const ring = [from, ...loop, to];
  for (let i = 1; i < ring.length; i++) edges.push({ a: ring[i - 1], b: ring[i], way: 'loop' });
  const want = R.int(2, 3), branches = [], roots = new Set();
  for (const root of R.shuffle([...main.slice(1, -1), ...loop])) {
    if (branches.length === want) break;
    const free = near[root].filter(n => !used.has(n));
    if (!free.length || roots.has(root)) continue;
    let first = R.pick(free), chain = [first];
    used.add(first);
    if (R.chance(0.4)) {
      const deeper = near[first].filter(n => !used.has(n));
      if (deeper.length) { const d = R.pick(deeper); used.add(d); chain.push(d); }
    }
    roots.add(root);
    branches.push({ root, chain, end: chain[chain.length - 1] });
    let p = root;
    for (const c of chain) { edges.push({ a: p, b: c, way: 'side', treasure: c === chain[chain.length - 1] }); p = c; }
  }
  if (branches.length < 2) return null;
  return { main, loop, branches, edges, used };
}

// ---------- 3. room shapes ----------
function shapeRoom(R, r) {
  const { w, h } = r, m = Array.from({ length: h }, () => Array(w).fill(true));
  const cut = (x, y) => { if (y >= 0 && y < h && x >= 0 && x < w) m[y][x] = false; };
  const grand = r.role === 'goal';
  const pool = grand ? ['cut', 'plain', 'cross'] : r.role === 'treasure' ? ['plain', 'cut'] :
    ['plain', 'plain', 'cut', ...(w >= 7 && h >= 5 ? ['ell', 'cross', 'rough', 'rough'] : []), ...(w >= 8 && h >= 6 ? ['ell'] : [])];
  r.shape = R.pick(pool);
  if (r.shape === 'cut') {
    const c = w >= 8 && h >= 6 ? 2 : 1;
    for (let i = 0; i < c; i++) for (let j = 0; j < c - i; j++) { cut(i, j); cut(w - 1 - i, j); cut(i, h - 1 - j); cut(w - 1 - i, h - 1 - j); }
  } else if (r.shape === 'cross') {
    const a = Math.max(1, Math.floor(w / 4)), b = Math.max(1, Math.floor(h / 4));
    for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) { cut(i, j); cut(w - 1 - i, j); cut(i, h - 1 - j); cut(w - 1 - i, h - 1 - j); }
  } else if (r.shape === 'ell') {
    const a = Math.floor(w * (0.35 + R.f() * 0.15)), b = Math.floor(h * (0.35 + R.f() * 0.15)), fx = R.chance(0.5), fy = R.chance(0.5);
    for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) cut(fx ? i : w - 1 - i, fy ? j : h - 1 - j);
  } else if (r.shape === 'rough') {
    const edge = n => { const o = []; let v = R.int(0, 1); for (let i = 0; i < n; i++) { if (R.chance(0.45)) v = Math.max(0, Math.min(i < 2 || i > n - 3 ? 2 : 1, v + (R.chance(0.5) ? 1 : -1))); o.push(v); } return o; };
    const [t, b, l, q] = [edge(w), edge(w), edge(h), edge(h)];
    for (let i = 0; i < w; i++) { for (let k = 0; k < t[i]; k++) cut(i, k); for (let k = 0; k < b[i]; k++) cut(i, h - 1 - k); }
    for (let j = 0; j < h; j++) { for (let k = 0; k < l[j]; k++) cut(k, j); for (let k = 0; k < q[j]; k++) cut(w - 1 - k, j); }
  }
  // pillars stand at least two cells from the walls' line so one can always walk round them
  if (w >= 8 && h >= 6 && r.shape !== 'ell' && r.shape !== 'rough' && (grand || R.chance(0.7))) {
    const kind = R.pick(['four', 'rows', 'heart']);
    if (kind === 'heart' && !grand) {
      for (let j = Math.floor((h - 1) / 2) - (h > 7 ? 1 : 0); j <= Math.floor(h / 2); j++) for (let i = Math.floor((w - 1) / 2) - (w > 9 ? 1 : 0); i <= Math.floor(w / 2) + (w > 9 ? 1 : 0); i++) cut(i, j);
    } else {
      const step = kind === 'rows' ? (w % 2 ? 2 : 3) : w - 5;
      for (let i = 2; i <= Math.floor((w - 1) / 2) - (w % 2 ? 0 : 0); i += step) for (const j of [2, h - 3]) { if (h - 5 < 2 && j !== 2 && h < 6) continue; cut(i, j); cut(w - 1 - i, j); }
    }
  }
  r.cells = [];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (m[j][i]) r.cells.push([r.x + i, r.y + j]);
}

// ---------- 4. corridors ----------
class Heap {
  constructor() { this.a = []; }
  push(k, v) { const a = this.a; a.push([k, v]); let i = a.length - 1; while (i) { const p = (i - 1) >> 1; if (a[p][0] <= a[i][0]) break; [a[p], a[i]] = [a[i], a[p]]; i = p; } }
  pop() { const a = this.a, top = a[0], last = a.pop(); if (a.length) { a[0] = last; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= a.length) break; if (c + 1 < a.length && a[c + 1][0] < a[c][0]) c++; if (a[i][0] <= a[c][0]) break; [a[c], a[i]] = [a[i], a[c]]; i = c; } } return top; }
}
function doorsOf(r, S) { // wall cells with floor on one side and free rock on the other
  const own = new Set(r.cells.map(([x, y]) => at(x, y))), out = [];
  for (const [x, y] of r.cells) for (const [dx, dy] of DIRS) {
    const wx = x + dx, wy = y + dy, ox = wx + dx, oy = wy + dy;
    if (own.has(at(wx, wy)) || !inside(ox, oy) || S.blocked[at(ox, oy)]) continue;
    // both jambs must be wall, and the door wall must be straight
    if (own.has(at(wx + dy, wy + dx)) || own.has(at(wx - dy, wy - dx))) continue;
    if (!own.has(at(x + dy, y + dx)) && !own.has(at(x - dy, y - dx))) continue;
    if (r.doors.some(d => Math.abs(d[0] - wx) + Math.abs(d[1] - wy) < 4)) continue;
    const off = dx ? Math.abs(wy + 0.5 - r.cy) : Math.abs(wx + 0.5 - r.cx);
    const same = r.doors.some(d => d[2] === dx && d[3] === dy) ? 5 : 0;
    out.push({ x: wx, y: wy, dx, dy, ox, oy, cost: off * 0.8 + same });
  }
  return out;
}
function route(R, S, A, B, b) { // b = width of the corridor (1 or 2)
  const free = (x, y) => { for (let j = 0; j < b; j++) for (let i = 0; i < b; i++) if (!inside(x + i, y + j) || S.blocked[at(x + i, y + j)]) return false; return true; };
  const ends = doors => { const m = new Map(); for (const d of doors) for (let j = 0; j < b; j++) for (let i = 0; i < b; i++) { const x = d.ox - i, y = d.oy - j; if (free(x, y)) { const k = at(x, y), o = m.get(k); if (!o || o.cost > d.cost) m.set(k, d); } } return m; };
  const from = ends(doorsOf(A, S)), to = ends(doorsOf(B, S));
  if (!from.size || !to.size) return null;
  const N = W * H * 4, dist = new Float64Array(N).fill(1e9), prev = new Int32Array(N).fill(-1), q = new Heap();
  for (const [k, d] of from) { const dir = DIRS.findIndex(v => v[0] === d.dx && v[1] === d.dy), s = k * 4 + dir; dist[s] = d.cost; q.push(d.cost, s); }
  let end = -1;
  while (q.a.length) {
    const [c, s] = q.pop();
    if (s < 0) { end = -s - 1; break; }
    if (c > dist[s]) continue;
    const k = s >> 2, dir = s & 3, x = k % W, y = (k / W) | 0, d = to.get(k);
    if (d) q.push(c + d.cost + (d.dx === -DIRS[dir][0] && d.dy === -DIRS[dir][1] ? 0 : 2), -s - 1);
    for (let n = 0; n < 4; n++) {
      if (n === (dir + 2) % 4) continue;
      const nx = x + DIRS[n][0], ny = y + DIRS[n][1];
      if (!free(nx, ny)) continue;
      const nc = c + 1 + S.noise[at(nx, ny)] + (n === dir ? 0 : 2.5), ns = at(nx, ny) * 4 + n;
      if (nc < dist[ns]) { dist[ns] = nc; prev[ns] = s; q.push(nc, ns); }
    }
  }
  if (end < 0) return null;
  const cells = new Map(), last = end >> 2;
  let s = end, first = end;
  while (s >= 0) { const k = s >> 2, x = k % W, y = (k / W) | 0; for (let j = 0; j < b; j++) for (let i = 0; i < b; i++) cells.set(at(x + i, y + j), [x + i, y + j]); first = s; s = prev[s]; }
  return { cells: [...cells.values()], da: from.get(first >> 2), db: to.get(last) };
}

// ---------- one whole try ----------
function attempt(R) {
  const rooms = packRooms(R), near = neighbours(rooms);
  let P = null;
  for (let t = 0; t < 25 && !P; t++) P = plan(R, rooms, near);
  if (!P) return null;
  const { main, loop, branches, edges } = P;
  const used = rooms.filter(r => P.used.has(r.id));
  main.forEach((i, n) => { rooms[i].role = n === 0 ? 'start' : n === main.length - 1 ? 'goal' : 'main'; });
  loop.forEach(i => { rooms[i].role = 'loop'; });
  for (const b of branches) for (const c of b.chain) {
    const r = rooms[c]; r.role = c === b.end ? 'treasure' : 'side';
    if (r.role === 'treasure') { // treasure rooms are small
      const w = Math.min(r.w, R.int(4, 6)), h = Math.min(r.h, R.int(4, 5));
      r.x += R.int(0, r.w - w); r.y += R.int(0, r.h - h); r.w = w; r.h = h; r.cx = r.x + w / 2; r.cy = r.y + h / 2;
    }
  }
  const S = { blocked: new Uint8Array(W * H), noise: Array.from({ length: W * H }, () => R.f() * 0.6) };
  const g = new Array(W * H).fill('#'), owner = new Array(W * H).fill(null);
  for (const r of used) {
    r.doors = []; shapeRoom(R, r);
    for (const [x, y] of r.cells) { g[at(x, y)] = '.'; owner[at(x, y)] = r; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) S.blocked[at(x + i, y + j)] = 1; }
  }
  let gate = null;
  for (const e of edges) {
    const A = rooms[e.a], B = rooms[e.b];
    const wide = e.way === 'main' ? R.chance(0.75) : e.way === 'loop' && R.chance(0.2);
    const c = (wide && route(R, S, A, B, 2)) || route(R, S, A, B, 1);
    if (!c || c.cells.length > 60) return null;
    e.cells = c.cells;
    for (const [x, y] of c.cells) { g[at(x, y)] = '.'; owner[at(x, y)] = e; }
    for (const [x, y] of c.cells) for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) S.blocked[at(x + i, y + j)] = 1;
    A.doors.push([c.da.x, c.da.y, c.da.dx, c.da.dy]); B.doors.push([c.db.x, c.db.y, c.db.dx, c.db.dy]);
    const pa = e.way === 'main' ? 0.35 : 0.5;
    let da = R.chance(pa), db = R.chance(pa);
    if (e.treasure) { da = false; db = true; }
    if (e.gate) { da = false; db = true; gate = [c.db.x, c.db.y]; }
    if (c.cells.length < 5 && da && db) da = false;
    for (const [d, isDoor] of [[c.da, da], [c.db, db]]) { g[at(d.x, d.y)] = isDoor ? '+' : '.'; owner[at(d.x, d.y)] = e; }
  }

  // ---------- walking distances ----------
  const flood = (sx, sy, closed, diag) => {
    const d = new Int32Array(W * H).fill(-1), q = [at(sx, sy)]; d[q[0]] = 0;
    for (let i = 0; i < q.length; i++) {
      const x = q[i] % W, y = (q[i] / W) | 0;
      for (let dy = -1; dy < 2; dy++) for (let dx = -1; dx < 2; dx++) {
        if ((!dx && !dy) || (!diag && dx && dy)) continue;
        const n = at(x + dx, y + dy);
        if (g[n] === '#' || d[n] >= 0 || (closed && x + dx === gate[0] && y + dy === gate[1])) continue;
        d[n] = d[q[i]] + 1; q.push(n);
      }
    }
    return d;
  };
  const taken = new Set();
  const doorDist = (r, x, y) => Math.min(...r.doors.map(d => Math.abs(d[0] - x) + Math.abs(d[1] - y)));
  const take = (r, score, minDoor = 2) => {
    let best = null, bs = -1e9;
    for (const [x, y] of r.cells) {
      if (taken.has(at(x, y)) || doorDist(r, x, y) < minDoor || g[at(x, y)] === '#') continue;
      const s = score(x, y) + R.f() * 0.5; if (s > bs) { bs = s; best = [x, y]; }
    }
    if (best) for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) taken.add(at(best[0] + i, best[1] + j));
    return best;
  };
  const walls = (x, y) => DIRS.filter(([dx, dy]) => g[at(x + dx, y + dy)] === '#').length;
  const sr = rooms[main[0]], gr = rooms[main[main.length - 1]];
  const start = take(sr, (x, y) => Math.min(6, doorDist(sr, x, y)) + walls(x, y));
  if (!start) return null;
  const D = flood(start[0], start[1], false), DC = flood(start[0], start[1], true, true);
  const things = [];
  const goal = take(gr, (x, y) => D[at(x, y)] + walls(x, y) * 1.5);
  if (!goal) return null;
  // the guard stands in front of the stairs, on the side of the gate
  const guard = take(gr, (x, y) => -Math.abs(Math.abs(x - goal[0]) + Math.abs(y - goal[1]) - 3) - D[at(x, y)] * 0.2, 3);
  if (!guard) return null;
  things.push(['guard', ...guard], ['gate', ...gate]);

  // the key lies where the way to it is long but not next to the gate
  const ends = branches.map(b => rooms[b.end]);
  const gd = flood(gate[0], gate[1], false);
  const mid = r => at(...r.cells[Math.floor(r.cells.length / 2)]);
  const keyRoom = [...ends].sort((p, q) => (D[mid(q)] + 0.6 * gd[mid(q)]) - (D[mid(p)] + 0.6 * gd[mid(p)]))[0];
  const key = take(keyRoom, (x, y) => -Math.hypot(x + 0.5 - keyRoom.cx, y + 0.5 - keyRoom.cy));
  if (!key) return null;
  things.push(['key', ...key]);
  const chestRooms = ends.length === 3 ? ends : [...ends, gr];
  for (const r of chestRooms) {
    const c = take(r, (x, y) => Math.min(4, doorDist(r, x, y)) + (walls(x, y) === 1 ? 3 : walls(x, y) ? 1 : 0));
    if (!c) return null;
    things.push(['loot', ...c]);
  }

  // rats: none in the start room or near it, more of them the further one gets
  const ratRooms = [...main.slice(1, -1), ...loop].map(i => rooms[i]).filter(r => D[mid(r)] >= 12).sort((p, q) => D[mid(p)] - D[mid(q)]);
  if (ratRooms.length < 3) return null;
  const rats = R.int(4, 8), load = new Map();
  let placed = 0;
  for (let t = 0; t < 60 && placed < rats; t++) {
    const i = t < 2 ? (t ? ratRooms.length - 1 : R.int(0, 1)) : Math.floor(ratRooms.length * Math.pow(R.f(), 0.75)), r = ratRooms[Math.min(i, ratRooms.length - 1)];
    const cap = r.cells.length > 40 ? 3 : r.cells.length > 24 ? 2 : 1;
    if ((load.get(r) || 0) >= cap) continue;
    const c = take(r, (x, y) => (D[at(x, y)] < 12 ? -99 : 0) + R.f() * 5);
    if (!c || D[at(...c)] < 12) continue;
    load.set(r, (load.get(r) || 0) + 1); things.push(['foe', ...c]); placed++;
  }
  if (placed < 4) return null;

  // ---------- water and rubble: one of the two ways is slow, the other stays clear, so there is a choice ----------
  const theme = R.pick(['water', 'water', 'rubble', 'rubble', 'both', 'dry', 'dry']);
  const spread = (letter, way) => {
    const ids = new Set(way === 'main' ? main.slice(1, -1) : loop), wayRooms = [...ids].map(i => rooms[i]);
    const c = R.pick(wayRooms), rad = R.int(10, 15), phase = [R.f() * 9, R.f() * 9, R.f() * 9];
    const wish = new Set();
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      const o = owner[at(x, y)];
      if (!o || g[at(x, y)] !== '.' || !(o.cells && (o.way === way || ids.has(o.id)))) continue;
      if (o.way && (rooms[o.a].role === 'start' || rooms[o.b].role === 'start' || o.gate)) continue;
      const n = Math.sin(x * 0.55 + phase[0]) + Math.sin(y * 0.7 + phase[1]) + Math.sin((x + y) * 0.38 + phase[2]);
      const v = 1.5 * (1 - Math.hypot(x + 0.5 - c.cx, (y + 0.5 - c.cy) * 1.2) / rad) + n * 0.3;
      if (letter === '~' ? v > 0.15 : v > 0.1 && R.f() < 0.25 + v * 0.35) wish.add(at(x, y));
    }
    for (const k of wish) { // no single stray puddles
      const x = k % W, y = (k / W) | 0;
      if (letter === ',' || DIRS.filter(([dx, dy]) => wish.has(at(x + dx, y + dy))).length >= 2) g[k] = letter;
    }
  };
  if (theme === 'both') { const w = R.pick(['main', 'loop']); spread('~', w); spread(',', w === 'main' ? 'loop' : 'main'); }
  else if (theme !== 'dry') spread(theme === 'water' ? '~' : ',', R.pick(['main', 'loop']));

  // ---------- torches, set into wall cells that face a room ----------
  const lights = [], aim = R.int(9, 14);
  const sconces = r => {
    const o = [];
    for (const [x, y] of r.cells) for (const [dx, dy] of DIRS) {
      const wx = x + dx, wy = y + dy;
      if (g[at(wx, wy)] !== '#' || (wx > r.x && wx < r.x + r.w - 1 && wy > r.y && wy < r.y + r.h - 1)) continue;
      if (r.doors.some(d => Math.abs(d[0] - wx) + Math.abs(d[1] - wy) < (r.role === 'goal' ? 2 : 1.5))) continue;
      o.push([wx, wy, dy === -1 ? 2 : dy === 1 ? 0 : 1, x, y]);
    }
    return o;
  };
  const hang = r => {
    if (lights.length >= aim) return;
    let best = null, bs = 4;
    for (const [x, y, face] of sconces(r)) {
      const nearest = Math.min(12, ...lights.map(l => Math.hypot(l[0] - x, l[1] - y)));
      const centre = face === 1 ? Math.abs(y + 0.5 - r.cy) : Math.abs(x + 0.5 - r.cx);
      if (nearest < 4) continue;
      const s = nearest + face * 1.5 - centre * 0.7 + 4; if (s > bs) { bs = s; best = [x, y]; }
    }
    if (best) lights.push(best);
  };
  // a pair beside the gate, seen by whoever walks up to it
  const gd0 = gr.doors[0];
  for (const s of [-1, 1]) { const x = gate[0] + gd0[3] * s, y = gate[1] + gd0[2] * s; if (g[at(x, y)] === '#') lights.push([x, y]); }
  hang(sr); hang(keyRoom); hang(gr);
  for (const i of main.slice(1, -1)) hang(rooms[i]);
  for (const r of ends) if (r !== keyRoom) hang(r);
  for (const i of R.shuffle(loop)) hang(rooms[i]);
  for (const i of main) hang(rooms[i]);
  if (lights.length < 8) return null;
  for (const l of lights) things.push(['light', ...l]);

  // ---------- proof ----------
  const reach = i => [[0, 0], ...DIRS].some(([dx, dy]) => D[at(i[1] + dx, i[2] + dy)] >= 0);
  if (!things.every(reach)) return null;
  for (let k = 0; k < W * H; k++) if (g[k] !== '#' && D[k] < 0) return null;       // all open cells reachable
  if (DC[at(...goal)] >= 0 || DC[at(...guard)] >= 0) return null;                   // the gate really closes
  if (DC[at(...key)] < 0) return null;                                             // the key lies before it
  for (let k = 0; k < W * H; k++) if (g[k] === '+') {
    const s = g[k - 1] === '#' && g[k + 1] === '#', t = g[k - W] === '#' && g[k + W] === '#';
    if (s === t) return null;
  }
  const kd = flood(key[0], key[1], false), n = { x0: W, x1: 0, y0: H, y1: 0 };
  for (const r of used) { n.x0 = Math.min(n.x0, r.x); n.x1 = Math.max(n.x1, r.x + r.w); n.y0 = Math.min(n.y0, r.y); n.y1 = Math.max(n.y1, r.y + r.h); }
  const longest = Math.max(...edges.map(e => e.cells.length / (e.way === 'main' ? 1.6 : 1)));
  const score = used.length * 3 + (n.x1 - n.x0) * 0.4 + (n.y1 - n.y0) * 0.5 + Math.min(60, D[at(...goal)]) * 0.3 + Math.min(50, D[at(...key)]) * 0.2
    - Math.max(0, kd[at(...gate)] - 50) * 0.3 - Math.max(0, longest - 18) * 0.7 + new Set(used.map(r => r.shape)).size * 1.5;
  const rows = []; for (let y = 0; y < H; y++) rows.push(g.slice(y * W, y * W + W).join(''));
  return { score, level: { view: 'top', w: W, h: H, rows, start, goal, things } };
}

export function makeFloor(seed) {
  const R = makeRng('floor:' + BigInt(seed).toString());
  let best = null, good = 0;
  for (let t = 0; t < 6000 && good < 8; t++) {
    const a = attempt(R);
    if (a) { good++; if (!best || a.score > best.score) best = a; }
  }
  if (!best) throw new Error('no floor found for seed ' + seed);
  return best.level;
}
if (process.argv[1] && import.meta.url.endsWith('/' + process.argv[1].split('/').pop())) {
  if (!/^\d{1,20}$/.test(process.argv[2] ?? '')) { console.error('usage: node floor.mjs SEED   (a decimal number of up to 20 digits)'); process.exit(2); }
  console.log(JSON.stringify(makeFloor(process.argv[2])));
}
