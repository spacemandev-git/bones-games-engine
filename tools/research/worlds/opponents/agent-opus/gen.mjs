// Dungeon floor generator: node gen.mjs SEED  -> one JSON object on stdout.
// Pick a plan (what the floor is "about"), build many drafts of it, measure how each walks, keep the best.
const seed = String(process.argv[2] ?? '1');
let s0 = 2166136261;
for (const c of seed) s0 = Math.imul(s0 ^ c.charCodeAt(0), 16777619);
const rnd = () => { s0 = (s0 + 0x6D2B79F5) | 0; let t = Math.imul(s0 ^ s0 >>> 15, 1 | s0);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
for (let i = 0; i < 5; i++) rnd();
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1)), pick = a => a[ri(0, a.length - 1)], chance = p => rnd() < p;
const D4 = [[1, 0], [0, 1], [-1, 0], [0, -1]];

// ---- room shapes: a,b are cell offsets from the centre, w,h the size
const shapes = {
  plain: () => true,
  octagon: (x, y, w, h) => { const c = Math.floor(Math.min(w, h) / 3.2); return Math.min(x, w - 1 - x) + Math.min(y, h - 1 - y) >= c; },
  round: (x, y, w, h) => ((x + .5 - w / 2) / (w / 2)) ** 2 + ((y + .5 - h / 2) / (h / 2)) ** 2 <= 1.02,
  cross: (x, y, w, h) => { const a = Math.min(x, w - 1 - x), b = Math.min(y, h - 1 - y); return a >= Math.floor(w * .3) || b >= Math.floor(h * .3); },
  pillars: (x, y, w, h) => { const a = Math.min(x, w - 1 - x), b = Math.min(y, h - 1 - y); return !(a >= 2 && b >= 2 && a % 3 === 2 && b % 3 === 2 && (a < w / 2 - 1 && b < h / 2 - 1)); },
  cloister: (x, y, w, h) => { const a = Math.min(x, w - 1 - x), b = Math.min(y, h - 1 - y); return a < 3 || b < 3; },
  chapels: (x, y, w, h) => { const long = w >= h, a = long ? x : y, b = long ? Math.min(y, h - 1 - y) : Math.min(x, w - 1 - x); return b >= 2 || a % 4 !== 3; },
  ell: (x, y, w, h) => !(x >= w * .5 && y >= h * .5),
  sanctum: (x, y, w, h) => { const dx = x + .5 - w / 2, dy = y + .5 - h / 2; const r = Math.hypot(dx / (w / 2), dy / (h / 2));
    if (r > 1.04) return false; const a = Math.abs(dx), b = Math.abs(dy), p = Math.min(w, h) * .26; return !(Math.abs(a - p) < .75 && Math.abs(b - p) < .75); },
};
function mask(kind, w, h) {
  if (kind === 'cave') {
    let g = Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) =>
      ((x + .5 - w / 2) / (w / 2)) ** 2 + ((y + .5 - h / 2) / (h / 2)) ** 2 < .4 + rnd() * .75));
    for (let k = 0; k < 2; k++) g = g.map((r, y) => r.map((_, x) => { let n = 0;
      for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) n += g[y + j]?.[x + i] ? 1 : 0; return n >= 5; }));
    return g;
  }
  const fx = chance(.5), fy = chance(.5), f = shapes[kind];
  return Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => f(fx ? w - 1 - x : x, fy ? h - 1 - y : y, w, h)));
}

const plan = pick(['nave', 'cloister', 'citadel', 'rift', 'cavern']);
const W = ri(60, 80), H = ri(54, 74);

