# phys

Rigid bodies at a fixed 60 ticks per second. The same calls give the same bits on 1 or 10 threads, native and wasm.

- **Shapes**: sphere, box, capsule, cylinder, convex hull (`World.hull`, `Hull.from_points`), compound, triangle mesh, height field, grid.
- **Grids**: `World.grid(GridDesc)` is a block of cells, one bit each, for worlds one can dig: its flat faces have no seams to stumble over. `set_cells` changes it in place and wakes who lay on it.
- **Weight**: `World.ballast(shape, center, inertia)` copies a shape with its centre of mass where you put it: cars, boats, tumblers. The inertia is `.Some(yours)`, or `.None` to have it worked out.
- **Joints**: `ball_joint`, `hinge`, `slider`, `weld`, `rope` (distance), `cone_twist`, and `join` for any mix of six axes. Limits, motors, springs, breaking. `drive_to` turns one body towards a rotation, for muscles that follow an animation. `ragdoll` builds a jointed person.
- **Heavy on light**: `BodyDesc.steady` works out one body, and all that hangs together with it, in 8 small steps with stiffer contacts and joints. For a long chain or a tow rope, one `World.rope` from its first body to its last, beside the joints, holds the length and costs next to nothing: 20 links with 100 times their weight at the end give way by 0.1 mm instead of 306.
- **World**: triggers, layers and masks, enter/stay/exit events with impulse, kinematic platforms, forces, impulses, blasts, surface kinds, sleep.
- **Casts**: `ray`, `sweep`, `overlap`, `closest`; `_if` takes a filter closure, `_all` returns every hit. All answer with `geo.Hit`.
- **Character**: steps, slopes, ledges, crouch, jump, moving platforms, pushing. `CharacterDesc.stride` tells `nav.Walker.of` what it can climb and leap, so ways are planned for this very body.

```blood
let w = phys.World.new()
w.add(phys.BodyDesc { shape: w.box(v(50.0, 1.0, 50.0)), kind: .Static, pos: v(0.0, -0.5, 0.0), ground: geo.ROCK })
let crate = w.add(phys.BodyDesc { shape: w.box(math.Vec3.ONE), pos: v(0.0, 4.0, 0.0), density: 400.0, events: true })
let motor = w.hinge(phys.WORLD, arm, v(5.0, 4.0, 0.0), math.Vec3.Z, -1.0, 1.0)
w.drive(motor, 3, phys.Drive { mode: .Speed, target: 2.0, most: 50.0 })     // axes 0-2 slide, 3-5 turn
let doll = w.ragdoll(phys.person(v(-4.0, 1.0, 0.0), math.Quat.IDENTITY, 1.8), phys.RagdollDesc {})
let hero = w.character(phys.CharacterDesc { pos: v(0.0, 0.0, 8.0) })
// hero.d.coyote and hero.d.jump_buffer allow late and early jump presses in seconds (0.1 each, zero disables).
// Send the press once. Play takeoff effects when hero.jumped is true after the step.
// Every tick: move platforms (`move_to`), then characters, then the world.
hero.step(mut w, phys.Walk { go: v(0.0, 0.0, -3.0), jump: false })
w.step()
for e in w.events { if e.phase is .Enter && e.impulse > 100.0 { thud(e.pos) } }
let hit = w.ray(eye, look, 50.0, phys.Filter { skip: hero.body })
let saved = w.snapshot(); let _ = w.restore(saved); let h = w.hash()
```
`readme_tests.blood` runs the whole example. `step` needs `std.tasks.Tasks`: `std.tasks.PoolTasks` native, `par.Web` on the web.

## Numbers

Linux arm64 on fast cores (Cortex-X925); ms per tick, median and 99th of the last 100 of 200 ticks, mean of two runs. In brackets the median of 0.8.

| Scene, all awake | 1 thread | 4 threads | 10 threads |
|---|---|---|---|
| Heap of 5,000 mixed shapes | 6.4, 99th 10.0 (10.7) | 2.6, 3.6 (4.0) | 2.8, 3.6 (5.3) |
| 4,000 bodies on a triangle mesh | 6.7, 10.3 (9.4) | 2.4, 3.3 (3.4) | 2.3, 4.0 (3.7) |
| Pyramid of 5,050 boxes | 5.2, 5.5 (7.6) | 2.0, 2.4 (3.1) | 2.0, 3.6 (3.0) |
| 160 ragdolls in a pile | 1.7, 1.7 (2.3) | 0.7, 0.8 (1.0) | 1.0, 1.2 (1.1) |

