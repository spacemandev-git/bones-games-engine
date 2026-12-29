// node games/blocks_test/same.mjs: are the blocks the same natively, for 1, 3 and 6 threads, and in wasm?
// Before it: tools/blood build blocks_test.main -o build/blocks_test && BONES_THREADS=0 tools/build-web.sh blocks_test
import { readFileSync } from 'node:fs'
import { execFile } from 'node:child_process'

if (process.argv[2] === 'wasm') {
  const m = new WebAssembly.Module(readFileSync('build/web/blocks_test/game.wasm')), none = {}
  for (const i of WebAssembly.Module.imports(m)) (none[i.module] ??= {})[i.name] = i.kind === 'memory' ? new WebAssembly.Memory({ initial: 512, maximum: 65536, shared: true }) : () => { throw new Error(`${i.name} is not there`) }
  const e = new WebAssembly.Instance(m, none).exports
  for (let id = 0n; id < 128n; id++) console.log(`${BigInt.asUintN(64, e.blocks_run(id))}`)
  process.exit(0)
}
const run = (exe, args, env = {}) => new Promise((done, fail) => execFile(exe, args, { env: { ...process.env, ...env } }, (e, out) => e ? fail(e) : done(out.trim().split('\n'))))
const [one, three, six, wasm] = await Promise.all([...[1, 3, 6].map(n => run('build/blocks_test', ['sums'], { BLOOD_THREADS: `${n}` })), run(process.execPath, [import.meta.filename, 'wasm'])])
let bad = one.length === 128 && !one.some(l => l.endsWith(': 0')) ? 0 : 1
for (const [i, line] of one.entries()) {
  for (const [name, got] of [['3 threads', three[i]], ['6 threads', six[i]], ['wasm', `${line.slice(0, line.lastIndexOf(' '))} ${wasm[i]}`]]) if (got !== line) { bad++; console.log(`DIFFERS ${line}, ${name}: ${got}`) }
}
console.log(bad ? `${bad} differ` : `${one.length} cases are the same with 1, 3 and 6 threads and in wasm`)
process.exit(bad ? 1 : 0)
