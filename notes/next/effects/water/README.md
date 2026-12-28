# Water and weather: old beside new

28 December 2026, `v09/fx-water`. After the judge's second verdict ([`judge-2`](../judge-2/README.md)). Eight effects in a real scene from the play camera: near by day (natively and as in a browser without WebGPU), near by moonlight, and 20 m off.

![old beside new](old-new.jpg)

## What changed
- `water_fountain`: a body of water that rises, breaks at the top and falls, with drops and rings.
- `water_splash`: a thick pale crown, at 0.6 of its size in the first frame.
- `rain`: three depths, fading near the camera, with rings on the ground. WebGL2 shows as many drops as WebGPU, because it asks for no more than fit there.
- `snow_step`, `blizzard`, `lava_bubbles`, `waterfall`, `rising_bubbles`: drawn anew.
- `draw_wgsl.blood`: `look splash` hides more the whiter it is; rain close to the camera fades.

## What it costs
NVIDIA card, 1920x1080, one effect in the stage scene, old to new. The card's column is the passes that draw the scene and the effect, and hardly changed between runs.

| effect | card, ms |
| --- | --- |
| water_fountain | 0.211 → 0.222 |
| water_splash | 0.208 → 0.210 |
| rain | 0.224 → 0.230 |
| snow_step | 0.188 → 0.189 |
| blizzard | 0.219 → 0.225 (before its fine snow was thinned once more) |
| lava_bubbles | 0.220 → 0.220 |
| waterfall | 0.308 → 0.350 |
| rising_bubbles | 0.184 → 0.184 |

On WebGL2 the processor moves the particles. The machine was busy (load 18 to 39), so single times are worth little there. `blizzard` was measured in 28 pairs of runs: 1.39 → 1.43 ms of processor time a picture, whole stage. For the others, the lowest of four runs: `water_fountain` 1.47 → 1.55, `waterfall` 1.85 → 1.82, `lava_bubbles` 1.14 → 1.13; `rain` 2.19 → 2.18 and `rising_bubbles` 0.71 → 0.63 in an earlier round. `water_splash` and `snow_step` were not measured that way. What the card needs on WebGL2 was not measured: no timers there.

## Not solved
- `water_splash` in the look one-bit is by day only a faint outline.
- Rings of `rain` also lie on grass, where real drops leave none.
