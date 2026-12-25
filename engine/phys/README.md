# phys

Rigid bodies at a fixed 60 ticks per second. The same calls give the same bits on 1 or 10 threads, native and wasm.

- **Shapes**: sphere, box, capsule, cylinder, convex hull (`World.hull`, `Hull.from_points`), compound, triangle mesh, height field, grid.
- **Grids**: `World.grid(cells, size, cell, kinds)` is a block of cells, one bit each, for worlds one can dig: its flat faces have no seams to stumble over. `set_cells` changes it in place and wakes who lay on it.
- **Weight**: `World.ballast(shape, center, inertia)` copies a shape with its centre of mass where you put it: cars, boats, tumblers. The inertia is `.Some(yours)`, or `.None` to have it worked out.
- **Joints**: `ball_joint`, `hinge`, `slider`, `weld`, `rope` (distance), `cone_twist`, and `join` for any mix of six axes. Limits, motors, springs, breaking. `drive_to` turns one body towards a rotation, for muscles that follow an animation. `ragdoll` builds a jointed person.
- **World**: triggers, layers and masks, enter/stay/exit events with impulse, kinematic platforms, forces, impulses, blasts, surface kinds, sleep.
- **Casts**: `ray`, `sweep`, `overlap`, `closest`; `_if` takes a filter closure, `_all` returns every hit. All answer with `geo.Hit`.
- **Character**: steps, slopes, ledges, crouch, jump, moving platforms, pushing.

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

M4 (4 fast + 6 slow cores), 10 threads, **with other builds running (load 8 to 17)**; ms per tick, median / best tenth, spread over two runs. `build/phys_bench time heap 5000`.

| Bodies | Heap of mixed shapes, all awake | Pyramids (840, 4,830, 9,870 boxes), awake | Asleep |
|---|---|---|---|
| 1,000 | 1.7 to 1.8 / 1.5 (2.7k contact patches) | 0.73 / 0.64 | 0.01 |
| 5,000 | 7.4 to 9.5 / 5.9 to 7.1 (13.6k) | 4.3 / 2.9 | 0.05 to 0.09 |
| 10,000 | 16.5 to 22 / 13.4 to 15.6 (27.4k) | 10.5 / 6.8 | 0.2 to 0.3 |

Heap of 5,000 by threads: 1: 29.5, 2: 18.7, 4: 12.7, 8: 10.0. A 100-ragdoll pile: 2.6. Snapshot: 460 bytes per body, 5,000 bodies in 1.8 ms.

**Same bits**: `phys_bench hash 3000` plays 420 bodies of all kinds, ragdolls, a bridge, a lift, a trigger and a character for 3,000 ticks, with a rollback of 60 ticks in the middle. Native with 1, 3 and 10 threads and wasm in node (`node games/phys_bench/hash.mjs 3000`, 2.6 ms per tick) all end at `8915790972384908685`.

[`phys_demo`](https://github.com/spacemandev-git/bones-games-engine/tree/v0.4.0/games/phys_demo) of v0.4.0 at 1080p: drawing takes 0.1 to 0.6 ms of CPU. GPU (opaque / late / post) 0.8 / 0.5 / 0 for the bridge and 2.0 / 2.2 / 2.5 for 1,000 boxes. The heap of 5,000 read 14 / 13 / 2 at best and up to three times that; the GPU was shared with other programs, and even a nearly empty scene read 2.4 to 17, so measure again on a quiet machine. The shadow slot always read 0.

## Limits

- A heap of 10,000 awake bodies takes the whole frame. 5,000 is a sensible most.
- Height fields cannot move. Meshes are one-sided, and static or kinematic only.
- Hulls keep at most 48 corners. Cut concave things into a `compound`.
- Fast bodies are swept against fixed ones always, against moving ones only with `bullet`.
- A tower of 20 one-metre boxes sinks about 7 mm per box. Rolling resistance belongs to a body, not to a pair.
- Snapshots do not hold shapes: make the same shapes in the same order before `restore`. Nor do they hold `events` and `broken`, which are empty until the next `step`.
- Shapes live until `drop_shape`, which gives back the memory of one that no body uses, or as long as their world. Balls, boxes, capsules and cylinders of one size are shared; every call to `hull`, `compound`, `mesh` or `heights` adds one, so reuse the id. `recompound` gives a compound other parts, `rehull` a hull other corners, and neither adds one.
  Debris in random sizes costs about 1 KB for each new size: round sizes, or make a few and use them again.
- No soft bodies, cloth or fluids. Vehicles: push a ballasted body with the wrench `vehicle` returns ([a car that drives](../../docs/RECIPES.md#a-car-that-drives)).

## Papers

Macklin et al., *Small Steps in Physics Simulation* (2019). Catto, *Soft Constraints* (GDC 2011). Gilbert, Johnson, Keerthi (1988). van den Bergen, *Proximity Queries and Penetration Depth Computation* (2001). Gregorius, *The Separating Axis Test between Convex Polyhedra* (GDC 2013). Mirtich, *Impulse-based Dynamic Simulation* (1996), for conservative advancement. Lauterbach et al., *Fast BVH Construction on GPUs* (2009), for trees along a Morton curve.
