# figure: characters without a graphics card

Everything of [`cast`](../cast/README.md) but what loads a character onto the graphics card: recipes, bodies, faces, hair, clothes, gear, moves and fights, with all their tests. The README of
`cast` describes them.

**All names begin with `cast.`** A game that depends on `cast` has them, and there it finds `cast.Actor.new`, `cast.Being.new` and `cast.Throng`, which need the card.
`Actor.on(c, ids)` and `Being.on(c, ids)` make one for models that are loaded already, or for tests with none. `draw` and `repaint` take whatever has the trait
`geo.Crowd`; `gfx.Batch` does.

```blood
let hero = cast.Actor.on(cast.make("ranger", cast.Options {})?, [])
hero.tick(cast.Act { go: anim.Move { forward: 1.4 } }, 1.0 / 60.0) { x, z => 0.0 }
```

In `package.blood`: `Dep { name: "figure", caps: [.Scheduler] }`. Tests: `tools/test.sh figure`.
