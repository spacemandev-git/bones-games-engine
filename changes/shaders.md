### Added
- `gfx.Frame.bare` and `equip`, also for `vfx.Vfx` and `kit.Pools`: `new` in two steps, so that a game which brings its own sky, or may never play an effect, does not compile what it does without. `new` is as before.

### Faster
- 2D games on the kit (`sky: false` and `k.quality.flat()`) start without compiling what draws 3D scenes, effects and ponds: Fallen Stars makes 14 pipelines instead of 66. A model, an effect or a pond that comes later brings it all with it.
- Games with a sky compile four pipelines less at the start: a plain sky that was thrown away at once, and a background that nothing drew.
