# vfx

Particle effects as data, simulated and drawn on the GPU, with tools that let an agent write, look at, change and match them. No image files: every sprite, mesh and decal is a formula. The same seed and time always give the same picture.

## For agents: the loop

Build with `tools/blood build vfx_demo.main -o build/vfx_demo`, then run with `BONES_HEADLESS=1 BONES_SIZE=480x270` and:

| Settings | Result |
|---|---|
| `VFX_DO=list` | presets and every word it knows |
| `VFX_DO=describe VFX_SAY="the boss lands"` | `build/NAME.vfx`, its sheet `build/vfx_NAME.png`, what was guessed or not understood, what is wrong, and the line for the game. One too small to see is made larger at once |
| `VFX_DO=refine VFX=explosion VFX_SAY="slower, more sparks, warmer"` | the same for a changed effect |
| `VFX_DO=review VFX=fire` | the sheet (its first six frames; its life by day and by night; from play distance by day and by moonlight, in the pixels of a 960x540 picture; its outline), numbers, and complaints, the worst first, each with a sentence for `refine` |
| `VFX_DO=faults VFX=a,b,c` | the complaints alone, a line each; `VFX_SAY=mend` tries every cure |
| `VFX_DO=film VFX=fire VFX_OUT=x.avi` | three seconds at 60 pictures a second; `x.png`: 24 frames one by one, to see flicker |
| `VFX_DO=gallery VFX=a,b,c`, `print VFX=fire` | the third frame and four moments of each; the text |
| `VFX_DO=words VFX_SAY=file.txt` | what each line of a file becomes; nothing is drawn |
| `VFX_DO=compare VFX=fire VFX_REF=...` | differences in words and a sentence to `refine` with |
| `VFX_DO=fit VFX_REF=...` | rebuilds the effect it is shown: picks, adds, swaps, removes and recolours layers, then tunes them; `build/fit.vfx`, `build/vfx_fit.png` (reference above, effect below) and what it did |
| `VFX_DO=frames VFX=fire` | single frames, and the settings to use them as a reference |

`VFX` is a preset, a name of `library/effects` or a `.vfx` file. `VFX_REF` is `a.png,b.png`, `frame_#.png` (a film cut into pictures), an `.avi`, or one sheet (`VFX_GRID=4x3` unless it came from `review`). What you do not say, `fit` guesses: `VFX_TIMES="0.1 0.4 1"` or `VFX_FPS`, `VFX_EMPTY` (the view without the effect), `VFX_CAMERA="5 1.2"` (distance, height). Give `VFX_EMPTY` whenever the effect is already there in the first frame. `VFX_TRIES` limits a fit (1000), `VFX=NAME` starts it from that effect, `VFX=nothing` from none, `VFX_OUT` is where to save.

Work in this order: `describe`, open the sheet, `refine`; for a reference, `fit`, then `compare` and `refine` what is left. Sentences: `with`/`and`/commas add, `without`/`no` remove, `ring of fire` arranges, a clause that names a thing changes only that. A sentence may also say what happens: `the sword hits metal`, `a barrel breaks`, `the hero picks up a coin`. What one names outright counts first, then what happens, then what it happens with; the tables are in `senses.blood`, and a new file of `library/effects` needs a row in `LIBRARY` there. `Said.shelf` names the library files a sentence leads to: read them and call `Effect.describe_from`; until then something of the engine's own stands in (`Kit.effect` does all this). Exact changes mix in: `smoke.life 2..4`, `sparks.count *0.5`, `all.hue +40`.

## In a game

