// node tools/research/worlds/draw.mjs DIR SEED... [--out DIR] [--tint] [--small]: the pictures of one world of the bench.
//   SEED-top.jpg    from straight above, with the way of the body (unless --plain)
//   SEED-start.jpg  what a walker sees at the start; SEED-goal.jpg on arriving; SEED-best.jpg where the most is to be seen on the way
//   SEED-walk.jpg   a storyboard: eight moments of the real walk, in order
//   SEED-views.json what was measured in the views: sights, how long nothing changes
// --plain leaves marks and way out of the map, for judges who must not see them.
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { load, bounds, look, above, paint, save, dot_on, line_on, sight, signature, apart, grid, column } from './lib.mjs';

export function topBox(w) {
  const b = bounds(w);
  let x0 = b.lo[0], x1 = b.hi[0], z0 = b.lo[2], z1 = b.hi[2];
  // Where land reaches far beyond what was made on it, the map shows what was made, with a margin.
  const pts = [...(w.track ?? []), ...(w.stops ?? []), ...(w.things ?? []).filter(t => t.kind !== 'tree' && t.kind !== 'plant').map(t => t.pos), ...(w.lines ?? []).filter(l => !l.kind.startsWith('river') && l.kind !== 'lake').flatMap(l => l.points)];
  if (pts.length > 3 && w.maker !== 'land') {
    let a0 = 1e9, a1 = -1e9, c0 = 1e9, c1 = -1e9;
    for (const p of pts) { a0 = Math.min(a0, p[0]); a1 = Math.max(a1, p[0]); c0 = Math.min(c0, p[2]); c1 = Math.max(c1, p[2]); }
    const m = Math.max(a1 - a0, c1 - c0) * 0.12 + 6;
    x0 = Math.max(x0, a0 - m); x1 = Math.min(x1, a1 + m); z0 = Math.max(z0, c0 - m); z1 = Math.min(z1, c1 + m);
  }
  const side = Math.max(x1 - x0, z1 - z0), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  return { x0: cx - side / 2 - 1, x1: cx + side / 2 + 1, z0: cz - side / 2 - 1, z1: cz + side / 2 + 1, lo: b.lo[1], hi: b.hi[1] };
}
export function top(w, size, opt = {}) {
  const box = opt.box ?? topBox(w);
  const roofed = w.maker.startsWith('dungeon') || opt.roofed;
  // Under a roof: one storey cut open a little under its ceiling.
  const floor = w.stops?.[0]?.[1] ?? box.lo;
  const cv = above(w, box, size, size, roofed ? { cut: floor + (opt.cut ?? 2.4) } : {});
  const img = paint(cv, { tint: opt.tint, lo: roofed ? floor - 0.5 : box.lo, hi: roofed ? floor + 3 : box.hi });
  const px = (p) => [cv.ox + (p[0] - box.x0) * cv.scale, cv.oz + (p[2] - box.z0) * cv.scale];
  if (!opt.plain && w.track?.length) {
    for (let k = 1; k < w.track.length; k++) { const [a, b] = [px(w.track[k - 1]), px(w.track[k])]; line_on(img, a[0], a[1], b[0], b[1], 0.8, [255, 60, 220]); }
    const s = px(w.stops[0]), g = px(w.stops[w.stops.length - 1]);
    dot_on(img, s[0], s[1], 4, [255, 235, 60]); dot_on(img, g[0], g[1], 4, [255, 50, 50]);
  }
  return img;
}
const EYE = 1.6;
function ahead(track, k, far = 4) {
  // A point some metres further along the way, so that the walker looks where they go and not at their feet.
  let j = k; const p = track[k];
  while (j + 1 < track.length && Math.hypot(track[j][0] - p[0], track[j][2] - p[2]) < far) j++;
  if (j === k) { j = k; while (j > 0 && Math.hypot(track[j][0] - p[0], track[j][2] - p[2]) < far) j--; const q = track[j]; return [2 * p[0] - q[0], p[1] + EYE - 0.15, 2 * p[2] - q[2]]; }
  const q = track[j]; return [q[0], q[1] + EYE - 0.25, q[2]];
}
export function camAt(track, k) { const p = track[k]; return { eye: [p[0], p[1] + EYE, p[2]], to: ahead(track, k), fov: 84 }; }
export function views(w, W, H, opt = {}) {
  let tr = w.track?.length > 1 ? w.track : null;
  if (!tr) return null;
  if (w.maker === 'isle') tr = onGround(w, tr);
  // Where the body stands still at the end, the same spot comes twice: an eye that looks at its own feet sees nothing, which round 1 could count as sky.
  while (tr.length > 2 && Math.hypot(tr[tr.length - 1][0] - tr[tr.length - 2][0], tr[tr.length - 1][2] - tr[tr.length - 2][2]) < 0.05) tr = tr.slice(0, -1);
  const fog = opt.fog ?? fogOf(w);
  w = nearTrack(w, tr, Math.min(fog * 4, 900));
  // Every second of the walk at a small size: what is there to see, and when does it change?
  const step = Math.max(1, Math.ceil(tr.length / 120));
  const rows = [];
  let last = null, lastMark = null, still = 0, longest = 0;
  for (let k = 0; k < tr.length; k += step) {
    const cv = look(w, camAt(tr, k), 96, 60, fog * 3);
    const s = sight(cv), sig = signature(cv);
    const moved = last ? apart(sig, last) : 1;
    // "Nothing new": the view is nearly the one of the last mark. Counted in seconds of the walk (two samples a second).
    if (lastMark && apart(sig, lastMark) < 0.035) still += step * 0.5; else { lastMark = sig; still = 0; }
    longest = Math.max(longest, still);
    rows.push({ k, score: s.score, depth: s.depth, kinds: s.kinds, sky: s.sky, moved });
    last = sig;
  }
  let best = rows[0]; for (const r of rows) if (r.score > best.score) best = r;
  const pic = (k) => paint(look(w, camAt(tr, k), W, H, fog * 4), { fog });
  const out = { start: pic(0), goal: pic(Math.max(0, tr.length - 1 - Math.min(8, tr.length >> 2))), best: pic(best.k), board: [] };
  for (let i = 0; i < 8; i++) out.board.push(pic(Math.round(i * (tr.length - 1) / 7)));
  const mean = rows.reduce((a, r) => a + r.score, 0) / rows.length;
  const sights = rows.filter((r, i) => r.score > 0.55 && (i === 0 || rows[i - 1].score <= 0.55)).length;
  out.facts = { sky_frames: rows.filter(r => r.sky > 0.01).length, sky_max: +Math.max(...rows.map(r => r.sky)).toFixed(3), samples: rows.length, sight_mean: +mean.toFixed(3), sight_best: +best.score.toFixed(3), sights, still_longest_s: longest, change_mean: +(rows.reduce((a, r) => a + r.moved, 0) / rows.length).toFixed(4), curve: rows.map(r => +r.score.toFixed(2)) };
  return out;
}
// Only the triangles that a walker on this track can see through the fog: land is far larger than a walk.
export function nearTrack(w, tr, far) {
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (const p of tr) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[2]); z1 = Math.max(z1, p[2]); }
  x0 -= far; x1 += far; z0 -= far; z1 += far;
  const keep = [];
  for (let t = 0; t < w.n; t++) { const o = t * 10; if (Math.max(w.f[o], w.f[o + 3], w.f[o + 6]) < x0 || Math.min(w.f[o], w.f[o + 3], w.f[o + 6]) > x1 || Math.max(w.f[o + 2], w.f[o + 5], w.f[o + 8]) < z0 || Math.min(w.f[o + 2], w.f[o + 5], w.f[o + 8]) > z1) continue; keep.push(t); }
  if (keep.length === w.n) return w;
  const f = new Float32Array(keep.length * 10), c = new Uint32Array(f.buffer);
  keep.forEach((t, i) => { f.set(w.f.subarray(t * 10, t * 10 + 9), i * 10); c[i * 10 + 9] = w.c[t * 10 + 9]; });
  return { ...w, f, c, n: keep.length };
}
// A track given as straight legs between turns, set down on what lies under it: the surface nearest to its own height that one can stand on.
export function onGround(w, tr) {
  const g = grid(w, 3);
  return tr.map(p => { let best = null; for (const c of column(w, g, p[0], p[2])) if (c.ny > 0.4 && c.cls !== 4 && c.cls !== 1 && (best === null || Math.abs(c.y - p[1]) < Math.abs(best - p[1]))) best = c.y; return [p[0], best === null || Math.abs(best - p[1]) > 6 ? p[1] : best, p[2]]; });
}
export function fogOf(w) { if (w.maker === 'land') return 700; if (w.maker === 'isle' || w.maker === 'village') return 260; const b = bounds(w); return Math.max(40, Math.min(900, Math.hypot(b.hi[0] - b.lo[0], b.hi[2] - b.lo[2]) * 0.6)); }

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2), flags = new Set(args.filter(a => a.startsWith('--')));
  const oi = args.indexOf('--out'); const outDir = oi >= 0 ? args[oi + 1] : null;
  const rest = args.filter((a, i) => !a.startsWith('--') && i !== oi + 1 || (oi < 0 && !a.startsWith('--')));
  const dir = rest[0], out = outDir ?? dir + '/pics';
  fs.mkdirSync(out, { recursive: true });
  const [W, H] = flags.has('--small') ? [320, 200] : [640, 400];
  for (const seed of rest.slice(1)) {
    const w = load(dir, seed);
    if (!w.ok || !w.n) { console.log(`${seed}: not made (${w.why})`); continue; }
    save(top(w, flags.has('--small') ? 320 : 640, { tint: flags.has('--tint'), plain: flags.has('--plain') }), `${out}/${seed}-top.jpg`);
    const v = views(w, W, H);
    if (!v) { console.log(`${seed}: no walk`); continue; }
    for (const name of ['start', 'goal', 'best']) save(v[name], `${out}/${seed}-${name}.jpg`);
    v.board.forEach((b, i) => save(b, `${out}/${seed}-b${i}.png`));
    execFileSync('montage', [...v.board.map((_, i) => `${out}/${seed}-b${i}.png`), '-tile', '4x2', '-geometry', `${W / 2}x${H / 2}+2+2`, '-background', '#222', '-quality', '85', `${out}/${seed}-walk.jpg`]);
    v.board.forEach((_, i) => fs.unlinkSync(`${out}/${seed}-b${i}.png`));
    fs.writeFileSync(`${out}/${seed}-views.json`, JSON.stringify(v.facts));
    console.log(`${seed}: sights ${v.facts.sights}, mean ${v.facts.sight_mean}, best ${v.facts.sight_best}, longest without change ${v.facts.still_longest_s} s`);
  }
}
