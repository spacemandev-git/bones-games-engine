# show_ruins

A cathedral that the forest has taken back: broken vaults, carved piers, guardians, stained glass that throws its colours on wet
stone, an oak in the nave. Wander, light the candles at the guardians' feet, ring the bell, wake the great window behind the altar.

- **Walk** WASD or arrows, Shift runs; **look** by dragging; gamepad sticks and right trigger; on touch the stick at the lower left and a drag.
- **1** triangles in the scene and on screen, **2** colours every cluster, **3** sound (it starts with the first input). Also buttons at the upper right.
- Settings: `DETAIL=1` cuts every stone finer (23 million triangles instead of 9.6), `VIEW=clusters`, `WAKE=1`, `PLAIN=1` (no interface),
  `EYE`, `LOOK`, `FOV`, `AT=x,z,yaw`, `GI=off|low|medium`, `TARGET_MS`.

## What it costs
| | |
| --- | --- |
| Download | 1.0 MB compressed, everything made on arrival |
| Stone | 1.14 million triangles carved, 711 instances, 9.6 million in the scene |
| Drawn at 1080p | about 0.3 to 0.5 million, and 0.6 to 1 million for shadows |
| Building | 5 to 7 s in a browser, one thread, on a desktop busy with other work; 1.9 s native |
| GPU at 1080p | about 3 ms on an RTX 5090 that other programs shared; the resolution follows an 11 ms goal |
| Script | about 1 ms a frame in a browser |

## How it is made
`shape` has the noise and sheets, `pieces` the masonry, `growth` the guardians (a distance field), rubble, roots and ivy. `place` puts it together
in 29 steps, one a frame while loading. `look` has the shaders: relief, moss by damp and direction, glass, water, light in the air. `life` and `sound` are the rest.
Stone goes through `engine/vgeo`, dressed by `Vgeo.dress`; bounced light is `engine/gi`, trees and ferns `engine/foliage`.

## Text recipes
The hero is `cast.make("ranger")`. Sounds are the mixer's words: "birds", "wind", "drip", "bell", "whoosh", "sparkle".

## Limits
The hero does not climb the rubble, and walks through small stones. Reflections show only what is on the screen.
