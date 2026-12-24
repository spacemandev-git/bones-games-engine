# cloth – things that bend and things that break

Cloth, ropes, hair, jelly and balloons (`World`), and pre-broken solids with a small rigid solver of their own
(`Rubble`). Fixed 60 Hz; the same bits on any number of threads, native and in a browser. Plain data in and out:
spheres, capsules, boxes and `geo.Heights` with speeds in; impulses, events and pieces out.

```blood
let world = cloth.World { ground: [ground], air: cloth.Air { wind: v3(7.0, 0.0, 1.0), gust: 0.4 } }
let flag = cloth.Body.grid(cloth.Sheet { w: 2.4, h: 1.5, at: pole_top }, cloth.FLAG)   // or Body.from_mesh(mesh, fabric)
let cloak = cloth.Body.woven(columns, points, cloth.CAPE)   // any grid of points, row by row: gives along the diagonals, so garments hang; from_mesh is stiff there
flag.look = drape.look(cloth.Look { color: red, pattern: .Hem })
flag.pin_where { p => p.x < pole_top.x + 0.01 }          // capes: pin_bone_where(bone, matrix), then pose_bones each tick
world.add(move flag)
world.add(cloth.Body.soft(mesh, cloth.JELLY, 5))         // 5 cells across; CLAY keeps dents; Body.balloon(mesh, BALLOON)
world.add(cloth.Body.bridge(cloth.Bridge {}, cloth.ROPE)) // also rope, chain, strands; Rope { taper: 0.2 } is a whip
world.tick([cloth.Collider { pos, vel, mass, id: 7 }])   // colliders where they are at the end of the tick
let push = world.push_on(7)                               // what the ball felt

let rubble = cloth.Rubble { ground: [ground] }
let wall = cloth.fracture(mesh, cloth.Fracture { kind: .Brick, strength: 220000.0, skin, inside })   // .Stone .Wood .Glass
rubble.add(wall, pos, rot) { box => box.min.y < -0.99 }   // the pieces the world holds
rubble.tick(colliders)                                    // blast, ball, kick; events say what cracked and where
let bytes = world.save()                                  // load(bytes) == "" when it worked; hash() to compare machines

world.pose(blend, eye); drape.clear(); drape.push(world, blend); drape.push_rubble(rubble, blend); drape.upload()
drape.cast(c)   /* shadow pass */   drape.draw(c)   /* opaque */   drape.draw_late(c)   /* glass */
```

`Fabric` holds stretch, shear, bend, wind, friction, `tear`, `self_collide`, `steps`; start from COTTON FLAG CAPE CURTAIN
SILK CANVAS LEATHER SAIL ROPE CHAIN CABLE HAIR GRASS. `World.focus(eye, near)` lowers detail with distance.
To hand debris to another physics engine take `Broken.pieces` (mesh, mass, inertia, middle), `movers` and `pose_of`.

**Numbers** ([`cloth_demo`](https://github.com/spacemandev-git/bones-games-engine/tree/v0.4.0/games/cloth_demo) of v0.4.0, Apple silicon at 1920x1080, best of 5 runs while other builds kept the machine at a
load of 25; µs of CPU per tick, median, bodies in parallel; GPU is the opaque pass with the scene):

| scene | tick | what | GPU ms |
|---|---|---|---|
| flags | 900 | 3 flags, 3200 points, 18000 links | 2.0 |
| cape | 1500 | cape with self collision, 410 hairs | 3.3 |
| curtain | 3000 | 2 curtains, 3500 points, self collision | 1.5 |
| jelly | 1500 | 4 solids, 2700 tetrahedra, 1 balloon | 1.2 |
| bridge | 1300 | bridge, chain, 700 blades of grass, 2 balls | 1.1 |
| tear | 4100 | one sheet of 2100 points in one thread | 1.2 |
| wall | 4300 | 940 bricks, 650 awake | 1.7 |
| glass / tower | 300 / 600 | 130 / 178 pieces | 0.8 / 1.3 |

60 ticks of `cloth` in `games/same`, before and after the work on 0.5: 103 → 92 ms (as wasm on one thread, NVIDIA GB10 (20 arm64 cores, Linux, shared with other work), Node 24, median of five).

**Limits.** The tick in which a wall shatters is solved up to 5 times: 17 ms or more for 940 bricks. A body runs on one thread, so
split very large sheets; the browser runs all of it on one. Cloth meets colliders and bodies that `mingle`, not rubble. No joints
between bodies, no pull back on pins, no new points when seen close. Hulls have at most 24 corners. Rubble rests on
height fields and colliders. A snapshot goes back into a world built the same way.

**Papers.** Macklin and others, *Small Steps in Physics Simulation* (2019) and *XPBD* (2016); Müller and others, *Position Based
Dynamics* (2006); Kim and others, *Long Range Attachments* (2012); Wilson and others, *Simulating wind effects on cloth and
hair* (2014); Boubekeur and Alexa, *Phong Tessellation* (2008); Catto, *Solver2D* (2024); Mikkelsen, *Bump Mapping
Unparametrized Surfaces on the GPU* (2010).