```
let fx = vfx.Vfx.new(frame, vfx.VfxDesc {})
let boom = fx.define(vfx.preset("explosion") ?? vfx.Effect {})     // or vfx.parse(text).effect, Effect.describe(..).effect
let h = fx.play(boom, vfx.Place { pos, dir, scale: 1.5, seed: 7 }) // move_to, stop, kill, alive, blade
let _ = fx.tick()              // once per 60 Hz step; particles show at most 8 a frame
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

- **When** `delay` (negative with a `rate`: the loop begins full, as if it had run so long already), `burst N over S`, `every S times N`, `rate`, `until`, `from LAYER death|trail|hit N`
- **Where** `shape point|sphere|cone|ring|disc|box|line|mesh X Y Z` (bolts in a `sphere` strike out in all directions), `shell`, `offset`, `surface`
- **Motion** `dir`, `spread`, `speed`, `out`, `swirl`, `inherit`, `ride`, `life`, `gravity`, `drag`, `wind`, `noise STRENGTH SIZE RATE`, `vortex`, `pull STRENGTH X Y Z`, `collide ground|scene bounce|stick|die 0.3`
- **Looks** `look` (glow smoke fireball flame spark star ring glyph rune leaf chip bubble drop snow wisp splash swirl heat shock orb rock shard petal scorch crack splat blade energy dust), `facing camera|motion|flat|upright`, `size`, `grow`, `aspect`, `stretch`, `angle`, `spin`, `color` (lit), `glow` (light), `alpha`, `cover` (0 additive, 1 opaque), `erode`, `lit`, `soft`, `detail`, `ramp`, `flicker`, `vary`, `front`, `trail`
- **Others** `arc`, `width`, `chaos`, `branches`, `reach`, `shake`

`soft` is the metres over which a sprite fades before what is behind it (0.2). In most frames that is told by the last picture, so an effect on something that turns with the eye, such as a torch in the hand of the player, wants `soft 0`: after a quick turn it would fade where the hand was.

Smoke throws a soft shadow of the sun on the scene and takes the light of other effects: of their `light` layers, or of their glowing particles if they have none. The look `dust` is a haze with no outline: use hundreds of small sprites a second at an `alpha` near 0.15, not a few dense ones. The cloud as a whole is bright at its rim when the sun is behind it, and it thins out within six metres of the camera (small puffs: five times their size). By night smoke, dust, snow and water stay visible by the light of sky and moon, so give them no `glow`. `heat` and `shock` bend the scene behind them. `splash` is a clear film of water with a bright rim, `drop` a clear drop, or an opaque one of slime or paint with `erode 1`; `shard` is glass that flashes as it turns. `flame` is one tongue: a fire is five to seven of them with `life 1000`, `ride 1`, `facing upright` and `color #000000`, or the fire's own lamp lights the flames flat yellow. What has `life 1000` opens in 0.3 seconds. Pieces smaller than ten centimetres throw no shadow. Meshes that face `motion` lie along their flight. `struct Layer` documents each field.

In a [drawn look](../style/README.md) the same effect is drawn as the look draws: flat tones, a rim, a line round the whole, a few pictures a second. Nothing in the effect says so. `heat` is left out there and `shock` is a ring; a layer that adds light hides what is behind it as far as it is bright, or it would be lost on white paper. Between two pictures sprites stand still in the world, though not in the first tenth of a second of an effect; what a turn of the camera brings into view may come one picture late. All sprites are sorted then.

## Numbers

M4, 1920x1080, fastest frame of each timer slot, on a GPU shared with other programs. `opaque` and `late` are whole passes with the demo's scene.

| ms | simulate | light | sort | nearest shadow map | opaque | late | CPU, whole frame |
|---|---|---|---|---|---|---|---|
| showcase, six effects | 0.02 | 0.05 | 0.06 | 0.14 | 1.2 | 0.9 | 0.7 |
| explosion | 0.01 | 0.03 | 0.06 | 0.12 (0.06 without its smoke) | 2.0 | 3.0 | 0.6 |
| 1,000,000 sparks | 1.1 | 0.6 | 1.6 | 0.06 | 1.9 | 30 | 0.6 |

The GPU was busy: an earlier measurement of the last row had 0.35 for the sort and 2.5 for `late`, and that older version, run again beside this one, took 1.9 and 29.

