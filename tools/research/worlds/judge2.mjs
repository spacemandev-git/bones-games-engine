// node tools/research/worlds/judge2.mjs ROUND OUT [MAKER] [STATE]: what a blind judge of the second round sees; the key lies apart in OUT/keys.
//   test3d            18 worlds one by one, of village, castle and dungeon: three sound and three spoilt on purpose each, unmarked: OUT/test3d/NN.jpg
//   pairs MAKER       12 pairs old against new of the same seed, each both ways round, and 2 planted pairs (sound against spoilt) both ways round:
//                     OUT/pairs-MAKER/NN.jpg, the upper row is A, the lower row is B
//   pairs castle yard the same, but the fourth picture of a row is taken in the yard and not on arriving (see `row`)
//   oat MAKER STATE   ten worlds of one recipe (STATE new or old): OUT/oat-MAKER-STATE/seen/NN.jpg to describe, and the same ten under other names and in another
//                     order in OUT/oat-MAKER-STATE/find/X.jpg to find again
// A world is shown as four pictures in a row: the map from above, the walker's eye at the start, at the best view and on arriving. Plain grey, whoever made it.
// Which seeds go where is fixed by their place in seeds-2.json (drawn from a hash before anything was looked at): pairs 0-11 (and from 40 on where an old world has no walk), planted pairs 12-15,
// oatmeal 20-29, the test 30-35. Old worlds lie in build/worlds-old (the bench of the first round's state, run on the same seeds).
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { rngOf } from './grids.mjs';
import { load, save, look, paint } from './lib.mjs';
import { top, views, camAt, fogOf } from './draw.mjs';
const [round, out, maker, state] = process.argv.slice(2);
const seeds = JSON.parse(fs.readFileSync(new URL('./seeds-2.json', import.meta.url)));
const NEW = 'build/worlds', OLD = 'build/worlds-old';
const name = [round, maker, state].filter(Boolean).join('-');
const rnd = rngOf('bones worlds judge 0.9 round 2 ' + name);
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const nn = (i) => String(i + 1).padStart(2, '0');
const dir = `${out}/${name}`; fs.mkdirSync(dir, { recursive: true }); fs.mkdirSync(`${out}/keys`, { recursive: true });
const BUILT = 2, THING = 3, DOOR = 6;

