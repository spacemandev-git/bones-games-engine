# nerve: what a graft is written with

Grafts are mods for Bones games. This small package connects one to the game it is attached to: events come in, asks go out. `bones graft new NAME GAME` writes a graft that uses it; [docs/GRAFTS.md](../../docs/GRAFTS.md) begins at nothing.

```blood
@derive(nerve.Data) pub struct Mine { fallen: u32 = 0 }                              // the graft's memory: saved, rolled back, handed to a newer build

fn on(mut m: Mine, e: garden.Event) needs { garden.World, nerve.Me } { … }           // `garden` is the api package of the game
nerve.Me.random(); nerve.Me.below(6)                                                 // dice, the same on every machine
nerve.Me.log("here")                                                                 // a line in the game's log

@export("graft_call") pub fn graft_call(what: u32, h: u64, n: u32) -> u64 {          // the only entry; the same in every graft
    provide { nerve.Live, garden.World.Graft } { nerve.run<Mine, garden.Event>(what, h, n) { m, e => on(mut m, e) } }
}
```

- **`Data`** is what can travel and be kept: numbers, `bool`, `str`, `math` vectors, `Option`, `Vec`, `Map`, and structs and enums that derive it. Fields go by name: a missing one takes its default, a new one is passed over.
  Large numbers of small things are cheaper in one `Vec` than in many asks.
- **`Answer`** is for the game: `to.give(value)`, `to.done()`, `to.refuse(why)`.
- The package has no other dependency than `math`, so an empty graft is 26 KB.

Limits: `u16`, `f64`, tuples and fixed arrays are not `Data` yet; use `u32`, `f32`, a struct and `Vec`.
