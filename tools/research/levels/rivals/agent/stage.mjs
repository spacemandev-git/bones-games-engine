// stage.mjs: one platform stage seen from the side.   node stage.mjs SEED
// The stage is written as a row of beats (tests and rests) along a wave of difficulty. Then a small
// simulated hero with the given speed and jump plays it; what it cannot win unhurt is thrown away.
const W = 190, H = 26;
const RUN = 7.3, LEAP = 5.5, PEAK = 3.35;           // cells/s, length and height of a full level jump
const AIR = LEAP / RUN, GRAV = 8 * PEAK / (AIR * AIR);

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
  return {
    f: next, int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)), chance: p => next() < p,
    pick: l => l[Math.floor(next() * l.length)],
  };
}
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
// widest gap that is still comfortable when the far side is `up` cells higher
const reach = up => 5 - Math.max(0, up);

// ---------- building ----------
function build(R) {
  const G = Array.from({ length: H }, () => Array(W).fill('.'));
  const things = [], groups = [], flats = [], log = [];
  let x = 0, g = R.int(16, 19);                     // g = row of the topmost solid cell of the ground
  const TOP = 9, LOW = 20;
  // the land rises and falls on a long slow curve; every change of height leans towards it
  const swell = R.f() * 6.3, turns = 1.2 + R.f() * 1.3, aim = () => clamp(g - Math.round(14.5 + 5.5 * Math.sin(swell + turns * 6.28 * x / W)), -6, 6);
  const put = (cx, cy, c) => { if (cx >= 0 && cx < W && cy >= 0 && cy < H) G[cy][cx] = c; };
  const col = (cx, top) => { for (let y = top; y < H; y++) put(cx, y, '#'); };
  const ground = n => { for (let i = 0; i < n; i++) col(x++, g); };
  const plank = (px, py, n) => { for (let i = 0; i < n; i++) put(px + i, py, '='); };
  const coins = (list, worth = 1) => groups.push({ worth, list });
  // coins on the curve of a leap from (x0, stand row y0) to (x1, y1)
  const arc = (x0, y0, x1, y1, n) => {
    const l = [];
    for (let i = 1; i <= n; i++) { const t = i / (n + 1); l.push([Math.round(x0 + (x1 - x0) * t), Math.round(y0 + (y1 - y0) * t - 4 * 2.6 * t * (1 - t))]); }
    coins(l, 3);
  };
  const shift = (want, up = 3, down = 3) => { // change of height, + is up, kept inside the band
    let k = clamp(want, -down, up);
    if (g - k < TOP) k = g - TOP; if (g - k > LOW) k = g - LOW;
    return k;
  };
  const drift = () => { const a = aim(); return a > 1 ? R.pick([0, 1, 2, 2]) : a < -1 ? R.pick([0, -1, -2, -3]) : R.pick([-1, 0, 0, 1]); };
  // a pit from x, n wide, between ground at g and ground at g2; thorns or no bottom at all
  const pit = (n, g2, thorny) => {
    if (!thorny) return;
    const low = Math.max(g, g2);
    for (let i = 0; i < n; i++) { col(x + i, low + 3); put(x + i, low + 2, '^'); }
  };

  const beats = {
    gap(i) {
      let k = shift(drift(), i > 0.6 ? 2 : 1), w = clamp(Math.round(1.8 + 3.8 * i + R.f() * 0.8), 2, 5);
      w = Math.min(w, reach(k));
      pit(w, g - k, R.chance(0.5));
      arc(x - 1, g - 1, x + w, g - k - 1, w >= 4 ? 4 : 3);
      x += w; g -= k; ground(R.int(4, 5));
    },
    twin(i) { // two leaps with a small island between them
      const w1 = clamp(Math.round(2 + 2.6 * i), 2, 5), k1 = shift(R.pick([0, 1, -1])), isl = i > 0.7 ? 2 : 3, thorny = R.chance(0.6);
      const a = Math.min(w1, reach(k1)), g1 = g - k1;
      const g0 = g; pit(a, g1, thorny); arc(x - 1, g - 1, x + a, g1 - 1, 3); x += a; g = g1; ground(isl);
      const k2 = shift(R.pick([0, 1, -1, -2])), b = Math.min(clamp(w1 + R.int(-1, 1), 2, 5), reach(k2));
      pit(b, g - k2, thorny); arc(x - 1, g - 1, x + b, g - k2 - 1, 3); x += b; g -= k2; ground(5);
    },
    stairs(i) {
      const a = aim(), up = a > 0 || (a === 0 && g > 14), n = Math.abs(a) > 3 ? 3 : 2;
      for (let s = 0; s < n; s++) {
        const k = shift(up ? R.int(1, i > 0.4 ? 3 : 2) : -R.int(1, 3)); if (!k) break;
        g -= k; ground(R.int(3, 4));
        if (R.chance(0.45)) coins([[x - 2, g - 2]], 1);
      }
      ground(2);
    },
    hill() {
      const n = Math.min(Math.max(R.int(2, 4), aim()), g - TOP); if (n < 2) return beats.stairs(0.3);
      const back = aim() > 3 ? 1 : R.int(1, n);
      for (let s = 0; s < n; s++) { g--; ground(R.int(1, 3)); }
      const x0 = x; ground(R.int(3, 5)); coins([[x0, g - 2], [x0 + 2, g - 2]], 1);
      for (let s = 0; s < back; s++) { g = Math.min(LOW, g + 1); ground(R.int(1, 2)); }
      ground(2);
    },
    thorns(i) {
      const n = i > 0.65 ? 2 : 1;
      ground(2);
      for (let s = 0; s < n; s++) {
        const w = clamp(Math.round(1 + 2.6 * i + R.f() * 0.6), 1, 4);
        for (let k = 0; k < w; k++) put(x + k, g - 1, '^');
        arc(x - 1, g - 1, x + w, g - 1, w > 2 ? 3 : 2);
        ground(w); ground(4);
      }
    },
    block() { // solid blocks to hop over or onto
      ground(3); const n = R.int(1, 2);
      for (let s = 0; s < n; s++) {
        const h = R.int(2, 3), w = R.int(2, 3), g0 = g; g -= h; ground(w); g = g0;
        coins([[x - Math.ceil(w / 2), g - h - 2]], 1); ground(4);
      }
    },
    bridge(i) { // planks over a wide pit
      const n = i > 0.6 ? 3 : 2, thorny = R.chance(0.6), x0 = x, g0 = g;
      let px = x, py = g; const marks = [];
      for (let s = 0; s < n; s++) {
        const up = clamp(R.int(-2, 2), py - g0 >= 1 ? 0 : -2, g0 - py >= 3 || py < TOP ? 0 : 2);
        const w = Math.min(clamp(Math.round(2 + 2 * i), 2, 4), reach(up)), len = i > 0.7 ? 3 : 4;
        marks.push([px - 1, py - 1, px + w, py - up - 1]);
        px += w; py -= up; plank(px, py, len); px += len;
      }
      const low = Math.max(g0, py), g2 = clamp(low + R.int(-2, 0), Math.max(TOP, py - 1), LOW);
      const w = Math.min(3, reach(py - g2)); marks.push([px - 1, py - 1, px + w, g2 - 1]); px += w;
      pit(px - x0, g2, thorny);
      marks.forEach((m, k) => { if (k % 2 === 0 || R.chance(0.4)) arc(...m, 3); });
      x = px; g = g2; ground(5);
    },
    posts(i) { // stone posts to hop along
      const n = i > 0.55 ? 3 : 2, x0 = x, g0 = g, posts = [], marks = []; let px = x, py = g;
      for (let s = 0; s < n; s++) {
        let k = R.pick([-1, 0, 1, 2]); if (g0 - (py - k) > 4 || py - k < TOP) k = 0; if (py - k > g0 + 1) k = 0;
        const w = Math.min(clamp(Math.round(2 + 1.8 * i), 2, 4), reach(k));
        marks.push([px - 1, py - 1, px + w, py - k - 1]); px += w; py -= k; posts.push([px, py]); px += 2;
      }
      const g2 = clamp(g0 + R.int(-1, 1), Math.max(TOP, py - 1), LOW), w = Math.min(3, reach(py - g2));
      marks.push([px - 1, py - 1, px + w, g2 - 1]); px += w;
      // one can climb out of the thorns only between low posts; tall ones stand in the abyss
      pit(px - x0, g2, posts.every(q => q[1] >= Math.max(g0, g2)));
      for (const [a, b] of posts) { col(a, b); col(a + 1, b); }
      arc(...marks[0], 3); if (n > 2) arc(...marks[2], 3);
      x = px; g = g2; ground(5);
    },
    shelf() { // planks one above the other over safe ground: an easy upper way
      const n = R.int(10, 13), x0 = x; ground(n);
      flats.push([x0 + 1, x - 2, g]);
      plank(x0 + 2, g - 3, 4); plank(x0 + 6, g - 6, n - 8); coins([[x0 + 3, g - 5]], 1);
      coins(Array.from({ length: Math.min(3, n - 8) }, (_, k) => [x0 + 6 + k, g - 8]), 2);
    },
    foes() { const x0 = x; ground(R.int(8, 10)); flats.push([x0 + 2, x - 2, g, 1]); },
    cellar() { // secret: the pit has a floor, and a passage runs from it under the ground
      const deep = R.int(7, 10), left = 2;
      for (let k = 0; k < 4 + deep; k++) {
        const c = x + k;
        if (k < left) col(c, g + 3); else if (k < 4) col(c, g + 5);
        else { put(c, g, '#'); put(c, g + 1, '#'); for (let y = g + 5; y < H; y++) put(c, y, '#'); }
      }
      if (deep > 8) put(x + 3 + deep, g + 2, '#');
      arc(x - 1, g - 1, x + 4, g - 1, 3);
      things.push(['loot', x + 2 + deep, g + 4]);
      flats.push([x + 6, x + 3 + deep, g]);
      x += 4 + deep; ground(4);
    },
    loft() { // secret: from the second plank one must turn back to find the ledge above
      const x0 = x; ground(14); flats.push([x0 + 2, x - 3, g]);
      plank(x0 + 9, g - 3, 3); plank(x0 + 5, g - 6, 3); coins([[x0 + 6, g - 8]], 3);
      for (let k = 0; k < 4; k++) { put(x0 + k, g - 9, '#'); if (k < 3) put(x0 + k, g - 8, '#'); }
      put(x0, g - 10, '#');
      things.push(['loot', x0 + 1, g - 10]);
    },
  };

  // the beginning: a wall at the back and quiet ground
  for (let i = 0; i < 2; i++) col(x++, g - R.int(5, 7) + i);
  const start = [4, g - 1]; ground(R.int(9, 11)); coins([[8, g - 2], [10, g - 2]], 1);

  const waves = R.int(3, 4), phase = R.f() * 0.15, secrets = R.int(1, 2), places = secrets === 1 ? [0.3 + R.f() * 0.4] : [0.2 + R.f() * 0.15, 0.58 + R.f() * 0.15];
  let kinds = R.chance(0.5) ? ['cellar', 'loft'] : ['loft', 'cellar'], done = 0, last = [], count = {};
  const END = W - 14; let sinceRest = 0, foeBeats = 0;
  while (x < END) {
    const p = x / W, wave = 0.5 - 0.5 * Math.cos(2 * Math.PI * ((p + phase) * waves % 1));
    const i = clamp(0.12 + 0.5 * p + 0.5 * wave * (0.45 + 0.55 * p) - (p > 0.88 ? 0.3 : 0), 0, 1);
    let name, need;
    if (done < secrets && p > places[done] && sinceRest >= 1) { // never two quiet beats in a row
      name = kinds[done % 2];
      if (name === 'loft' && g < 14) name = 'cellar';
      if (name === 'cellar' && g > 19) name = 'loft';
      done++;
    } else if (Math.abs(aim()) >= 4 && !last.includes('stairs') && !last.includes('hill')) name = aim() > 0 && R.chance(0.5) ? 'hill' : 'stairs';
    else if (sinceRest >= 3 || (wave < 0.15 && sinceRest >= 1)) name = R.pick(foeBeats < 2 ? ['foes', 'foes', 'shelf'] : ['shelf', 'hill', 'foes']);
    else {
      const pool = i < 0.35 ? ['gap', 'gap', 'hill', 'stairs', 'thorns', 'block'] : i < 0.6 ? ['gap', 'twin', 'thorns', 'bridge', 'posts', 'stairs', 'block', 'hill'] : ['twin', 'twin', 'posts', 'bridge', 'thorns', 'gap'];
      const fresh = pool.filter(n => !last.includes(n)), rare = Math.min(...fresh.map(n => count[n] || 0));
      name = R.pick(fresh.filter(n => (count[n] || 0) <= rare + 1));
    }
    if ((name === 'shelf') && g < 11) name = 'foes';
    need = { gap: 10, twin: 21, stairs: 14, hill: 26, thorns: 18, block: 17, bridge: 30, posts: 24, shelf: 13, foes: 11, cellar: 18, loft: 14 }[name];
    if (x + need > W - 9) { if (x + 10 > W - 9) break; name = 'gap'; }
    const x0 = x; beats[name](count[name] ? i : Math.min(i, 0.45)); // the first of a kind is a gentle one
    count[name] = (count[name] || 0) + 1; last = [name, last[0]];
    if (['foes', 'shelf', 'cellar', 'loft'].includes(name)) { sinceRest = 0; ground(R.int(1, 2)); } else sinceRest++;
    if (name === 'foes') foeBeats++;
    log.push([name, x0, +i.toFixed(2)]);
  }
  // the end: a few steps up if there is room, then the goal
  while (W - 2 - x > 14) { // fill what is left with small steps instead of one long flat
    const n = Math.min(5, W - 2 - x - 12), k = g > 14 ? 1 : -1; g -= k; ground(n);
  }
  if (W - 2 - x >= 10 && g - 2 >= TOP) { ground(2); g -= R.int(1, 2); }
  ground(W - 2 - x);
  const goal = [W - 6, g - 1];
  for (let i = 0; i < 2; i++) col(x++, g - R.int(5, 7));
  if (done < 1) return null;

  // a roof over one or two stretches, high enough never to be in the way
  const high = Array.from({ length: W }, (_, c) => { for (let y = 0; y < H; y++) if (G[y][c] !== '.') return y; return H; });
  const roofs = R.int(1, 2);
  for (let r = 0; r < roofs; r++) {
    const a = R.int(20, W - 60), n = R.int(24, 42), f1 = R.f() * 9, f2 = R.f() * 9;
    for (let k = 0; k < n; k++) {
      let lim = H; for (let j = -5; j < 6; j++) lim = Math.min(lim, high[clamp(a + k + j, 0, W - 1)]);
      const t = Math.min(k, n - 1 - k) + 1, d = Math.round(Math.min(t, 4.2 + 1.6 * Math.sin(k * 0.45 + f1) + 1.1 * Math.sin(k * 0.9 + f2)));
      for (let y = 0; y < Math.min(d, lim - 7); y++) put(a + k, y, '#');
    }
  }

  // foes: spread out, on flat ground, none near the start
  // besides the flats made for them, any plain run of seven cells or more will do
  for (let c = 28, from = 28; c < W - 16; c++) {
    const same = high[c] === high[c - 1] && G[high[c]]?.[c] === '#' && high[c] > 7;
    if (!same) from = c; else if (c - from === 7) { flats.push([from + 1, c - 1, high[c]]); from = c; }
  }
  const spots = flats.filter(f => f[0] > 28 && f[1] - f[0] >= 4).sort((p, q) => (q[3] || 0) - (p[3] || 0) || p[0] - q[0]);
  const wantFoes = R.int(4, 6), foes = [];
  for (const [a, b, gy] of spots) {
    if (foes.length >= wantFoes) break;
    const fx = Math.round((a + b) / 2);
    if (foes.every(f => Math.abs(f[1] - fx) > 9)) foes.push(['foe', fx, gy - 1]);
  }
  if (foes.length < 3) return null;
  things.push(...foes.sort((p, q) => p[1] - q[1]));

  // coins: arcs first, then the small ones, between 20 and 35
  const target = R.int(26, 34), seen = new Set(things.map(t => t[1] + ',' + t[2])), chosen = [];
  const order = groups.map(o => ({ ...o, k: o.worth + R.f() * 1.2 })).sort((p, q) => q.k - p.k);
  for (const o of order) {
    const l = o.list.filter(([cx, cy], n) => o.list.findIndex(q => q[0] === cx && q[1] === cy) === n && cy > 0 && G[cy]?.[cx] === '.' && !seen.has(cx + ',' + cy));
    if (chosen.length + l.length > target) continue;
    for (const c of l) { seen.add(c + ''); chosen.push(c); }
  }
  if (chosen.length < 20) return null;
  chosen.sort((p, q) => p[0] - q[0]).forEach(c => things.push(['coin', ...c]));
  return { rows: G.map(r => r.join('')), start, goal, things, log };
}

