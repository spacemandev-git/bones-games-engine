# terrain

Land from a list of steps, or from a few words: heights, drainage, ground cover, renderer, rocks, brushes, large worlds.
The same recipe gives the same bits natively and in the browser (compared for thirteen lands).

```
let r = terrain.Recipe.describe("alpine valley with a lake and snowy peaks")?   // plain rules; r.print() is text to tune
let r = terrain.Recipe.parse(text)?                                             // errors say what to change
let m = terrain.build(r)?                      // m.heights is geo.Heights; m.water has rivers, lakes, sea as plain data
                                               // for engine/water: river.line(), .widths(), .flow() and lake.ring()
let m = terrain.build_with(r, [terrain.File { name: "alps.png", bytes }])?      // for `import`: 16-bit PNG or square raw

let b = terrain.Builder.new(r, [])?            // the same land in steps, for a loading picture that moves:
if b.step()? { let m = move b.finish()? }      // step once or more a frame until it is true
if b.part(4096)? { ... }                       // smaller pieces, for land made while somebody plays: see Numbers

let v = terrain.View.new(frame, m, terrain.ViewDesc {})
v.update(mut m, frame)                         // each frame, after Frame.begin
v.compute(mut c, 0)                            // before the passes
v.cast(mut c, cascade)                         // inside begin_shadow(cascade)
v.draw(mut c)                                  // inside begin_opaque

let _ = m.brush(terrain.Brush { tool: .Raise, x, z, radius: 20.0, strength: 2.0 })    // Smooth, Flatten, Paint, Erase
let _ = m.drain()                              // when a stroke ends: rivers, lakes, wet ground and cover follow

let b = terrain.Rock { kind: .Arch, size: 60.0, height: 40.0 }.build(x, z, yaw) { a, b => m.surface(a, b) }
v.add_rock(b.mesh, [terrain.Place { pos: math.Vec3.new(x, 0.0, z) }], 6000.0)          // b.collider is for physics

let wild = foliage.Wild.describe(words, foliage.Site { size: m.recipe.size, sea: m.water.sea, snow: m.recipe.snow_line() })
wild.water(m.heights, m.damp())                // plants for the same words: see engine/foliage

let w = terrain.World.new(m, terrain.WorldDesc { split: 4 })?                   // fine tiles around the player
let v = terrain.View.of_world(frame, w, terrain.ViewDesc {})
w.follow(x, z)                                 // each tick
v.update_world(mut w, frame)                   // instead of update
```

`Flatten` and `Road` ground stays level in fine tiles, and so does paint (`Map.calm`, `Map.painted`); a road with
`grade=0` is one level strip, for a runway. `canyon x= z= reach=` keeps a canyon in one part of a large map.

Steps: level slope valley noise mountains island canyon dunes terraces crater craters volcano erode thermal smooth flatten road
river rivers lake shore import towers scarp atoll. `towers` are mesas, buttes, karst or, with `shallow`, sea stacks: flat tops,
walls and fallen rock at the foot. `craters many=0.6 smallest=8 largest=300 worn=0.8` strews impacts of all sizes and ages, the ground of a moon, and `ground kind=mud rays=0.9` lays a pale kind of ground in rays round the young ones.
`mountains x= z= reach= long= angle=` puts one massif where you want it, round or drawn out along a line; without them
mountains cover the map as before. `flatten over=1` levels a pad beside a river after it was cut and leaves its bed alone. `river meander=0..1` winds and ends where it meets the sea. `pond=` in the first line is the
smallest lake kept, in square metres; it never moves the heights. Ground rules choose rock, dirt, grass, sand, snow, mud, gravel or asphalt by height,
slope, moisture, flow, curvature and noise. `Map.heights` is the ground as drawn to 7 cm, and `Map.surface` adds those
last small bumps, where samples are 4 m apart or closer. Between 4 and 8 m the drawn ground curves smoothly between
samples; beyond 8 m bare rock gets crags of up to 2 m that only `surface` knows. `Map.patch` cuts a square of `surface`
for physics.

