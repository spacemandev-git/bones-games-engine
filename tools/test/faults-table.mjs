// node tools/test/faults-table.mjs [--from=300] [--open] FILE…: tables in Markdown from the rows of tools/test/faults.mjs. Files with the same tests are put together.
// For every test of 300 ms or more: how many faults were in functions it runs, how many it noticed, how many no other test noticed (alone), how many no test under 300 ms
// noticed, and the cheapest set of quicker tests that notices the same. Then groups of tests that ask the same of many (their titles differ in the first word), and the
// cheapest set of tests that notices all that was noticed. `--open` lists the faults that some test ran and none noticed.
import { readFileSync } from 'node:fs'
const args = process.argv.slice(2), from = +(args.find(a => a.startsWith('--from='))?.slice(7) ?? 300), files = args.filter(a => a[0] !== '-')
const ms = new Map(), rows = new Map()
for (const f of files) { let titles = []; for (const l of readFileSync(f, 'utf8').split('\n').filter(Boolean)) { const r = JSON.parse(l), names = a => a?.map(i => titles[i]) ?? null
  if (r.tests) { titles = r.tests.map(t => t[0]); for (const [t, n] of r.tests) if (!ms.has(t)) ms.set(t, n) } else if (r.id) rows.set(r.id, { ...r, by: new Set(names(r.by)), reached: r.reached && new Set(names(r.reached)), late: new Set(names(r.late)) }) } }
const all = [...rows.values()], counted = all.filter(r => /caught|none/.test(r.result)), caught = counted.filter(r => r.result === 'caught'), n = k => all.filter(r => r.result === k).length, sec = x => (x / 1000).toFixed(1), quick = t => ms.get(t) < from
const catches = t => caught.filter(r => r.by.has(t)), short = t => t.length > 90 ? t.slice(0, 88) + '…' : t
/// A cheap set of these tests that notices all of these faults, as far as they can: always the one that brings most for its time, and at the end without those that turned out to be spare.
function cover(faults, tests) {
  let left = faults.filter(r => tests.some(t => r.by.has(t))); const set = [], can = left
  while (left.length) { let best = null, most = -1; for (const t of tests) { const k = left.filter(r => r.by.has(t)).length / (ms.get(t) + 5); if (k > most) { most = k; best = t } } set.push(best); left = left.filter(r => !r.by.has(best)) }
  for (const t of [...set].sort((a, b) => ms.get(b) - ms.get(a))) if (can.every(r => set.some(u => u !== t && r.by.has(u)))) set.splice(set.indexOf(t), 1)
  return { set, missed: faults.length - can.length }
}
const sum = ts => ts.reduce((n, t) => n + ms.get(t), 0), tests = [...ms.keys()].sort((a, b) => ms.get(b) - ms.get(a))
console.log(`${ms.size} tests, ${sec(sum(tests))} s. ${counted.length} faults counted: ${caught.length} caught (${caught.filter(r => r.by.size === 1).length} by one test alone, ${caught.filter(r => [...r.by].every(t => !quick(t))).length} by no test under ${from} ms, ${caught.filter(r => r.late.size && r.late.size === r.by.size).length} only by running out of time), ${n('none')} by none. Not counted: ${n('unrun')} in functions no test runs, ${n('unbuilt')} that do not compile.\n`)
console.log(`| Test | ms | faults it ran into | caught | alone | none under ${from} ms | quicker tests that catch the same |\n| --- | ---: | ---: | ---: | ---: | ---: | --- |`)
for (const t of tests.filter(t => !quick(t))) { const c = catches(t), { set, missed } = cover(c, tests.filter(u => ms.get(u) < ms.get(t)))
  console.log(`| ${short(t)} | ${ms.get(t)} | ${counted.filter(r => r.reached?.has(t)).length} | ${c.length} | ${c.filter(r => r.by.size === 1).length} | ${c.filter(r => [...r.by].every(u => !quick(u))).length} | ${!c.length ? '' : `${set.length} (${sec(sum(set))} s)${set.length < 4 ? ': ' + set.map(short).join('; ') : ''}${missed ? `, but ${missed} missed` : ''}`} |`) }
const groups = Map.groupBy(tests, t => t.replace(/^([\w]+\.)\w+ /, '$1… '))
console.log('\n| Group | tests | s | caught | by no test outside | members that catch all the group does |\n| --- | ---: | ---: | ---: | ---: | --- |')
for (const [g, ts] of groups) if (ts.length >= 5) { const c = caught.filter(r => ts.some(t => r.by.has(t))), { set } = cover(c, ts); console.log(`| ${g} | ${ts.length} | ${sec(sum(ts))} | ${c.length} | ${c.filter(r => [...r.by].every(t => ts.includes(t))).length} | ${set.map(t => `${t.split('.')[1].split(' ')[0]} ${catches(t).length}`).join(', ')} (${sec(sum(set))} s) |`) }
const { set } = cover(caught, tests); console.log(`\nThe cheapest set found that catches all ${caught.length}: ${set.length} tests, ${sec(sum(set))} s of ${sec(sum(tests))} s.\n`)
for (const t of set.sort((a, b) => ms.get(b) - ms.get(a))) console.log(`- ${ms.get(t)} ms ${t}: ${catches(t).length}, alone ${catches(t).filter(r => r.by.size === 1).length}`)
if (args.includes('--open')) { console.log('\nCaught by no test:\n'); for (const r of counted.filter(r => r.result === 'none')) console.log(`- ${r.at} ${r.fn || '(table)'}, ${r.kind}: \`${r.was || 'start'}\` → \`${r.now || 'gone'}\` in \`${r.line.slice(0, 110)}\` (run by ${r.reached?.size ?? '?'} tests)`) }
