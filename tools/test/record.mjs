// node tools/test/record.mjs: records a little of a game with the command of docs/WORLD_DATA.md, checks it, plays it again and compares.
import { spawnSync } from 'node:child_process'
import { readFileSync, rmSync } from 'node:fs'
const out = 'build/test/record', again = 'build/test/record_again', t0 = Date.now()
const clean = () => { for (const d of [out, again]) rmSync(d, { recursive: true, force: true }) }
function run(...args) {
  const r = spawnSync('tools/bones', ['record', ...args], { encoding: 'utf8', timeout: 100000 }), text = r.stdout + r.stderr
  if (r.status !== 0) { console.error(`tools/bones record ${args.join(' ')} ended with ${r.status ?? r.signal}:\n${text.slice(-3000)}`); clean(); process.exit(1) }
  return text
}
const fail = why => { console.error(why); clean(); process.exit(1) }
clean()
run('show_neon', '--episodes', '2', '--length', '2', '--size', '128x128', '--layers', 'rgb,depth,ids,classes,normals,flow', '--jobs', '2', '--out', out)
const list = d => readFileSync(`${d}/episodes.jsonl`, 'utf8').trim().split('\n').map(l => JSON.parse(l)).sort((a, b) => a.id < b.id ? -1 : 1)
const first = list(out)
if (first.length !== 2 || first.some(e => e.frames < 20)) fail(`not two whole episodes: ${JSON.stringify(first.map(e => [e.id, e.frames]))}`)
run('--again', out, '--out', again)
const second = list(again), last = e => JSON.stringify(e.hash)
for (const [i, e] of first.entries()) if (!second[i] || second[i].id !== e.id || last(second[i]) !== last(e)) fail(`${e.id} went another way when it was played again`)
const said = run('--check', out, '--with', again)
if (!/no fault/.test(said)) fail(said)
console.log(`ok: ${first.reduce((n, e) => n + e.frames, 0)} pictures recorded, played again and checked in ${((Date.now() - t0) / 1000).toFixed(0)} s\n${said.trim()}`)
clean()
