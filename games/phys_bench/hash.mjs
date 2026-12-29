// node games/phys_bench/hash.mjs [ticks]: the state hash after the mixed world, from the web build of phys_bench. No page, no GPU.
import { readFileSync } from 'node:fs'
const m = new WebAssembly.Module(readFileSync('build/web/phys_bench/game.wasm'))
const none = {}
for (const i of WebAssembly.Module.imports(m)) (none[i.module] ??= {})[i.name] = i.kind === 'memory' ? new WebAssembly.Memory({ initial: 512, maximum: 65536, shared: true }) : () => { throw new Error(`${i.name} is not there`) }
const e = new WebAssembly.Instance(m, none).exports
const n = BigInt(process.argv[2] ?? 600)
const t = performance.now()
const h = BigInt.asUintN(64, e.phys_hash(n))
console.log(`${h}`)
console.error(`${((performance.now() - t) / Number(n + 60n)).toFixed(2)} ms per tick`)
