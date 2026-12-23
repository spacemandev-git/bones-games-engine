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
  than it was given; `m.used()` is exact. `answer` and `go_on` add to what is left. Copying memory counts one more for every 16 bytes, new memory 4096 for a page, a call one more for every 16 variables.
- **After `Tired` or `Broken`** memory may be half way through a change. Go back to a mark before the module is used again.
- **What it knows.** Core 1.0 and what Blood's compiler adds: sign extension, conversions that saturate, several results, copying and filling of memory and table.
  Imports are functions only. SIMD, threads, 64-bit memory, exceptions, tail calls and references as values are refused by name.
- **NaNs** that come out of arithmetic always have the bits `0x7fc00000` or `0x7ff8000000000000`.

`node tools/test/wasm.mjs 20000` makes random modules and compares results, traps, memory, globals and budgets with Node; `… wasm.mjs broken 20000` damages them first and compares the verdict too.
`node tools/test/wasm-spec.mjs CORE WABT` runs the public test suite (version 2, without vectors): 19,899 results, 1,438 traps and 2,231 modules that must be refused, all as they should be;
what needs references, more tables or a memory from outside is counted apart. Both take `web` for the machine inside a wasm build. `games/fuzz` has the targets `wasm/module` and `wasm/state`.
