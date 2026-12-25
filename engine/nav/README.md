# nav

Finds ways through the world and walks crowds along them. Meshes of convex polygons with true ground height are baked from triangles and `geo.Heights`; everything is CPU work, deterministic, and the same on any number of threads.

```blood
let w = nav.World.new()
w.ground(heights)                                   // SAND, SNOW, MUD arrive as ROUGH, WATER as SHALLOWS
let crate = w.add(geo.box(size), at)                // solid, walked on; `w.place(w.mesh(wall), at, nav.BLOCKED, true)` for walls
let door = w.door(center, half, yaw)                // the leaf itself is not placed
w.link(nav.Author { from, to, kind: nav.LADDER })
let m = nav.Mesh.bake(w, nav.Bake { walker: nav.Walker { radius: 0.35, jump_up: 1.0, jump_far: 3.2, drop: 4.0 } })
w.move_shape(crate, there); m.update(w)             // rebuilds only the tiles touched
m.set_door(door, false)                             // costs nothing

let s = nav.Search.new()
let p = m.path(mut s, a, b, nav.Filter {})          // turns, length, partial; Filter: costs, forbidden kinds, links, doors
m.reachable(mut s, a, b, nav.Filter {})             // for playtests
m.nearest(p, 2.0); m.raycast(spot, to, f); m.random_near(mut s, spot, 8.0, f, seed); m.distances(mut s, [spot], f, 40.0)

let c = nav.Crowd.new()
let id = c.add(m, at, nav.Body { speed: 1.6 })
c.go(id, goal); c.follow(id, other, 1.5); c.march(m, ids, goal, .Wedge, 1.1)
c.place(m, id, at)                                  // set down elsewhere: cuts, loaded games
let r = c.route(m, [goal], 0, 0.0); c.send(id, r)   // one search for any number of agents
c.tick(m)                                           // 60 a second; then c.pos, c.facing, c.velocity, c.leap for drawing

let v = nav.Volume.bake(w, nav.Flyer {}) { _, y, _ => y < 0.0 }   // swimmers; `=> true` for flyers
v.path(mut s, a, b); v.steer(way, mut turn, pos, vel, speed, accel)
m.drive(mut s, pose, goal, nav.Car { turn_radius: 5.0 }, f); nav.pursue(way, mut at, pose, 4.0)
m.report(); m.overlay()                             // a line of text; a coloured mesh for a blended material
```
Gaps to jump and ledges to drop from are found by themselves; ladders, doors and zones are given. `nav.problem_of(w, bake)` says in a sentence what is wrong with a world. A `Spot` is good until the next `update`.

In a game: [enemies that find their way round walls](../../docs/RECIPES.md#enemies-that-find-their-way-round-walls). [`nav_demo`](https://github.com/spacemandev-git/bones-games-engine/tree/v0.4.0/games/nav_demo) of v0.4.0 has an arena of 10 000.

## Numbers
M4, other work running on all cores, so medians are pessimistic. Arena of 160 x 160 m, 90 pillars, 0.2 m voxels.

| | all threads | one thread |
|---|---|---|
| bake (289 tiles, 823 polygons, 4.1 MB) | 21 ms | least 183 ms |
| `update` after moving a box | 1.1 ms | 3 to 5 ms |
| tick, 10 000 agents | 1.3 to 2.2 ms (least 0.8) | 12 to 18 ms (least 3.7) |
| path of 83 m / raycast / nearest | | 25 / 1 / 0.3 µs |
| route for everybody | | 2 to 4 ms |

Building and 60 ticks of `nav` in `games/same`, before and after the work on 0.5: 118 → 116 ms (as wasm on one thread, NVIDIA GB10 (20 arm64 cores, Linux, shared with other work), Node 24, median of five).

Against a 10 cm grid of any-angle paths: mean length 1.003, worst 1.10; routes 1.002. Demo at 1080p, least seen on a shared GPU: town 2 ms opaque, 0.3 late; arena 2.9 opaque, 0.1 late.

## Limits
- Walkers on one mesh share its size; bake one per size. Baked polygons keep `Walker.radius` from walls, so bigger bodies scrape.
- Agents squeeze by up to a quarter of their radius in a jam. A gap 2 m wide lets fewer than two people a second through.
- A path to a goal that is cut off searches all the ground it can reach.
- Drivers and flyers do not avoid each other or the crowd. `Mesh.drive` searches over poses and is the dearest call here: plan once, then `pursue`.
- Moving platforms are no ground: use a door zone and an authored link.
- There is no snapshot in bytes: for rollback keep a `clone()` of the crowd, and of the world and mesh if doors or things move.
- After a door or tile changes, `Crowd.tick` rebuilds one shared route per tick. Agents wait for their route, and `route_left` reports infinity until it is ready. Crowding updates are due every 120 ticks and yield to changes in the mesh.
- `Crowd.remove` frees the slot on the next tick. Use `ids()` to list active agents after removals. Shared routes last for the lifetime of the crowd, so reuse their numbers when sending more agents.
- The web has up to four threads, and only one on a first visit or where the host allows no more: count on the right-hand column there.

## Papers
Euclidean distance transform for shrinking walkable ground: Danielsson 1980. Convex merging: Hertel and Mehlhorn 1983. String pulling: Lee and Preparata 1984. Avoidance: van den Berg, Guy, Lin and Manocha, *Reciprocal n-body collision avoidance*, 2011. Volumes: Nash, Daniel, Koenig and Felner, *Theta\**, 2007; Amanatides and Woo 1987. Cars: Dubins 1957; Dolgov, Thrun, Montemerlo and Diebel 2008; Coulter 1992 (pure pursuit).
