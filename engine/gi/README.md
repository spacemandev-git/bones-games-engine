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
light.stir(at, reach)                             // optional, before upload: light changes suddenly here (see 4)
```

## Baked and mixed lighting

A fixed volume stores directional bounce, rough reflections and visibility in world space. Both scenery and moving characters sample it without extra UVs. Direct light and shadow maps stay live. Rebuild after changing static lights or walls. Use live GI for moving bounce, opening rooms or sharp reflections. Expect coarser shading near thin walls. Beyond the box it fades to sky.

```sh
tools/blood build gi_demo.main --release -o build/gi-bake
GI_MODE=bake GI_FILE=build/room.bgi BONES_HEADLESS=1 BONES_SIZE=320x180 build/gi-bake
GI_MODE=mixed GI_FILE=build/room.bgi build/gi-bake
```

`baked` leaves the lamp off, `mixed` turns it on, `on` traces live and `off` uses sky. Keys 1 and 2 switch playback on and off. Serve `room.bgi` next to the web build and use `?GI_MODE=mixed`. Bake natively. Native and WebGPU can play it. The demo keeps its bench resources allocated. Games using just `gfx.Baked` need one texture and one uniform buffer.

For a custom bake, submit only static meshes and lights to `gi.Gi`. Keep the camera at the volume centre, call `upload` then `compute_probes` each step. After the last submit, outside the frame, check `light.bake_samples(2)` and save the bytes returned by `light.bake(2)`. Use 1–4 inner cascades (up to 3 at Low), 6 MiB each plus a 64-byte envelope with a checksum. The demo uses 96 steps, 15 or more updates per probe at Medium for two cascades. Higher quality or more steps reduce noise. Keep files with their matching level.

```blood
if gfx.Baked.open(bytes) is .Some(volume) {
    volume.apply(mut frame)
    // Keep volume alive while drawing. volume.bounds lists the boxes in metres.
    volume.strength(0.8)
    // On leaving the level
    frame.set_gi(.None)
    volume.destroy()
}
```

M4, 1280×720, `GI_STILL=1`, median GPU time over 72 frames. Sky with lamp took 2.74 ms, baked without lamp 2.74 ms, mixed 3.31 ms, live Medium 5.85 ms. Mixed skips slots 47–51 including the screen reflections. Live probe upload took 37 µs on the final frame. The two-cascade file is 12,582,976 bytes.

## How
1. **Ray scene** (`scene`, `bvh`, `trace`): one BVH per model, one over instances, rebuilt each frame. WGSL `gi.RAYS` gives `gi_trace` to other packages.
2. **Probes** (`probes`): four boxes of 16x8x16 around the camera, each twice as wide as the last. 64 rays per updated probe, 8 of them aimed at glowing things.
   They keep light, a sharper lobe for rough reflections, and distance, which stops light passing walls. Hits read the probes again: endless bounces.
   Ten fixed rays per probe compare light that has no noise (direct, glow, sky) with last time. The change sets the probe's *gain*, the share of new
   light it takes in: 1 after a jump, then as in a running mean, 0.02 at rest. Bounced light hands on the gain of the probes it came from.
3. **Screen** (`screen`): per texel, probe light, a short ray that corrects it at corners and contacts, and a GGX reflection ray: last frame's picture first when
   polished, ray scene first when rough, sky last. Filtered over time and space, with a shorter memory where the probes' gain is high.
4. **Sudden changes** (`stir`): `upload` compares lights, sun, sky and large or glowing instances with last frame. When one comes, goes or jumps, up to 8 busy
   frames update 4 times as many probes (Low 8, High 2), near the change first. They are rationed: light that never rests gets one in four.
   A lamp that is carried or flickers needs none. A door that swings moves too little per frame to count: call `stir` while it moves.

## Numbers
M4 at 1920x1080, `games/gi_demo`, best of 60 batches on a shared machine. Cost is the whole frame minus the frame with `.Off` (2.0 ms); pass timers overlap on this GPU.

| | Cost | Error, two lamp positions | Screen textures |
| --- | --- | --- | --- |
| Off | 0 | 155 %, 141 % | |
| Low: probes only | 2.2 ms | 28 %, 25 % | 60 MB |
| Medium: + half-size rays | 5.6 ms | 19 %, 17 % | 60 MB |
| High: + full-size rays | 16.3 ms | 18 %, 17 % | 240 MB |

Error: mean difference from an 800-path reference at 640x360, over mean brightness; it includes the reference's own noise. Medium is 8 to 13 % too dark.
Medium by timer slot, from `gi.TIMER` on: probe rays 0.5, update 0.7, surface 0.05, screen rays 2.3, filter 1.1 ms.
Probes take 53 MB. `upload` on the CPU: 0.03 ms for 16 instances, 0.5 ms for 1000, 1.2 ms for 4000. `add`: 1 to 2 ms per thousand triangles.
Repeat with `GI_MODE=measure`, `settle`, `time` or `bench`, and `GI_QUALITY`.

**How fast light settles.** Share of the change still missing after n frames, noise cancelled out, at 640x360 (`GI_MODE=settle`); in brackets before `stir` and gain:

| | Frame 2 | 4 | 8 | 16 | 64 | Noise at rest |
| --- | --- | --- | --- | --- | --- | --- |
| Medium, lamp on | 42 % (84) | 20 % (71) | 0 % (55) | 3 % (38) | 0 % (24) | 4.5 % (4.6) |
| Medium, lamp off | 51 % (75) | 29 % (62) | 15 % (46) | 15 % (33) | 3 % (16) | 6.1 % (5.9) |
| Medium, door opens | 64 % (85) | 38 % (78) | 15 % (65) | 3 % (47) | 2 % (15) | 6.1 % (6.4) |
| Medium, sun jumps | 33 % (50) | 17 % (44) | 1 % (34) | 2 % (25) | 1 % (13) | 5.7 % (5.7) |
| Low, 8 frames | | | on 11 % (86), off 9 % (82), door 10 % (91), sun 13 % (67) | | | |
| High, 8 frames | | | on 4 % (50), off 8 % (39), door 16 % (60), sun 4 % (33) | | | |

Noise at rest: how far a pixel strays over 600 frames, over mean brightness. In the first frames after a change there is more of it: the mean difference from the settled
picture at frame 8 has fallen by about two thirds for lamps and door, but hardly for the sun jump, whose change is no bigger than that noise.
Busy frames, NVIDIA GB10 at 1920x1080, probe rays + update: Low 0.15 -> 0.45 ms, Medium 0.27 -> 0.82 ms, High 0.44 -> 0.83 ms. Other frames cost what they did.
On an M4, Medium should need about 3.6 ms more in a busy frame (four times its probe work; not measured). Finding changes takes 0.03 ms for 4000 instances.
A door that takes 30 frames to slide open leaves 40 % (52) at the moment it is open, 22 % (38) 8 frames later; with `stir` called in each of the 30 frames, 4 % and 0 %.

**Why a BVH.** Against a 128^3 distance field (one clip level, simple sphere tracing), a million random rays:

| | BVH | Field | Refill the field | Field ends over 2 cells off |
| --- | --- | --- | --- | --- |
| The demo room, 0.1 m cells | 5.7 ms | 4.2 ms | 3.0 ms | 11 % |
| One model, 102 000 triangles, 0.1 m | 9.0 ms | 6.3 ms | 84 ms | 2 % |
| 1000 instances, 0.5 m | 9.0 ms | 4.5 ms | 14 ms | 41 % |
| 4000 instances, 0.5 m | 16.6 ms | 1.8 ms | 15 ms | 19 % |

The field is faster to trace, up to 9 times in crowds. It lost because it is wrong too often for mirrors and thin walls, must be refilled when things move, and still needs
materials from elsewhere. Medium traces at most 1.1 million rays a frame at 1080p (1.3 in a busy one), plus shadow rays, so exact hits are affordable.

## Limits
- Emitters close to a wall: their bright halo shows, but its own bounce is mostly lost (the demo's sign alone: 36 % error, 30 % too dark).
- Leaks are tested with walls 0.3 m thick at 0.75 m spacing (a sealed sunlit room stays under 2 % of the sky ambient). Thinner walls may leak, and a faint spot can show where walls meet.
- Lamps cast no shadow at first hand (that is `gfx`), only in bounces. Lamps in reflections show only in near mirrors.
- Rays see flat colours (textures averaged per triangle), skinned meshes in bind pose, no blended materials. Reflections at Medium are half size, so edges are a little jagged.
- For a few frames after a change, glossy floors and the surroundings of small emitters sparkle a little. A carried lamp at 10 frames a second jitters slightly more than it did (2.8 % against 2.4 %); at 60 it does not.
- `Frame.rebase` does not move what `gi` remembers: after a floating origin has jumped, bounce light is learnt anew over a few frames, and reflections blend one picture from the wrong place. No game here uses both.
- At most 1024 glowing instances are aimed at, by total light and not by distance. Tested on Apple M4 and NVIDIA GB10.

- One camera leads: the volume follows it, and only its picture has the detail that comes from the screen. Further views (`Frame.eye()` not 0) take their light from the same volume alone, so corners are a little flatter there, and beyond the volume they have the light of the sky.

## The hook in gfx
`gfx.GI_LIGHT` (`engine/gfx/gi.blood`) defines `bones_irradiance` and `bones_reflection` over `bones_sky_irradiance` and `bones_sky_reflection`. A rewrite of gfx must keep:
the sky bodies under those names; `${GI_LIGHT}` in `PRELUDE` after them; group 0 bindings 8, 12 and 13 filled from `f.gi_input ?? f.gi_none`; `Frame.set_gi`; last frame's colour and
depth in `group(true)`; `Frame.lit`; `bones.prev_vp`; infinite reverse Z. `gi_lamp` in `trace.blood` repeats the falloff of `bones_light`: change both together.

## Papers
Majercik 2019 (dynamic diffuse GI with ray-traced irradiance fields), Schied 2018 (temporal gradients), Kalman 1960 (gain from change and noise), Wald 2007 (binned SAH), Aila and Laine 2009 (GPU traversal),
Heitz 2018 (visible GGX normals), Veach and Guibas 1995 (combining samplers), Shoemake 1992 (random rotations), Cigolle 2014 (octahedral vectors).
