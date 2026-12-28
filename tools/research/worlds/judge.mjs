// node tools/research/worlds/judge.mjs ROUND OUT: lays out what a blind judge sees, and keeps the key apart from it.
//   test    12 dungeon floors, six sound and six spoilt on purpose (sealed, shuffled, one corridor, the same room ten times), unmarked: OUT/test/NN.png
//   sense   10 floors of each source, unmarked: OUT/sense/NN.png
//   pairs   Bones against each other source, 8 pairs each, every pair both ways round: OUT/pairs/NN.png (A left, B right)
//   words MAKER   ten maps of one maker in a shuffled order, for one sentence each and for finding them again: OUT/words-MAKER/NN.jpg
//   village 6 villages as they are and 3 spoilt (only villages whose walk was finished are drawn; houses in the river, houses in the air, houses sunk), as map, start, goal and best view: OUT/village/NN.jpg
//   The key of each round is OUT/keys/ROUND.json; a judge is given only the folder of pictures.
// Which seeds go where is drawn from the name of the round, before anything was looked at.
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { rngOf, plant, picture, measure } from './grids.mjs';
import { load, save } from './lib.mjs';
import { top, views } from './draw.mjs';
const [round, out, extra] = process.argv.slice(2);
const seeds = JSON.parse(fs.readFileSync(new URL('./seeds-2.json', import.meta.url)));
const G = 'build/worlds/grids', sources = ['bones', 'rot-digger', 'rot-uniform', 'agent', 'agent-opus', 'bones-old'].filter(s => fs.existsSync(`${G}/${s}`));
const grid = (src, seed) => JSON.parse(fs.readFileSync(`${G}/${src}/${seed}.json`));
const rnd = rngOf('bones worlds judge 0.9 round ' + round + (extra ?? ''));
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const nn = (i) => String(i + 1).padStart(2, '0');
const dir = `${out}/${round}${extra ? '-' + extra : ''}`; fs.mkdirSync(dir, { recursive: true }); fs.mkdirSync(`${out}/keys`, { recursive: true });
const key = [];
if (round === 'test') {
  const items = [];
  const pick = (k) => ({ src: sources[k % sources.length], seed: seeds.dungeon[Math.floor(rnd() * 100)] });
  for (let k = 0; k < 6; k++) items.push({ ...pick(k), planted: '' });
  ['sealed', 'sealed', 'shuffled', 'shuffled', 'corridor', 'same'].forEach((f, k) => items.push({ ...pick(k + 1), planted: f }));
  shuffle(items).forEach((it, i) => { let g = grid(it.src, it.seed); if (it.planted) g = plant(g, it.planted, rnd) ?? plant(g, 'shuffled', rnd); picture(g, `${dir}/${nn(i)}.png`); key.push({ n: nn(i), ...it, ...measure(g) }); });
} else if (round === 'sense') {
  const items = []; for (const src of sources) for (const seed of shuffle(seeds.dungeon.slice()).slice(0, 10)) items.push({ src, seed });
  shuffle(items).forEach((it, i) => { const g = grid(it.src, it.seed); picture(g, `${dir}/${nn(i)}.png`); key.push({ n: nn(i), ...it, ...measure(g) }); });
} else if (round === 'pairs') {
  const items = [];
  for (const other of sources.filter(s => s !== 'bones')) for (let k = 0; k < 8; k++) { const a = seeds.dungeon[Math.floor(rnd() * 100)], b = seeds.dungeon[Math.floor(rnd() * 100)]; items.push({ left: 'bones', lseed: a, right: other, rseed: b }, { left: other, lseed: b, right: 'bones', rseed: a }); }
  shuffle(items).forEach((it, i) => {
    picture(grid(it.left, it.lseed), `${dir}/l.png`, 480); picture(grid(it.right, it.rseed), `${dir}/r.png`, 480);
    execFileSync('montage', [`${dir}/l.png`, `${dir}/r.png`, '-tile', '2x1', '-geometry', '+6+6', '-background', '#777', `${dir}/${nn(i)}.png`]); fs.unlinkSync(`${dir}/l.png`); fs.unlinkSync(`${dir}/r.png`);
    key.push({ n: nn(i), ...it });
  });
} else if (round === 'words') {
  const maker = extra, list = shuffle((seeds[maker] ?? seeds.dungeon).slice()).slice(0, 10);
  list.forEach((seed, i) => {
    if (sources.includes(maker)) picture(grid(maker, seed), `${dir}/${nn(i)}.jpg`);
    else save(top(load(`build/worlds/${maker}`, seed), 560, { plain: true }), `${dir}/${nn(i)}.jpg`);
    key.push({ n: nn(i), maker, seed });
  });
} else if (round === 'village') {
  const list = shuffle(seeds.village.slice()).filter(s => JSON.parse(fs.readFileSync(`build/worlds/village/${s}.json`)).track.length > 20).slice(0, 9), faults = ['', '', '', '', '', '', 'houses in the river', 'houses in the air', 'houses sunk'];
  const order = shuffle([...Array(9).keys()]);
  order.forEach((k, i) => {
    const w = load('build/worlds/village', list[k]), fault = faults[k];
    if (fault) {
      // Everything built is moved as one: onto the river (to its line, as far as the middle of the village lies from it), 5 m up, or 2 m down.
      const river = (w.lines.find(l => l.kind === 'river') ?? { points: [[0, 0, 0]] }).points, houses = w.things.filter(t => t.kind === 'house');
      const mx = houses.reduce((s, h) => s + h.pos[0], 0) / houses.length, mz = houses.reduce((s, h) => s + h.pos[2], 0) / houses.length;
      let best = river[0]; for (const p of river) if (Math.hypot(p[0] - mx, p[2] - mz) < Math.hypot(best[0] - mx, best[2] - mz)) best = p;
      const d = fault === 'houses in the river' ? [best[0] - mx, 0, best[2] - mz] : fault === 'houses in the air' ? [0, 5, 0] : [0, -2, 0];
      for (let t = 0; t < w.n; t++) if (w.c[t * 10 + 9] === 2 || w.c[t * 10 + 9] === 6) for (let v = 0; v < 3; v++) for (let a = 0; a < 3; a++) w.f[t * 10 + v * 3 + a] += d[a];
    }
    save(top(w, 480, { plain: true }), `${dir}/a.png`);
    const v = views(w, 480, 300);
    for (const n of ['start', 'goal', 'best']) save(v[n], `${dir}/${n}.png`);
    execFileSync('montage', [`${dir}/a.png`, `${dir}/start.png`, `${dir}/best.png`, `${dir}/goal.png`, '-tile', '4x1', '-geometry', '480x480+4+4', '-background', '#555', '-quality', '88', `${dir}/${nn(i)}.jpg`]);
    for (const n of ['a', 'start', 'goal', 'best']) fs.unlinkSync(`${dir}/${n}.png`);
    key.push({ n: nn(i), seed: list[k], planted: fault });
  });
}
fs.writeFileSync(`${out}/keys/${round}${extra ? '-' + extra : ''}.json`, JSON.stringify(key, null, 1));
console.log(`${round}: ${key.length} pictures in ${dir}`);
