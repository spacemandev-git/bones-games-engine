// node games/ruin_demo/hash.mjs [ticks]: the number `HASH=ticks build/ruin_demo` prints, from the web build of ruin_demo. No page, no GPU.
import { readFileSync } from 'node:fs'
const m = new WebAssembly.Module(readFileSync('build/web/ruin_demo/game.wasm'))
const none = {}
for (const i of WebAssembly.Module.imports(m)) (none[i.module] ??= {})[i.name] = () => { throw new Error(`${i.name} is not there`) }
const e = new WebAssembly.Instance(m, none).exports
const n = +(process.argv[2] ?? 600), t = performance.now()
console.log(`${BigInt.asUintN(64, e.ruin_hash(n))}`)
console.error(`${((performance.now() - t) / n).toFixed(2)} ms per tick`)
