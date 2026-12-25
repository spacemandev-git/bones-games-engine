# water

Seas, shores, rivers and lakes from plain data, drawn on the GPU and answered on the CPU for physics.

```
let w = water.Water.new(frame, water.WaterDesc { weather: water.Weather.breeze() })   // an ocean, no setup
w.set_ground(heights, .None)          // shores follow from the ground; a second map paints calm water (0 still, 1 free)
w.set_inland([water.River { points, width: [8.0], flow: 13.0, style: water.Style.mountain() }],
             [water.Lake { outline, level: 4.0 }], .Some(heights))

w.tick(t)                             // every 60 Hz step
let s = w.surface(x, z, t)            // height, normal, velocity, depth; `w.inland.flow(x, z)` for drifting things
let p = hull.push(body) { x, z => w.surface(x, z, t) }   // force and torque for any physics engine
w.hull(water.Wake { x, z, dir_x, dir_z, speed })         // bow wave, wake, foam. `w.splash(x, z, radius, height)`: ripples
w.spray(eye, 40.0, 300, mut list)     // where water flies this step: for q in list { fx.play(surf, vfx.Place { pos: q.pos, dir: q.velocity, scale: q.size }) }

w.upload(camera, width, height)       // each frame
w.compute(mut cmd)                    // outside passes
w.draw_late(mut cmd)                  // first thing inside Frame.begin_late
```

Water of built land: `River { points: s.line(), width: s.widths(), flow: s.flow() }` for `m.water.rivers` and `Lake { outline: p.ring(), level: p.level }` for `m.water.lakes` of a `terrain.Map`; see `games/together`.

