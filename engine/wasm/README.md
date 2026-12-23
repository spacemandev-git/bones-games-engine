# wasm

A small machine for WebAssembly, written in Blood. It runs grafts (mods): code of strangers, inside a game, natively and inside a browser build.
The same file with the same calls gives the same bits, the same budget used and the same faults on every machine. It knows nothing of games; `graft` builds on it.

```blood
let code = wasm.Code.load(bytes, wasm.Limits { pages: 64 })?      // read, checked and translated once; else a Fault: text, function, byte of the file
let m = wasm.Machine.new(move code)                               // memory, globals, table; `code.clone()` first for a second machine
let s = m.begin(100_000)                                          // once, before the first call: what the module starts with

let s = m.start("on_event", [.I32(1), .F32(0.5)], 200_000)        // or `m.call(func, …)` with a number from `m.code.find(name)`
loop { match s {
    .Done(values) => break                                        // the machine is free again
    .Ask(a) => s = m.answer(reply(a.import, a.values), 0)         // a call into the host: `m.code.imports[a.import]` has its name and types
    .Tired => { m.stop(); break }                                 // or `s = m.go_on(more)`
    .Broken(fault) => { say(fault.show()); break }                // "divides by zero, in on_event (byte 1234)"
} }

m.read(at, n)  m.write(at, bytes)                                 // memory, also while it asks; `.None` and `false` outside of it
let now = m.mark(); … m.back(now); m.forget(now)                  // rollback: only blocks of 4 KB that changed are kept
let bytes = m.save(); other.load(bytes)?; m.hash()                // between calls
```

- **Budget.** Counted in instructions of the original code. A budget is looked at where a loop turns back and where a function is called, so a call can use a little more
  than it was given; `m.used()` is exact. `answer` and `go_on` add to what is left. What takes longer than an instruction costs more: one for every 16 bytes copied or filled,
  4 values a jump or call hands on, 16 variables of a called function, 16 entries of the table when it changes; 500 for each block of 4 KB of memory a call changes, 4096 for a new page.
- **Limits.** `wasm.Limits` holds what a game may choose: `pages` of 64 KB (256), `blocks` of 4 KB one call may change (1024), `depth` of calls (1024), `places` for variables (131072),
  entries of the `table` (65536), `size` of the file (1 MB; reading it takes up to 20 times as much memory for a moment). Fixed: 65,536 functions, 4096 types, imports, exports, globals or pieces of data,
  20,000 variables a function, 128 values a function, 10,000 blocks inside each other, half an inner instruction for a byte of the file and 10,000 more. Real code stays far below.
- **After `Tired` or `Broken`** memory may be half way through a change. Go back to a mark before the module is used again.
- **What it knows.** Core 1.0 and what Blood's compiler adds: sign extension, conversions that saturate, several results, copying and filling of memory and table.
  Imports are functions only. SIMD, threads, 64-bit memory, exceptions, tail calls and references as values are refused by name.
- **NaNs** that come out of arithmetic always have the bits `0x7fc00000` or `0x7ff8000000000000`.

## Numbers

An Apple M-series processor with much other work on it; `node tools/bench-wasm.mjs [web] [FILE.wasm…]` measures `games/wasm_graft`. The middle columns are native, the last two Chromium.

| One event, with its mark | instructions | in the machine | compiled Blood | in the machine | compiled Blood |
|---|---|---|---|---|---|
| nothing but the event | 18 | 0.07 µs | | 0.14 µs | 0.01 µs |
| a loop over 1,000 things | 167,000 | 52 to 123 µs | 2.3 to 5.1 µs | 144 µs | 4.4 µs |
| 20 lines of text built, looked up, searched | 100,000 | 65 to 142 µs | 1.6 to 3.5 µs | 171 µs | 6.3 µs |
| 1,000 vectors turned and normalised | 215,000 | 141 to 320 µs | 21 to 44 µs | 312 µs | 41 µs |

- **In 1 ms** 500,000 instructions fit everywhere here, simple loops natively 1.5 to 3 million. Compiled code is 7 to 45 times faster: large work belongs in the game, behind an import.
- **Start.** Reading 6 KB takes 0.06 ms, 76 KB 0.6 ms (Chromium 2 ms), then about 7 ms for each MB. A new machine with 1.1 MB of memory: 0.08 ms.
- **State**, 1.1 MB of memory of which an event changed 11 blocks: hash 5 µs, back 1.3 µs, save 6 µs, load 42 µs. A block costs 0.1 to 0.3 µs when it first changes after a mark.

## Tests

`tools/blood test engine/wasm`. The rest needs Node (24 was used) and `tools/blood build wasm_lab.main -o build/wasm_lab`; all print one line when nothing differs. To use more processors, start several with other first numbers.

- `node tools/test/wasm.mjs 20000 [FIRST]` makes random modules and compares results, traps, memory, globals and budgets with Node; `node tools/test/wasm.mjs broken 20000 [FIRST]` damages them first and compares the verdict too.
- `node tools/test/wasm-spec.mjs CORE WABT` runs the public test suite: 19,899 results, 1,438 traps and 2,231 modules that must be refused, all as they should be; what needs references, more tables or a memory
  from outside is counted apart. `CORE`: `git clone --depth 1 -b v2.0.0 https://github.com/WebAssembly/spec S`, then `S/test/core`. `WABT`: a folder where `npm install --ignore-scripts wabt@1.0.39` was run.
- With `web` or `chromium` at the end both run the machine inside a wasm build, in Node or a browser: `BLOOD_CPU=-mno-simd128 tools/blood build wasm_lab --target wasm32-unknown-unknown --emit cdylib -o build/wasm_lab.wasm`.
- `node tools/fuzz.mjs wasm/ 1000000 [FIRST]` breaks modules and saved states; it builds what it needs, uses 60% of the processors, and keeps what fails in `build/fuzz`.
