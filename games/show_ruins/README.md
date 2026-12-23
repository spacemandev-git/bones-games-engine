# show_ruins

A cathedral that the forest has taken back: broken vaults, carved piers, guardians, stained glass that throws its colours on wet
stone, an oak in the nave. Wander, light the candles at the guardians' feet, ring the bell, wake the great window behind the altar.

- **Walk** WASD or arrows, Shift runs; **look** by dragging; gamepad sticks and right trigger; on touch the left thumb on the stick, the right one to look, both at once.
- **1** triangles in the scene and on screen, **2** colours every cluster, **3** sound (it starts with the first input). Also buttons at the upper right.
- Settings: `DETAIL=1` cuts every stone finer (the default is 0.65, in a browser 0.4), `VIEW=clusters`, `WAKE=1`, `PLAIN=1` (no interface),
  `EYE`, `LOOK`, `FOV`, `AT=x,z,yaw`, `GI=off|low|medium`, `SCALE` (at most 0.85 of the window, 0.67 on phones, then scaled up), `TARGET_MS`.
- `BONES_VARIANT=7` begins elsewhere in the ruin, the great window dark or alight; `tools/bones` can play, watch and record the game.

## What it costs
| | |
| --- | --- |
| Download | 1.0 MB compressed, everything made on arrival |
| Stone | 1.2 million triangles carved, 10 million in the scene; in a browser 0.46 and 3.8 million |
| Drawn at 1080p | about 0.2 million, and 0.6 million for shadows |
| First picture in a browser | 3.8 s in a free moment, 5 to 10 s while other programs fill the same GPU; 6 to 7 s when the driver has none of the shaders yet. 2 s native |
| GPU at 1080p | 1.4 ms on an RTX 5090, all passes, the least of 240 frames; the resolution follows an 11 ms goal |
| Script | about 1 ms a frame |

## How it is made
`shape` has the noise and sheets, `pieces` the masonry, `growth` the guardians (a distance field), rubble, roots and ivy. `place` puts it together
in 36 steps, spread over the frames of the loading screen. `look` has the shaders: relief, moss by damp and direction, glass, water, light in the air. `life` and `sound` are the rest.
Stone goes through `engine/vgeo`, dressed by `Vgeo.dress`; bounced light is `engine/gi`, trees and ferns `engine/foliage`.

## Text recipes
The hero is `cast.make("ranger")`. Sounds are the mixer's words: "birds", "wind", "drip", "bell", "whoosh", "sparkle".

## Limits
The hero goes round fallen blocks, not over them. The first look at the clusters halts while their shader compiles. Reflections show only what is on the screen.
