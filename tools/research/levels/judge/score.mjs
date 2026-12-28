#!/usr/bin/env node
// judge/score.mjs OUT (LJ_ROUND=judge2 for the second round): reads the judges' answers beside the kits and the key, and prints what they found. First of all: which judge may be used for which question.
import fs from 'node:fs'
const out = process.argv[2], ROUND = process.env.LJ_ROUND ?? 'judge', key = JSON.parse(fs.readFileSync(new URL(`../build/${ROUND}/key.json`, import.meta.url)))
const dirs = p => fs.readdirSync(out).filter(k => k.startsWith(p)).sort(), isBones = w => ['crypt', 'rogue', 'cave', 'ridge', 'platform', 'isle'].includes(w) || w.startsWith('new-'), sideOf = w => /ridge|platform|stage|supertux/.test(w)
const read = f => fs.readFileSync(f, 'utf8').split('\n').map(l => l.trim()).filter(l => l.startsWith('{')).map(l => { try { return JSON.parse(l) } catch { return null } }).filter(Boolean)
const answers = (kit) => fs.existsSync(`${out}/${kit}`) ? fs.readdirSync(`${out}/${kit}`).filter(f => /^answer-.*\.jsonl$/.test(f)).map(f => [f.slice(7, -6), read(`${out}/${kit}/${f}`)]) : []
const hard = a => a.can_win === false || (a.faults ?? []).some(f => ['cannot_win', 'unreachable_thing'].includes(f.kind)), kinds = a => (a.faults ?? []).map(f => f.kind)
const hit = (p, a) => p.fault === 'cannot_win' || p.fault === 'unreachable_thing' ? hard(a) : p.fault === 'unfair_start' ? kinds(a).includes('unfair_start') : kinds(a).some(k => ['no_structure', 'empty'].includes(k))
const res = { judges: {}, sense: {}, pairs: {}, oat: {} }
// ---- sense: the planted ones first.
for (const kit of dirs('sense-')) for (const [judge, rows] of answers(kit)) { const view = kit.includes('side') ? 'side' : 'top', J = res.judges[`${judge}/${view}`] ??= { planted: 0, found: 0, missed: [], sound: 0, false_alarm: 0, alarms: [], seen: 0 }
  for (const a of rows) { const k = key.sense[a.id]; if (!k) continue; J.seen++
    if (k.planted) { J.planted++; if (hit(k.planted, a)) J.found++; else J.missed.push(`${a.id}: ${k.planted.what}`) }
    else { const sound = k.count.won && !(k.count.things_off > 0) && !(k.count.traps > 0); if (sound) { J.sound++; if (hard(a)) { J.false_alarm++; J.alarms.push(`${a.id} (${k.who}): ${(a.faults ?? []).filter(f => ['cannot_win', 'unreachable_thing'].includes(f.kind)).map(f => f.what).join(' | ')}`) } }
      const S = res.sense[k.who] ??= {}; (S[judge] ??= []).push({ id: a.id, level: k.id, sense: a.sense, hard: hard(a), kinds: kinds(a), faults: a.faults ?? [], place: a.place }) } } }
for (const [name, J] of Object.entries(res.judges)) { J.ok = J.planted > 0 && J.found / J.planted >= 0.8 && J.false_alarm / Math.max(J.sound, 1) <= 0.1; console.log(`judge ${name}: found ${J.found} of ${J.planted} planted, false alarm on ${J.false_alarm} of ${J.sound} sound: ${J.ok ? 'USED' : 'NOT USED'}`); for (const m of J.missed) console.log('   missed', m); for (const m of J.alarms.slice(0, 6)) console.log('   alarm', m) }
const good = (judge, view) => res.judges[`${judge}/${view}`]?.ok
// ---- sense on the real ones, only by judges that passed.
console.log('\nsense (1..5), mean by maker; faults named by kind; only judges that passed')
const table = {}
for (const [who, S] of Object.entries(res.sense)) { const view = sideOf(who) ? 'side' : 'top', all = Object.entries(S).filter(([j]) => good(j, view)).flatMap(([, v]) => v); if (!all.length) continue
  const n = all.length, k = {}; for (const a of all) for (const x of new Set(a.kinds)) k[x] = (k[x] ?? 0) + 1
  table[who] = { n, sense: +(all.reduce((p, a) => p + (a.sense ?? 0), 0) / n).toFixed(2), kinds: k }; console.log(`  ${who.padEnd(14)} n=${n} sense ${table[who].sense}  ${Object.entries(k).map(([a, b]) => `${a} ${b}`).join(', ')}`) }
