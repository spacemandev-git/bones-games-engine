# Effects without WebGPU: pictures, and how to measure the cost

`first.jpg`, `native.jpg` and `worst.jpg` show WebGPU on the left or above and WebGL2 beside or below it. `night.jpg`, after `fx-looks`: `smoke_column` and `house_fire` with compute shaders on the left and without on the right, by day, by night and by moonlight.

Cost, on a calm machine: build the old and the new state in two checkouts (`tools/build-web.sh starter`, `start_third`, in the new one also `vfx_demo`), then, from the new one:

`node notes/next/effects/web/cpu.mjs 5 1 '../old|starter|' '.|starter|' '../old|start_third|' '.|start_third|' '.|vfx_demo|VFX=nothing' '.|vfx_demo|VFX=smoke_column' '.|vfx_demo|VFX=smoke_column&VFX_COPIES=12'`

5 rounds at full speed; `4` instead of the `1` slows the page four times. It prints the processor time of the page's thread for a picture, the least of all rounds first.

## Measured on 28 December 2026

SpaceTower, Chromium with `?gpu=webgl2` on its graphics card, 1280x720. Processor time of the page's thread for a picture in ms, the least of all rounds, and all rounds behind it. Load 1.5 to 25, for others began to build again. "Before" is the joined state 515b83af4, "now" the same with these effects.

| | before | now |
| --- | --- | --- |
| `starter` | 2.04 (2.18 2.40 2.70 2.75) | 2.56 (2.66 2.74 2.77 2.85) |
| `starter`, page four times slower | 6.49 (7.11 7.87) | 7.32 (8.10 9.28) |
| `start_third` | 4.11 (4.16 4.26 4.27 4.62) | 3.76 (4.23 4.23 4.25 4.68) |
| `start_third`, four times slower | 14.31 (14.47 14.64) | 12.86 (14.59 15.26) |

`starter` costs more in every pair of rounds, 0.3 to 0.5 ms: lights play over its lanterns all the time, and before nobody saw them. `start_third` shows no difference beyond the scatter. All ran with 57 to 60 pictures a second in their best round.

| `vfx_demo`, now | full speed | four times slower |
| --- | --- | --- |
| no effect | 0.94 (1.22) | 2.08 (3.16 3.54) |
| `smoke_column` | 1.39 (1.74) | 3.07 (4.00 4.75) |
| 12 of `smoke_column` | 4.47 (5.01) | 16.63 (16.89 18.18), 52 to 57 pictures a second |
| `campfire` | 1.32 (1.45) | |
| 12 of `campfire` | 4.19 (4.68) | |
| 12 of `explosion` | 3.97 (4.31) | |

So a page four times slower keeps its 60 with one large effect, and just misses it with twelve columns of smoke.

The longest picture with the first effect, wall time in ms, single visits at a load of 5 to 12 (`cpu.mjs` does not measure this):

| | full speed | four times slower |
| --- | --- | --- |
| `explosion` | 4.8 4.6 4.6 | 22.1 30.5 22.3 |
| `smoke_column` | 3.4 4.2 | 13.2 15.1 12.8 |
| getting ready, a picture | 1.9 to 3.9 | 7.7 to 12.6, once 45 where the pictures before took 38 too |

Four times slower `explosion` so misses one beat of 60 a second, or two. Before everything was made one thing a picture, the first effect took 137 to 141 ms there.

Memory of the page: 1 to 2 MB more. What the graphics card needs in time was not measured.