// Spoilt on purpose. Each changes the triangles of a finished world and nothing else.
export const FAULTS = {
  village: ['houses in the river', 'houses in the air', 'houses sunk'],
  castle: ['castle in the air', 'castle sunk', 'half missing'],
  dungeon: ['furniture in the air', 'half missing', 'walls sunk'],
};
function move(w, classes, d, only = () => true) { for (let t = 0; t < w.n; t++) if (classes.includes(w.c[t * 10 + 9]) && only(t)) for (let v = 0; v < 3; v++) for (let a = 0; a < 3; a++) w.f[t * 10 + v * 3 + a] += d[a]; }
function drop(w, gone) {
  const keep = []; for (let t = 0; t < w.n; t++) if (!gone(t)) keep.push(t);
  const f = new Float32Array(keep.length * 10), c = new Uint32Array(f.buffer);
  keep.forEach((t, i) => { f.set(w.f.subarray(t * 10, t * 10 + 9), i * 10); c[i * 10 + 9] = w.c[t * 10 + 9]; });
  w.f = f; w.c = c; w.n = keep.length;
}
function spoil(w, fault) {
  if (fault === 'houses in the river') {
    const river = (w.lines.find(l => l.kind === 'river') ?? { points: [[0, 0, 0]] }).points, houses = w.things.filter(t => t.kind === 'house');
    const mx = houses.reduce((s, h) => s + h.pos[0], 0) / houses.length, mz = houses.reduce((s, h) => s + h.pos[2], 0) / houses.length;
    let best = river[0]; for (const p of river) if (Math.hypot(p[0] - mx, p[2] - mz) < Math.hypot(best[0] - mx, best[2] - mz)) best = p;
    move(w, [BUILT, DOOR], [best[0] - mx, 0, best[2] - mz]);
  } else if (fault === 'houses in the air' || fault === 'castle in the air') move(w, [BUILT, DOOR], [0, 5, 0]);
  else if (fault === 'houses sunk') move(w, [BUILT, DOOR], [0, -2, 0]);
  else if (fault === 'castle sunk') move(w, [BUILT, DOOR], [0, -3.5, 0]);
  else if (fault === 'furniture in the air') move(w, [THING], [0, 1.6, 0]);
  else if (fault === 'walls sunk') { const y = w.stops[0][1]; move(w, [BUILT], [0, -1.9, 0], (t) => Math.max(w.f[t * 10 + 1], w.f[t * 10 + 4], w.f[t * 10 + 7]) > y + 0.6); }
  else if (fault === 'half missing') {
    // Everything built on one side of the middle of the walk is gone: the level ends in nothing.
    const tr = w.track, m = tr[tr.length >> 1], a = tr[0], dx = m[0] - a[0], dz = m[2] - a[2];
    drop(w, (t) => (w.c[t * 10 + 9] === BUILT || w.c[t * 10 + 9] === THING) && ((w.f[t * 10] - m[0]) * dx + (w.f[t * 10 + 2] - m[2]) * dz) > 0);
  }
  return w;
}
// One world as a row of four pictures.
function row(from, mk, seed, path, fault = '') {
  const w = load(`${from}/${mk}`, seed);
  if (fault) spoil(w, fault);
  save(top(w, 400, { plain: true }), `${path}.a.png`);
  const v = views(w, 400, 250);
  // `pairs castle yard`: the last picture is taken in the yard, a few steps past the gate, where the old walk and the new one both come by. The old castle's walk
  // never reached the top of its keep, so "on arriving" showed its furnished hall against the new one's deck: two different places, not two castles.
  if (state === 'yard') { const tr = w.track, at = w.stops[1]; let k = 0; for (let i = 0; i < tr.length; i++) if (Math.hypot(tr[i][0] - at[0], tr[i][2] - at[2]) < Math.hypot(tr[k][0] - at[0], tr[k][2] - at[2])) k = i; const fog = fogOf(w); v.goal = paint(look(w, camAt(tr, Math.min(tr.length - 1, k + 2)), 400, 250, fog * 4), { fog }); }
  for (const n of ['start', 'best', 'goal']) save(v[n], `${path}.${n}.png`);
  execFileSync('montage', [`${path}.a.png`, `${path}.start.png`, `${path}.best.png`, `${path}.goal.png`, '-tile', '4x1', '-geometry', '400x400+4+4', '-background', '#555', '-quality', '86', path]);
  for (const n of ['a', 'start', 'best', 'goal']) fs.unlinkSync(`${path}.${n}.png`);
}
const walked = (from, mk, seed) => { try { return JSON.parse(fs.readFileSync(`${from}/${mk}/${seed}.json`)).track.length > 20; } catch { return false; } };
const key = [];
if (round === 'test3d') {
  const items = [];
  for (const mk of ['village', 'castle', 'dungeon']) { const s = seeds[mk].slice(30, 36); for (let k = 0; k < 3; k++) items.push({ maker: mk, seed: s[k], planted: '' }); FAULTS[mk].forEach((f, k) => items.push({ maker: mk, seed: s[3 + k], planted: f })); }
  shuffle(items).forEach((it, i) => { row(NEW, it.maker, it.seed, `${dir}/${nn(i)}.jpg`, it.planted); key.push({ n: nn(i), ...it }); });
} else if (round === 'pairs') {
  const items = [];
  // The first twelve seeds whose old world has a walk to draw (an old castle without a way to its keep has none); those passed over are named in the key.
  let got = 0;
  for (const seed of [...seeds[maker].slice(0, 12), ...seeds[maker].slice(40)]) {
    if (got === 12) break;
    if (!walked(OLD, maker, seed)) { key.push({ left_out: seed, why: 'the old world has no walk to draw' }); continue; }
    items.push({ a: 'old', b: 'new', seed }, { a: 'new', b: 'old', seed }); got++;
  }
  seeds[maker].slice(12, 14).forEach((seed, k) => { const other = seeds[maker][14 + k], fault = FAULTS[maker][k]; items.push({ a: 'new', b: 'planted', seed, bseed: other, fault }, { a: 'planted', b: 'new', seed: other, bseed: seed, fault }); });
  shuffle(items).forEach((it, i) => {
    const one = (side, seed, p) => row(side === 'old' ? OLD : NEW, maker, seed, p, side === 'planted' ? it.fault : '');
    one(it.a, it.seed, `${dir}/A.jpg`); one(it.b, it.bseed ?? it.seed, `${dir}/B.jpg`);
    execFileSync('montage', [`${dir}/A.jpg`, `${dir}/B.jpg`, '-tile', '1x2', '-geometry', '+0+5', '-background', '#111', '-quality', '86', `${dir}/${nn(i)}.jpg`]);
    fs.unlinkSync(`${dir}/A.jpg`); fs.unlinkSync(`${dir}/B.jpg`);
    key.push({ n: nn(i), ...it });
  });
} else if (round === 'oat') {
  const from = state === 'old' ? OLD : NEW, list = seeds[maker].slice(20, 40).filter(s => walked(from, maker, s)).slice(0, 10);
  fs.mkdirSync(`${dir}/seen`, { recursive: true }); fs.mkdirSync(`${dir}/find`, { recursive: true });
  const seen = shuffle(list.slice()), find = shuffle(list.slice());
  seen.forEach((seed, i) => row(from, maker, seed, `${dir}/seen/${nn(i)}.jpg`));
  find.forEach((seed, i) => fs.copyFileSync(`${dir}/seen/${nn(seen.indexOf(seed))}.jpg`, `${dir}/find/${'ABCDEFGHIJ'[i]}.jpg`));
  seen.forEach((seed, i) => key.push({ seen: nn(i), find: 'ABCDEFGHIJ'[find.indexOf(seed)], seed }));
}
fs.writeFileSync(`${out}/keys/${name}.json`, JSON.stringify(key, null, 1));
console.log(`${name}: ${key.length} in ${dir}`);
