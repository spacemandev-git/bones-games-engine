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

**The head of `look facet`** is in `face_carved.blood` (corners, planes, what makes a person) and `face_cage.blood` (how the space round it bends for a person); hair, hats and beards hold on to it through
`Kin.warp`. [How it is made, and what is weak](../../notes/next/faces/head.md). The head of 0.8, for `drawn as=0.8`, is in `facet_body.blood`.

**The body of `look facet`** is in `facet_build.blood`: rows of a trunk and of limbs, what a build and an age mean (`Body.build`), and how cloth hangs from it (`Form.drape`).
Clothes in `facet_body.blood` hold on to it through `Form`. The body of 0.8 is in `facet_form_08.blood`, which is only built in when a game says `drawn`; `Body.was` tells which one it is.
`build_tests.blood` looks through twelve builds and ages in whatever people wear. [How it is made, and what is weak](../../notes/next/bodies/README.md).