res.sense_table = table
// ---- pairs.
const P = {}
for (const kit of dirs('pairs-')) for (const [judge, rows] of answers(kit)) for (const a of rows) { const k = key.pairs[a.id]; if (!k || !['A', 'B'].includes(a.again)) continue
  const bones = isBones(k.A) ? 'A' : 'B', rival = bones === 'A' ? k.B : k.A, mine = bones === 'A' ? k.A : k.B, name = `${mine} v ${rival}`, q = P[name] ??= { votes: 0, bones: 0, left: 0, more: 0, by: {}, pairs: {}, why: [] }
  q.votes++; if (a.again === bones) q.bones++; if (a.again === 'A') q.left++; if (a.more_to_find === bones) q.more++; (q.by[judge] ??= [0, 0])[1]++; if (a.again === bones) q.by[judge][0]++; (q.pairs[k.pair] ??= []).push(a.again === bones ? 1 : 0); q.why.push({ judge, pair: k.pair, for: a.again === bones ? 'bones' : 'rival', sure: a.sure, why: a.why, fault_bones: bones === 'A' ? a.fault_A : a.fault_B, fault_rival: bones === 'A' ? a.fault_B : a.fault_A }) }
// Chance: the sign test on pairs (a pair counts for whoever has more of its votes; ties are left out), two-sided.
const binom = (k, n) => { let p = 0; const c = (n, r) => { let x = 1; for (let i = 1; i <= r; i++) x = x * (n - r + i) / i; return x }; for (let i = 0; i <= n; i++) if (c(n, i) <= c(n, k) + 1e-9) p += c(n, i) / 2 ** n; return Math.min(1, p) }
console.log('\npairs: judges prefer (votes for Bones of all votes; pairs won, lost, tied; chance by sign test on pairs)')
for (const [name, q] of Object.entries(P)) { let w = 0, l = 0, t = 0; for (const v of Object.values(q.pairs)) { const s = v.reduce((p, c) => p + c, 0); if (s * 2 > v.length) w++; else if (s * 2 < v.length) l++; else t++ } q.won = w; q.lost = l; q.tied = t; q.p = +binom(w, w + l).toFixed(3)
  console.log(`  ${name.padEnd(26)} ${q.bones}/${q.votes} votes; pairs ${w}-${l}-${t}; p=${q.p}; left side chosen ${q.left}/${q.votes}; more to find: Bones ${q.more}/${q.votes}; by judge ${Object.entries(q.by).map(([j, v]) => `${j} ${v[0]}/${v[1]}`).join(' ')}`) }
res.pairs = P
// ---- oatmeal.
console.log('\noatmeal: found by the sentence, of ten (chance 1); "alike" 1..5 from who wrote the sentences')
for (const who of dirs('oat-').filter(k => k.endsWith('-say')).map(k => k.slice(4, -4))) { const says = answers(`oat-${who}-say`), say = says[0], find = answers(`oat-${who}-find`)[0]; if (!say) continue
  const alike = say[1].find(a => a.id === 'ALL'); const o = res.oat[who] = { alike: alike?.alike, why: alike?.why, sentences: say[1].filter(a => a.id !== 'ALL').map(a => ({ level: key.oat[a.id]?.id, sentence: a.sentence })) }
  o.alike_all = Object.fromEntries(says.map(([j, rows]) => [j, rows.find(a => a.id === 'ALL')?.alike])); o.why_all = Object.fromEntries(says.map(([j, rows]) => [j, rows.find(a => a.id === 'ALL')?.why]))
  const of = new URL(`../build/${ROUND}/order-${who}.json`, import.meta.url); if (find && fs.existsSync(of)) { const order = JSON.parse(fs.readFileSync(of)); o.found = find[1].filter(a => key.oat[a.id]?.id === order[a.n - 1]).length; o.of = order.length }
  console.log(`  ${who.padEnd(14)} found ${o.found ?? '-'} of ${o.of ?? '-'}; alike ${JSON.stringify(o.alike_all)}`) }
fs.writeFileSync(new URL(`../build/${ROUND}/result.json`, import.meta.url), JSON.stringify(res, null, 1))
