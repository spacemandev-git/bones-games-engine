# ruin – buildings and things that break, bear their weight and come down

A structure is pieces and bonds. Whole, it is a few fixed bodies of your `phys.World` and costs nothing. A hit, a blast or anything
heavy that runs into it breaks bonds; the weight above looks for another way to the ground; what bears too much creaks, cracks and
gives way; what hangs on to nothing falls in one part until it strikes something. Same bits on any number of threads, native and in a browser.

```blood
let ruins = ruin.Ruins.new(mut world, ruin.Options {})             // budgets: live 380, frozen 500, slots 48, chips 160; rest .Freeze .Fade .Keep
let plan = ruin.build(ruin.COTTAGE)?                               // or your text; also WALL BRIDGE TOWER HALL. Bad has the line and what to write
let id = ruins.add(mut world, plan, pos, rot)?
let view = ruin.View.new([plan], id, [])                           // what draws it: all plans added one after the other in one view, and the first number
let house = batch.add(view.model())                                // or batch.add_mapped(view.model(), maps), a material for each look

ruins.hit(mut world, at, dir, 60000.0)                             // joules: hammer 500, bullet 3000, cannonball 100000
ruins.blast(mut world, at, 4.0, 2000000.0)                         // radius, joules
ruins.footing(0.4) { p => is_firm(p) }                             // asks what is under the foundations: what lost its ground hangs on the rest, or falls
ruins.ignite(world, at, 0.5)                                       // wood, thatch and roofs burn from there; douse(world, at, 2.0) puts it out
ruins.step(mut world)                                              // instead of world.step(): bodies that collide with it break it
                                                                   // or, with others round the same step: before(mut world), world.step(), after(mut world)
for e in ruins.events { }                                          // Crack Creak Break Split Fall Land Dust Catch Ash: stuff, pos, dir, energy, volume
for b in ruins.changed { }                                         // boxes where the way is another now, for nav
for f in view.update(ruins) { batch.remesh(house, f.mesh, view.rubble[f.look], f.from, f.from_idx) }   // chips cut out of what broke
batch.push_skinned(house, math.Mat4.IDENTITY, view.joints(ruins, world, blend))

let bytes = ruins.snapshot(mut world)                              // structures and world; restore(mut world, bytes) == "" when it worked
let news = ruins.damage(id)                                        // a few bytes for who joins late: show_damage(mut world, id, news, debris)
ruins.mend(mut world, id, 3)                                       // puts three pieces back, from the ground up
```

## The text

```
name forge
room brick from 0 0 to 3.8 3.2 high 2.3        wall, room, tower; stone brick concrete wood plaster frame
door west at 1.6 wide 1.3 high 2 shut          door and window go into the last wall, hole into the last floor; shut: boards to break in
window south at 1.9 wide 0.9 high 0.8 sill 1.1 glass
roof wood from 0 0 to 3.8 3.2 up 2.3 high 1.3 over 0.3 along x gables brick      tile, thatch or wood; hips 1: the ends slope too
chimney brick at 3 0.8 high 5                  floors and roofs leave room for it
column brick at 4.3 1.6 high 4.6 size 0.75     also floor, beam, stairs, spire, bridge: ruin.help()
```

`build` makes every design stand: joints that its own weight would break are made stronger, and what rests on nothing is refused.

**Your own meshes**: `Plan.chunk` takes a piece, `Plan.join` a bond. The recipe [shatter](../../games/recipes/shatter.blood) feeds them
from `cloth.fracture` in ten lines. `ruin` itself needs only `geo`, `phys` and `math`, so a server can run it: `cloth` brings the renderer.

**Chips**: a piece that is hit hard, lands hard or lies at the rim of a hole breaks into two to five: timber across, with splinters, stone
and brick in lumps, concrete round its iron. What hangs on to a sound neighbour stays in the wall as a ragged edge. How a piece breaks
is one byte, so snapshots and `damage` hold it, and `view` cuts what it draws in the same places. `Make.split` is the strength.

**Rubble weighs**: what has lain still for a fifth of a second presses on the piece below it, also through other rubble. Floors are made for
1,500 N on a square metre and roofs for 500 (`Piece.bears` for your own), with a quarter to spare. An upper storey that comes down breaks
the one below, and what goes through a floor leaves a hole.

**Fire**: what burns warms what it touches, most of all upwards, and what its flames lick, also in the next house. It turns black and weak:
boards fall to ash in 10 to 25 seconds, rafters and joists burn through in about a minute and fall, and the roof with them, for there are
boards under tiles too. Posts stay as charcoal. Stone, brick and plaster take soot where flames stood, panes burst. After two minutes a
timbered house is walls and black posts, open to the sky; `Options.fire` is the speed, `Make.burns` the material. `douse` also
makes wet: nothing catches there for ten seconds. For the flames, `Flames.update(ruins, world, 20)` once a tick gives a few places
that cover the fire, each with a number, a size and a power, for one looping effect each (`vfx.preset("house_fire")`), and `lamps()` one light for each house.

## Measured

[`ruin_demo`](https://github.com/spacemandev-git/bones-games-engine/tree/v0.4.0/games/ruin_demo) of v0.4.0: seven structures, 2,983 pieces. M4, native, release, other work on the machine; each tick's best of five runs
(`TIME=powder`). Whole step with `phys`, and what `View.update` and `joints` take when much breaks.

| ms | mean of 60 ticks | worst tick | drawing, worst |
|---|---|---|---|
| nothing touched | 0.00 | 0.04 | 0.01 |
| powder levels a cottage | 0.14–0.91 | 2.7 | 2.5 |
| a tower loses its front | 0.62–1.07 | 4.4 | 3.1 |
| four cannonballs through a timbered house | 0.22–1.30 | 2.4 | 3.3 |
| the timbered house burns down, 100 s, best of two runs | 0.00–1.54 | 3.3 | 2.8 |

An untouched snapshot of all of it has 10 KB. `Options.work` bounds the search for the way of the weight.

## Limits

- 6,000 pieces and 48,000 bonds in a structure. Split a castle into its towers and walls, as `kit.blueprints` does; they do not carry each other.
- Chips do not break again, and each structure has at most `Options.chips` of them. When more breaks than `live` allows, the pieces nearest to a blast go to dust.
- A part of more than 90 pieces falls in several. Once all `slots` fall, the next pieces fall singly.
- Structures are fixed to the ground of the world. For what moves, take `phys` bodies.
- Loads are the weight of the structure and of its rubble: no wind, and bodies of the game that lie on a floor press only by their impact.
- A round wall pushed inwards locks, as it does in life. Blasts shatter what is close; blows need more.
- `hit` and `blast` belong before `step`, in the same order on every machine.
