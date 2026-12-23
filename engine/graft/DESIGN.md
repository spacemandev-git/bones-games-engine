# Grafts and organs: why they are as they are

Two ways to extend a game, for two kinds of people. An **organ** is a module: built into the game by its author, it may do everything the author allows.
A **graft** is a mod: added by a player afterwards, it runs in a closed box.

| | Graft | Organ |
| --- | --- | --- |
| Who | a player of a finished game | a developer of a game or of the engine |
| When | loaded while the game runs, also in a browser | built into the game |
| Trust | it can reach only what the game offers; nobody independent has checked the box yet, so players should know the author | that of a package: `caps` in package.blood say what it may touch |
| Written in | Blood, the whole language | Blood, the whole language |
| Speed | interpreted, about 25 times slower: rules, events, a few hundred things | compiled: everything |
| Packages | `engine/wasm`, `engine/nerve`, `engine/graft` | `engine/organ`, and `kit.Body` to host them |
| Lives in | `grafts/NAME`, `NAME.graft` | `organs/NAME` |

## Grafts
Three packages, each of which can be used without the next: `wasm` is the box and knows nothing of games. `nerve` is the graft's side, small enough that a graft stays under 40 KB. `graft` is the game's side.

**Why WebAssembly between them.** The whole language works, not a part of it. A graft sees its own memory and nothing else, by construction. The meaning of every instruction is fixed,
so a run is the same on every machine: replays, rollback, servers and recorded data stay right.

**Why our own interpreter, in browsers too.** The same results and the same limits everywhere: a budget of instructions, a limit of memory, and a graft that never ends stops at the same
instruction on every machine. The state between two calls is memory and globals, so it can be saved, sent, hashed and taken back.

**Asks are answers, not callbacks.** When a graft asks for something, the machine rests and the game gets a value, an enum of its own api. The game keeps hold of its state meanwhile, and `match` makes
forgetting an ask an error when the game is built. `nerve.Answer` can only be made through the `to` that came with the ask, so its type always fits.

**Fields by name.** What travels between game and graft carries names, a few bytes more than bare numbers. So a graft built for an older api goes on working while the fields it uses exist, and a missing one is
named. Unknown events are passed over.

**A broken graft leaves; it is not mended.** After a fault its memory may be half way through a change. It is switched off for the round with a message, and nothing of it runs again. What it asked for
before stays done, as it would for a player who stops in the middle.

**Two states in a save.** The exact memory, for the same build of the graft; and its `Mine` by names, for a newer build. Rollback only takes the exact one: it holds just the memory that differs from the start.

**Order** follows from `after` and the names, never from the folder or from what came first over the network.

**Files are laid over the game's**, not merged by meaning. `NAME.add` covers the one case that everybody needs, more things in a scene. The list of who replaced what makes conflicts visible instead of clever.

**Prints.** A graft is known by the BLAKE3 hash of its content; the same source gives the same print. Rooms compare prints; borrowed grafts are held against them.

## Organs
An organ implements `organ.Organ`, a trait whose moments are all optional: `bring`, `start`, `before`, `tick`, `after`, `show`, `draw`, `interface`, `end`. The game lists its organs in a struct with
`@derive(organ.Set)`; the order of calls follows from what they need and is fixed when the game is built. They talk through types they export. What is not used costs nothing.

## Where they meet
An organ that knows something worth telling, such as the weather, can be told to grafts by the game with one line for each ask:
```blood
.Raining { to } => to.give(g.organs.weather.wet > 0.5)
```
The game decides, because the game answers for what strangers may see and do. An organ cannot offer itself to grafts, and that is on purpose: adding an organ must not quietly open a door. If many games come to
write the same lines, the organ can export the event and answer types, and the lines stay in the game.

## Large shared worlds
A world with hundreds of players runs grafts on its server only. Players get what grafts do as ordinary state, need none themselves, and are asked nothing. Files of grafts are not sent to them:
a server that wants other looks ships them with its game.
