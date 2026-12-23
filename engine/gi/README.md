# gi: bounce light and reflections

Sun, sky, lamps and glowing surfaces light each other's surroundings, on any GPU and in browsers, without hardware ray tracing.
Everything drawn with `bones_irradiance` and `bones_reflection` (so `bones_shade`) gets it; materials need no change.

```blood
let light = gi.Gi.new(mut frame, gi.GiDesc { quality: .Medium, spacing: 0.75 })   // spacing: about a quarter of a room's height
let wall = light.add(model)                       // once per model, at load; `add_mesh` for a mesh and material
// every frame:
light.clear()
light.push(wall, matrix)                          // all that blocks or bounces light; `push_tinted`, `push_lamp` for a light's visible body
frame.begin(...)
light.upload(mut frame)
light.compute(frame, mut cmd)                     // before begin_opaque
light.desc.quality = .Off                         // any time: back to sky ambient
```

## How
1. **Ray scene** (`scene`, `bvh`, `trace`): one BVH per model, one over instances, rebuilt each frame. WGSL `gi.RAYS` gives `gi_trace` to other packages.
2. **Probes** (`probes`): four boxes of 16x8x16 around the camera, each twice as wide as the last. 64 rays per updated probe, 8 of them aimed at glowing things.
   They keep light, a sharper lobe for rough reflections, and distance, which stops light passing walls. Hits read the probes again: endless bounces.
   Ten fixed rays per probe notice changes and make it forget faster.
3. **Screen** (`screen`): per texel, probe light, a short ray that corrects it at corners and contacts, and a GGX reflection ray: last frame's picture first when
   polished, ray scene first when rough, sky last. Filtered over time and space.

## Numbers
M4 at 1920x1080, `games/gi_demo`, best of 60 batches on a shared machine. Cost is the whole frame minus the frame with `.Off` (2.0 ms); pass timers overlap on this GPU.

| | Cost | Error, two lamp positions | Lamp jumps: change left after 4 / 16 / 64 frames | Screen textures |
| --- | --- | --- | --- | --- |
| Off | 0 | 155 %, 141 % | | |
| Low: probes only | 2.2 ms | 28 %, 25 % | 93 / 72 / 47 % | 60 MB |
| Medium: + half-size rays | 5.6 ms | 19 %, 17 % | 67 / 40 / 26 % | 60 MB |
| High: + full-size rays | 16.3 ms | 18 %, 17 % | 61 / 36 / 22 % | 240 MB |

Error: mean difference from an 800-path reference at 640x360, over mean brightness; it includes the reference's own noise. Medium is 8 to 13 % too dark.
"Change left" counts from the first frame after the jump and includes remaining noise. Medium by timer slot: probe rays 0.5, update 0.7, surface 0.05, screen rays 2.3, filter 1.1 ms.
Probes take 53 MB. `upload` on the CPU: 0.03 ms for 16 instances, 0.5 ms for 1000, 1.2 ms for 4000. `add`: 1 to 2 ms per thousand triangles.
Repeat with `GI_MODE=measure`, `time` or `bench`, and `GI_QUALITY`.

**Why a BVH.** Against a 128^3 distance field (one clip level, simple sphere tracing), a million random rays:

| | BVH | Field | Refill the field | Field ends over 2 cells off |
| --- | --- | --- | --- | --- |
| The demo room, 0.1 m cells | 5.7 ms | 4.2 ms | 3.0 ms | 11 % |
| One model, 102 000 triangles, 0.1 m | 9.0 ms | 6.3 ms | 84 ms | 2 % |
| 1000 instances, 0.5 m | 9.0 ms | 4.5 ms | 14 ms | 41 % |
| 4000 instances, 0.5 m | 16.6 ms | 1.8 ms | 15 ms | 19 % |

The field is faster to trace, up to 9 times in crowds. It lost because it is wrong too often for mirrors and thin walls, must be refilled when things move, and still needs
materials from elsewhere. Medium traces at most 1.1 million rays a frame at 1080p, plus shadow rays, so exact hits are affordable.

## Limits
- Emitters close to a wall: their bright halo shows, but its own bounce is mostly lost (the demo's sign alone: 36 % error, 30 % too dark).
- Leaks are tested with walls 0.3 m thick at 0.75 m spacing (a sealed sunlit room stays under 2 % of the sky ambient). Thinner walls may leak, and a faint spot can show where walls meet.
- Lamps cast no shadow at first hand (that is `gfx`), only in bounces. Lamps in reflections show only in near mirrors.
- Rays see flat colours (textures averaged per triangle), skinned meshes in bind pose, no blended materials. Reflections at Medium are half size, so edges are a little jagged.
- At most 1024 glowing instances are aimed at, by total light and not by distance. Tested on Apple M4 only.

## The hook in gfx
`gfx.GI_LIGHT` (`engine/gfx/gi.blood`) defines `bones_irradiance` and `bones_reflection` over `bones_sky_irradiance` and `bones_sky_reflection`. A rewrite of gfx must keep:
the sky bodies under those names; `${GI_LIGHT}` in `PRELUDE` after them; group 0 bindings 8, 12 and 13 filled from `f.gi_input ?? f.gi_none`; `Frame.set_gi`; last frame's colour and
depth in `group(true)`; `bones.prev_vp`; infinite reverse Z. `gi_lamp` in `trace.blood` repeats the falloff of `bones_light`: change both together.

## Papers
Majercik 2019 (dynamic diffuse GI with ray-traced irradiance fields), Schied 2018 (temporal gradients), Wald 2007 (binned SAH), Aila and Laine 2009 (GPU traversal),
Heitz 2018 (visible GGX normals), Veach and Guibas 1995 (combining samplers), Shoemake 1992 (random rotations), Cigolle 2014 (octahedral vectors).
