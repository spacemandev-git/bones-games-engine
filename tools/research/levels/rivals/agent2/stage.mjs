#!/usr/bin/env node
// stage.mjs SEED -> one platform stage (190 x 26, seen from the side) as JSON.
// The ground is laid from left to right as a row of tests (gaps, thorns, steps,
// hills, plank bridges, foes on flats) with landings between them; how hard a
// test is follows a wave that rises and falls several times and grows to the
// right. Every stage is then walked by a cautious model of the hero before it
// is printed; a stage that fails is thrown away and made anew.
const W = 190, H = 26;

function makeRng(seedArg) {
  let s;
  try { s = BigInt(String(seedArg ?? '0').trim() || '0').toString(); } catch { s = String(seedArg); }
  let h1 = 0x811c9dc5, h2 = 0x9e3779b9;
  for (const ch of s) {
    const c = ch.charCodeAt(0);
    h1 = Math.imul(h1 ^ c, 0x01000193);
    h2 = Math.imul(h2 ^ c, 0x85ebca6b); h2 ^= h2 >>> 13;
  }
  let a = h1 >>> 0, b = h2 >>> 0, c = (h1 ^ h2 ^ 0x51a9e5ed) >>> 0, d = 1;
  const next = () => {
    a |= 0; b |= 0; c |= 0; d |= 0;
    const t = (a + b | 0) + d | 0; d = d + 1 | 0;
    a = b ^ b >>> 9; b = c + (c << 3) | 0; c = c << 21 | c >>> 11; c = c + t | 0;
    return (t >>> 0) / 4294967296;
  };
  for (let i = 0; i < 20; i++) next();
  return next;
}

// ---- the hero, modelled on the careful side.
// Stands in an open cell with ground or plank below. Walks, drops off edges,
// gets up steps of 1..3, jumps a gap of g cells if g <= 5 on the level or
// downwards and g <= 5 - rise upwards, never through solid, never onto thorns,
// and over thorns on the ground only if they are at most 4 wide.
function reach(g, from) {
  const open = (x, y) => x >= 0 && y >= 0 && x < W && y < H && g[y][x] === '.';
  const stand = (x, y) => open(x, y) && y + 1 < H && (g[y + 1][x] === '#' || g[y + 1][x] === '=');
  const seen = new Uint8Array(W * H), q = [];
  const add = (x, y) => { const k = y * W + x; if (!seen[k]) { seen[k] = 1; q.push(k); } };
  if (!stand(from[0], from[1])) return seen;
  add(from[0], from[1]);
  for (let i = 0; i < q.length; i++) {
    const x = q[i] % W, y = (q[i] - x) / W;
    // straight up through a plank
    for (let k = 1; k <= 3; k++) {
      const c = y - k < 0 ? '#' : g[y - k][x];
      if (c === '#' || c === '^') break;
      if (stand(x, y - k)) add(x, y - k);
    }
    for (const dir of [1, -1]) {
      const nx = x + dir;
      if (nx < 0 || nx >= W) continue;
      if (open(nx, y)) {
        if (stand(nx, y)) add(nx, y);
        else { // drop
          let yy = y;
          while (yy + 1 < H && g[yy + 1][nx] === '.') yy++;
          if (yy + 1 < H && g[yy + 1][nx] !== '^') add(nx, yy);
        }
      }
      for (let k = 1; k <= 3; k++) { // step up
        const c = y - k < 0 ? '#' : g[y - k][x];
        if (c === '#' || c === '^') break;
        if (stand(nx, y - k)) add(nx, y - k);
      }
      for (let dx = 2; dx <= 6; dx++) { // jump
        const tx = x + dir * dx, gap = dx - 1;
        if (tx < 0 || tx >= W) break;
        for (let ty = y - 3; ty <= y + 6; ty++) {
          if (!stand(tx, ty)) continue;
          const rise = y - ty;
          if (rise > 0 && gap > 5 - rise) continue;
          let ok = true, thorn = false;
          const top = Math.min(y, ty) - 1, bot = Math.max(y, ty);
          if (top < 0) continue;
          for (let cx = Math.min(x, tx); cx <= Math.max(x, tx) && ok; cx++) for (let cy = top; cy <= bot; cy++) {
            if ((cx === x && cy === y) || (cx === tx && cy >= ty)) continue;
            if (cx === x && cy > y) continue;
            const c = g[cy][cx];
            if (c === '#' || c === '=') { ok = false; break; }
            if (c === '^') thorn = true;
          }
          if (ok && !(thorn && gap > 4)) add(tx, ty);
        }
      }
    }
  }
  return seen;
}