function draft() {
  const rooms = [], want = ri(12, 16), at = (x, y) => y * W + x;
  const fits = (r, g = 4) => r.x >= 2 && r.y >= 2 && r.x + r.w <= W - 2 && r.y + r.h <= H - 2 &&
    rooms.every(o => r.x + r.w + g <= o.x || o.x + o.w + g <= r.x || r.y + r.h + g <= o.y || o.y + o.h + g <= r.y);
  const add = r => { r.cx = r.x + r.w / 2; r.cy = r.y + r.h / 2; r.i = rooms.length; rooms.push(r); return r; };
  // the landmark first: the place the player will steer by
  const off = f => ri(-f, f); let lw, lh, lk;
  const flip = chance(.5);
  if (plan === 'nave') { lw = ri(28, 38); lh = ri(9, 12); lk = pick(['pillars', 'chapels']); if (flip) [lw, lh] = [lh, lw]; }
  if (plan === 'cloister') { lw = ri(17, 22); lh = ri(16, 20); lk = 'cloister'; }
  if (plan === 'citadel') { lw = lh = ri(15, 18); lk = 'sanctum'; }
  if (plan === 'cavern') { lw = ri(26, 34); lh = ri(15, 20); lk = 'cave'; if (flip) [lw, lh] = [lh, lw]; }
  if (plan === 'rift') { lw = lh = ri(14, 17); lk = 'octagon'; }
  const o = plan === 'citadel' ? 3 : 9;
  const ox = plan === 'rift' ? pick([-1, 1]) * ri(12, 16) : off(o);
  const land = add({ x: Math.round((W - lw) / 2 + ox), y: Math.round((H - lh) / 2 + off(Math.min(o, (H - lh) / 2 - 3 | 0))), w: lw, h: lh, kind: lk, land: true });
  if (land.x < 2 || land.y < 2 || land.x + lw > W - 2 || land.y + lh > H - 2) return null;
  for (let t = 0; rooms.length < want && t < 900; t++) {
    const big = rooms.length < 4 && t < 150;
    let w = big ? ri(11, 15) : ri(5, 11), h = big ? ri(11, 14) : ri(5, 10);
    if (!big && chance(.2)) { w = ri(12, 17); h = ri(5, 6); if (chance(.5)) [w, h] = [h, w]; }
    const r = { x: ri(2, W - w - 2), y: ri(2, H - h - 2), w, h };
    if (fits(r)) add(r);
  }
  if (rooms.length < 12) return null;
  const n = rooms.length, dist = (a, b) => Math.hypot(a.cx - b.cx, a.cy - b.cy);
  const gap = (a, b) => Math.max(0, a.x - b.x - b.w, b.x - a.x - a.w) + Math.max(0, a.y - b.y - b.h, b.y - a.y - a.h);
  const clear = (a, b) => rooms.every(c => { if (c === a || c === b) return true;
    for (let t = 0; t <= 1; t += .04) { const x = a.cx + (b.cx - a.cx) * t, y = a.cy + (b.cy - a.cy) * t;
      if (x > c.x - 1 && x < c.x + c.w + 1 && y > c.y - 1 && y < c.y + c.h + 1) return false; } return true; });
  // ---- which rooms know each other
  const ang = rnd() * 6.283, side = r => plan === 'rift' ? r.cx > W / 2 : false; // rift: two halves, few crossings
  const cand = [];
  for (const a of rooms) for (const b of rooms) if (a.i < b.i && clear(a, b))
    cand.push({ a: a.i, b: b.i, l: gap(a, b) + dist(a, b) * .3, x: side(a) !== side(b) });
  const adj = rooms.map(() => new Map()), edges = [];
  const join = e => { edges.push(e); adj[e.a].set(e.b, e.l); adj[e.b].set(e.a, e.l); };
  const walk = from => { const d = Array(n).fill(1e9), q = new Set(rooms.keys()); d[from] = 0;
    while (q.size) { let u = -1; for (const i of q) if (u < 0 || d[i] < d[u]) u = i; q.delete(u);
      for (const [v, l] of adj[u]) d[v] = Math.min(d[v], d[u] + l + 6); } return d; };
  const comp = [...rooms.keys()], root = i => comp[i] === i ? i : (comp[i] = root(comp[i]));
  const citadel = plan === 'citadel';
  const pool = cand.filter(e => !citadel || e.a !== 0).map(e => ({ e, k: e.l * (.7 + rnd() * .6) + (e.x ? 500 : 0) })).sort((p, q) => p.k - q.k);
  for (const { e } of pool) if (root(e.a) !== root(e.b)) { comp[root(e.a)] = root(e.b); join(e); }
  const loops = ri(3, 5); let cross = 1;
  for (let k = 0; k < loops; k++) { // a loop where it saves the longest walk back
    let best = null, bs = 1.8; const ds = rooms.map((_, i) => walk(i));
    for (const { e } of pool) if (!adj[e.a].has(e.b) && e.l < 26 && adj[e.a].size < 5 && adj[e.b].size < 5 && !(e.x && cross >= 2)) {
      const v = Math.min(9, ds[e.a][e.b] / (e.l + 6)) * (.8 + rnd() * .4) * (e.a === 0 ? 1.3 : 1); if (v > bs) { bs = v; best = e; } }
    if (!best) break; if (best.x) cross++; join(best);
  }
  // ---- start at the rim, goal far away and roomy
  const rim = r => Math.min(r.x, r.y, W - r.x - r.w, H - r.y - r.h);
  let start, goal;
  if (citadel) {
    goal = land;
    const near = cand.filter(e => e.a === 0).map(e => e.b); if (near.length < 3) return null;
    start = rooms.filter(r => r !== land && rim(r) < 8 && r.w * r.h < 130).sort((a, b) => dist(b, land) - dist(a, land))[ri(0, 2)]; if (!start) return null;
    const d = walk(start.i); near.sort((a, b) => d[b] - d[a]);
    join({ a: 0, b: near[0], l: 9 });
    const two = near.slice(1).filter(i => i !== start.i && d[i] > d[near[0]] * .5).sort((a, b) => dist(rooms[b], rooms[near[0]]) - dist(rooms[a], rooms[near[0]]))[0];
    if (two !== undefined) join({ a: 0, b: two, l: 9 });
  } else {
    let bs = -1;
    for (const a of rooms) if (a !== land && rim(a) < 8 && a.w * a.h < 130) { const d = walk(a.i);
      for (const b of rooms) if (b !== land && b !== a && Math.min(b.w, b.h) >= 9 && !(plan === 'rift' && side(a) === side(b))) {
        const v = d[b.i] * (.85 + rnd() * .3); if (v > bs) { bs = v; start = a; goal = b; } } }
    if (!goal) return null;
  }
  // ---- shapes: a built part and a broken part of the floor
  const wild = plan === 'cavern' ? 14 : chance(.6) ? ri(-6, 4) : -99;
  const isWild = (x, y) => (x - W / 2) * Math.cos(ang) + (y - H / 2) * Math.sin(ang) < wild - 8;
  let prev = '';
  for (const r of rooms) {
    if (!r.kind) { const m = Math.min(r.w, r.h);
      const opts = m < 7 ? (Math.max(r.w, r.h) > 11 ? ['chapels', 'plain'] : ['plain', 'octagon', 'round']) : m < 9 ? ['octagon', 'round', 'cross', 'plain', 'ell'] : ['pillars', 'octagon', 'cross', 'round', 'ell', 'cloister', 'chapels'];
      r.kind = r === goal ? 'sanctum' : r === start ? 'octagon' : isWild(r.cx, r.cy) && m >= 7 ? 'cave' : pick(opts.filter(k => k !== prev)); prev = r.kind; }
    r.m = mask(r.kind, r.w, r.h);
  }
  // ---- grid
  const g = new Uint8Array(W * H), own = new Int16Array(W * H).fill(-1), rim1 = new Int16Array(W * H).fill(-1);
  for (const r of rooms) for (let y = -2; y < r.h + 2; y++) for (let x = -2; x < r.w + 2; x++) {
    const X = r.x + x, Y = r.y + y; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const c = at(X, Y);
    rim1[c] = r.i; if (x >= 0 && y >= 0 && x < r.w && y < r.h) { own[c] = r.i; if (r.m[y][x]) g[c] = 1; } }
  const wide = (x, y) => g[at(x, y)] && g[at(x + 1, y)] && g[at(x, y + 1)] && g[at(x + 1, y + 1)];
  const spot = r => { let b = null, bd = 1e9; for (let y = r.y; y < r.y + r.h - 1; y++) for (let x = r.x; x < r.x + r.w - 1; x++) if (wide(x, y)) {
    const d = Math.hypot(x + 1 - r.cx, y + 1 - r.cy); if (d < bd) { bd = d; b = [x, y]; } } return b; };
  for (const r of rooms) if (!(r.s = spot(r))) return null;
  // ---- corridors: a 2x2 brush looks for its way, dislikes turns, keeps off other rooms
  const hall = new Uint8Array(W * H);
  function dig(a, b, broad) {
    const N = W * H * 4, d = new Float64Array(N).fill(1e9), from = new Int32Array(N).fill(-1), bk = [];
    const push = (s, v) => (bk[v | 0] ??= []).push(s);
    for (let k = 0; k < 4; k++) { const s = at(...a.s) * 4 + k; d[s] = 0; push(s, 0); }
    const cost = (x, y) => { let c = 0; for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const p = at(x + i, y + j), q = rim1[p];
      if (q >= 0 && q !== a.i && q !== b.i) return -1;
      c += g[p] ? (hall[p] ? .8 : 1) : own[p] >= 0 ? 4 : q >= 0 ? 1.8 : 1.2; } return c; };
    const T = at(...b.s); let end = -1;
    for (let v = 0; v < bk.length && end < 0; v++) for (let q = bk[v], i = 0; q && i < q.length; i++) {
      const s = q[i], c = s >> 2, k = s & 3; if ((d[s] | 0) !== v) continue; if (c === T) { end = s; break; }
      const x = c % W, y = c / W | 0;
      for (let m = 0; m < 4; m++) { if (m === (k + 2) % 4) continue; const X = x + D4[m][0], Y = y + D4[m][1];
        if (X < 2 || Y < 2 || X > W - 4 || Y > H - 4) continue; const w = cost(X, Y); if (w < 0) continue;
        const nd = d[s] + w + (m !== k ? 7 : 0), t = at(X, Y) * 4 + m; if (nd < d[t]) { d[t] = nd; from[t] = s; push(t, nd); } } }
    if (end < 0) return false;
    for (let s = end; s >= 0; s = from[s]) { const c = s >> 2, z = broad ? 3 : 2;
      for (let j = 0; j < z; j++) for (let i = 0; i < z; i++) { const p = c + i + j * W;
        if ((i > 1 || j > 1) && rim1[p] >= 0) continue; if (!g[p]) { g[p] = 1; if (own[p] < 0) hall[p] = 1; } } }
    return true;
  }
  edges.sort((p, q) => p.l - q.l);
  for (const e of edges) if (!dig(rooms[e.a], rooms[e.b], e.a === 0 && !citadel)) return null;
  // broken part: gnawed corridor walls. built part: now and then a niche to look into
  const gnaw = [];
  for (let y = 3; y < H - 3; y++) for (let x = 3; x < W - 3; x++) { const p = at(x, y); if (g[p] || rim1[p] >= 0) continue;
    const nb = D4.filter(([i, j]) => hall[at(x + i, y + j)]); if (nb.length !== 1) continue;
    if (isWild(x, y)) { if (chance(.45)) gnaw.push(p); }
    else if (chance(.03)) { const [i, j] = nb[0], q = [p, at(x - i, y - j), at(x + j, y + i), at(x + j - i, y + i - j)]; if (q.every(c => !g[c] && rim1[c] < 0)) gnaw.push(...q); } }
  for (const p of gnaw) g[p] = 1;
  // ---- checks on the real floor
  const flood = (src, ok) => { const d = new Int32Array(W * H).fill(-1), q = [src]; d[src] = 0;
    for (let i = 0; i < q.length; i++) for (const [x, y] of D4) { const p = q[i] + x + y * W; if (d[p] < 0 && ok(p)) { d[p] = d[q[i]] + 1; q.push(p); } } return d; };
  const S = at(...start.s), G = at(...goal.s), reach = flood(S, p => g[p]);
  for (let p = 0; p < W * H; p++) if (g[p] && reach[p] < 0) g[p] = 0;        // no sealed pockets
  const broadWay = p => p % W < W - 1 && p < W * (H - 1) && g[p] && g[p + 1] && g[p + W] && g[p + W + 1];
  const bd = flood(S, broadWay);                                             // a 2 m wide body gets everywhere
  if (rooms.some(r => bd[at(...r.s)] < 0)) return null;
  // rooms the player cannot go round, and side rooms with a single way in
  const without = i => flood(S, p => g[p] && own[p] !== i);
  let must = 0; const leaf = [];
  for (const r of rooms) if (r !== start && r !== goal && without(r.i)[G] < 0) must++;
  for (const r of rooms) if (adj[r.i].size === 1 && r !== start && r !== goal) leaf.push(r.i);
  // ---- keys: far off the straight way, far from each other, best in side rooms
  const gd = flood(G, p => g[p]), len = bd[G], keyRooms = [], fields = [];
  for (let k = 0; k < 3; k++) { let b = null, bs = -1;
    for (const r of rooms) { if (r === start || r === goal || keyRooms.includes(r)) continue; const p = at(...r.s);
      const v = Math.min(40, bd[p] + gd[p] - len) + Math.min(35, bd[p], ...fields.map(f => f[p])) * 1.2 + (leaf.includes(r.i) ? 15 : 0) - (r === land ? 25 : 0); if (v > bs) { bs = v; b = r; } }
    keyRooms.push(b); fields.push(flood(at(...b.s), p => g[p])); }
  const detour = keyRooms.reduce((t, r) => t + Math.min(40, bd[at(...r.s)] + gd[at(...r.s)] - len), 0);
  const kinds = new Set(rooms.map(r => r.kind)).size;
  const score = Math.min(len, 110) * .6 - must * 14 - Math.abs(leaf.length - 3) * 7 + detour * .25 + kinds * 4 + rooms.length * 2
    - (adj[start.i].size < 2 ? 8 : 0) - (len < 50 ? 60 : 0);
  return { score, info: { plan, rooms: n, len, must, leaves: leaf.length, detour, loops: edges.length - n + 1 }, start, goal, keyRooms,
    out: { w: W, h: H, rows: Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) => g[at(x, y)] ? '.' : '#').join('')),
      start: start.s, goal: goal.s, keys: keyRooms.map(r => r.s) } };
}
let best = null, good = 0;
for (let t = 0; t < 3000 && good < 40; t++) { const d = draft(); if (!d) continue; good++; if (!best || d.score > best.score) best = d; }
if (!best) { console.error('no level for this seed'); process.exit(1); }
if (process.env.INFO) console.error(JSON.stringify({ ...best.info, good }));
console.log(JSON.stringify(best.out));
