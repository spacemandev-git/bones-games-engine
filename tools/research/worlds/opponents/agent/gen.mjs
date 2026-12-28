#!/usr/bin/env node
// Dungeon level generator: node gen.mjs SEED  -> one JSON object on stdout.
// Deterministic, no dependencies.

const D4 = [[1, 0], [0, 1], [-1, 0], [0, -1]];

function makeRng(text) {
  let h = 2166136261 >>> 0;
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  let a = h;
  const f = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  f.int = (lo, hi) => lo + Math.floor(f() * (hi - lo + 1));
  f.pick = (arr) => arr[Math.floor(f() * arr.length)];
  f.chance = (p) => f() < p;
  return f;
}

// Each theme changes room shapes, sizes, corridor character and loopiness.
const THEMES = {
  crypt:    { size: 64, rooms: [13, 15], lo: 5, hi: 9,  shapes: ['rect', 'rect', 'cross', 'aisled', 'octagon'], turn: 3.0, noise: 0.2, wide: 0.1, loops: 0.30, stubs: 7, doors: 0.85 },
  caverns:  { size: 72, rooms: [13, 15], lo: 5, hi: 12, shapes: ['cave', 'cave', 'cave', 'round'],              turn: 0.0, noise: 3.0, wide: 0.45, loops: 0.40, stubs: 6, doors: 0.1 },
  fortress: { size: 76, rooms: [12, 14], lo: 7, hi: 13, shapes: ['rect', 'pillars', 'aisled', 'court', 'octagon'], turn: 4.0, noise: 0.1, wide: 0.55, loops: 0.30, stubs: 4, doors: 0.7 },
  warren:   { size: 60, rooms: [15, 17], lo: 4, hi: 8,  shapes: ['rect', 'round', 'cave', 'ell'],               turn: 0.6, noise: 1.4, wide: 0.05, loops: 0.55, stubs: 10, doors: 0.45 },
  temple:   { size: 70, rooms: [13, 15], lo: 5, hi: 11, shapes: ['round', 'octagon', 'cross', 'court', 'pillars'], turn: 2.0, noise: 0.4, wide: 0.3, loops: 0.40, stubs: 5, doors: 0.6 },
};

// Return the set of floor offsets for a room of w x h.
function shapeCells(rng, shape, w, h) {
  const g = Array.from({ length: h }, () => Array(w).fill(false));
  const cx = (w - 1) / 2, cy = (h - 1) / 2;
  const each = (fn) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) g[y][x] = fn(x, y, g[y][x]); };
  if (shape === 'round') {
    each((x, y) => ((x - cx) / (w / 2)) ** 2 + ((y - cy) / (h / 2)) ** 2 <= 1.05);
  } else if (shape === 'octagon') {
    const c = Math.max(1, Math.floor(Math.min(w, h) / 3.5));
    each((x, y) => Math.min(x, w - 1 - x) + Math.min(y, h - 1 - y) >= c);
  } else if (shape === 'sanctum') {
    // the goal hall: chamfered walls and a ring of pillars around a clear centre
    each((x, y) => Math.min(x, w - 1 - x) + Math.min(y, h - 1 - y) >= 3);
    each((x, y, v) => {
      const ax = Math.abs(x - cx), ay = Math.abs(y - cy);
      return v && !(Math.max(ax, ay) === 3 && (ax !== ay ? Math.min(ax, ay) === 1 : true));
    });
  } else if (shape === 'cross') {
    const ax = Math.floor(w / 4), ay = Math.floor(h / 4);
    each((x, y) => (x >= ax && x < w - ax) || (y >= ay && y < h - ay));
  } else if (shape === 'ell') {
    const fx = rng.chance(0.5), fy = rng.chance(0.5);
    each((x, y) => !((fx ? x : w - 1 - x) < w / 2 - 0.5 && (fy ? y : h - 1 - y) < h / 2 - 0.5));
  } else if (shape === 'cave') {
    let m = g.map((r, y) => r.map((_, x) => {
      const d = Math.hypot((x - cx) / (w / 2), (y - cy) / (h / 2));
      return d < 0.45 || rng() > d * 0.6;
    }));
    for (let it = 0; it < 2; it++) {
      m = m.map((r, y) => r.map((_, x) => {
        let n = 0;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (m[y + dy]?.[x + dx]) n++;
        return n >= 5 || (Math.abs(x - cx) <= 1 && Math.abs(y - cy) <= 1);
      }));
    }
    each((x, y) => m[y][x]);
  } else {
    each(() => true);
  }
  // Interior furniture: pillars and blocks, never on the outer ring.
  if (shape === 'pillars' && w >= 7 && h >= 7) {
    each((x, y, v) => v && !(x >= 2 && x <= w - 3 && y >= 2 && y <= h - 3 && x % 3 === 2 && y % 3 === 2));
  } else if (shape === 'aisled' && w >= 5 && h >= 5) {
    const horiz = w >= h;
    each((x, y, v) => {
      const along = horiz ? x : y, across = horiz ? y : x;
      const span = horiz ? h : w, len = horiz ? w : h;
      return v && !((across === 1 || across === span - 2) && along % 2 === 1 && along < len - 1);
    });
  } else if (shape === 'court' && w >= 7 && h >= 7) {
    each((x, y, v) => v && !(Math.abs(x - cx) <= w / 2 - 3 && Math.abs(y - cy) <= h / 2 - 3));
  }
  const out = [];
  each((x, y, v) => { if (v) out.push([x, y]); return v; });
  return out;
}

