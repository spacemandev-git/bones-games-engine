# vfx

Particle effects as data, simulated and drawn on the GPU, with tools that let an agent write, look at, change and match them. No image files: every sprite, mesh and decal is a formula. The same seed and time always give the same picture.

## For agents: the loop

Build with `tools/blood build vfx_demo.main -o build/vfx_demo`, then run with `BONES_HEADLESS=1 BONES_SIZE=480x270` and:

| Settings | Result |
|---|---|
| `VFX_DO=list` | presets and every word it knows |
| `VFX_DO=describe VFX_SAY="blue ice explosion with lingering mist"` | `build/NAME.vfx`, its contact sheet `build/vfx_NAME.png`, measurements, and the words it did not understand |
| `VFX_DO=refine VFX=explosion VFX_SAY="slower, more sparks, warmer"` | the same for a changed effect |
| `VFX_DO=review VFX=fire` (`gallery VFX=a,b,c`, `print VFX=fire`) | contact sheet and measurements (four moments of each; the text) |
| `VFX_DO=compare VFX=fire VFX_REF=...` | differences in words and a sentence to `refine` with |
| `VFX_DO=fit VFX_REF=...` | searches settings; `build/fit.vfx`, `build/vfx_fit.png` and the `refine` sentence it amounts to |
| `VFX_DO=frames VFX=fire` | single frames, and the settings to use them as a reference |

`VFX` is a preset or a `.vfx` file. `VFX_REF` is `a.png,b.png`, `frame_#.png`, or one sheet (`VFX_GRID=4x3` unless it came from `review`). Say what you know of the reference: `VFX_TIMES="0.1 0.4 1"` or `VFX_FPS`, `VFX_EMPTY` (the view without the effect), `VFX_CAMERA="5 1.2"` (distance, height). `VFX_TRIES` limits a fit (use `BONES_SIZE=256x144`), `VFX_OUT` is where to save.

Work in this order: `describe`, open the sheet, `refine`; for a reference, `fit`, then `compare` and `refine` what is left. Sentences: `with`/`and`/commas add, `without`/`no` remove, `ring of fire` arranges, a clause that names a thing changes only that. Exact changes mix in: `smoke.life 2..4`, `sparks.count *0.5`, `all.hue +40`.

## In a game

```
let fx = vfx.Vfx.new(frame, vfx.VfxDesc {})
let boom = fx.define(vfx.preset("explosion") ?? vfx.Effect {})     // or vfx.parse(text).effect, Effect.describe(..).effect
let h = fx.play(boom, vfx.Place { pos, dir, scale: 1.5, seed: 7 }) // move_to, stop, kill, alive, blade
let _ = fx.tick()              // once per 60 Hz step, at most 8 a frame
fx.lights(mut lights)          // before Frame.begin; fx.shake(eye) moves the camera
fx.upload(); fx.compute(frame, mut cmd, true)
fx.cast(mut cmd)               // in shadow passes; draw in the opaque pass; draw_late in the late pass
fx.draw_behind(mut frame, batch, mut cmd)   // late pass, just before batch.draw_late: glass covers the smoke behind it
fx.draw_under(mut frame, 0.0, mut cmd)      // late pass, just before water.draw_late, with the height of still water
```

`set_ground`, `set_floor` give it the ground, `add_surface` a mesh to be born on. `Studio.render` is a complete frame to copy.

## The text

```
effect puff
duration 0.4              also: loop yes, stage day|dusk|night, show SECONDS, view DISTANCE HEIGHT
layer smoke sprites       sprites trails meshes | slash beam bolt decal light flash shake
  burst 30 over 0.1
  life 0.7..1.4           a range
  alpha 0:0 0.1:0.5 1:0   a curve over life, time:value
  color 0:#b8a48a 1:#fff  a gradient; `glow #ff8020*6` is brighter than white
