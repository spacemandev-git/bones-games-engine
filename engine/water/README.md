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

w.upload(camera, width, height)       // each frame
w.compute(mut cmd)                    // outside passes
w.draw_late(mut cmd)                  // first thing inside Frame.begin_late
```

`Weather` is wind, fetch, swell, choppiness, foam and rain; `Weather.mix` moves between two, `Weather.beaufort(8.0)` makes one.
`WaterDesc.shore_detail: 1.0` (0 by default) is for a lens close to a beach: the edge of each sheet is found per pixel, foam is made of
bubbles, the wet film follows ripples in the sand, water mirrors the drawn sky, spray breaks into drops. The ground must carry the same relief:
declare `sand_wgsl(group)` in your own ground shader, bind `w.shore_buffers()` and add `sand_relief`. `games/water_demo/strand.blood` does.
It costs several times the usual water: made for films and stills.
`w.drops` holds spray (position, life, velocity, size) for your own particles; a simple spray is drawn already.

**Tides.** The sea level may change while the game runs: set `w.sea.level`, then call `set_ground` again so that shores and breakers follow. That call costs by the size of its map, so
give it a coarse one and only every few centimetres: 97 x 97 heights took 1.6 ms natively. The drawn ground can stay fine; `ground` here only tells the waves how deep it is.

Demo: `SCENE=ocean|gale|beach|river|boat|under`, see `games/water_demo`.

## How far physics and picture differ
The CPU runs the two longest of four cascades, with the same bits natively and in a browser (`BITS=1` in the demo logs a hash).
Vertical gap to the drawn sea at 200 places and 4 moments (`games/water_demo/a_tests.blood` checks half of them):

| | wave height | rms, all waves | largest | rms, shared waves |
|---|---|---|---|---|
| calm | 0.4 m | 2.1 cm | 7 cm | 0.2 cm |
| breeze | 1.5 m | 2.4 cm | 9 cm | 0.9 cm |
| gale | 6.2 m | 3.2 cm | 12 cm | 1.4 cm |
| beach, over 1 m deep | 1.5 m | 2.9 cm | 16 cm | 1.5 cm |

## Cost
M4, 1920 x 1080. Least time over 10 runs of 70 frames while other programs kept the GPU busy: upper bounds that still carry noise,
to be measured again on a quiet machine. Milliseconds:

| | ocean | gale | beach | river | boat | lens half sunk |
|---|---|---|---|---|---|---|
| waves, foam, spray, wake (slot 10) | 1.1 | 1.0 | 1.3 | 0.6 | 1.1 | 1.2 |
| drawing (slot 2), `mirror: false` | 3.5 | 4.0 | 4.8 | 1.9 | 3.1 | 7.8 |
| drawing, mirrored objects (default) | 5.2 | 6.2 | 6.8 | 2.6 | 4.6 | 8.0 |

CPU: `tick` 0.45 ms, `height` 0.7 us, `surface` 1 us (2.7 us near a shore), `push` 80 us for 54 cells, `set_weather` 3 ms,
`set_ground` 0.1 s for 513 x 513.

## Limits
- CPU heights leave out waves shorter than 3.3 m, wakes, ripples, the tumbling of broken waves and bumps in rapids.
- Shore waves are made for beaches. At cliffs give `set_ground` a map that stays 3.2 m or more under water at the rock and set `WaterDesc.surf`: broken foam then lies where that map is less than 9 m deep.
- Shore waves, foam and wet sand reach 1 km from the camera. Their period is fixed by `set_ground`; call it again after big weather changes.
- Breakers spill; they do not curl over into a tube. Ground is a height map: no caves, and waves do not feel other meshes.
- One wake patch, 128 m around the camera. 8 hulls and 16 splashes a frame, 32 rivers and lakes together, 16384 drops.
- Rivers do not split or flood; the shape of the bed does not bend their flow. Falls are part of the river's sheet.
- Spray is soft sprites: fine from a few metres, faded out right before the lens. Mirrored edges are hard and a little ragged.
- Mirrored objects must be on screen. Water writes depth in the late pass, so draw other transparent things after it.
- The sea repeats after 1200 s and its cascades after 664, 141, 30 and 6.4 m, turned against each other so that no pattern shows.

## Papers
Hasselmann and others 1973 (JONSWAP); Bouws and others 1985 (TMA); Donelan, Hamilton and Hui 1985 (spreading); Tessendorf 2001 and
Horvath 2015 (spectral seas); Bruneton, Neyret and Holzschuch 2010 (mean Fresnel); Olano and Baker 2010 (slope variance);
Monahan and O'Muircheartaigh 1980 (whitecaps); Strugar 2009 (levels of detail); Zhao 2005 (fast sweeping); Eckart 1952 (dispersion);
Stockdon and others 2006 (run-up); Danielsson 1980 (distances); Thomson 1887 (ship waves); Manning 1891 (rivers); Vlachos 2010 (flow maps);
Perlin 2002 (noise in the sand); Worley 1996 (cells of the bubbles).
