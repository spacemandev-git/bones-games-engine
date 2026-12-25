### Added
- `a.mix(b, t)` for `f32`, `math.Vec2`, `Vec3` and `Vec4`, from `geo`: the way from one value to another. With Blood 0.0.23 `a.lerp(b, t)` takes many times as long as it did; the engine uses `mix`, and a game that blends thousands of values each frame should too.

### Fixed
- `cloth.Rubble`: bricks and splinters that touched edge to edge were pushed apart again and again, and in one of six broken walls a brick rocked for ever and kept being computed. They lie still now and go to sleep. `Rubble.load` still takes snapshots of 0.5.0.
- `nav`: a walker of a `Crowd` could stand at a doorpost for ever, most of all where doors open and close or a wall runs at an angle: in 34 of 90 made-up yards with two doors at least one of 40 never came through. Now none does, and crowds are through doors about a twentieth sooner. Walkers take slightly other ways than before.
- This version is made for Blood 0.0.23. In your checkout: `git pull`, then `blood pkg fetch`; the compiler comes by itself. A project in a folder of its own: `blood toolchain use 0.0.23`, then `blood pkg lock`. If the new compiler then says ``no method `.look` on `art.Shelf` `` or calls a function ambiguous, the game uses a package that its `package.blood` does not name: add it to `deps`.
