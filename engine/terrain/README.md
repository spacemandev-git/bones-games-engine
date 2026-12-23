# terrain

Land from a list of steps, or from a few words: heights, drainage, ground cover, renderer, rocks, brushes, large worlds.
The same recipe gives the same bits natively and in the browser (compared for nine lands).

```
let r = terrain.Recipe.describe("alpine valley with a lake and snowy peaks")?   // plain rules; r.print() is text to tune
let r = terrain.Recipe.parse(text)?                                             // errors say what to change
let m = terrain.build(r)?                      // m.heights is geo.Heights; m.water has rivers, lakes, sea as plain data
let m = terrain.build_with(r, [terrain.File { name: "alps.png", bytes }])?      // for `import`: 16-bit PNG or square raw

let v = terrain.View.new(frame, m, terrain.ViewDesc {})
v.update(mut m, frame)                         // each frame, after Frame.begin
v.compute(mut c, 0)                            // before the passes
v.cast(mut c, cascade)                         // inside begin_shadow(cascade)
v.draw(mut c)                                  // inside begin_opaque

let _ = m.brush(terrain.Brush { tool: .Raise, x, z, radius: 20.0, strength: 2.0 })    // Smooth, Flatten, Paint, Erase

let b = terrain.Rock { kind: .Arch, size: 60.0, height: 40.0 }.build(x, z, yaw) { a, b => m.surface(a, b) }
v.add_rock(b.mesh, [terrain.Place { pos: math.Vec3.new(x, 0.0, z) }], 6000.0)          // b.collider is for physics

let w = terrain.World.new(m, terrain.WorldDesc { split: 4 })?                   // fine tiles around the player
let v = terrain.View.of_world(frame, w, terrain.ViewDesc {})
w.follow(x, z)                                 // each tick
v.update_world(mut w, frame)                   // instead of update
```

Steps: level slope valley noise mountains island canyon dunes terraces crater volcano erode thermal smooth flatten road
river rivers lake shore import. Ground rules choose rock, dirt, grass, sand, snow, mud, gravel or asphalt by height,
slope, moisture, flow, curvature and noise. `Map.surface` is the ground as drawn, small bumps included; `Map.heights`
leaves them out, up to about 2 m on bare rock. `Map.patch` cuts a square of `surface` for physics.

## Numbers

Apple M4, 1080p, 1024 x 1024 samples, 14 km of view. The machine and its GPU were shared with other work, so GPU times
are the least over at least 640 frames; an unloaded machine was not available and typical frames were slower.

| | |
|---|---|
| Visible pass, whole | 4 to 8 ms by land and run (dunes 4.1, alpine 5.1, canyon 5.2); 0.5 ms of it without terrain |
| Alpine at 1280 x 720 | 3.3 ms |
| Four shadow passes | 1.3 to 2.1 ms |
| Fine tiles | up to 3 ms more |
| Materials, slopes, far shadows | about 0.45 s once at start |
| CPU per frame | 0.13 to 0.35 ms |
| Build | 0.2 s dunes, 1 s canyon, 1.6 to 3 s alpine; browser 0.6 to 3.4 s |
| One fine tile, 128 m a side | 1.5 ms |
| One brush dab, 16 m radius | 0.06 ms |
| Triangles | 240 to 340 thousand seen, 0.1 to 1.2 million casting |

`ViewDesc.detail` trades triangles for pixels: most of the cost is small triangles shading pixels more than once.

`ViewDesc { fine: 1.0, spacing: 0.12, detail: 1.5, page: 2048 }` is for films: snow with drifts, wind ridges and glitter, rock with cracks,
sharp borders between them. It needs a strong GPU, `Map.surface` does not know its relief (up to 0.4 m), and `fine: 0` changes nothing.

## Limits

- Brushes do not change drainage, and fine tiles are cut from the map as it was when they loaded.
- A height edit works out far shadows and mip levels for the whole map again; its GPU time was not measured.
- The coarse map of a world stays in memory; only the fine tiles come and go.
- `describe` knows about a hundred words. Close-up grass is a texture; blades belong to a plant system.
- Rivers are carved to the width of a sample at least. The water in the demo is only for looking at.

## Built on

Priority flood (Barnes et al. 2014), implicit stream power (Braun and Willett 2013), deposition (Yuan et al. 2019),
uplift and talus (Cordonnier et al. 2016), thermal erosion and ridged noise (Musgrave et al. 1989), continuous level of
detail (Strugar 2010), surface nets (Gibson 1998), blending of surface gradients (Mikkelsen 2020).
