### Added
- `vfx`: `shadow no`. Debris and smoke of such a layer throw no shadow; smoke still shades itself.
- `vfx`: `even yes` for `meshes`. Pieces stand as they were modelled, upright in the effect, in one shape, tone and glow, for marks and signs. `angle` and `spin` turn them about the effect's axis.
- `vfx`: six plain looks for sprites and decals, `disc`, `hoop`, `dashes`, `square`, `cross` and `arrow`. `detail` makes their lines finer, `erode` their edge softer.
- `vfx.Vfx.add_picture`: a picture of the game's own as a decal, `picture 1` in the text of an effect. It bends over the ground and fades, turns and pulses like a look.
- `vfx.Vfx.shoot`: an effect flies from one place to another at `shot 20` metres per second, and `vfx.Vfx.arrivals` tells when and where it is there.
- `vfx.Vfx.carry`: for effects that hang on something drawn, as the flame on a torch in a hand. Particles with `ride 1` are drawn exactly where it is, however fast it moves; with `move_to` they are up to two ticks behind.

### Fixed
- `vfx`: smoke and dust had hard edges at the side of the picture while the camera turned, in frames of one scene pass.
- `vfx`: dust close to somebody who moves was missing where that one had stood a moment before, in frames of one scene pass.
