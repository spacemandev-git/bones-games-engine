// node games/phys_bench/world.mjs [COUNT [ROUNDS]]: milliseconds a tick of large flat worlds (world.blood) in the web build of phys_bench. No page, no GPU.
// The time of a run less that of one without ticks; the middle of several rounds, in turns over the cases.
import { readFileSync } from 'node:fs'
const file = process.env.WASM ?? 'build/web/phys_bench/game.wasm', n = +(process.argv[2] ?? 100000), rounds = +(process.argv[3] ?? 5), ticks = Math.max(10, Math.round(4e6 / n))
const m = new WebAssembly.Module(readFileSync(file))
// A memory of its own for every run: a second run in a used one would not begin from nothing.
const imports = () => { const o = {}; for (const i of WebAssembly.Module.imports(m)) (o[i.module] ??= {})[i.name] = i.kind === 'memory' ? new WebAssembly.Memory({ initial: 256, maximum: 65536, shared: true }) : () => { throw new Error(`${i.name} is not there`) }; return o }
const cases = ['move', 'few', 'holes', 'list', 'swap', 'mixed', 'marks', 'kin'], took = cases.map(() => []), sums = []
const run = (c, t) => { const e = new WebAssembly.Instance(m, imports()).exports, t0 = performance.now(), sum = BigInt.asUintN(64, e.world_run(BigInt(c), BigInt(n), BigInt(t))); return [performance.now() - t0, sum] }
for (let r = 0; r < rounds; r++) for (let c = 0; c < cases.length; c++) { const [empty] = run(c, 0), [all, sum] = run(c, ticks); took[c].push((all - empty) / ticks); sums[c] = sum }
for (let c = 0; c < cases.length; c++) { took[c].sort((a, b) => a - b); console.log(`${cases[c]} ${n}: middle ${took[c][rounds >> 1].toFixed(4)} ms, best ${took[c][0].toFixed(4)}; sum ${sums[c]}`) }
