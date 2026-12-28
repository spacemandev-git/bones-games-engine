#!/usr/bin/env node
// floor.mjs SEED -> one crypt floor (64 x 40, seen from above) as JSON.
// Rooms sit in a 6 x 4 grid of slots; corridors run only inside the two slots
// they join and on the line between them, so the graph of rooms is exactly the
// graph that was planned: main way, a loop round part of it, treasure branches.
const W = 64, H = 40;

function makeRng(seedArg) {
  let s;
  try { s = BigInt(String(seedArg ?? '0').trim() || '0').toString(); } catch { s = String(seedArg); }
  let h1 = 0x811c9dc5, h2 = 0x9e3779b9;
  for (const ch of s) {
    const c = ch.charCodeAt(0);
    h1 = Math.imul(h1 ^ c, 0x01000193);
    h2 = Math.imul(h2 ^ c, 0x85ebca6b); h2 ^= h2 >>> 13;
  }
  let a = h1 >>> 0, b = h2 >>> 0, c = (h1 ^ h2 ^ 0xdeadbeef) >>> 0, d = 1;
  const next = () => {
    a |= 0; b |= 0; c |= 0; d |= 0;
    const t = (a + b | 0) + d | 0; d = d + 1 | 0;
    a = b ^ b >>> 9; b = c + (c << 3) | 0; c = c << 21 | c >>> 11; c = c + t | 0;
    return (t >>> 0) / 4294967296;
  };
  for (let i = 0; i < 20; i++) next();
  return next;
}

