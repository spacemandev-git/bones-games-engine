// node tools/research/worlds/seeds.mjs: the seeds of every maker, drawn before any world was looked at and never picked afterwards.
//   Seed k of a maker is the first 31 bits of SHA-256("bones worlds judge 0.9 / MAKER / k"), plus one. Written to seeds.json beside this file.
import crypto from 'node:crypto';
import fs from 'node:fs';
export const ROUND = process.env.WORLDS_ROUND ?? 'round 2';
export const MAKERS = { dungeon: 100, dungeon2: 60, village: 100, castle: 100, house: 120, harbour: 100, station: 100, isle: 100, land: 100, endless: 100, city: 100, plan: 100, scene: 100 };
export function seedsOf(maker, n) { const out = []; for (let k = 0; k < n; k++) out.push((crypto.createHash('sha256').update(`bones worlds judge 0.9 ${ROUND} / ${maker} / ${k}`).digest().readUInt32BE(0) >>> 1) + 1); return out; }
if (import.meta.url === `file://${process.argv[1]}`) {
  const all = {}; for (const [m, n] of Object.entries(MAKERS)) all[m] = seedsOf(m, n);
  fs.writeFileSync(new URL('./seeds-2.json', import.meta.url), JSON.stringify(all, null, 1).replace(/\n  /g, ' ').replace(/\n \]/g, ']') + '\n');
  console.log(Object.entries(all).map(([m, s]) => `${m}: ${s.length}, first ${s[0]}`).join('\n'));
}