`rivers catchment=` is an area of land, so a small island may be too small for any: `r.doubts()` says so before anything is built, `m.left_out` afterwards what
is really missing and which `catchment` would do. Show or log both; the land is built all the same.

## Numbers

1080p, 1024 x 1024 samples, 14 km of view. GPU times are from an M4 Max, the fastest tenth of about 120
frames; CPU times are from a busy M4.

| | |
|---|---|
| Visible pass, whole | alpine 1.2 ms, canyon 1.2, dunes 0.9 |
| Alpine at 1280 x 720 | 0.7 ms |
| Four shadow passes, average frame | 0.1 to 0.2 ms |
| Ground of a coast in Chrome on a plain M4, share of the opaque pass | 0.5 ms less without arrays in the shader: keep them out |
| Fine tiles | up to 3 ms more on the M4, not measured again |
| Materials, slopes, far shadows | about 0.45 s once at start |
| CPU per frame | 0.13 to 0.35 ms |
| Build, new landforms | 0.2 s karst, savanna or delta |
| Build | 0.2 s dunes, 1 s canyon, 1.6 to 3 s alpine; browser 0.6 to 3.4 s |
| Longest piece of a build in steps, one core, shared machine, roughly | island of 481 samples: `step` 64 ms, `part(4096)` 26 ms, 95 of 100 below 4.1 ms; alpine of 1024: `step` 118 ms |
| One fine tile, 128 m a side | 1.5 ms |
| One brush dab, 16 m radius | 0.06 ms |
| Triangles | 240 to 340 thousand seen, 0.1 to 1.2 million casting |

`ViewDesc.detail` trades triangles for pixels. Full sunlight (`bones_light`) is worked out within 24 m, a cheaper one
beyond. Flights of up to 300 consecutive frames over alpine, canyon and dunes were compared frame by frame: tiles change
size and load without a jump; the most that was left is a few pixels on stones far off.

`ViewDesc { fine: 1.0, spacing: 0.12, detail: 1.5, page: 2048 }` is for films: snow with drifts, wind ridges and glitter, rock with cracks,
sharp borders between them. It needs a strong GPU, `Map.surface` does not know its relief (up to 0.4 m), and `fine: 0` changes nothing.
With `melt: 1.0` as well, snow on far slopes keeps to gullies and the foot of walls, ribs melt free, and its edges are torn and soft. Give the
snow rule a wide `soft` for height and slope (say 900 m and 30 degrees): it then says how much snow there is, and the shape of the land where.

## Limits

- Without WebGPU fine relief and shadows of far hills come from draws instead of compute shaders: the same picture.
- Drainage follows brushes only when `drain` is called, and it looks at the whole map (about 0.15 s). Fine tiles are cut
  from the map as it was when they loaded.
- When the sun moves by a quarter of a degree the far shadows follow it over eight frames, an eighth of the map in each.
- A height edit works out far shadows and mip levels for the whole map again; its GPU time was not measured.
- The coarse map of a world stays in memory; only the fine tiles come and go.
- `describe` knows about 290 words, 200 of them for landforms and climate and the rest for plants, seasons and colours; `Recipe.unknown` lists
  those it did not use. Close-up grass is a texture; blades belong to `foliage`.
- Heights are one value a place: towers and sea cliffs do not overhang. Set a `Rock` beside them for that.
- `Builder.part` cannot stop inside a flood of the whole map (drainage, ponds, moisture) or a blur, so some pieces stay longer than a frame allows. Build large land on a
  loading screen, or on a small map.
- Rivers are carved to the width of a sample at least. The water in the demo is only for looking at.

## Built on

Priority flood (Barnes et al. 2014), implicit stream power (Braun and Willett 2013), deposition (Yuan et al. 2019),
uplift and talus (Cordonnier et al. 2016), thermal erosion and ridged noise (Musgrave et al. 1989), continuous level of
detail (Strugar 2010), surface nets (Gibson 1998), blending of surface gradients (Mikkelsen 2020).