function gen(rnd) {
  const int = n => Math.floor(rnd() * n);
  const pick = a => a[int(a.length)];
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = int(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const GX = 6, GY = 4, PX = 10, PY = 9, OX = 1, OY = 2;
  const rawN = k => { const cx = k % GX, cy = (k - cx) / GX, o = []; if (cx > 0) o.push(k - 1); if (cx < GX - 1) o.push(k + 1); if (cy > 0) o.push(k - GX); if (cy < GY - 1) o.push(k + GX); return o; };
  const adj = (a, b) => rawN(a).includes(b);

  // ---- plan the graph of rooms on the slot grid
  const L = 5 + int(3), K = 3 + int(3), NB = 2 + int(2);
  const used = new Set();
  function walk(from, len, endOk) {
    const path = [];
    const rec = cur => {
      if (path.length === len) return endOk ? endOk(cur) : true;
      for (const n of shuffle(rawN(cur))) {
        if (used.has(n) || path.includes(n)) continue;
        path.push(n); if (rec(n)) return true; path.pop();
      }
      return false;
    };
    return rec(from) ? path : null;
  }
  const s0 = int(GX * GY); used.add(s0);
  const mp = walk(s0, L - 1); if (!mp) return null;
  const main = [s0, ...mp]; mp.forEach(k => used.add(k));
  const pairs = [];
  for (let a = 0; a <= L - 4; a++) for (let b = a + 2; b <= L - 2; b++) pairs.push([a, b]);
  shuffle(pairs);
  let loop = null, la, lb;
  for (const [a, b] of pairs) {
    const p = walk(main[a], K, cur => adj(cur, main[b]));
    if (p) { loop = p; la = a; lb = b; break; }
  }
  if (!loop) return null;
  loop.forEach(k => used.add(k));
  const rooms = [], bySlot = new Map(), edges = [];
  const addRoom = (slot, kind) => { const r = { slot, kind, id: rooms.length, doors: [] }; rooms.push(r); bySlot.set(slot, r); return r; };
  main.forEach((k, i) => addRoom(k, i === 0 ? 'start' : i === L - 1 ? 'goal' : 'main'));
  loop.forEach(k => addRoom(k, 'loop'));
  for (let i = 0; i + 1 < L; i++) edges.push([main[i], main[i + 1]]);
  edges.push([main[la], loop[0]]);
  for (let i = 0; i + 1 < K; i++) edges.push([loop[i], loop[i + 1]]);
  edges.push([loop[K - 1], main[lb]]);
  const anchors = shuffle([...main.slice(0, L - 1), ...loop]);
  let nb = 0;
  for (const an of anchors) {
    if (nb >= NB) break;
    const want = rnd() < 0.4 ? 2 : 1;
    const p = walk(an, want) || (want === 2 ? walk(an, 1) : null);
    if (!p) continue;
    p.forEach(k => used.add(k));
    let prev = an;
    p.forEach((k, i) => { addRoom(k, i === p.length - 1 ? 'treasure' : 'hall'); edges.push([prev, k]); prev = k; });
    nb++;
  }
  if (nb < NB) return null;

  // ---- rooms
  const g = Array.from({ length: H }, () => Array(W).fill('#'));
  for (const r of rooms) {
    const cx = r.slot % GX, cy = (r.slot - cx) / GX;
    r.ox = OX + PX * cx; r.oy = OY + PY * cy;
    let w = 4 + int(4), h = 3 + int(4);
    if (r.kind === 'treasure') { w = 4 + int(2); h = 3 + int(2); }
    if (r.kind === 'goal') { w = 5 + int(3); h = 4 + int(3); }
    r.x0 = r.ox + 1 + int(7 - w + 1); r.x1 = r.x0 + w - 1;
    r.y0 = r.oy + 1 + int(6 - h + 1); r.y1 = r.y0 + h - 1;
    for (let y = r.y0; y <= r.y1; y++) for (let x = r.x0; x <= r.x1; x++) g[y][x] = '.';
  }
  // ---- corridors
  const ri = (lo, hi) => lo + int(hi - lo + 1);
  let gate = null;
  for (const [ka, kb] of edges) {
    let A = bySlot.get(ka), B = bySlot.get(kb);
    const doors = [];
    if (Math.abs(ka - kb) === 1) {
      if (A.slot > B.slot) [A, B] = [B, A];
      const bx = A.ox + PX - 1;
      const lo = Math.max(A.y0, B.y0), hi = Math.min(A.y1, B.y1);
      let y1, y2;
      if (lo <= hi && rnd() < 0.7) y1 = y2 = ri(lo, hi); else { y1 = ri(A.y0, A.y1); y2 = ri(B.y0, B.y1); }
      for (let x = A.x1 + 1; x <= bx; x++) g[y1][x] = '.';
      for (let y = Math.min(y1, y2); y <= Math.max(y1, y2); y++) g[y][bx] = '.';
      for (let x = bx; x <= B.x0 - 1; x++) g[y2][x] = '.';
      doors.push([A, A.x1 + 1, y1], [B, B.x0 - 1, y2]);
    } else {
      if (A.slot > B.slot) [A, B] = [B, A];
      const by = A.oy + PY - 1;
      const lo = Math.max(A.x0, B.x0), hi = Math.min(A.x1, B.x1);
      let x1, x2;
      if (lo <= hi && rnd() < 0.7) x1 = x2 = ri(lo, hi); else { x1 = ri(A.x0, A.x1); x2 = ri(B.x0, B.x1); }
      for (let y = A.y1 + 1; y <= by; y++) g[y][x1] = '.';
      for (let x = Math.min(x1, x2); x <= Math.max(x1, x2); x++) g[by][x] = '.';
      for (let y = by; y <= B.y0 - 1; y++) g[y][x2] = '.';
      doors.push([A, x1, A.y1 + 1], [B, x2, B.y0 - 1]);
    }
    for (const [r, x, y] of doors) {
      r.doors.push([x, y]);
      if (r.kind === 'goal') { g[y][x] = '+'; gate = [x, y]; }
      else if (r.kind === 'treasure' || rnd() < 0.45) g[y][x] = '+';
    }
  }
  if (!gate) return null;

  // ---- pillars in large rooms
  for (const r of rooms) {
    if (r.x1 - r.x0 >= 5 && r.y1 - r.y0 >= 4 && r.kind !== 'treasure' && rnd() < 0.55) {
      for (const [x, y] of [[r.x0 + 1, r.y0 + 1], [r.x1 - 1, r.y0 + 1], [r.x0 + 1, r.y1 - 1], [r.x1 - 1, r.y1 - 1]]) g[y][x] = '#';
    }
  }

  // ---- things
  const taken = new Set(), things = [];
  const ck = (x, y) => y * W + x;
  const cells = r => {
    const o = [];
    for (let y = r.y0; y <= r.y1; y++) for (let x = r.x0; x <= r.x1; x++) {
      if (g[y][x] !== '.' || taken.has(ck(x, y))) continue;
      if (r.doors.some(([dx, dy]) => Math.abs(dx - x) + Math.abs(dy - y) <= 1)) continue;
      o.push([x, y]);
    }
    return o;
  };
  const put = (r, name, chooser) => {
    const c = cells(r); if (!c.length) return null;
    const p = chooser ? chooser(c) : pick(c);
    taken.add(ck(p[0], p[1])); if (name) things.push([name, p[0], p[1]]);
    return p;
  };
  const far = (c, from) => c.reduce((b, p) => (Math.abs(p[0] - from[0]) + Math.abs(p[1] - from[1]) > Math.abs(b[0] - from[0]) + Math.abs(b[1] - from[1]) ? p : b));
  const startRoom = rooms[0], goalRoom = rooms[L - 1];
  const start = put(startRoom, null); if (!start) return null;
  const goal = put(goalRoom, null, c => far(c, gate)); if (!goal) return null;
  things.push(['gate', gate[0], gate[1]]);
  // the guard stands between gate and stairs
  if (!put(goalRoom, 'guard', c => { const m = [(gate[0] + goal[0]) / 2, (gate[1] + goal[1]) / 2]; return c.reduce((b, p) => (Math.hypot(p[0] - m[0], p[1] - m[1]) < Math.hypot(b[0] - m[0], b[1] - m[1]) ? p : b)); })) return null;
  const treasures = rooms.filter(r => r.kind === 'treasure');
  const keyRoom = pick(treasures);
  const keyAt = put(keyRoom, 'key'); if (!keyAt) return null;
  let chests = 0;
  for (const t of treasures) if (chests < 3 && put(t, 'loot')) chests++;
  const loopRooms = rooms.filter(r => r.kind === 'loop');
  if (chests < 3 && put(loopRooms[K >> 1], 'loot')) chests++;
  if (chests < 3) return null;

  // distances from the start (gate counted as open)
  const walk4 = (blockGate) => {
    const dist = new Int32Array(W * H).fill(-1), q = [ck(start[0], start[1])];
    dist[q[0]] = 0;
    for (let i = 0; i < q.length; i++) {
      const c = q[i], x = c % W, y = (c - x) / W;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H || g[ny][nx] === '#') continue;
        if (blockGate && nx === gate[0] && ny === gate[1]) continue;
        const n = ck(nx, ny); if (dist[n] >= 0) continue;
        dist[n] = dist[c] + 1; q.push(n);
      }
    }
    return dist;
  };
  const dist = walk4(false);

  // rats: in rooms on the ways, none close to the start
  const ratRooms = shuffle(rooms.filter(r => r.kind === 'main' || r.kind === 'loop' || r.kind === 'hall'));
  const wantRats = 4 + int(5); let rats = 0;
  for (let round = 0; round < 3 && rats < wantRats; round++) {
    for (const r of ratRooms) {
      if (rats >= wantRats) break;
      const c = cells(r).filter(p => dist[ck(p[0], p[1])] >= 16 && Math.hypot(p[0] - start[0], p[1] - start[1]) >= 9);
      if (!c.length) continue;
      const p = pick(c); taken.add(ck(p[0], p[1])); things.push(['foe', p[0], p[1]]); rats++;
    }
  }
  if (rats < 4) return null;

  // torches on room walls
  const cand = [];
  for (const r of rooms) {
    const c = [];
    for (let x = r.x0; x <= r.x1; x++) c.push([x, r.y0 - 1], [x, r.y1 + 1]);
    for (let y = r.y0; y <= r.y1; y++) c.push([r.x0 - 1, y], [r.x1 + 1, y]);
    cand.push(shuffle(c.filter(([x, y]) => g[y][x] === '#' && !r.doors.some(([dx, dy]) => Math.abs(dx - x) + Math.abs(dy - y) <= 1))));
  }
  const wantT = 8 + int(7), lights = [];
  const order = shuffle(cand.map((_, i) => i));
  for (let round = 0; round < 4 && lights.length < wantT; round++) {
    for (const i of order) {
      if (lights.length >= wantT) break;
      const p = cand[i].find(([x, y]) => !lights.some(([lx, ly]) => Math.max(Math.abs(lx - x), Math.abs(ly - y)) <= 3));
      if (p) lights.push(p);
    }
  }
  if (lights.length < 8) return null;
  for (const [x, y] of lights) things.push(['light', x, y]);

  // ---- flood and rubble, sometimes
  taken.add(ck(start[0], start[1])); taken.add(ck(goal[0], goal[1]));
  const blob = (cx, cy, R, ch, p) => {
    for (let y = Math.floor(cy - R); y <= cy + R; y++) for (let x = Math.floor(cx - R * 1.4); x <= cx + R * 1.4; x++) {
      if (x < 0 || y < 0 || x >= W || y >= H || g[y][x] !== '.' || taken.has(ck(x, y))) continue;
      const d = Math.hypot((x - cx) / 1.4, y - cy);
      if (d <= R * (0.65 + 0.5 * rnd()) && rnd() < p) g[y][x] = ch;
    }
  };
  const mood = rnd();
  const others = rooms.filter(r => r.kind !== 'start');
  if (mood >= 0.3 && (mood < 0.6 || mood >= 0.85)) {
    for (let i = 1 + int(2); i > 0; i--) { const r = pick(others); blob(ri(r.x0, r.x1), ri(r.y0, r.y1), 3 + rnd() * 3.5, '~', 1); }
  }
  if (mood >= 0.6) {
    for (let i = 2 + int(3); i > 0; i--) { const r = pick(others); blob(ri(r.x0, r.x1), ri(r.y0, r.y1), 1.5 + rnd() * 2, ',', 0.6); }
  }

  // ---- proof: everything but the goal room without the key, everything with it
  const pre = walk4(true), all = walk4(false);
  const inGoal = (x, y) => x >= goalRoom.x0 && x <= goalRoom.x1 && y >= goalRoom.y0 && y <= goalRoom.y1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (g[y][x] === '#') continue;
    if (all[ck(x, y)] < 0) return null;
    const isGate = x === gate[0] && y === gate[1];
    if (!inGoal(x, y) && !isGate && pre[ck(x, y)] < 0) return null;
    if (inGoal(x, y) && pre[ck(x, y)] >= 0) return null;
  }
  if (pre[ck(keyAt[0], keyAt[1])] < 0) return null;

  return { view: 'top', w: W, h: H, rows: g.map(r => r.join('')), start, goal, things };
}

const rnd = makeRng(process.argv[2]);
let out = null;
for (let i = 0; i < 500 && !out; i++) out = gen(rnd);
if (!out) { console.error('floor.mjs: no level found'); process.exit(1); }
console.log(JSON.stringify(out));
