# globe

A whole planet from orbit down to a doorway: positions exact to a fraction of a millimetre, an Earth-like world from a seed, map
data from files, runways, and buildings from floor plans.

```
let p = globe.Planet.new(globe.PlanetDesc { seed: 1 })             // p.height(place), p.ground(place, least), p.map(1024)
p.add_pad(globe.Pad { at, length: 3600.0, width: 3600.0, keep: 0.3, lights: 0.9 })  // room for a town; add_decal lays its picture over
let o = globe.Origin.new(p.desc.shape, start)                      // o.homes = [frames of towns]: the world stands still near them
let v = globe.View.new(frame, p, globe.ViewDesc {}, trans, multi)  // the tables of sky.Sky.tables()

let eye = p.desc.shape.point(globe.Place { lat, lon, height })     // f64, earth-centred
if o.follow(eye) is .Some(m) { frame.rebase(m.mat()) }             // the f32 world moves; move your own things by m.point(q)
v.update(mut p, o, frame, globe.Look { time, sun })                // after Frame.begin; v.settle first after a jump
v.draw(mut c)                                                      // opaque pass: after buildings and terrain, before sky.draw
v.draw_late(mut c, frame)                                          // clouds from above, after sky.draw_late

frame.into(point64).small()                                        // a globe.Local is an east-up-south frame anywhere on Earth
let m = p.patch(at, 1025, 4.0)                                     // geo.Heights for engine/city, engine/terrain, physics
v.holes = [globe.Hole { at, length, width }]                       // where those draw the ground instead
let a = globe.Runway { at, bearing: 58.0 }.build(p)                // meshes, lamps, holes; add its pad() to the planet first
let h = globe.Plan.read(text)?.build()                             // h.model a node per room; h.rooms, h.faults, h.walk, h.route
```

A camera target one metre from the eye rounds away at an orbit's height: put it as far off as the eye is high.

**Map data** is a folder with a `globe.txt`; nothing is fetched from a network. `Data.read(text, folder)?` gives `p.data`.
`data.blood` lists every line; [`globe_demo/make_data.mjs`](https://github.com/spacemandev-git/bones-games-engine/tree/v0.4.0/games/globe_demo/make_data.mjs) of v0.4.0 writes an example.

```
heights tiles heights/{z}/{x}/{y}.png terrarium 5 12 46.0 7.0 47.0 9.0   # or mapbox; levels, then south west north east
heights hgt srtm/{name}.hgt 46 7 48 9                                    # N46E007 …, 1201 or 3601 a side
heights raw island.raw 385 385 -1000 1600 27.32 97.4 27.68 97.8          # 16 bits, metres at 0 and at 65535
imagery tiles imagery/{z}/{x}/{y}.png 9 13 27.32 97.4 27.68 97.8         # {-y} for rows from the south
city town.osm 27.5436 97.6852                                            # for city.read_map
```

**Floor plans** are lines too: `wall 30 0,0 1200,0`, `door 600,0 100`, `window`, `room Desk 200,200 oak`, `stairs`, `item`
(`plan.blood`). `h.faults` says which rooms are open to outside or to each other, have no door or cannot be reached.

## Numbers

Apple M4, 1920 x 1080, 4x MSAA. The machine was shared, so GPU times are the least of 72 frames with the globe minus the least of
72 without it, in turn; typical frames were two to three times slower. An unloaded machine was not available.

| | |
|---|---|
| Opaque pass, orbit / 350 km / 7 km / 500 m / street | 3.8 / 4.0 / 5.1 / 5.3 / 0.4 ms |
| Mountains at 400 m; inside a building | 4.8; 5.9 ms |
| CPU of `update`, nothing to load | 0.02 to 0.1 ms, 40 to 320 tiles drawn |
| One tile | about 2 ms of a core; `budget` 4 a frame, on threads natively |
| GPU memory | 57 MB for 900 tiles |
| Demo, page load to 60 frames in a browser | 6 to 14 s; planet and town natively 1 to 5 s |
| Position error | 2 micrometres in f64; in the f32 world 0.2 mm up to 2 km from its origin, 1 mm at 12 km |

The clouds from space were not timed apart. In a browser tiles are made one after another, so a fast descent shows coarse ground longer.

## Limits

- The Earth is a sphere for the view; `Shape.WGS84` serves positions. Heights are above the sphere or ellipsoid, not the geoid.
- The sea is flat colour and glint; `engine/water` is not joined to it. No plants or rivers; near the ground use terrain or city.
- Holes are boxes, eight at most. A tile holds a sample every 10 m at level 14, 2.4 m at 16.
- Imagery is laid on as it is, with its own shadows. Only the web map's spherical projection is read.
- Clouds from above fade out between 70 and 25 km; those of `sky` take over with the same cover but other shapes.
- Plans have straight walls, flat roofs and flights of stairs without landings.

## Papers

Perlin 1985, noise. Musgrave 1994, ridged multifractals. De Carpentier 2012, noise that follows slopes. Bowring 1985, latitude from
a point. Strugar 2010, continuous distance-dependent level of detail. Bruneton and Neyret 2008 and Hillaire 2020, air.
