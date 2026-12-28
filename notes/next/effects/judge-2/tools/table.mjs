// table.mjs: joins the blind marks with their keys and the first verdict's marks into one table.
import fs from 'node:fs'
const [verdict, ...batches] = process.argv.slice(2)
const first = {}
for (const l of fs.readFileSync(verdict, 'utf8').split('\n')) { const m = l.match(/^\| `(\w+)` \| (\d+) \|/); if (m) first[m[1]] = m[2] }
const rows = {}
for (const b of batches) {
  const marks = {}
  for (const l of fs.readFileSync(`marks-${b}.tsv`, 'utf8').trim().split('\n')) { const [c, m, n] = l.split('\t'); marks[c] = [m, n] }
  for (const l of fs.readFileSync(`blind/${b}-key.tsv`, 'utf8').trim().split('\n')) { const [c, s, e] = l.split('\t'); (rows[e] ??= {})[s] = marks[c] }
}
const names = Object.keys(rows).sort((a, b) => rows[a].new[0] - rows[b].new[0] || a.localeCompare(b))
console.log('| Effect | First verdict | Before, blind | Now, blind | The one thing against it now |\n| --- | --- | --- | --- | --- |')
let so = 0, sn = 0
for (const e of names) { const r = rows[e]; so += +r.old[0]; sn += +r.new[0]
  console.log(`| \`${e}\` | ${first[e] ?? ''} | ${r.old[0]} | ${r.new[0]} | ${r.new[1]} |`) }
console.error(names.length, 'effects; mean before', (so / names.length).toFixed(2), 'now', (sn / names.length).toFixed(2))