// ---------- the hero that tries it ----------
// Body 0.7 wide and 1.7 tall. It may leave a cell at its middle or near its edge, with a full or a
// low jump, at three speeds, or simply walk off. Returns which cells it can stand on and touch.
const SOLID = 1, PLANK = 2, HURT = 3;
function explore(L, brave) { // brave: may touch thorns
  const M = L.rows.map(r => [...r].map(c => (c === '#' ? SOLID : c === '=' ? PLANK : c === '^' ? HURT : 0)));
  const cell = (x, y) => (x < 0 || x >= W ? SOLID : y < 0 ? 0 : y >= H ? 0 : M[y][x]);
  const HW = 0.35, TALL = 1.7;
  const hits = (px, py, what) => { // body with feet at py
    for (let y = Math.floor(py - TALL); y <= Math.floor(py - 0.001); y++) for (let x = Math.floor(px - HW); x <= Math.floor(px + HW); x++) if (cell(x, y) === what) return true;
    return false;
  };
  const stands = (x, y) => { const u = cell(x, y + 1); return (u === SOLID || u === PLANK) && cell(x, y) !== SOLID; };
  const touched = new Set(), next = new Map(), DT = 1 / 90;
  const fly = (px, py, vx, vy) => {
    const path = [];
    for (let t = 0; t < 4; t += DT) {
      const nx = px + vx * DT; if (!hits(nx, py, SOLID)) px = nx;
      const vy2 = vy + GRAV * DT; let ny = py + (vy + vy2) / 2 * DT; vy = Math.min(vy2, 22);
      if (vy > 0 && Math.floor(ny) > Math.floor(py - 1e-6)) { // crossing the top edge of a row: something to land on?
        const row = Math.floor(ny);
        for (let x = Math.floor(px - HW); x <= Math.floor(px + HW); x++) {
          const u = cell(x, row);
          if ((u === SOLID || u === PLANK) && row < H) { const cx = u && stands(Math.floor(px), row - 1) ? Math.floor(px) : x; return { land: [cx, row - 1], path }; }
        }
      }
      if (vy < 0 && hits(px, ny, SOLID)) { vy = 0; ny = py; }
      py = ny;
      if (py > H + 2) return null;
      if (!brave && hits(px, py, HURT)) return null;
      for (let y = Math.floor(py - TALL); y <= Math.floor(py - 0.01); y++) path.push(Math.floor(px) + ',' + y);
    }
    return null;
  };
  const queue = [L.start], known = new Set([L.start + '']);
  while (queue.length) {
    const [x, y] = queue.pop(), here = x + ',' + y, out = new Set(); next.set(here, out);
    touched.add(here); touched.add(x + ',' + (y - 1));
    const go = r => { if (!r) return; for (const c of r.path) touched.add(c); const k = r.land + ''; out.add(k); if (!known.has(k)) { known.add(k); queue.push(r.land); } };
    for (const d of [-1, 1]) {
      if (stands(x + d, y) && cell(x + d, y - 1) !== SOLID && (brave || cell(x + d, y) !== HURT)) go({ land: [x + d, y], path: [] });
      else if (cell(x + d, y) !== SOLID && cell(x + d, y - 1) !== SOLID) for (const v of [0.4, 1]) go(fly(x + 0.5 + d * 0.86, y + 1, d * RUN * v, 0));
      for (const off of [0, 0.35]) for (const v of [0.35, 0.7, 1]) for (const p of [1, 0.6]) go(fly(x + 0.5 + d * off, y + 1, d * RUN * v, -Math.sqrt(2 * GRAV * PEAK * p)));
    }
    go(fly(x + 0.5, y + 1, 0, -Math.sqrt(2 * GRAV * PEAK)));
  }
  return { known, touched, next };
}
function comesHome(E, goal) { // from which cells can the goal still be reached?
  const back = new Map(); for (const [a, l] of E.next) for (const b of l) { if (!back.has(b)) back.set(b, []); back.get(b).push(a); }
  const ok = new Set([goal + '']), q = [goal + ''];
  while (q.length) for (const a of back.get(q.pop()) || []) if (!ok.has(a)) { ok.add(a); q.push(a); }
  return ok;
}
export function proveStage(L) { // null when all is well, else the reason
  const clean = explore(L, false);
  if (!clean.known.has(L.goal + '')) return 'goal out of reach unhurt';
  for (const t of L.things) if (!clean.touched.has(t[1] + ',' + t[2])) return t[0] + ' out of reach at ' + t[1] + ',' + t[2];
  const home = comesHome(clean, L.goal);
  for (const k of clean.known) if (!home.has(k)) return 'trap at ' + k;
  const hurt = explore(L, true), home2 = comesHome(hurt, L.goal);
  for (const k of hurt.known) if (!home2.has(k)) return 'trap after a hurt at ' + k;
  return null;
}
export function makeStage(seed, stats) {
  const R = makeRng('stage:' + BigInt(seed).toString());
  for (let t = 0; t < 400; t++) {
    const L = build(R);
    if (!L) { if (stats) stats['too few things'] = (stats['too few things'] || 0) + 1; continue; }
    const why = proveStage(L);
    if (why) { if (stats) { const k = why.replace(/\d+,\d+/, ''); stats[k] = (stats[k] || 0) + 1; stats.last = [L, why]; } continue; }
    if (stats) stats.log = L.log;
    return { view: 'side', w: W, h: H, rows: L.rows, start: L.start, goal: L.goal, things: L.things };
  }
  throw new Error('no stage found for seed ' + seed);
}
if (process.argv[1] && import.meta.url.endsWith('/' + process.argv[1].split('/').pop())) {
  if (!/^\d{1,20}$/.test(process.argv[2] ?? '')) { console.error('usage: node stage.mjs SEED   (a decimal number of up to 20 digits)'); process.exit(2); }
  console.log(JSON.stringify(makeStage(process.argv[2])));
}
