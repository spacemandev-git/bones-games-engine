// tools/research/worlds/grids.mjs: dungeon floors of every maker as one plain thing, a grid of metres ('#' rock, '.' floor), so that they can be drawn alike, counted alike
//   and spoilt on purpose. Bones' floors are read back from its finished triangles, not from its plan.
//   node tools/research/worlds/grids.mjs make OUT   writes OUT/{bones,rot-digger,rot-uniform,agent}/SEED.json for the seeds drawn beforehand and prints the counts
import fs from 'node:fs';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { load, above, save } from './lib.mjs';

export function rngOf(text) { let n = 0; return () => crypto.createHash('sha256').update(text + '/' + n++).digest().readUInt32BE(0) / 4294967296; }
// Bones: the floor one can stand on, a metre a cell, from above with ceilings cut away and furniture and doors left out.
export function fromBones(dir, seed) {
  const w = load(dir, seed);
  const keep = []; for (let t = 0; t < w.n; t++) if (w.c[t * 10 + 9] !== 3 && w.c[t * 10 + 9] !== 6) keep.push(t);
  const f = new Float32Array(keep.length * 10), c = new Uint32Array(f.buffer);
  keep.forEach((t, i) => { f.set(w.f.subarray(t * 10, t * 10 + 9), i * 10); c[i * 10 + 9] = w.c[t * 10 + 9]; });
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (let i = 0; i < f.length; i += 10) for (let k = 0; k < 3; k++) { x0 = Math.min(x0, f[i + k * 3]); x1 = Math.max(x1, f[i + k * 3]); z0 = Math.min(z0, f[i + k * 3 + 2]); z1 = Math.max(z1, f[i + k * 3 + 2]); }
  x0 = Math.floor(x0) - 1; z0 = Math.floor(z0) - 1; const W = Math.ceil(x1) + 1 - x0, H = Math.ceil(z1) + 1 - z0, side = Math.max(W, H);
  const floor = w.stops[0][1];
  const cv = above({ f, c, n: keep.length }, { x0, z0, x1: x0 + side, z1: z0 + side }, side * 2, side * 2, { cut: floor + 2.2 });
  const rows = [];
  for (let j = 0; j < H; j++) { let r = ''; for (let i = 0; i < W; i++) { let n = 0; for (const q of [0, 1, side * 2, side * 2 + 1]) { const p = j * 2 * side * 2 + i * 2 + q; if (cv.k[p] !== 255 && Math.abs(cv.z[p] - floor) < 0.35) n++; } r += n >= 3 ? '.' : '#'; } rows.push(r); }
  const cell = (p) => [Math.floor(p[0] - x0), Math.floor(p[2] - z0)];
  return tidy({ w: W, h: H, rows, start: cell(w.stops[0]), goal: cell(w.stops[w.stops.length - 1]), keys: w.stops.slice(1, -1).map(cell), source: 'bones', seed });
}
let ROT = null;
export function fromRot(kind, seed, dir = 'build/opponents') {
  ROT ??= createRequire(import.meta.url)(fs.realpathSync(`${dir}/package/dist/rot.js`));
  ROT.RNG.setSeed(seed);
  const W = 64, H = 56, g = Array.from({ length: H }, () => Array(W).fill('#'));
  const m = kind === 'digger' ? new ROT.Map.Digger(W, H, { dugPercentage: 0.28 }) : new ROT.Map.Uniform(W, H, { roomDugPercentage: 0.22 });
  m.create((x, y, wall) => { if (!wall) g[y][x] = '.'; });
  const rooms = m.getRooms().map(r => r.getCenter());
  const grid = { w: W, h: H, rows: g.map(r => r.join('')), start: rooms[0], goal: rooms[0], keys: [], source: 'rot-' + kind, seed };
  const d = flood(grid, grid.start); let far = -1;
  for (const c of rooms) { const v = d[c[1] * W + c[0]]; if (v > far) { far = v; grid.goal = c; } }
  return tidy(grid);
}
export function fromAgent(seed, script) {
  const j = JSON.parse(execFileSync('node', [script, String(seed)], { encoding: 'utf8', timeout: 20000 }));
  return tidy({ w: j.w, h: j.h, rows: j.rows.map(r => r.replace(/[^#]/g, '.')), start: j.start, goal: j.goal, keys: j.keys ?? [], source: 'agent', seed });
}
// Every grid at the same margin of one cell of rock, so that the picture does not tell who made it by its frame.
export function tidy(g) {
  let x0 = g.w, x1 = -1, y0 = g.h, y1 = -1;
  g.rows.forEach((r, y) => { for (let x = 0; x < g.w; x++) if (r[x] !== '#') { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } });
  if (x1 < 0) return g;
  const rows = []; for (let y = y0 - 1; y <= y1 + 1; y++) { let r = ''; for (let x = x0 - 1; x <= x1 + 1; x++) r += g.rows[y]?.[x] === '.' ? '.' : '#'; rows.push(r); }
  const mv = (p) => [p[0] - x0 + 1, p[1] - y0 + 1];
  return { ...g, w: x1 - x0 + 3, h: y1 - y0 + 3, rows, start: mv(g.start), goal: mv(g.goal), keys: g.keys.map(mv) };
}
export function flood(g, from) {
  const d = new Int32Array(g.w * g.h).fill(-1), q = [from[1] * g.w + from[0]]; d[q[0]] = 0;
  for (let h = 0; h < q.length; h++) { const p = q[h], x = p % g.w, y = (p - x) / g.w; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= g.w || ny >= g.h || g.rows[ny][nx] === '#') continue; const n = ny * g.w + nx; if (d[n] < 0) { d[n] = d[p] + 1; q.push(n); } } }
  return d;
}
// What can be counted on a floor whoever made it.
export function measure(g) {
  const d = flood(g, g.start); let floor = 0, reached = 0, ends = 0, wide = 0;
  for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) {
    if (g.rows[y][x] === '#') continue; floor++; if (d[y * g.w + x] >= 0) reached++;
    let n = 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (g.rows[y + dy]?.[x + dx] === '.') n++;
    if (n === 1) ends++; if (n === 4) wide++;
  }
  const way = d[g.goal[1] * g.w + g.goal[0]];
  // Loops: is there a second way to the goal? Close each cell of the shortest way in turn (every 3rd) and see whether the goal can still be had.
  let second = 0, tried = 0;
  if (way > 0) { const back = flood(g, g.goal); const on = []; for (let i = 0; i < d.length; i++) if (d[i] >= 0 && back[i] >= 0 && d[i] + back[i] === way && d[i] > 2 && back[i] > 2) on.push(i);
    const pick = on.filter((_, i) => i % Math.max(1, Math.floor(on.length / 12)) === 0);
    for (const i of pick) { const x = i % g.w, y = (i - x) / g.w; const rows = g.rows.slice(); rows[y] = rows[y].slice(0, x) + '#' + rows[y].slice(x + 1); tried++; if (flood({ ...g, rows }, g.start)[g.goal[1] * g.w + g.goal[0]] >= 0) second++; } }
  return { floor, floor_share: +(floor / (g.w * g.h)).toFixed(3), unreached: floor - reached, goal_reached: way >= 0 ? 1 : 0, way, detour: way > 0 ? +(way / (Math.abs(g.start[0] - g.goal[0]) + Math.abs(g.start[1] - g.goal[1]) || 1)).toFixed(2) : 0, dead_end_cells: ends, open_share: +(wide / Math.max(1, floor)).toFixed(3), second_way_share: tried ? +(second / tried).toFixed(2) : 0, w: g.w, h: g.h };
}
// Spoilt on purpose, for testing judges. Each gives back the grid and what was done.
export function plant(g, fault, rnd) {
  const rows = g.rows.map(r => r.split(''));
  const d = flood(g, g.start), way = d[g.goal[1] * g.w + g.goal[0]];
  if (fault === 'sealed') {
    // A wall across the only way: the goal and everything behind it cannot be reached.
    const back = flood(g, g.goal); let done = false;
    for (let t = Math.floor(way * 0.5); t < way - 2 && !done; t++) for (let i = 0; i < d.length && !done; i++) if (d[i] === t && back[i] === way - t) {
      const x = i % g.w, y = (i - x) / g.w, keep = rows[y][x]; rows[y][x] = '#';
      const g2 = { ...g, rows: rows.map(r => r.join('')) };
      if (flood(g2, g.start)[g.goal[1] * g.w + g.goal[0]] < 0) done = true; else rows[y][x] = keep;
    }
    if (!done) return null;
  } else if (fault === 'shuffled') {
    // Blocks of 8 by 8 metres change places: rooms are cut through and ways end in rock.
    const bx = Math.floor(g.w / 8), by = Math.floor(g.h / 8), ids = [...Array(bx * by).keys()];
    for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; }
    const src = g.rows; ids.forEach((s, t) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) rows[Math.floor(t / bx) * 8 + y][(t % bx) * 8 + x] = src[Math.floor(s / bx) * 8 + y][(s % bx) * 8 + x]; });
    rows[g.start[1]][g.start[0]] = '.'; rows[g.goal[1]][g.goal[0]] = '.';
  } else if (fault === 'corridor' || fault === 'same') {
    // One straight corridor with every room hung on it; or the same room ten times in a row.
    const n = 10, W = n * 9 + 4, H = fault === 'same' ? 13 : 22; const out = Array.from({ length: H }, () => Array(W).fill('#'));
    const y = fault === 'same' ? 6 : 11; for (let x = 1; x < W - 1; x++) out[y][x] = '.';
    for (let k = 0; k < n; k++) { const rw = fault === 'same' ? 5 : 3 + Math.floor(rnd() * 4), rh = fault === 'same' ? 4 : 3 + Math.floor(rnd() * 5), up = fault === 'same' ? true : rnd() < 0.5, x0 = 3 + k * 9;
      for (let j = 0; j < rh; j++) for (let i = 0; i < rw; i++) out[up ? y - 2 - j : y + 2 + j][x0 + i] = '.'; out[up ? y - 1 : y + 1][x0 + (rw >> 1)] = '.'; }
    return { ...g, w: W, h: H, rows: out.map(r => r.join('')), start: [1, y], goal: [W - 2, y], keys: [], planted: fault };
  }
  return { ...g, rows: rows.map(r => r.join('')), planted: fault };
}
// One picture of a floor, always of one size, rock dark, floor light, the start a yellow dot and the goal a red one. Nothing else, whoever made it.
export function picture(g, path, size = 560) {
  const px = Math.max(2, Math.floor(size / Math.max(g.w, g.h))), W = size, H = size, rgb = new Uint8Array(W * H * 3).fill(38);
  const ox = Math.floor((W - g.w * px) / 2), oy = Math.floor((H - g.h * px) / 2);
  for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) { const fl = g.rows[y][x] !== '#'; for (let j = 0; j < px; j++) for (let i = 0; i < px; i++) { const p = ((oy + y * px + j) * W + ox + x * px + i) * 3; const v = fl ? 205 : 38; rgb[p] = v; rgb[p + 1] = v; rgb[p + 2] = v; } }
  const dot = (c, col) => { const cx = ox + c[0] * px + px / 2, cy = oy + c[1] * px + px / 2, r = px * 0.9; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r) { const X = Math.round(cx + i), Y = Math.round(cy + j); if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const p = (Y * W + X) * 3; rgb[p] = col[0]; rgb[p + 1] = col[1]; rgb[p + 2] = col[2]; } };
  dot(g.start, [240, 200, 30]); dot(g.goal, [225, 45, 45]);
  save({ W, H, rgb }, path);
}
if (process.argv[2] === 'make') {
  const out = process.argv[3], seeds = JSON.parse(fs.readFileSync(new URL('./seeds-2.json', import.meta.url))).dungeon;
  const agent = process.argv[4], agent2 = process.argv[5], old = 'build/worlds-old/dungeon';
  const sums = {};
  for (const [name, fn] of [['bones', s => fromBones('build/worlds/dungeon', s)], ['rot-digger', s => fromRot('digger', s)], ['rot-uniform', s => fromRot('uniform', s)], ...(agent ? [['agent', s => fromAgent(s, agent)]] : []), ...(agent2 ? [['agent-opus', s => fromAgent(s, agent2)]] : []), ...(fs.existsSync(old) ? [['bones-old', s => fromBones(old, s)]] : [])]) {
    fs.mkdirSync(`${out}/${name}`, { recursive: true }); const ms = [];
    for (const s of seeds) { try { const g = fn(s); fs.writeFileSync(`${out}/${name}/${s}.json`, JSON.stringify(g)); ms.push({ seed: s, ...measure(g) }); } catch (e) { ms.push({ seed: s, failed: String(e).slice(0, 120) }); } }
    const ok = ms.filter(m => !m.failed), mid = (k) => ok.map(m => m[k]).sort((a, b) => a - b)[ok.length >> 1];
    sums[name] = { made: ok.length, of: ms.length, goal_reached: ok.filter(m => m.goal_reached).length, with_unreached_floor: ok.filter(m => m.unreached > 0).length, way_mid: mid('way'), detour_mid: mid('detour'), second_way_mid: mid('second_way_share'), dead_end_cells_mid: mid('dead_end_cells'), floor_mid: mid('floor'), open_share_mid: mid('open_share') };
    fs.writeFileSync(`${out}/${name}.csv`, Object.keys(ok[0] ?? { seed: 0 }).join(',') + '\n' + ms.map(m => Object.values(m).join(',')).join('\n') + '\n');
  }
  fs.writeFileSync(`${out}/sums.json`, JSON.stringify(sums, null, 1));
  console.log(JSON.stringify(sums, null, 1));
}