Beside other engines in a browser: [docs/PERFORMANCE.md](../../docs/PERFORMANCE.md#physics-in-a-browser-beside-other-engines).

The machine's ten fast cores sit in two groups that share no cache, so more than five threads bring little there.

While things fall and tumble little can be kept, so the slowest ticks gain less than the median. Snapshot of the heap: 580 bytes per body, 5,000 bodies in about 2 ms.

**Same bits**: `phys_bench hash 3000` plays 420 bodies of all kinds, ragdolls, a bridge, a lift, a trigger and a character for 3,000 ticks, with a rollback of 60 ticks in the middle. Native with 1, 4 and 10 threads and wasm in node (`node games/phys_bench/hash.mjs 3000`) all end at `18158923824148951061`.

[`phys_demo`](https://github.com/spacemandev-git/bones-games-engine/tree/v0.4.0/games/phys_demo) of v0.4.0 at 1080p: drawing takes 0.1 to 0.6 ms of CPU. GPU (opaque / late / post) 0.8 / 0.5 / 0 for the bridge and 2.0 / 2.2 / 2.5 for 1,000 boxes. The heap of 5,000 read 14 / 13 / 2 at best and up to three times that; the GPU was shared with other programs, and even a nearly empty scene read 2.4 to 17, so measure again on a quiet machine. The shadow slot always read 0.

## How contacts push

Contacts are springs that never swing (Catto's soft constraints), four small steps a tick. What decides how a pile looks:

- **Rest.** Things rest where they touch, and sink in only by what the load asks for: a one-metre box that stands on another comes down by 0.7 mm. The last 2 mm before they touch hold without pushing.
- **Stillness.** The damping ratio is 6.5. With 10, a push that was no longer needed lived on so long that a pyramid of 40 rows swayed out of its plane for ever after most ways to set it down. Only under a body over 100 times as heavy it is 10, for there the long memory carries.
- **Rolling.** A contact starts with last tick's push if it is the same point of either body, or in the same place beside the middle of either: what rolls touches with another point every tick. And a lever's turn within a tick counts to first order only, or a fast wheel would seem to climb.
- **Joints** pull their ends together at up to 30 m/s. A chain of 20 links holds 1,000 times the weight of one, 14 cm open at the worst joint.

## Threads

No two bodies that can move are in one colour twice, so within a pass no thread writes what another touches; counters hand the words on from pass to pass. The top of `passes.blood` says so for each kind of word, and a test there proves it for each stage. The browser build relies on it: there `tools/wasm/threads.mjs` makes these words ordinary ones, for WebAssembly has no cheap atomic ones.

## Contacts that are kept

What was worked out for a pair of bodies (points, normal, levers) stays until the two have moved against each other by a quarter of the smaller one's inner radius, at most 5 cm, or turned by one degree; only the gaps are measured anew. A body that was put somewhere (`teleport`) or whose shape changed (`set_shape`, `recompound`, `reheight`, `set_cells`) starts afresh.

The levers stay as they were, in the world's directions. Levers that turn with the bodies lean a tower further with every tick, and it falls. They do follow a turn about the contact's normal, and ground that is moved by hand, or a crate would slide off a deck that turns.

A snapshot holds the kept contacts: 20 bytes a point and 48 a pair that has any.

## Limits

- A heap of 10,000 awake bodies takes the whole frame. 5,000 is a sensible most.
- Height fields cannot move. Meshes are one-sided, and static or kinematic only.
- Hulls keep at most 48 corners. Cut concave things into a `compound`.
- Fast bodies are swept against fixed ones always, against moving ones only with `bullet`.
- A tower of 20 one-metre boxes sinks about 5 mm per box. Rolling resistance belongs to a body, not to a pair.
- Snapshots do not hold shapes: make the same shapes in the same order before `restore`. Nor do they hold `events` and `broken`, which are empty until the next `step`.
- Shapes live until `drop_shape`, which gives back the memory of one that no body uses, or as long as their world. Balls, boxes, capsules and cylinders of one size are shared; every call to `hull`, `compound`, `mesh` or `heights` adds one, so reuse the id. `recompound` gives a compound other parts, `rehull` a hull other corners, `reheight` a height field other ground, and none of them adds one. Where somebody may stand on ground that rises, use `raise` once a tick: it carries them, and `reheight` alone would leave them inside the earth, where they fall.
  Debris in random sizes costs about 1 KB for each new size: round sizes, or make a few and use them again.
- No soft bodies, cloth or fluids. Vehicles: push a ballasted body with the wrench `vehicle` returns ([a car that drives](../../docs/RECIPES.md#a-car-that-drives)).

## Papers

Macklin et al., *Small Steps in Physics Simulation* (2019). Catto, *Soft Constraints* (GDC 2011). Catto, *Contact Manifolds* (GDC 2007), for points that live longer than a tick. Gilbert, Johnson, Keerthi (1988). van den Bergen, *Proximity Queries and Penetration Depth Computation* (2001). Gregorius, *The Separating Axis Test between Convex Polyhedra* (GDC 2013). Mirtich, *Impulse-based Dynamic Simulation* (1996), for conservative advancement. Lauterbach et al., *Fast BVH Construction on GPUs* (2009), for trees along a Morton curve.
