### Added
- `a.mix(b, t)` for `f32`, `math.Vec2`, `Vec3` and `Vec4`, from `geo`: the way from one value to another. With Blood 0.0.23 `a.lerp(b, t)` takes many times as long as it did; the engine uses `mix`, and a game that blends thousands of values each frame should too.

### Fixed
- This version is made for Blood 0.0.23. In your checkout: `git pull`, then `blood pkg fetch`; the compiler comes by itself. A project in a folder of its own: `blood toolchain use 0.0.23`, then `blood pkg lock`.
