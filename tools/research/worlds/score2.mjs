// node tools/research/worlds/score2.mjs pairs KEY.json ANSWERS.txt...: what the judges of the second round chose, against the key that they never saw.
//   Old against new: how often the new one was preferred, whether a pair got the same answer both ways round, how often the upper row won, what was called broken.
//   Planted pairs: was the spoilt side called broken, and the sound one preferred?
import fs from 'node:fs';
const [mode, keyFile, ...files] = process.argv.slice(2);
const key = mode === 'pairs' ? JSON.parse(fs.readFileSync(keyFile)).filter(k => k.n) : [];
for (const f of mode === 'pairs' ? files : []) {
  const ans = {}; for (const l of fs.readFileSync(f, 'utf8').split('\n')) { const m = l.match(/^\s*(\d\d)\s*\|\s*broken:\s*(none|A|B|both)[^|]*\|\s*prefer:\s*(A|B)/i); if (m) ans[m[1]] = { broken: m[2], prefer: m[3].toUpperCase() }; }
  let n = 0, neu = 0, upper = 0, plantedSeen = 0, plantedOf = 0, soundPreferred = 0, soundCalled = 0, oldBroken = 0, newBroken = 0; const bySeed = {};
  for (const k of key) {
    const a = ans[k.n]; if (!a) { console.log(`${f}: no answer for ${k.n}`); continue; }
    const side = (s) => a.broken === 'both' || a.broken === s;
    if (k.fault) { plantedOf++; const p = k.a === 'planted' ? 'A' : 'B', s = p === 'A' ? 'B' : 'A'; if (side(p)) plantedSeen++; if (a.prefer === s) soundPreferred++; if (side(s)) soundCalled++; continue; }
    n++; const chose = a.prefer === 'A' ? k.a : k.b; if (chose === 'new') neu++; if (a.prefer === 'A') upper++;
    (bySeed[k.seed] ??= []).push(chose);
    if (side(k.a === 'old' ? 'A' : 'B')) oldBroken++; if (side(k.a === 'new' ? 'A' : 'B')) newBroken++;
  }
  const pairs = Object.values(bySeed), same = pairs.filter(p => p.length === 2 && p[0] === p[1]).length, newBoth = pairs.filter(p => p.length === 2 && p[0] === 'new' && p[1] === 'new').length, oldBoth = pairs.filter(p => p.length === 2 && p[0] === 'old' && p[1] === 'old').length;
  console.log(`${f}: new preferred in ${neu} of ${n} showings; ${pairs.length} pairs: new both ways ${newBoth}, old both ways ${oldBoth}, turned with the order ${pairs.length - same}; upper row chosen ${upper} of ${n}; called broken: old ${oldBroken}, new ${newBroken} of ${n} each; planted: seen ${plantedSeen} of ${plantedOf}, sound side preferred ${soundPreferred} of ${plantedOf}, sound side called broken ${soundCalled}`);
}
// node tools/research/worlds/score2.mjs floors KEY.json ANSWERS.txt...: Bones' new floors against each other source, as bare plans.
if (mode === 'floors') {
  const key = JSON.parse(fs.readFileSync(keyFile));
  for (const f of files) {
    const ans = {}; for (const l of fs.readFileSync(f, 'utf8').split('\n')) { const m = l.match(/^\s*(\d\d)\s*\|\s*(A|B)\b/); if (m) ans[m[1]] = m[2]; }
    const by = {}; let left = 0, n = 0;
    for (const k of key) { const a = ans[k.n]; if (!a) continue; n++; if (a === 'A') left++; const other = k.left === 'bones' ? k.right : k.left, bones = (a === 'A') === (k.left === 'bones'); const o = by[other] ??= { bones: 0, n: 0, pairs: {} }; o.n++; if (bones) o.bones++; (o.pairs[[k.left === 'bones' ? k.lseed : k.rseed, k.left === 'bones' ? k.rseed : k.lseed].join('/')] ??= []).push(bones); }
    console.log(`${f}: left chosen ${left} of ${n}`);
    for (const [o, v] of Object.entries(by)) { const p = Object.values(v.pairs); console.log(`  new Bones against ${o}: chosen in ${v.bones} of ${v.n} showings; of ${p.length} pairs Bones both ways ${p.filter(x => x.length === 2 && x[0] && x[1]).length}, the other both ways ${p.filter(x => x.length === 2 && !x[0] && !x[1]).length}, turned ${p.filter(x => x.length === 2 && x[0] !== x[1]).length}`); }
  }
}
// node tools/research/worlds/score2.mjs sense KEY.json ANSWERS.txt...: marks and faults by source.
if (mode === 'sense') {
  const key = JSON.parse(fs.readFileSync(keyFile));
  for (const f of files) {
    const ans = {}; for (const l of fs.readFileSync(f, 'utf8').split('\n')) { const m = l.match(/^\s*(\d\d)\s*\|\s*(sound|faulty)\s*\|\s*(\d)/i); if (m) ans[m[1]] = { faulty: m[2].toLowerCase() === 'faulty', mark: +m[3] }; }
    const by = {}; for (const k of key) { const a = ans[k.n]; if (!a) continue; const o = by[k.src] ??= { n: 0, sum: 0, faulty: 0, marks: [] }; o.n++; o.sum += a.mark; o.marks.push(a.mark); if (a.faulty) o.faulty++; }
    console.log(f); for (const [s, v] of Object.entries(by)) console.log(`  ${s}: mark ${(v.sum / v.n).toFixed(1)} (${v.marks.sort().join('')}), called faulty ${v.faulty} of ${v.n}`);
  }
}
// node tools/research/worlds/score2.mjs oat KEY.json FOUND.txt: how many of ten sentences led back to their place.
if (mode === 'oat') {
  const key = JSON.parse(fs.readFileSync(keyFile)); let right = 0, sure = 0, sureRight = 0; const wrong = [];
  for (const l of fs.readFileSync(files[0], 'utf8').split('\n')) { const m = l.match(/^\s*(\d\d)\s*\|\s*([A-J])\s*\|\s*(SURE|GUESS)/i); if (!m) continue; const k = key.find(x => x.seen === m[1]); const ok = k.find === m[2]; if (ok) right++; else wrong.push(m[1]); if (/sure/i.test(m[3])) { sure++; if (ok) sureRight++; } }
  console.log(`${files[0]}: ${right} of 10 found again; sure of ${sure}, of those right ${sureRight}; wrong: ${wrong.join(' ') || 'none'}`);
}