```

A mistake is answered with its line, what is wrong and what to write. Metres, seconds, degrees; +Y is the direction it is placed along.

- **When** `delay`, `burst N over S`, `every S times N`, `rate`, `until`, `from LAYER death|trail|hit N`
- **Where** `shape point|sphere|cone|ring|disc|box|line|mesh X Y Z`, `shell`, `offset`, `surface`
- **Motion** `dir`, `spread`, `speed`, `out`, `swirl`, `inherit`, `life`, `gravity`, `drag`, `wind`, `noise STRENGTH SIZE RATE`, `vortex`, `pull STRENGTH X Y Z`, `collide ground|scene bounce|stick|die 0.3`
- **Looks** `look` (glow smoke fireball flame spark star ring glyph rune leaf chip bubble drop snow wisp splash swirl heat shock orb rock shard petal scorch crack splat blade energy), `facing camera|motion|flat|upright`, `size`, `grow`, `aspect`, `stretch`, `angle`, `spin`, `color` (lit), `glow` (light), `alpha`, `cover` (0 additive, 1 opaque), `erode`, `lit`, `soft`, `detail`, `ramp`, `flicker`, `vary`, `front`, `trail`
- **Others** `arc`, `width`, `chaos`, `branches`, `reach`, `shake`

`heat` and `shock` bend the scene behind them. `struct Layer` documents each field.

## Numbers

1920x1080, fastest frame of each timer slot, on a GPU shared with other programs (typical frames there were slower). `opaque` and `late` are whole passes with the demo's scene.

| ms | simulate | light | sort | opaque | late | CPU, whole frame |
|---|---|---|---|---|---|---|
| showcase, six effects | 0.02 | 0.04 | 0.06 | 1.3 | 0.9 | 1.0 |
| explosion | 0.01 | 0.03 | 0.06 | 1.0 | 1.5 | 0.3 |
| 1,000,000 sparks | 1.1 | 0.6 | 0.35 | 2.2 | 2.5 | 0.4 |

Smoke with glass (`glass_demo`, `TURN=20`, whole late pass in ms, 1920x1080, NVIDIA GB10 with other programs at 80 to 90 % of it; one or two runs each, so read them to a tenth):

| | without the call | with it |
|---|---|---|
| smoke, no glass in view; or glass, no smoke | 0.4 | 0.4, nothing is recorded |
| smoke on both sides of three panes and a ball | 0.67 | 1.10 |
| smoke over water, `draw_under` | 1.71 | 2.04 |

About 0.2 ms of that is fixed: the depth of the glass, and the picture resolved and blurred again. Only frost, lenses and water need the second part. The rest is sprites going through the GPU twice.

`fit`, with 0 the same and 1 nothing in common, choosing the preset itself, about 430 tries in 2 to 2.5 minutes. Measured before `fit` learned to add, swap and
recolour layers; not measured again since. Now 800 tries are a good number and 300 the least that finds much:

- An explosion with six hidden changes, frame times, camera and empty view given: 0.40 to **0.03**. Speed came back as 0.72 (hidden 0.70), size 0.74 (0.75), hue +197 (+200). This is the easy case: the changes are ones `fit` can make, and the random seed is the same.
- One contact sheet of a described "slow green poison explosion with orange sparks and no debris", only times given: 0.49 to **0.19**. Colour, timing and brightness match; the sparks came out green, the bubbles are missing and the late smoke is too dark.

## Limits

- 1,048,576 particles, 1024 playing layers. Particles are sorted by 16-bit depth.
- Particles are parted at the nearest glass only: smoke between two panes is drawn behind both. Glass drawn by `mat.Paint` or `cloth.Drape` does not count, only that of the `gfx.Batch` given.
- `draw_under` takes the water as flat and as deep as the ground below the particle: bubbles over deep sea fade out with the sea floor, and the far side is not seen from below.
- `collide scene` uses the depth of the last frame: what the camera does not see is not hit, and it is not repeatable if the camera moves differently.
- Smoke shadows itself through a coarse 16³ grid per effect (64 effects at once), not other effects, and casts no shadow on the scene. Only mesh particles do.
- Words are matched by rule, not understood; look at `not understood`.
- `fit` tunes, removes, adds, swaps and recolours layers of the nearest presets, of `VFX` or from nothing. Its `refine` sentence names only the tuned knobs: take `build/fit.vfx` for the rest.
- Footage needs a still background. A part of the effect that stands in the same place in every frame counts as background, so give `VFX_EMPTY` for loops. Real footage is untested.

Papers and methods: Merrill and Grimshaw (radix sort), Bridson et al. 2007 (curl noise), six-way lighting for smoke sprites, Wrenninge et al. (multiple scattering octaves), Perlin and Worley noise, Catmull-Rom splines.
