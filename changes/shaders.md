### Added
- `gfx.Frame.bare` and `equip`, also for `vfx.Vfx` and `kit.Pools`: `new` in two steps, so that a game which brings its own sky, or may never play an effect, does not compile what it does without. `new` is as before.

### Faster
- In browsers, 2D games on the kit start without compiling what draws 3D scenes, effects and ponds: Fallen Stars makes 10 pipelines instead of 66. It counts for games that open no scene anywhere in their files.
- Games with a sky compile four pipelines less at the start: a plain sky that was thrown away at once, and a background that nothing drew.
