# Mods and modules: the plan

Two ways to extend, for two kinds of people.

| | Mod | Module |
| --- | --- | --- |
| Who | a player of a finished game | a developer of a game or of the engine |
| When | loaded while the game runs, also in a browser | built into the game |
| Trust | none: may only do what the game offers | that of a package: `caps` in package.blood say what it may touch |
| Written in | Blood, the whole language | Blood, the whole language |
| Speed | interpreted: rules, events, a few hundred things | compiled: everything |
| Package | `engine/wasm`, `engine/mods` | `engine/module` |

A good mod can become a module, or part of the game: it is the same language.

## Mods

A mod is a folder or one packed file: `mod.toml` (name, version, author, game, which api, what it asks for, what it must load after), scenes, recipes,
textures and dialogue (they are data already), and perhaps `code.wasm`. Content alone needs no compiler. Code is ordinary Blood; `bones mod build` compiles
it with `blood build --target wasm32-unknown-unknown --emit cdylib`. A small one is about 6 KB, takes a second and imports nothing.
Players never need a compiler.

**Why WebAssembly between them.** The whole language works, not a part of it. A mod sees its own memory and nothing else, by construction. The meaning of every
instruction is fixed, so a run is the same on every machine: replays, rollback, servers and recorded data stay right.

**Why our own interpreter, in browsers too.** The same results and the same limits everywhere: a budget of instructions for a call, a limit of memory, and a mod
that never ends stops at the same instruction on every machine. The state between two calls is memory and globals, so it can be saved, sent, hashed and taken back.

### `wasm`: the machine (knows nothing of games)

```blood
let code = wasm.Code.load(bytes, wasm.Limits { pages: 256, depth: 1024 })     // read, checked and translated once; a Fault says what and where
let m = wasm.Machine.new(code)                                                // memory, globals, table; cheap to copy
let step = m.start("on_event", [a, b], fuel)                                  // or m.go_on(fuel), m.answer(values, fuel)
match step { .Done(values) => …, .Ask(call) => …, .Tired => …, .Broken(fault) => … }
m.read(at, n); m.write(at, bytes)                                             // checked
m.save() / m.load(bytes); m.hash()                                            // only between calls
```

A call into the game is an answer (`Ask`: which import, which values), not a callback, so the game keeps hold of its own state while the machine rests.
Everything of the core specification 1.0 plus what Blood's compiler emits: sign extension, conversions that saturate, bulk memory, several results, mutable globals.
No threads, no SIMD (refused with a clear word). NaNs are made canonical. Module names, memory growth, tables and depth are limited. No input may trap the host.

### `mods`: what a game offers

A game describes in a small package of its own what mods may see and do, as plain types; game and mods use the same package, so a wrong call is an error when the mod is built.

```blood
// games/mygame_api
@derive(mods.Api) pub enum Event { Killed { who: Id, kind: str, at: math.Vec3 }, Tick { n: u64 }, … }   // the game tells
@derive(mods.Api) pub enum Ask { Spawn { kind: str, at: math.Vec3 }, Give { who: Id, item: str, n: u32 }, … } // a mod asks; the game may refuse

// the mod
@mod.on fn event(e: api.Event) { match e { .Killed(k) => if k.kind == "wolf" { api.spawn("ghost_wolf", k.at) }, _ => {} } }

// the game
let set = mods.Mods.open(folder, mods.Rules { fuel: 200_000, pages: 64 })
for ask in set.tell(.Killed { … }) { g.obey(ask) }                               // in load order, the same everywhere
```

Fields are found by name, so a mod built for an older api goes on working while its fields exist. A mod that breaks or runs out of budget is switched off for the session with
a message that names it, its line of thought and what to do; the game goes on. Mods load in an order that follows from `after` and name, never from the folder.
A server names its mods with hashes and sends them; saves name the mods they were made with. Mods cannot see files, network, clock, other mods' memory or the player's name unless the game offers it.

Tools: `bones mod new|build|check|test|pack`, and while a game runs under `tools/dev.sh` a rebuilt mod is loaded again with its state.

## Modules

A module is a Blood package with one shape, so that a game adds it with one line and the engine runs it at the right moment.

```blood
@derive(module.Set) struct Modules { weather: weather.Weather, fishing: fishing.Fishing }
```

Moments, in this order: start, before the tick, tick, after the tick, draw, interface, end. A module implements those it needs; the order among modules follows from what they say they need,
is the same on every machine, and can be printed. What it may bring: state that is saved and hashed, blocks for scenes, recipes, controls, goals and state for agents, docs that agents read, cards and settings in the menu.
Modules talk through types they export, not through names in text. No cost for what is not used: calls are ordinary calls, chosen when the game is built.

`bones module new NAME` makes one with a test and a demo; `bones add github:owner/repo@v1.0.0` adds it, prints what it may touch, and writes the lines.
A module says which versions of the engine it knows. Extensions live in their owners' repositories; `docs/EXTENSIONS.md` lists them.

## Who builds what
`wasm` (branch `mods-wasm`), `mods` with the tools, an example and the joining of `mods` (branch `mods`), `module` (branch `modules`).
