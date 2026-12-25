# graft: mods for finished games

A graft is a mod: a player adds it to a finished game, and it runs in a closed box ([`wasm`](../wasm/README.md)) with only the doors the game opens. This package is the game's side;
grafts are written with [`nerve`](../nerve/README.md). Both sides step by step: [docs/GRAFTS.md](../../docs/GRAFTS.md). Why it is so: [DESIGN.md](DESIGN.md).

```blood
@derive(graft.Api) pub service World { fn spawn(kind: str, at: math.Vec3) -> u32 }    // in games/my_game_api: writes World.Graft for grafts, the enum World.Ask for the game

let shelf = graft.Shelf.new<World.Ask>("my_game", k.path(""))     // finds grafts: folder `grafts`, $BONES_GRAFTS, dropped files
if shelf.tick(mut grafts) { … }                                   // each frame; true: files changed, open the level again
shelf.items, shelf.turn(name, on), shelf.changes                  // for the menu; who replaced what
let grafts = shelf.round(graft.Rules { fuel: 3_000_000, all: 6_000_000, memory: 4, together: 24, size: 1_000_000, asks: 2000 }, seed)

grafts.tick(); grafts.post(Event.Tick { n })                      // each tick
while grafts.next<World.Ask>() is .Some(a) { grafts.reply(answer(a)) }     // `to.give(value)`, `to.done()`, or `to.refuse("why")`, which lets go of the graft
grafts.list(); grafts.news()                                      // name, print, why it is off; lines for the log

let b = grafts.save(); grafts.back(b); grafts.hash()              // rollback and comparing; `logic.State` for saves that a newer build understands
shelf.worn(); shelf.borrow(files, agreed); shelf.give_back()      // for `net.Online.lend` and `answer`; `agreed`: names and prints
```
`Parcel` reads and packs a graft (`of` a folder's files, `open` a `.graft`), `Manifest` is its `graft.toml`. `Shelf` needs `plat.Plat`; everything else is pure.

## Holds
- `back` requires the same grafts in the same order. If any part of the snapshot fails validation, it returns false and leaves every graft and pending event intact.
- The same input gives the same state on every machine, also when saved, taken back or replaced in the middle.
- Files of a graft reach no further than its code: from the first one on, `plat.Plat.file_fence` lets the game open names below its own folder and nothing else, whoever asks.
- Whatever a graft does, the game goes on: it runs out of time, memory or asks, or breaks, and is let go of with a sentence. `Graft rejected: ghost_wolf ran out of time (tick 812, on Killed). The game goes on without it. …`
- `tools/test.sh graft` plays grafts plain, saved, rolled back every tick and replaced, natively and in Chromium, and one that misbehaves in thirteen ways; `open_tests.blood` holds the attacks: long answers, unpacking bombs, false names, odd file names.

## Numbers
Apple M4 with other work going on: attaching a graft 1.1 ms; a tick of the example grafts 0.005 ms, in Chromium 0.02 to 0.03; the whole share of 3 million instructions 2.3 ms.

## Limits
- Nobody independent has checked the box yet: players should switch on grafts from authors they trust.
- `Rules.all` is for all grafts together. Each is sure of its part, so with twelve that is half a million instructions, and one that needs more may have to go when others are busy.
- One mistake ends a graft for the round. It is not started again before the next one.
- Two grafts cannot talk to each other, except through what the game tells both.
- Games that pack all files into one `game.pack` do not list grafts inside it: put the folder `grafts` beside it.
- A dropped graft stays with the player's saves. In browsers these hold about 5 MB for a site, so a larger one must be dropped again next time. The menu cannot delete one yet, only switch it off.
