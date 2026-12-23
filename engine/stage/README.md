# stage

A finished landscape from a few settings: a valley with a path, trees, grass, flowers, rocks, distant mountains, a low sun, clouds and air. And a hero to walk in it, from [`cast`](../cast/README.md), with camera and steering. For games that want to begin with a place, not with a renderer.

```blood
let world = stage.Stage.new(stage.Scene { path: [(0.0, 60.0), (4.0, 0.0), (-6.0, -80.0)], hills: 5.0 })   // once
let hero = stage.Hero.new(mut world, "ranger", cast.Options { colours: [("cloak", red)] }, 0.0, 9.0, 0.0)
let lamp = world.build(LAMP_TEXT, "lit=1")       // a model from a text recipe (`model`)
let sparks = world.effect(SPARKS_TEXT)           // an effect from a text recipe (`vfx`)

// Each frame
world.begin(app)                                 // clears what was shown; counts the 60 Hz steps in `world.steps`
hero.play(mut world, app)                        // keys, gamepad, mouse or fingers; `hero.stepped` when a foot comes down
world.show(lamp, world.ground(2.0, 4.0), 0.0)    // a model on the ground, turned by an angle
world.light(at, color, 9.0)                      // a lamp for this frame
world.fx.play(sparks, vfx.Place { pos: at })
hero.show(mut world)
let c = world.draw(app, hero.camera(world))      // every pass; draw your interface into `c`
c.submit()
```

- **`Scene`:** `seed`, `path`, `hills`, `mountains`, `grove` and `woods` (the trees near the path and behind them), `open` (metres kept free of woods), `sun_height`, `sun_side`, `weather`. `golden()` and `blossom()` are the trees of the default grove.
- **Open to change:** `world.frame` (gfx), `world.batch`, `world.fx` and `world.land` (`geo.Heights`) are the parts themselves. To record the passes yourself, copy `Stage.draw`.
- **Steering:** WASD or arrows, Shift runs, drag the mouse to look; left stick and right stick; left half of a touch screen walks, right half looks. All of it is in `hero.blood`. The camera sways a little until the first input.

## Limits

- Combines many packages (`foliage`, `sky`, `gfx`, `vfx`, `model`, `cast`), so it is a layer over the engine, not a foundation.
- The land is 448 m square, made at the start, and cannot change while the game runs. The hero stops 30 m before its edge.
- The hero walks around trunks, rocks and what `world.solid(x, z, radius)` adds, all as circles seen from above. For anything else use `phys` or `nav`.
- One valley look. Snow, desert and coast need other plants and another ground colour, which `Scene` does not offer.
