// tools/site-features.mjs [--check]: reads site/features.tsv, the one list of what Bones can do, for tools/site-cards.mjs, which writes it into the page.
// --check says which rows have no proof any more. A new feature is a new line there, and nothing else: its version makes it appear under "what came when" too.
//
// A line that begins with @ opens a group: @key | what the reader wants to do | one sentence about it | other words that people search it by.
// Every other line is a feature, with tabs between: name | what it does for somebody who makes a game | since | proof | number and its condition | picture | on the page of 0.9.0 (yes, part, no) | guide | limit.
//   since    the public version it came with (0.2 was the first, so what 0.1 had says 0.2); "0.2, better in 0.9" for what became much better later
//   proof    FILE "words that stand in it": the words are looked up, so a proof that has gone is found (a line number would move)
//   picture  the name of a file in site/img, or "demo NAME" for a demo of the page, or -
//   guide    a file of the repository, with #heading, to read more
import { existsSync, readFileSync } from 'node:fs'; import { fileURLToPath } from 'node:url'
export const FILE = 'site/features.tsv'
const slug = s => s.replace(/`/g, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').trim().toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s/g, '-')
export function read(text = readFileSync(FILE, 'utf8')) {
  const groups = []
  for (const [i, line] of text.split('\n').entries()) {
    if (!line.trim() || line.startsWith('#')) continue
    if (line.startsWith('@')) { const [key, name, about, words] = line.slice(1).split('|').map(s => s.trim()); if (!words) throw Error(`${FILE}:${i + 1}: a group wants a key, a name, a sentence and words to search by`); groups.push({ key, name, about, words, rows: [] }); continue }
    const f = line.split('\t').map(s => s.trim()); if (f.length !== 9) throw Error(`${FILE}:${i + 1}: ${f.length} fields and not 9: ${f[0]}`)
    const [name, what, since, proof, number, shows, before, guide, limit] = f.map(s => s === '-' ? '' : s)
    groups.at(-1).rows.push({ line: i + 1, name, what, since, proof, number, shows, before, guide, limit })
  }
  return groups
}
/** The picture of a row: its name, the file a thumb is made of, and where the page finds the whole one. */
export const picture = r => { const id = /^demo (\w+)$/.exec(r.shows)?.[1]; return id ? { name: id, small: `site/demo/${id}/small.webp`, page: `demo/${id}/still.webp` } : { name: r.shows, small: `site/img/${r.shows}.webp`, page: `img/${r.shows}.webp` } }
/** What is wrong with the table, a sentence each. */
export function faults(groups = read()) {
  const bad = [], seen = new Map(), files = new Map(), of = f => { if (!files.has(f)) files.set(f, existsSync(f) ? readFileSync(f, 'utf8') : null); return files.get(f) }, flat = s => s.replace(/[\s*`>|]+/g, ' ')
  for (const g of groups) for (const r of g.rows) {
    const say = t => bad.push(`${FILE}:${r.line}: ${r.name}: ${t}`)
    if (seen.has(r.name)) say(`stands in line ${seen.get(r.name)} too`); seen.set(r.name, r.line)
    if (!/^0\.\d+(\.\d+)?(, better in 0\.\d+)?$/.test(r.since)) say(`since "${r.since}"`)
    const p = /^(\S+) "(.+)"$/.exec(r.proof); if (!p) say('no proof'); else if (of(p[1]) === null) say(`there is no ${p[1]}`); else if (!flat(of(p[1])).includes(flat(p[2]))) say(`${p[1]} does not say "${p[2]}" any more`)
    if (r.shows && !existsSync(picture(r).small)) say(`there is no picture ${r.shows}`)
    const [f, at] = r.guide.split('#'); if (!f || !existsSync(f)) say(`no guide ${f}`); else if (at && !(of(f).split('\n').filter(l => /^#+ /.test(l)).some(l => slug(l.replace(/^#+ /, '')) === at) || of(f).includes(`id="${at}"`))) say(`${f} has no heading #${at}`)
  }
  return bad
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const g = read(), bad = faults(g), rows = g.flatMap(x => x.rows); for (const b of bad) console.error(b)
  console.log(`${rows.length} features in ${g.length} groups, ${rows.filter(r => r.shows).length} with a picture, ${rows.filter(r => r.before === 'no').length} that the page of 0.9.0 did not have${bad.length ? `; ${bad.length} to mend` : ''}`); process.exit(bad.length ? 1 : 0)
}
