// Runs scenarios of games/same natively and in wasm and compares their hashes: see tools/same.sh.
import { readFileSync } from 'node:fs'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { availableParallelism } from 'node:os'
import { createHash } from 'node:crypto'

// A long run, in ticks, for those that live on in a game: wasm memory only grows, so it tells the most ever held.
const LONG = { litter: 200000, net: 200000, seq: 200000, traffic: 200000, sprite: 200000, logic: 200000, anim: 200000, vehicle: 100000, town_crowd: 50000, water: 20000, nav: 20000, rubble: 20000, cloth: 10000, woods: 20000 }
const HOWS = ['plain', 'fresh', 'back']
// Those that make one large thing per tick, and those that cost most.
const TICKS = { heap: 120, arena: 60, rubble: 300, logic: 1260, water: 320, nav: 200, terrain: 9, town: 9, city: 10, foliage: 8, model: 4, mixer: 8, draw: 6, dungeon: 10, pieces: 12, levels: 48, worlds: 5, pixels: 20, endless: 8 }

function wasm(name, how, ticks, every) {
  const m = new WebAssembly.Module(readFileSync('build/web/same/game.wasm'))
  // The file that players get brings no memory of its own, so that threads can share it. Here nobody helps: one thread does it all.
  const given = {}, memory = new WebAssembly.Memory({ initial: 512, maximum: 65536, shared: true })
  for (const i of WebAssembly.Module.imports(m)) (given[i.module] ??= {})[i.name] = i.kind === 'memory' ? memory : () => { throw new Error(`${i.name} is not there`) }
  const e = new WebAssembly.Instance(m, given).exports
  e.__wasm_call_ctors?.()
  const nameOf = id => { let s = ''; for (let i = 0n, c; (c = e.same_name(id, i)); i++) s += String.fromCharCode(Number(c)); return s }
  let id = 0n
  while (nameOf(id) !== name) if (nameOf(id++) === '') throw new Error(`no scenario called ${name}`)
  const run = n => { const t = performance.now(); const h = e.same_run(id, BigInt(HOWS.indexOf(how)), BigInt(n), BigInt(every)); return [h, performance.now() - t] }
  const [h0, setup] = run(0)
  e.same_drop(h0)
  const [h, all] = run(ticks)
  for (let i = 0; i <= Math.floor(ticks / every); i++) console.log(`${i * every} ${BigInt.asUintN(64, e.same_at(h, BigInt(i)))}`)
  console.error((all - setup) / Math.max(ticks, 1), (e.memory ?? memory).buffer.byteLength)
}
const args = process.argv.slice(2)
if (args[0] === 'wasm') { wasm(args[1], args[2], +args[3], +args[4]); process.exit(0) }

const flag = (n, d) => { const i = args.indexOf(`--${n}`); return i < 0 ? d : +args.splice(i, 2)[1] }
const ticks = flag('ticks', 0), times = flag('time', 0)
const runs = [['1 thread', 1, 'plain'], ['3 threads', 3, 'plain'], ['all threads', 0, 'plain'], ['wasm', -1, 'plain'],
  ['saved and loaded', 0, 'fresh'], ['rolled back', 1, 'back'], ['wasm rolled back', -1, 'back']].filter(r => !times || r[2] === 'plain' && r[1] !== 3)
const start = (threads, name, how, n, every) => new Promise(done => {
  const a = [name, how, `${n}`, `${every}`]
  const p = threads < 0 ? spawn(process.execPath, [fileURLToPath(import.meta.url), 'wasm', ...a]) : spawn('build/same', a, { env: { ...process.env, BLOOD_THREADS: `${threads}` } })
  let out = '', err = ''
  p.stdout.on('data', d => out += d)
  p.stderr.on('data', d => err += d)
  p.on('close', code => done({ lines: out.trim().split('\n'), ms: parseFloat(err), held: +err.trim().split(' ')[1], code, err }))
})
const long = flag('long', 0)
const names = args.length ? args : (await new Promise(done => { let s = ''; const p = spawn('build/same', []); p.stdout.on('data', d => s += d); p.on('close', () => done(s.trim().split('\n'))) }))
const jobs = names.flatMap(name => runs.map(run => ({ name, run })))
// Side by side, but one at a time when the clock matters.
let next = 0
const work = async () => {
  while (next < jobs.length) {
    const j = jobs[next++], n = ticks || TICKS[j.name] || 600
    // A rolled back tick costs four, so those runs go a quarter of the way.
    j.got = await start(j.run[1], j.name, j.run[2], j.run[2] === 'back' ? Math.max(1, n >> 2) : n, Math.max(1, Math.floor(n / 60)))
    const mine = jobs.filter(k => k.name === j.name)
    if (mine.every(k => k.got)) report(j.name, mine)
  }
}
let bad = 0
if (long) {
  const left = args.length ? args : Object.keys(LONG)
  await Promise.all([0, 1, 2, 3].map(async () => {
    for (let name; (name = left.shift());) {
      const n = LONG[name], a = await start(-1, name, 'plain', n >> 2, n >> 5), b = await start(-1, name, 'plain', n, n >> 3)
      const ok = a.code === 0 && b.code === 0 && b.held <= a.held * 1.1 + 1e6
      bad += ok ? 0 : 1
      console.log(`${ok ? 'steady ' : 'GROWS  '} ${name.padEnd(12)} ${n} ticks, ${(a.held / 1e6).toFixed(1)} MB after a quarter, ${(b.held / 1e6).toFixed(1)} MB at the end, ${a.ms.toFixed(2)} and ${b.ms.toFixed(2)} ms per tick${ok ? '' : `\n        ${a.err}${b.err}`}`)
    }
  }))
  process.exit(bad ? 1 : 0)
}
function report(name, mine) {
  const first = mine[0].got, notes = []
  for (const j of mine) {
    if (j.got.code !== 0) { notes.push(`${j.run[0]} stopped: ${j.got.err.trim().split('\n').slice(0, 6).join(' | ')}`); continue }
    const i = j.got.lines.findIndex((l, k) => l !== first.lines[k])
    if (i >= 0) notes.push(`${j.run[0]} differs from 1 thread after tick ${first.lines[Math.max(i - 1, 0)].split(' ')[0]}, by tick ${j.got.lines[i].split(' ')[0]}`)
  }
  if (new Set(first.lines.map(l => l.split(' ')[1])).size < 2) notes.push('the hash never changes')
  bad += notes.length ? 1 : 0
  console.log(`${notes.length ? 'DIFFERS' : 'same   '} ${name.padEnd(12)} ${createHash('sha256').update(first.lines.join()).digest('hex').slice(0, 12)} ${mine.filter(j => j.run[2] === 'plain').map(j => `${j.run[0]} ${j.got.ms.toFixed(2)} ms`).join(', ')}`)
  for (const n of notes) console.log(`        ${n}`)
}
await Promise.all(Array.from({ length: times ? 1 : Math.max(2, availableParallelism() >> 1) }, work))
process.exit(bad ? 1 : 0)
