// tools/research/worlds/lib.mjs: reads a world of the bench (SEED.json, SEED.tri) and draws it without a graphics card: plain grey, one light, one camera for all,
//   so that a judge cannot tell by the looks who made it. Also the views a walker has, from the track of the body.
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

export const CLASSES = ['ground', 'water', 'built', 'thing', 'plant', 'road', 'door'];
export function load(dir, seed) {
  const j = JSON.parse(fs.readFileSync(`${dir}/${seed}.json`, 'utf8'));
  let f = new Float32Array(0), c = new Uint32Array(0);
  if (j.ok && fs.existsSync(`${dir}/${seed}.tri`)) {
    const b = fs.readFileSync(`${dir}/${seed}.tri`);
    const ab = b.buffer.slice(b.byteOffset, b.byteOffset + b.length);
    f = new Float32Array(ab); c = new Uint32Array(ab);
  }
  return { ...j, f, c, n: f.length / 10 };
}
export function bounds(w) {
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (let t = 0; t < w.n; t++) for (let k = 0; k < 3; k++) for (let a = 0; a < 3; a++) {
    const v = w.f[t * 10 + k * 3 + a];
    if (v < lo[a]) lo[a] = v; if (v > hi[a]) hi[a] = v;
  }
  return { lo, hi };
}
const SUN = norm([0.45, 0.8, 0.35]);
function norm(v) { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }

// A picture: grey 0..1, depth (metres from the eye, or height from above), class (255 where nothing is).
export function canvas(W, H) { return { W, H, g: new Float32Array(W * H), z: new Float32Array(W * H).fill(-1), d: new Float32Array(W * H).fill(1e9), k: new Uint8Array(W * H).fill(255), id: new Int32Array(W * H).fill(-1) }; }