`Weather` is wind, fetch, swell, choppiness, foam and rain; `Weather.mix` moves between two, `Weather.beaufort(8.0)` makes one.
`WaterDesc.shore_detail: 1.0` (0 by default) is for a lens close to a beach: the edge of each sheet is found per pixel, foam is made of
bubbles, the wet film follows ripples in the sand, water mirrors the drawn sky, spray breaks into drops. The ground must carry the same relief:
declare `sand_wgsl(group)` in your own ground shader, bind `w.shore_buffers()` and add `sand_relief`. [`water_demo/strand.blood`](https://github.com/spacemandev-git/bones-games-engine/tree/v0.4.0/games/water_demo/strand.blood) of v0.4.0 does.
It costs several times the usual water: made for films and stills.
A simple spray is drawn already. For better close up, play an effect at the places `spray` lists, or read the
buffer `w.drops` (position, life, velocity, size) in shaders of your own.

**Tides.** The sea level may change while the game runs: set `w.sea.level`, then call `set_ground` again so that shores and breakers follow. That call costs by the size of its map, so
give it a coarse one and only every few centimetres: 97 x 97 heights took 1.6 ms natively. The drawn ground can stay fine; `ground` here only tells the waves how deep it is.

In a game: [a boat on the sea](../../docs/RECIPES.md#a-boat-on-the-sea). [`water_demo`](https://github.com/spacemandev-git/bones-games-engine/tree/v0.4.0/games/water_demo) of v0.4.0 has an ocean, a gale, a beach, a river, a boat and the view from under water.

## How far physics and picture differ
The CPU runs the two longest of four cascades, with the same bits natively and in a browser.
Vertical gap to the drawn sea at 200 places and 4 moments (`games/gputest/sea_tests.blood` checks half of them):

| | wave height | rms, all waves | largest | rms, shared waves |
|---|---|---|---|---|
| calm | 0.4 m | 2.1 cm | 7 cm | 0.2 cm |
| breeze | 1.5 m | 2.4 cm | 9 cm | 0.9 cm |
| gale | 6.2 m | 3.2 cm | 12 cm | 1.4 cm |
| beach, over 1 m deep | 1.5 m | 2.9 cm | 16 cm | 1.5 cm |

## Cost
Apple M4 Max, 1920 x 1080, least of many runs of 60 frames with other programs on the machine. Milliseconds; a plain M4 needs three to four
times as much:

| | ocean | gale | beach | river | boat | lens half sunk |
|---|---|---|---|---|---|---|
| waves, foam, spray, wake (slot `water.TIMER`) | 0.3 | 0.2 | 0.25 | 0.2 | 0.3 | 0.2 |
| late pass (`gfx.TIMER_LATE`) | 0.7 | 0.7 | 1.8 | 0.5 | 1.1 | 0.8 |

Apple's timer counts the wait for the opaque pass into the late one: on the beach up to 0.9 ms of the 1.8.
Mirror rays stop above the highest thing seen in their direction, so an empty horizon costs nothing.
On a plain M4 a coast with cliffs and a ship took 4.6 ms in the late pass, 1.5 of them for the mirrored scene: `mirror: false` is the setting for weak machines. Foam and caustics are under 0.1 ms.

CPU: `tick` 0.45 ms, `height` 0.7 us, `surface` 1 us (2.7 us near a shore), `push` 80 us for 54 cells, `set_weather` 3 ms,
`set_ground` 0.1 s for 513 x 513.
In a browser the six transforms of a `tick` are shared: in `games/dogfight` water takes 0.33 ms of a frame on four threads, 0.69 before (Chromium, 1280x720,
NVIDIA GB10). 60 ticks of `water` in `games/same`: 209 → 189 ms (as wasm on one thread, NVIDIA GB10 (20 arm64 cores, Linux, shared with other work), Node 24, median of five).

## Limits
- Without WebGPU waves, foam and wakes are drawn instead of computed; spray is left out.
- CPU heights leave out waves shorter than 3.3 m (they make about 2 cm, and would add half to the cost of `tick` and `height`), wakes, ripples, the
  tumbling of broken waves and bumps in rapids.
- Shore waves are made for beaches. At cliffs give `set_ground` a map that stays 3.2 m or more under water at the rock and set `WaterDesc.surf`: broken foam then lies where that map is less than 9 m deep.
- Shore waves, foam and wet sand reach 1 km from the camera. Their period is fixed by `set_ground`; call it again after big weather changes.
- Breakers curl over within 50 m of the camera and spill further out; physics feels the wave without its lip. Ground is a height map:
  no caves, and waves do not feel other meshes.
- Wakes are fine within 64 m of the camera, coarse to 256 m, and gone after that. 8 hulls and 16 splashes a frame, 32 styles of rivers and lakes together, 16384 drops.
- Rivers do not split or flood; the shape of the bed does not bend their flow. Falls are part of the river's sheet.
- The spray drawn here is soft sprites: fine from a few metres, faded out right before the lens.
- Mirrored objects must be on screen, and one that appears is mirrored a frame later. Water writes depth in the late pass, so draw other transparent things after it.
- The sea repeats after 1200 s and its cascades after 664, 141, 30 and 6.4 m, turned against each other so that no pattern shows.

- Several cameras: after `compute` for the first one, `water.look(cam, w, h)` before the draws of each other shows the same sea at the same moment. Wakes, foam and the waves at the shore are kept round the first camera; a player far from it sees open sea without them.

## Papers
Hasselmann and others 1973 (JONSWAP); Bouws and others 1985 (TMA); Donelan, Hamilton and Hui 1985 (spreading); Tessendorf 2001 and
Horvath 2015 (spectral seas); Bruneton, Neyret and Holzschuch 2010 (mean Fresnel); Olano and Baker 2010 (slope variance);
Monahan and O'Muircheartaigh 1980 (whitecaps); Strugar 2009 (levels of detail); Zhao 2005 (fast sweeping); Eckart 1952 (dispersion);
Stockdon and others 2006 (run-up); Danielsson 1980 (distances); Thomson 1887 (ship waves); Manning 1891 (rivers); Vlachos 2010 (flow maps);
Perlin 2002 (noise in the sand); Worley 1996 (cells of the bubbles).