function attempt(seed, n) {
  const rng = makeRng(`${seed}:${n}`);
  // Theme and progression plan depend on the seed only, so retries keep the character.
  const top = makeRng(`top:${seed}`);
  const themeName = top.pick(Object.keys(THEMES));
  const plan = top.pick(['sweep', 'inward', 'outward', 'spiral']);
  const T = THEMES[themeName];
  const S = Math.min(80, T.size + rng.int(-2, 4));
  const id = (x, y) => y * S + x;
  const inside = (x, y) => x >= 1 && y >= 1 && x < S - 1 && y < S - 1;
  const floor = new Uint8Array(S * S);
  const roomOf = new Int16Array(S * S).fill(-1);
  const zoneAt = new Int8Array(S * S).fill(-1);

  // ---- rooms ----
  const rooms = [];
  const want = rng.int(...T.rooms);
  for (let tries = 0; tries < 3000 && rooms.length < want; tries++) {
    const special = rooms.length === 0; // the goal hall goes in first, so it is big
    let w = special ? rng.int(11, 13) : rng.int(T.lo, T.hi);
    let h = special ? rng.int(11, 13) : rng.int(T.lo, T.hi);
    if (special) { w |= 1; h |= 1; }
    const x = rng.int(2, S - w - 3), y = rng.int(2, S - h - 3);
    const gap = tries < 2000 ? 3 : 2;
    if (rooms.some((r) => x < r.x + r.w + gap && r.x < x + w + gap && y < r.y + r.h + gap && r.y < y + h + gap)) continue;
    rooms.push({ x, y, w, h, special, cx: x + (w >> 1), cy: y + (h >> 1), links: new Set() });
  }
  if (rooms.length < 12) return null;

  // ---- assign zones: 0 (start), 1 (behind door one), 2 (goal) ----
  const ang = rng() * Math.PI * 2, spin = rng.chance(0.5) ? 1 : -1;
  const goalHall = rooms[0];
  const score = (r) => {
    const dx = r.cx - S / 2, dy = r.cy - S / 2;
    if (plan === 'sweep') return (r.cx - goalHall.cx) * Math.cos(ang) + (r.cy - goalHall.cy) * Math.sin(ang);
    if (plan === 'inward') return -Math.hypot(r.cx - goalHall.cx, r.cy - goalHall.cy);
    if (plan === 'outward') return Math.hypot(dx, dy);
    const a = (spin * (Math.atan2(r.cy - goalHall.cy, r.cx - goalHall.cx) - ang) + Math.PI * 4) % (Math.PI * 2);
    return a;
  };
  let order = rooms.map((_, i) => i).slice(1).sort((a, b) => score(rooms[a]) - score(rooms[b]));
  if (plan === 'sweep' && score(goalHall) < score(rooms[order[order.length >> 1]])) order.reverse();
  const n2 = rng.int(1, 2); // rooms sharing the last zone with the goal hall
  const rest = order.length - n2;
  const n0 = Math.round(rest * (0.45 + rng() * 0.2));
  order.forEach((ri, k) => { rooms[ri].zone = k < n0 ? 0 : k < rest ? 1 : 2; });
  goalHall.zone = 2;

  // ---- carve rooms ----
  rooms.forEach((r, i) => {
    r.shape = r.special ? 'sanctum' : rng.pick(T.shapes);
    r.cells = shapeCells(rng, r.shape, r.w, r.h).map(([x, y]) => [x + r.x, y + r.y]);
    for (const [x, y] of r.cells) { floor[id(x, y)] = 1; roomOf[id(x, y)] = i; zoneAt[id(x, y)] = r.zone; }
    // anchor: floor cell nearest the centre
    r.anchor = r.cells.reduce((b, c) => Math.hypot(c[0] - r.cx, c[1] - r.cy) < Math.hypot(b[0] - r.cx, b[1] - r.cy) ? c : b);
  });
  // Cells within one step of each room, to keep corridors from scraping walls.
  const nearRoom = Array.from({ length: S * S }, () => null);
  rooms.forEach((r, i) => {
    for (const [x, y] of r.cells)
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const k = id(x + dx, y + dy);
        if (roomOf[k] !== i) (nearRoom[k] ??= new Set()).add(i);
      }
  });

  const noise = Float32Array.from({ length: S * S }, () => rng() * T.noise);

  // May cell (x,y) be floor, for a corridor owned by zone z joining rooms a and b?
  const allowed = (x, y, z, a, b, locked) => {
    if (!inside(x, y)) return false;
    const k = id(x, y);
    if (roomOf[k] >= 0) return roomOf[k] === a || roomOf[k] === b;
    if (nearRoom[k]) for (const i of nearRoom[k]) if (i !== a && i !== b) return false;
    if (locked) {
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const q = id(x + dx, y + dy);
        if (floor[q] && roomOf[q] < 0) return false;
      }
    } else {
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const q = id(x + dx, y + dy);
        if (floor[q] && zoneAt[q] !== z) return false;
      }
    }
    return true;
  };

  // A* (Dijkstra with a binary heap) over (cell, direction).
  const route = (a, b, locked) => {
    const z = rooms[a].zone;
    const [sx, sy] = rooms[a].anchor;
    const best = new Float64Array(S * S * 4).fill(Infinity);
    const prev = new Int32Array(S * S * 4).fill(-1);
    const heap = [];
    const push = (c, s) => {
      heap.push([c, s]);
      for (let i = heap.length - 1; i > 0;) {
        const p = (i - 1) >> 1;
        if (heap[p][0] <= heap[i][0]) break;
        [heap[p], heap[i]] = [heap[i], heap[p]]; i = p;
      }
    };
    const pop = () => {
      const t = heap[0], last = heap.pop();
      if (heap.length) {
        heap[0] = last;
        for (let i = 0; ;) {
          let c = 2 * i + 1;
          if (c >= heap.length) break;
          if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++;
          if (heap[i][0] <= heap[c][0]) break;
          [heap[i], heap[c]] = [heap[c], heap[i]]; i = c;
        }
      }
      return t;
    };
    for (let d = 0; d < 4; d++) { best[id(sx, sy) * 4 + d] = 0; push(0, id(sx, sy) * 4 + d); }
    while (heap.length) {
      const [c, s] = pop();
      if (c > best[s]) continue;
      const k = s >> 2, dir = s & 3, x = k % S, y = (k / S) | 0;
      if (roomOf[k] === b) {
        const path = [];
        for (let t = s; t >= 0; t = prev[t]) path.push(t >> 2);
        return path.reverse();
      }
      for (let d = 0; d < 4; d++) {
        if (d === ((dir + 2) & 3) && prev[s] >= 0) continue;
        const nx = x + D4[d][0], ny = y + D4[d][1];
        if (!allowed(nx, ny, z, a, b, locked)) continue;
        const q = id(nx, ny);
        let step = (floor[q] && roomOf[q] < 0 ? 0.6 : 1) + noise[q];
        if (d !== dir && prev[s] >= 0) step += T.turn;
        const t = q * 4 + d;
        if (c + step < best[t]) { best[t] = c + step; prev[t] = s; push(c + step, t); }
      }
    }
    return null;
  };

  const carve = (k, z) => { if (!floor[k]) { floor[k] = 1; zoneAt[k] = z; } };
  const dist = (a, b) => Math.hypot(rooms[a].cx - rooms[b].cx, rooms[a].cy - rooms[b].cy);

  // ---- the two locked connections first, while the rock is still empty ----
  const locks = [];
  for (const z of [0, 1]) {
    const pairs = [];
    rooms.forEach((r, i) => rooms.forEach((s, j) => { if (r.zone === z && s.zone === z + 1) pairs.push([i, j, dist(i, j) + rng() * 6]); }));
    pairs.sort((p, q) => p[2] - q[2]);
    let done = false;
    for (const [a, b] of pairs.slice(0, 10)) {
      const path = route(a, b, true);
      if (!path) continue;
      const free = [];
      for (let i = 1; i < path.length - 1; i++) {
        const k = path[i];
        const straight = path[i] - path[i - 1] === path[i + 1] - path[i];
        if (straight && roomOf[k] < 0 && !nearRoom[k]) free.push(i);
      }
      if (!free.length) continue;
      const at = free[free.length >> 1];
      path.forEach((k, i) => carve(k, i < at ? z : z + 1));
      locks.push(path[at]);
      rooms[a].links.add(b); rooms[b].links.add(a);
      done = true;
      break;
    }
    if (!done) return null;
  }

  // ---- connect each zone: spanning tree, then loops ----
  const connect = (a, b, wide) => {
    const path = route(a, b, false);
    if (!path) return false;
    const z = rooms[a].zone;
    path.forEach((k) => carve(k, z));
    if (wide) {
      for (let i = 1; i < path.length; i++) {
        const horiz = Math.abs(path[i] - path[i - 1]) === 1;
        const k = path[i] + (horiz ? S : 1);
        const x = k % S, y = (k / S) | 0;
        if (!floor[k] && !nearRoom[k] && allowed(x, y, z, a, b, false) && !locks.some((l) => Math.abs(l % S - x) + Math.abs(((l / S) | 0) - y) < 4)) carve(k, z);
      }
    }
    rooms[a].links.add(b); rooms[b].links.add(a);
    return true;
  };
  for (const z of [0, 1, 2]) {
    const ids = rooms.map((_, i) => i).filter((i) => rooms[i].zone === z);
    if (!ids.length) return null;
    const tree = new Set([ids[0]]);
    while (tree.size < ids.length) {
      const cand = [];
      for (const a of tree) for (const b of ids) if (!tree.has(b)) cand.push([a, b, dist(a, b)]);
      cand.sort((p, q) => p[2] - q[2]);
      const hit = cand.slice(0, 12).find(([a, b]) => connect(a, b, rng.chance(T.wide)));
      if (!hit) return null;
      tree.add(hit[1]);
    }
    const extra = [];
    for (const a of ids) for (const b of ids) if (a < b && !rooms[a].links.has(b) && dist(a, b) < S * 0.55) extra.push([a, b, dist(a, b) + rng() * 20]);
    extra.sort((p, q) => p[2] - q[2]);
    let need = Math.max(ids.length >= 3 ? 1 : 0, Math.round(ids.length * T.loops));
    for (const [a, b] of extra) { if (!need) break; if (connect(a, b, rng.chance(T.wide / 2))) need--; }
  }

  const lockSet0 = new Set(locks);

  // ---- side passages ending in small hidden closets ----
  let stubs = 0;
  for (let tries = 0; tries < 1500 && stubs < T.stubs; tries++) {
    const x = rng.int(2, S - 3), y = rng.int(2, S - 3);
    if (!floor[id(x, y)] || locks.some((l) => Math.abs(l % S - x) + Math.abs(((l / S) | 0) - y) < 4)) continue;
    const z = zoneAt[id(x, y)];
    const [dx, dy] = rng.pick(D4);
    const len = rng.int(2, 5), size = rng.pick([0, 1, 1]);
    const cells = [];
    for (let i = 1; i <= len; i++) cells.push([x + dx * i, y + dy * i]);
    const ex = x + dx * (len + size), ey = y + dy * (len + size);
    const end = [];
    for (let a = -size; a <= size; a++) for (let b = -size; b <= size; b++) end.push([ex + a, ey + b]);
    const all = new Set([...cells, ...end].map(([a, b]) => `${a},${b}`));
    // Everything new must be rock surrounded by rock (apart from the mouth).
    const clean = [...all].every((s) => {
      const [a, b] = s.split(',').map(Number);
      if (!inside(a, b) || floor[id(a, b)]) return false;
      for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) {
        const u = a + p, v = b + q;
        if (floor[id(u, v)] && !all.has(`${u},${v}`) && Math.abs(u - x) + Math.abs(v - y) > 1) return false;
      }
      return true;
    });
    if (!clean) continue;
    for (const s of all) { const [a, b] = s.split(',').map(Number); carve(id(a, b), z); }
    stubs++;
  }

  // ---- paired wall niches along straight passages in the built themes ----
  if (themeName === 'crypt' || themeName === 'temple' || themeName === 'fortress') {
    const spacing = rng.int(3, 5);
    for (let y = 3; y < S - 3; y++) for (let x = 3; x < S - 3; x++) {
      for (const [u, v] of [[1, S], [S, 1]]) {
        const k = id(x, y), along = u === 1 ? x : y;
        if (along % spacing || roomOf[k] >= 0 || lockSet0.has(k)) continue;
        if (![-u, 0, u].every((o) => floor[k + o] && !floor[k + o - v] && !floor[k + o + v])) continue;
        const clear = [-v, v].every((side) => [-u, 0, u].every((o) => !floor[k + side + o] && !floor[k + side + side + o]));
        if (clear) { carve(k - v, zoneAt[k]); carve(k + v, zoneAt[k]); }
      }
    }
  }

  // ---- start, keys, goal ----
  const lockSet = new Set(locks);
  const bfs = (from, open) => {
    const d = new Int32Array(S * S).fill(-1);
    d[from] = 0;
    const q = [from];
    for (let h = 0; h < q.length; h++) {
      const k = q[h];
      for (const s of [1, -1, S, -S]) {
        const m = k + s;
        if (!floor[m] || d[m] >= 0 || (lockSet.has(m) && !open.has(m))) continue;
        d[m] = d[k] + 1; q.push(m);
      }
    }
    return d;
  };
  const at = ([x, y]) => id(x, y);
  const goal = at(goalHall.anchor);
  const zoneRooms = (z) => rooms.map((r, i) => i).filter((i) => rooms[i].zone === z);
  // Start: a room of zone 0 far from the first door, preferably small.
  const fromDoor1 = bfs(locks[0], new Set([locks[0]]));
  const startRanked = zoneRooms(0).sort((a, b) => fromDoor1[at(rooms[b].anchor)] - fromDoor1[at(rooms[a].anchor)]);
  const startRoom = rng.pick(startRanked.slice(0, 2));
  const start = at(rooms[startRoom].anchor);
  // Key: far from both the entry of the zone and its locked exit (a real detour), dead ends favoured.
  const placeKey = (z, entry, exit) => {
    const open = new Set([locks[0], locks[1]]);
    const dIn = bfs(entry, open), dOut = bfs(exit, open);
    const ranked = zoneRooms(z).filter((i) => i !== startRoom || zoneRooms(z).length === 1)
      .map((i) => {
        const a = at(rooms[i].anchor);
        return [i, Math.min(dIn[a], dOut[a]) + 0.35 * dIn[a] + (rooms[i].links.size === 1 ? 14 : 0) + rng() * 8];
      })
      .sort((a, b) => b[1] - a[1]);
    const r = rooms[ranked[0][0]];
    // In the room, the cell deepest from the zone entry.
    const cells = r.cells.map(at).filter((k) => dIn[k] >= 0 && k !== start);
    cells.sort((a, b) => dIn[b] - dIn[a]);
    return cells[rng.int(0, Math.min(3, cells.length - 1))];
  };
  const keys = [placeKey(0, start, locks[0]), placeKey(1, locks[0], locks[1])];

  // ---- verify the progression exactly ----
  const d0 = bfs(start, new Set());
  if (d0[keys[0]] < 0 || d0[keys[1]] >= 0 || d0[goal] >= 0) return null;
  const nextTo = (d, k) => [1, -1, S, -S].some((s) => d[k + s] >= 0);
  if (!nextTo(d0, locks[0]) || nextTo(d0, locks[1])) return null;
  const d1 = bfs(start, new Set([locks[0]]));
  if (d1[keys[1]] < 0 || d1[goal] >= 0 || !nextTo(d1, locks[1])) return null;
  const d2 = bfs(start, new Set(locks));
  if (d2[goal] < 0 || floor.some((f, k) => f && d2[k] < 0)) return null;

  // ---- doorways where a one-wide passage meets a room ----
  const door = new Set();
  for (let k = S; k < S * S - S; k++) {
    if (!floor[k] || roomOf[k] >= 0 || lockSet.has(k) || !rng.chance(T.doors)) continue;
    const h = floor[k - 1] && floor[k + 1] && !floor[k - S] && !floor[k + S];
    const v = floor[k - S] && floor[k + S] && !floor[k - 1] && !floor[k + 1];
    if (!h && !v) continue;
    const s = h ? 1 : S;
    if (roomOf[k - s] < 0 && roomOf[k + s] < 0) continue;
    if ([k - 1, k + 1, k - S, k + S].some((m) => door.has(m) || lockSet.has(m))) continue;
    door.add(k);
  }

  // ---- crop to content, one cell of rock around ----
  let x0 = S, y0 = S, x1 = 0, y1 = 0;
  for (let k = 0; k < S * S; k++) if (floor[k]) {
    const x = k % S, y = (k / S) | 0;
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  x0--; y0--; x1++; y1++;
  const rows = [];
  for (let y = y0; y <= y1; y++) {
    let line = '';
    for (let x = x0; x <= x1; x++) {
      const k = id(x, y);
      line += !floor[k] ? '#' : lockSet.has(k) ? 'L' : door.has(k) ? '+' : '.';
    }
    rows.push(line);
  }
  const xy = (k) => [(k % S) - x0, ((k / S) | 0) - y0];
  return { w: x1 - x0 + 1, h: rows.length, rows, start: xy(start), goal: xy(goal), keys: keys.map(xy) };
}

const arg = process.argv[2] ?? '';
if (!/^\d+$/.test(arg) || /^0+$/.test(arg)) {
  console.error('usage: node gen.mjs SEED   (positive integer)');
  process.exit(2);
}
const seed = arg.replace(/^0+/, '');
let level = null;
for (let n = 0; n < 400 && !level; n++) level = attempt(seed, n);
if (!level) {
  console.error('could not build a level for this seed');
  process.exit(1);
}
process.stdout.write(JSON.stringify(level) + '\n');
