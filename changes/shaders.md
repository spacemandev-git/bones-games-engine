### Added
- `gfx.Frame.bare` and `equip`, also for `vfx.Vfx` and `kit.Pools`: `new` in two steps, so that a game which brings its own sky, or may never play an effect, does not compile what it does without. `new` is as before.

### Faster
- In browsers, 2D games on the kit start without compiling what draws 3D scenes, effects and ponds: Fallen Stars makes 10 pipelines instead of 66. In Firefox its first picture comes after 0.5 s on a first visit instead of 2.9. It counts for games that open no scene anywhere in their files.
- Games with a sky compile four pipelines less at the start: a plain sky that was thrown away at once, and a background that nothing drew.
- The shaders of the sky's noises, of effects, of the materials' paint and of near rock and snow compile in 10 to 80 % less time. Pictures are the same. With an empty driver store, on Linux, scene games start 6 to 8 % sooner natively, and the side view starter shows its first picture in Firefox after 5.4 s instead of 6.3.
- terrain: ground with `ViewDesc.fine` takes 14 to 19 % less of the graphics card's time in the opaque pass.