Smoke with glass ([`glass_demo`](https://github.com/spacemandev-git/bones-games-engine/tree/v0.4.0/games/glass_demo) of v0.4.0, `TURN=20`, whole late pass in ms, 1920x1080, NVIDIA GB10 with other programs at 80 to 90 % of it; one or two runs each, so read them to a tenth):

| | without the call | with it |
|---|---|---|
| smoke, no glass in view; or glass, no smoke | 0.4 | 0.4, nothing is recorded |
| smoke on both sides of three panes and a ball | 0.67 | 1.10 |
| smoke over water, `draw_under` | 1.71 | 2.04 |

About 0.2 ms of that is fixed: the depth of the glass, and the picture resolved and blurred again. Only frost, lenses and water need the second part. The rest is sprites going through the GPU twice.

`fit` on films it was not made from: four painted by `games/vfx_demo/refs/paint.mjs` (noise and lines, two over busy pictures), three rendered by the `fluid` package, four effects written by hand in `refs/*.vfx`. Nothing given but frame times, 1000 tries, scored afterwards by `compare`: 0 is the same, 1 nothing in common. In brackets, how much of the change in the film the effect explains; below 0 it is worse than showing nothing.

| | tuning a preset only (before) | now | | before | now |
|---|---|---|---|---|---|
| lightning orb, brick wall | 0.73 | **0.18** (64 %) | coloured smoke | 0.43 | **0.26** (20 %) |
| rising light columns | 0.67 | **0.20** (44 %) | spore swirl | 0.53 | **0.27** (30 %) |
| fireball, night street | 0.68 | **0.22** (59 %) | curse | 0.54 | **0.29** (36 %) |
| burning crate | 0.73 | **0.23** (32 %) | spiral trail | 0.67 | **0.33** (14 %) |
| blue geyser | 0.47 | **0.24** (51 %) | campfire | 0.68 | **0.39** (-9 %) |
| | | | chimney smoke, forest | 0.72 | **0.52** (-106 %) |

Before, all eleven were below 0 %. The chimney with `VFX_EMPTY` given: 0.29 (15 %). The spiral as an AVI, without times: 0.30 (26 %). Colour, place, size and timing come out right; single shapes do not: the crate's flames became a glowing disc under red smoke, the three smoke colours mix, the chimney has stray streaks. Take the result as a start for `refine`.

## Light costs less than smoke

While every sprite layer that plays only adds light (`cover 0`, no look that shows the scene through itself), nothing is sorted: light adds up the same in any order. With `ramp 0` as well they are drawn by a small shader of their own, which looks up what is one for a whole sprite at its corners and not for every pixel. It is one pipeline more, made when such an effect is defined. As soon as something else plays, everything is sorted and drawn by the large shader again; the picture stays the same, but for the last bit of a sum.

## Limits

- **Without WebGPU** (a browser that has only WebGL2, or `BONES_GPU=webgl2` natively) the processor moves the particles, [`engine/motes`](../motes/motes.blood), and the same shaders draw them: all presets and the
  library look the same but for what follows.
  - There are at most 12288 particles in the air for all effects together, and each effect gets at most half of what is left when it starts. One that asks for more has fewer where it has most: `rain` loses drops and keeps its mist.
    No layer goes below 24. The log says once that effects have fewer.
  - `collide scene` meets the ground of the game (`Vfx.set_ground`, `Vfx.set_floor`) and nothing else, for only the graphics card knows what the last picture showed. The log says it once.
  - What draws effects is made one thing a picture, beginning a second and a half after a game has said that it may play some, so that the first effect holds nothing up.
  - A shader of `SIM`, `GATHER`, `SORT` or `SHADE` that changes has to change in `motes.blood` too: `games/vfx_test/hand_tests.blood` compares where the particles are and what the pictures show. A new look needs nothing.
- **Memory of the card**: 128 bytes a particle, for as many as the playing effects have needed at once so far. It begins with 16,384 (2 MB), doubles when an effect needs more, never shrinks, and ends at `VfxDesc.particles`; the default, 262,144, would be 34 MB. What cannot be had there any more is left out.
- **Looks**: the shaders of sprites hold only the looks that an effect defined so far has. One with a new look, defined while the game runs, shows it in a browser about a tenth of a second later, and natively the picture waits once. Define what a game will need at its start.
- 1,048,576 particles, 1024 playing layers. Particles are sorted by 16-bit depth: up to 256 in one step, up to 65,536 in two rounds of 8 bits, more in four of 4.
- Particles are parted at the nearest glass only: smoke between two panes is drawn behind both. Glass drawn by `mat.Painter` or `cloth.Drape` does not count, only that of the `gfx.Batch` given.
- `draw_under` takes the water as flat and as deep as the ground below the particle: bubbles over deep sea fade out with the sea floor, and the far side is not seen from below.
- `collide scene` uses the depth of the last frame: what the camera does not see is not hit, and it is not repeatable if the camera moves differently.
- Smoke is shadowed through a coarse 16³ grid per effect, 64 effects at once. Its shadow falls on the scene from the sun only, not from lamps, is dotted when seen close, and does not fall on the smoke of other effects.
- Glow without a `light` layer lights the smoke of other effects, not the scene. Bolts and beams are not counted.
- A complaint is a measurement, not taste. White over a quarter of the picture for three frames; under 20 pixels at play distance (2.5 times as far as the camera that holds it, 12 to 34 m); whole in its first frame, or cut off within two; light on the floor over three times as wide; under 15 % left by moonlight; matter over 60 % as bright by night as by day; a loop that takes over a second to fill. A candle is small and will be called so.
- Words are matched by rule, not understood; look at `not understood`.
- `fit` tunes, removes, adds, swaps and recolours layers of the nearest presets, of `VFX` or from nothing. Its `refine` sentence names only the tuned knobs: take `build/fit.vfx` for the rest.
- `fit` wants a still camera. What moves in every frame, or is there from the first one, ends up in the view it guesses: give `VFX_EMPTY`. Tested on made films only, no camera footage.

Papers and methods: Merrill and Grimshaw (radix sort), Bridson et al. 2007 (curl noise), six-way lighting for smoke sprites, Wrenninge et al. (multiple scattering octaves), Perlin and Worley noise, Catmull-Rom splines, Enderton et al. 2010 (stochastic transparency) with Bayer's ordered dither for smoke shadows, Lloyd's k-means to take a film apart.