function gen(rnd) {
  const int = n => Math.floor(rnd() * n);
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = int(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const g = Array.from({ length: H }, () => Array(W).fill('.'));
  const SMIN = 11, SMAX = 21;
  const things = [], arcs = [], lines = [], gems = [];
  let x = 0, s = 14 + int(5), foes = 0, lastFoeX = 0;
  const wantFoes = 3 + int(4);
  const col = (xx, ss) => { for (let y = ss; y < H; y++) g[y][xx] = '#'; };
  const flat = n => { for (let i = 0; i < n; i++) col(x++, s); };
  const nw = 4 + int(2), lam = 172 / nw;
  const diff = xx => Math.max(0, (0.45 + 0.55 * xx / W) * (0.5 - 0.5 * Math.cos(2 * Math.PI * (xx - 8) / lam)));

  const seg = {
    gap(d) {
      let w = Math.min(5, 2 + Math.floor(d * 3 + rnd()));
      if (w === 5 && d < 0.8) w = 4;
      let rise = 0; const r = rnd();
      if (w < 5) { if (r < 0.25) rise = 1; else if (r < 0.5) rise = -1; else if (r < 0.6) rise = -2; }
      if (s - rise < SMIN || s - rise > SMAX) rise = 0;
      if (rise === 1 && w === 4 && d < 0.7) w = 3;
      const s2 = s - rise, top = Math.min(s, s2) - 1, grp = [];
      if (rnd() >= 0.3) { const fl = Math.max(s, s2) + 3; for (let i = 0; i < w; i++) { col(x + i, fl); g[fl - 1][x + i] = '^'; } }
      for (let i = 0; i < w; i++) grp.push([x + i, top - (w <= 2 || i === 0 || i === w - 1 ? 1 : 2)]);
      arcs.push(grp); x += w; s = s2;
    },
    thorns(d) {
      const w = Math.min(3, 1 + Math.floor(d * 2.2 + rnd() * 0.8)), grp = [];
      for (let i = 0; i < w; i++) { col(x, s); g[s - 1][x] = '^'; grp.push([x, s - 3]); x++; }
      arcs.push(grp);
    },
    step(d) {
      const n = d > 0.5 && rnd() < 0.5 ? 2 : 1;
      let up = rnd() < 0.55;
      for (let i = 0; i < n; i++) {
        const k = Math.min(3, 1 + int(1 + Math.floor(d * 2.5)));
        if (up && s - k < SMIN) up = false; else if (!up && s + k > SMAX) up = true;
        s += up ? -k : k; flat(2);
      }
    },
    hill() {
      const n = 2 + int(3);
      const up = s - n >= SMIN && (rnd() < 0.6 || s + n > SMAX);
      for (let i = 0; i < n; i++) { s += up ? -1 : 1; flat(1 + int(2)); }
      flat(1 + int(3));
      for (let i = 0; i < n; i++) { s += up ? 1 : -1; flat(1 + int(2)); }
    },
    bridge(d) {
      const np = 2 + int(2), bottomless = rnd() < 0.4, x0 = x, grp = [];
      let p = s;
      for (let i = 0; i < np; i++) {
        let gp = Math.min(4, 2 + Math.floor(d * 2 + rnd() * 0.9));
        let r = [-1, 0, 0, 1][int(4)];
        if (p - r < SMIN || p - r > SMAX - 1) r = 0;
        if (r === 1 && gp > 3) gp = 3;
        grp.push([x + (gp >> 1), Math.min(p, p - r) - 3]);
        x += gp; p -= r;
        const len = d > 0.7 ? 2 : 2 + int(2);
        for (let j = 0; j < len; j++) g[p][x++] = '=';
      }
      const gp = 2 + int(2), drop = int(3) === 0 ? 1 : 0;
      grp.push([x + (gp >> 1), p - 3]);
      x += gp; s = p + drop;
      if (!bottomless) for (let xx = x0; xx < x; xx++) { col(xx, 24); g[23][xx] = '^'; }
      arcs.push(grp);
    },
    rest() {
      const n = 6 + int(4), xs = x; flat(n);
      if (rnd() < 0.45) { for (let i = 2; i <= 4; i++) g[s - 3][xs + i] = '='; lines.push([[xs + 2, s - 4], [xs + 3, s - 4], [xs + 4, s - 4]]); }
    },
    patrol() {
      const n = 8 + int(3), xs = x; flat(n);
      things.push(['foe', xs + (n >> 1) + 1, s - 1]); foes++; lastFoeX = x;
    },
    sky() { // a ledge high above the way, up two planks
      const xs = x; flat(11);
      for (let i = 1; i <= 3; i++) g[s - 3][xs + i] = '=';
      for (let i = 2; i <= 4; i++) g[s - 6][xs + i] = '=';
      for (let i = 6; i <= 9; i++) g[s - 8][xs + i] = '#';
      gems.push([xs + 8, s - 9]);
    },
    cave() { // a pit without thorns; a low tunnel leads back under the way
      const xs = x; flat(7);
      for (let i = 2; i <= 6; i++) { g[s + 1][xs + i] = '.'; g[s + 2][xs + i] = '.'; }
      for (let i = 0; i < 3; i++) col(x++, s + 3);
      gems.push([xs + 2, s + 2]);
    },
  };
  const maxw = { gap: 5, thorns: 3, step: 4, hill: 19, bridge: 24, rest: 9, patrol: 12, sky: 11, cave: 10 };

  flat(8);
  const start = [2, s - 1];
  const nsec = 1 + int(2);
  const secAt = nsec === 2 ? [35 + int(30), 105 + int(40)] : [50 + int(80)];
  const secKind = shuffle(['sky', 'cave']);
  let last = '';
  for (;;) {
    const rem = 178 - x; if (rem < 7) break;
    const d = diff(x);
    let kind = null;
    const wasFlat = last === 'rest' || last === 'patrol' || last === 'sky' || last === 'cave'; // no two level stretches in a row
    if (!wasFlat && secAt.length && x >= secAt[0] && rem >= 16) { kind = secKind.shift(); secAt.shift(); }
    else if (!wasFlat && foes < wantFoes && x > 32 + foes * (138 / wantFoes) && x - lastFoeX > 12 && rem >= 16) kind = 'patrol';
    else if (!wasFlat && d < 0.16) kind = 'rest';
    else {
      const bag = [['gap', 4], ['step', 2]];
      if (!wasFlat) bag.push(['thorns', 2]);
      if (d < 0.5) bag.push(['hill', 1.5]);
      if (d > 0.4) bag.push(['bridge', 1.5]);
      for (let tries = 0; tries < 8 && !kind; tries++) {
        let t = rnd() * bag.reduce((a, b) => a + b[1], 0);
        for (const [k, wt] of bag) { t -= wt; if (t < 0) { if (maxw[k] + 4 <= rem) kind = k; break; } }
      }
      if (!kind) break;
    }
    seg[kind](d); last = kind;
    flat(2 + int(1 + Math.floor((1 - Math.min(1, d)) * 2.99)));
  }
  if (secAt.length || foes < 3 || x > W - 6) return null;
  flat(W - x);
  const goal = [W - 4, s - 1];

  // coins: mostly along the arcs of jumps, a few in rows over planks
  const want = 22 + int(11), coins = [];
  shuffle(lines); shuffle(arcs);
  for (const grp of lines) if (coins.length + grp.length <= 6) coins.push(...grp);
  for (const grp of arcs) if (coins.length < want && coins.length + grp.length <= 35) coins.push(...grp);
  if (coins.length < 20) return null;
  for (const [cx, cy] of coins) { if (g[cy][cx] !== '.') return null; things.push(['coin', cx, cy]); }
  for (const [gx, gy] of gems) things.push(['loot', gx, gy]);

  // ---- proof by the careful hero
  const seen = reach(g, start);
  if (!seen[goal[1] * W + goal[0]]) return null;
  for (const [gx, gy] of gems) {
    if (!seen[gy * W + gx]) return null;
    if (!reach(g, [gx, gy])[goal[1] * W + goal[0]]) return null;
  }
  for (const t of things) if (t[0] === 'foe' && !seen[t[2] * W + t[1]]) return null;
  return { view: 'side', w: W, h: H, rows: g.map(r => r.join('')), start, goal, things };
}

const rnd = makeRng(process.argv[2]);
let out = null;
let tries = 0;
for (; tries < 500 && !out; tries++) out = gen(rnd);
if (process.env.STAGE_DEBUG) console.error('tries', tries);
if (!out) { console.error('stage.mjs: no level found'); process.exit(1); }
console.log(JSON.stringify(out));
