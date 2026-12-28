// seed k of a set: first 31 bits of SHA-256("bones town make 0.9 / SET / MAKER / k"), plus one
import crypto from 'node:crypto';
const [set, maker, n] = process.argv.slice(2);
for (let k = 0; k < +n; k++) console.log((crypto.createHash('sha256').update(`bones town make 0.9 / ${set} / ${maker} / ${k}`).digest().readUInt32BE(0) >>> 1) + 1);
