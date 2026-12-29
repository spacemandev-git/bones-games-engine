// node tools/test/numbers.mjs [--save]: a dozen numbers of two untouched starters against those that this kind of machine had (numbers.json beside this file). Ends with 1 and names what got worse and by how much;
// with 75 when only times did, for tools/test.mjs then tries once more. Numbers are measured by turns while nobody builds (tools/agent/measure.mjs), three times each. A number is worse when it grew by more than
// 5 %, and by more than three times what it scattered by when it was kept. --save keeps today's, after a change that is meant to cost something and on a kind of machine that has none; a time that scatters by
// more than 10 % is not kept. A kind is system, processor and graphics card. No name of a machine goes in here.
import { execFileSync } from 'node:child_process'; import { readFileSync, writeFileSync } from 'node:fs'; import { cpus } from 'node:os'; import { pathToFileURL } from 'node:url'
const FILE = new URL('numbers.json', import.meta.url), GAMES = ['start_third', 'start_tiles'], SIZE = '1280x720'
/// What `tools/bones profile` says, and where: of a time the middle picture.
export const READ = { draws: /^([\d.]+)( [kM])? draws,/m, triangles: /, ([\d.]+)( [kM])? triangles,/, passes: /, (\d+) passes,/, 'heap allocations': /, (\d+) heap allocations /, 'ms of the processor': /^ *CPU frame +[\d.]+ +([\d.]+)/m, 'ms of the graphics card': /^ *GPU total +[\d.]+ +([\d.]+)/m }
export const read = (text, r) => { const m = r.exec(text); return m ? +m[1] * ({ ' k': 1e3, ' M': 1e6 }[m[2]] ?? 1) : undefined }
/** What got worse: [{ name, was, now, by, more }], `by` in percent, `more` what it may. `was` and `now` hold name: [number, spread in percent]. */
export const worse = (was, now) => Object.entries(was).flatMap(([name, [w, s]]) => { const n = now[name]?.[0], more = Math.max(5, 3 * s), by = n === undefined ? Infinity : w ? 100 * (n - w) / w : n ? Infinity : 0; return by > more ? [{ name, was: w, now: n, by, more }] : [] })

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const { measure, summary } = await import('../agent/measure.mjs'), { ROOT } = await import('../agent/core.mjs'), save = process.argv.includes('--save'), all = JSON.parse(readFileSync(FILE, 'utf8'))
  let card = ''; try { card = execFileSync('nvidia-smi', ['--query-gpu=name', '--format=csv,noheader'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim().split('\n')[0] } catch {}
  const kind = [`${process.platform} ${process.arch}`, cpus()[0]?.model.trim().replace(/^unknown$/, ''), card].filter(Boolean).join(', '), was = all[kind]
  if (!was && !save) { console.log(`no numbers are kept for this kind of machine (${kind}). When it is quiet: node tools/test/numbers.mjs --save`); process.exit(0) }
  for (const g of GAMES) execFileSync(process.execPath, ['tools/bones', 'build', g], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] })
  delete process.env.BONES_MEASURING  // tools/test.mjs has waited for its suites, but this one needs the turn for itself
  const m = await measure({ commands: GAMES.map(g => [process.execPath, 'tools/bones', 'profile', g, '--size', SIZE]), times: 3, ms: 900000, name: 'numbers', label: 'the numbers of the guard', cwd: ROOT, say: t => console.error(t) }).catch(e => { if (!e.refusal) throw e; console.log(e.message); process.exit(75) }), now = {}
  GAMES.forEach((g, k) => { for (const [n, r] of Object.entries(READ)) { const v = m.runs[k].map(x => read(x.out, r)); if (v.includes(undefined)) { console.error(`${g}: tools/bones profile says nothing about ${n}`); process.exit(1) } const s = summary(v); now[`${g}: ${n}`] = [s.mid, +s.spread.toFixed(1)] } })
  for (const [n, [v, s]] of Object.entries(now)) console.log(`${n.padEnd(40)}${String(+v.toPrecision(4)).padStart(9)}, scatters by ${s} %${was?.[n] ? `, was ${+was[n][0].toPrecision(4)}` : ''}`)
  if (save) {
    const kept = Object.fromEntries(Object.entries(now).filter(([n, [, s]]) => !(/: ms of /.test(n) && s > 10))); all[kind] = kept; writeFileSync(FILE, `{\n${Object.entries(all).sort().map(([k, l]) => `  ${JSON.stringify(k)}: {\n${Object.entries(l).map(([n, v]) => `    ${JSON.stringify(n)}: ${JSON.stringify(v)}`).join(',\n')}\n  }`).join(',\n')}\n}\n`)
    const left = Object.keys(now).filter(n => !(n in kept)); console.log(`kept for ${kind}${left.length ? `; left out, for they scatter too much: ${left.join(', ')}` : ''}`); process.exit(0)
  }
  const bad = worse(was, now); for (const b of bad) console.log(`WORSE ${b.name}: ${+b.was.toPrecision(4)} -> ${b.now === undefined ? 'nothing' : +b.now.toPrecision(4)}, ${Number.isFinite(b.by) ? `${b.by.toFixed(1)} % more` : 'more'} (it may be ${b.more.toFixed(1)} %)`)
  if (bad.length) console.log('Meant to be? node tools/test/numbers.mjs --save'); process.exit(!bad.length ? 0 : bad.every(b => /: ms of /.test(b.name)) ? 75 : 1)
}