function fill(cv, x0, y0, q0, x1, y1, q1, x2, y2, q2, shade, cls, tid) {
  const { W, H } = cv;
  let minx = Math.max(0, Math.floor(Math.min(x0, x1, x2))), maxx = Math.min(W - 1, Math.ceil(Math.max(x0, x1, x2)));
  let miny = Math.max(0, Math.floor(Math.min(y0, y1, y2))), maxy = Math.min(H - 1, Math.ceil(Math.max(y0, y1, y2)));
  if (minx > maxx || miny > maxy) return;
  const area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0);
  if (Math.abs(area) < 1e-9) return;
  const ia = 1 / area;
  for (let y = miny; y <= maxy; y++) {
    const py = y + 0.5;
    for (let x = minx; x <= maxx; x++) {
      const px = x + 0.5;
      const w0 = ((x1 - px) * (y2 - py) - (x2 - px) * (y1 - py)) * ia;
      const w1 = ((x2 - px) * (y0 - py) - (x0 - px) * (y2 - py)) * ia;
      const w2 = 1 - w0 - w1;
      if (w0 < 0 || w1 < 0 || w2 < 0) continue;
      const q = w0 * q0 + w1 * q1 + w2 * q2;
      const i = y * W + x;
      if (q > cv.z[i]) { cv.z[i] = q; cv.g[i] = shade; cv.k[i] = cls; cv.id[i] = tid; }
    }
  }
}
function shadeOf(n, cls, view) {
  let l = 0.34 + 0.46 * Math.max(0, dot(n, SUN)) + 0.12 * (n[1] * 0.5 + 0.5) + 0.12 * Math.abs(dot(n, view));
  if (cls === 1) l = 0.30 + 0.05 * Math.abs(dot(n, view));
  else if (cls === 4) l *= 0.82;
  else if (cls === 5) l *= 0.9;
  return Math.min(1, l);
}
// From a walker's eye. `cam`: { eye, to, fov (degrees, across) }. Triangles are shaded on both sides: makers wind them differently.
export function look(w, cam, W, H, far = 600) {
  const cv = canvas(W, H);
  const fw = norm(sub(cam.to, cam.eye));
  const rt = norm(cross(fw, [0, 1, 0])), up = cross(rt, fw);
  const f = (W / 2) / Math.tan((cam.fov ?? 80) * Math.PI / 360), near = 0.08;
  const e = cam.eye, F = w.f;
  const P = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (let t = 0; t < w.n; t++) {
    const o = t * 10;
    let behind = 0, beyond = 0;
    for (let k = 0; k < 3; k++) {
      const x = F[o + k * 3] - e[0], y = F[o + k * 3 + 1] - e[1], z = F[o + k * 3 + 2] - e[2];
      P[k][0] = x * rt[0] + y * rt[1] + z * rt[2]; P[k][1] = x * up[0] + y * up[1] + z * up[2]; P[k][2] = x * fw[0] + y * fw[1] + z * fw[2];
      if (P[k][2] < near) behind++; if (P[k][2] > far) beyond++;
    }
    if (behind === 3 || beyond === 3) continue;
    const a = [F[o], F[o + 1], F[o + 2]], n = norm(cross(sub([F[o + 3], F[o + 4], F[o + 5]], a), sub([F[o + 6], F[o + 7], F[o + 8]], a)));
    const cls = w.c[o + 9];
    let nn = n; if (dot(n, sub(e, a)) < 0) nn = [-n[0], -n[1], -n[2]];
    const sh = shadeOf(nn, cls, norm(sub(e, a)));
    let poly = [P[0], P[1], P[2]];
    if (behind > 0) {
      const out = [];
      for (let k = 0; k < 3; k++) {
        const p = poly[k], q = poly[(k + 1) % 3];
        if (p[2] >= near) out.push(p);
        if ((p[2] >= near) !== (q[2] >= near)) { const s = (near - p[2]) / (q[2] - p[2]); out.push([p[0] + (q[0] - p[0]) * s, p[1] + (q[1] - p[1]) * s, near]); }
      }
      poly = out;
    }
    for (let k = 1; k + 1 < poly.length; k++) {
      const [p, q, r] = [poly[0], poly[k], poly[k + 1]];
      fill(cv, W / 2 + f * p[0] / p[2], H / 2 - f * p[1] / p[2], 1 / p[2], W / 2 + f * q[0] / q[2], H / 2 - f * q[1] / q[2], 1 / q[2], W / 2 + f * r[0] / r[2], H / 2 - f * r[1] / r[2], 1 / r[2], sh, cls, t);
    }
  }
  for (let i = 0; i < W * H; i++) cv.d[i] = cv.z[i] > 0 ? 1 / cv.z[i] : 1e9;
  return cv;
}
// From straight above, north (-z) up. `box`: { x0, z0, x1, z1 }. `roofless` leaves out what faces down and what lies higher than `cut` over the lowest point,
//   so that rooms under a ceiling can be seen. Returns the scale too.
export function above(w, box, W, H, opt = {}) {
  const cv = canvas(W, H);
  cv.z.fill(-1e9);
  const s = Math.min(W / (box.x1 - box.x0), H / (box.z1 - box.z0));
  const ox = (W - s * (box.x1 - box.x0)) / 2, oz = (H - s * (box.z1 - box.z0)) / 2;
  const F = w.f;
  for (let t = 0; t < w.n; t++) {
    const o = t * 10;
    const a = [F[o], F[o + 1], F[o + 2]], b = [F[o + 3], F[o + 4], F[o + 5]], c = [F[o + 6], F[o + 7], F[o + 8]];
    let n = norm(cross(sub(b, a), sub(c, a)));
    if (opt.cut !== undefined) { if (Math.min(a[1], b[1], c[1]) > opt.cut) continue; if (Math.abs(n[1]) > 0.5 && Math.max(a[1], b[1], c[1]) > opt.cut - 0.3) continue; }
    if (n[1] < 0) n = [-n[0], -n[1], -n[2]];
    const cls = w.c[o + 9];
    const sh = shadeOf(n, cls, [0, 1, 0]);
    fill(cv, ox + (a[0] - box.x0) * s, oz + (a[2] - box.z0) * s, a[1], ox + (b[0] - box.x0) * s, oz + (b[2] - box.z0) * s, b[1], ox + (c[0] - box.x0) * s, oz + (c[2] - box.z0) * s, c[1], sh, cls, t);
  }
  cv.scale = s; cv.ox = ox; cv.oz = oz; cv.box = box; cv.top = true;
  return cv;
}
// Grey, fog and lines at edges into RGB bytes. `tint`: classes get a colour (the maker's map for my own eyes); without it everything is grey and water darker.
const TINT = [[0.62, 0.72, 0.5], [0.35, 0.5, 0.75], [0.85, 0.8, 0.72], [0.8, 0.6, 0.4], [0.3, 0.55, 0.3], [0.75, 0.65, 0.5], [0.85, 0.4, 0.3]];
export function paint(cv, opt = {}) {
  const { W, H } = cv, out = new Uint8Array(W * H * 3);
  const fog = opt.fog ?? 220;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    let g, col = [1, 1, 1];
    if (cv.k[i] === 255) { g = cv.top ? 0.12 : 0.80 + 0.12 * (y / H); if (!cv.top) col = [0.93, 0.96, 1]; }
    else {
      g = cv.g[i];
      if (cv.top) { const h = cv.z[i]; if (opt.lo !== undefined) g *= 0.72 + 0.28 * Math.min(1, Math.max(0, (h - opt.lo) / Math.max(1e-3, opt.hi - opt.lo))); }
      else {
        // An edge where the depth jumps: a thin dark line, as in a pencil drawing.
        const d = cv.d[i]; let e = 0;
        if (x + 1 < W) e = Math.max(e, Math.abs(cv.d[i + 1] - d)); if (y + 1 < H) e = Math.max(e, Math.abs(cv.d[i + W] - d));
        if (e > 0.06 * d + 0.05) g *= 0.6;
        const f = 1 - Math.exp(-d / fog); g = g * (1 - f) + 0.84 * f;
      }
      if (opt.tint) col = TINT[cv.k[i]] ?? [1, 1, 1]; else if (cv.k[i] === 1) col = [0.9, 0.95, 1.05];
    }
    for (let a = 0; a < 3; a++) out[i * 3 + a] = Math.max(0, Math.min(255, Math.round(g * col[a] * 255)));
  }
  return { W, H, rgb: out };
}
export function dot_on(img, x, y, r, c) {
  for (let j = Math.floor(y - r); j <= y + r; j++) for (let i = Math.floor(x - r); i <= x + r; i++) {
    if (i < 0 || j < 0 || i >= img.W || j >= img.H || (i - x) ** 2 + (j - y) ** 2 > r * r) continue;
    for (let a = 0; a < 3; a++) img.rgb[(j * img.W + i) * 3 + a] = c[a];
  }
}
export function line_on(img, x0, y0, x1, y1, r, c) { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0)) + 1; for (let k = 0; k <= n; k++) dot_on(img, x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n, r, c); }
export function save(img, path) {
  const head = Buffer.from(`P6\n${img.W} ${img.H}\n255\n`);
  const ppm = path.replace(/\.[a-z]+$/, '.ppm');
  fs.writeFileSync(ppm, Buffer.concat([head, Buffer.from(img.rgb.buffer, img.rgb.byteOffset, img.rgb.length)]));
  if (ppm !== path) { execFileSync('magick', [ppm, ...(path.endsWith('.jpg') ? ['-quality', '85'] : []), path]); fs.unlinkSync(ppm); }
}
// Where the land is under a spot: the highest triangle below `y + 1`, by a coarse grid of the triangles. Built once for a world.
export function grid(w, cell = 2) {
  const b = bounds(w), nx = Math.max(1, Math.ceil((b.hi[0] - b.lo[0]) / cell)), nz = Math.max(1, Math.ceil((b.hi[2] - b.lo[2]) / cell));
  const cells = new Map(), F = w.f;
  for (let t = 0; t < w.n; t++) {
    const o = t * 10;
    const x0 = Math.floor((Math.min(F[o], F[o + 3], F[o + 6]) - b.lo[0]) / cell), x1 = Math.floor((Math.max(F[o], F[o + 3], F[o + 6]) - b.lo[0]) / cell);
    const z0 = Math.floor((Math.min(F[o + 2], F[o + 5], F[o + 8]) - b.lo[2]) / cell), z1 = Math.floor((Math.max(F[o + 2], F[o + 5], F[o + 8]) - b.lo[2]) / cell);
    if ((x1 - x0 + 1) * (z1 - z0 + 1) > 4000) continue;
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) { const k = z * nx + x; let l = cells.get(k); if (!l) cells.set(k, l = []); l.push(t); }
  }
  return { b, nx, nz, cell, cells };
}
// Every triangle straight under or over (x, z): [{ y, cls, ny }], highest first.
export function column(w, g, x, z) {
  const k = Math.floor((z - g.b.lo[2]) / g.cell) * g.nx + Math.floor((x - g.b.lo[0]) / g.cell), out = [], F = w.f;
  for (const t of g.cells.get(k) ?? []) {
    const o = t * 10;
    const ax = F[o], az = F[o + 2], bx = F[o + 3], bz = F[o + 5], cx = F[o + 6], cz = F[o + 8];
    const d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
    if (Math.abs(d) < 1e-9) continue;
    const u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d, v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d;
    if (u < 0 || v < 0 || u + v > 1) continue;
    const y = u * F[o + 1] + v * F[o + 4] + (1 - u - v) * F[o + 7];
    const n = norm(cross([bx - ax, F[o + 4] - F[o + 1], bz - az], [cx - ax, F[o + 7] - F[o + 1], cz - az]));
    out.push({ y, cls: w.c[o + 9], ny: Math.abs(n[1]) });
  }
  return out.sort((p, q) => q.y - p.y);
}
// How much there is to see in a picture, 0..1: how many kinds of thing, how the depths spread, how much is neither sky nor one flat wall. A measure, not a taste:
//   it is tested against planted worlds before it is believed.
export function sight(cv) {
  const n = cv.W * cv.H, bins = new Float64Array(8), kinds = new Float64Array(8);
  let sky = 0;
  for (let i = 0; i < n; i++) {
    if (cv.k[i] === 255) { sky++; continue; }
    kinds[cv.k[i]]++;
    bins[Math.min(7, Math.floor(Math.log2(1 + cv.d[i])))]++;
  }
  const ent = (h, tot) => { let e = 0; for (const v of h) if (v > 0) { const p = v / tot; e -= p * Math.log2(p); } return e; };
  const seen = n - sky;
  if (seen < n * 0.05) return { score: 0, depth: 0, kinds: 0, sky: 1 };
  const depth = ent(bins, seen) / 3, kd = ent(kinds, seen) / 2;
  const skyShare = sky / n;
  return { score: Math.min(1, 0.6 * depth + 0.4 * Math.min(1, kd)) * (skyShare > 0.7 ? 0.5 : 1), depth, kinds: kd, sky: skyShare };
}
// A small signature of a view, to tell when two views show the same: depth and class on a 12 x 6 grid.
export function signature(cv) {
  const gx = 12, gy = 6, out = new Float32Array(gx * gy * 2);
  for (let j = 0; j < gy; j++) for (let i = 0; i < gx; i++) {
    let d = 0, k = 0, c = 0;
    for (let y = Math.floor(j * cv.H / gy); y < Math.floor((j + 1) * cv.H / gy); y += 2) for (let x = Math.floor(i * cv.W / gx); x < Math.floor((i + 1) * cv.W / gx); x += 2) {
      const q = y * cv.W + x; d += Math.min(1, Math.log2(1 + Math.min(cv.d[q], 255)) / 8); k += cv.k[q] === 255 ? 1 : (cv.k[q] + 1) / 8; c++;
    }
    out[(j * gx + i) * 2] = d / c; out[(j * gx + i) * 2 + 1] = k / c;
  }
  return out;
}
export function apart(a, b) { let s = 0; for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]); return s / a.length; }
