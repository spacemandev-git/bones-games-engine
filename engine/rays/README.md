# rays: sun shadows and reflections traced in hardware

For what a `gfx.Batch` draws, in native games, where `rhi.has_rays()`. Everywhere else, browsers included, it does nothing and the batch keeps its shadow maps and
its reflections. Needs the library from `tools/build-wgpu-rays.sh`: see `docs/RAY_TRACING.md`.

```blood
let batch = gfx.Batch.new(frame)
let traced = rays.Rays.new(frame, mut batch, rays.RaysDesc { reflections: false })   // shadows only, the default
// every frame:
batch.upload()
frame.begin(...)
traced.update(mut batch, frame, mut cmd)              // before the first pass
for k in frame.shadows() { ... }                      // where nothing but the batch needs the sun's maps, skip k < gfx.CASCADES while traced.sun()
traced.desc.shadows = false                           // any time: back to the maps
```

## How
1. **Structures.** Each mesh gets one when it is first near the camera, skinned instances one per pose, at most `triangles` per frame. `Batch.remove` and
   `Batch.repaint` are followed: what was made for a mesh goes with it, and its room is used again. Until all in view are there, the whole
   picture keeps its maps. The scene over them is built again only when something moved.
2. **Sun.** A pass before all others finds what each pixel sees and sends `sun_rays` from there to points on the sun's disc (`gfx.Environment.sun_width`), so shadows are sharp at the
   contact and soften with distance. Neighbours in 4x4 pixels share one even set of points (Keller and Heidrich 2001), and a filter of 5x5 that keeps to one surface joins them.
   Rays start on the smooth shape that the normals tell of, which hides the triangles at the edge of light (Hanika 2021). Surfaces read the result; glass and fine edges send one ray.
3. **Reflections.** Surfaces below `rough` trace 1 ray when polished, else `mirror_rays`. What a ray hits is lit by the frame's own `bones_light`, copied from `gfx.PRELUDE` as text,
   with traced shadows, up to 30 lamps per place and `gfx`'s sky or bounce light. Reflections inside reflections are the old ones.

`Batch.extend` in `gfx` is the hook: it gives the shaders of a batch another prelude and a fourth bind group.

## Numbers
Apple M4, 10 GPU cores, Metal, 1920×1080, 48 frames per run, `TIME=15 VIEW=1`. Median GPU busy time (`any pass`), best CPU frame and process peak footprint.
GPU passes overlap. The peak covers the whole process, including startup.

| Mode | GPU ms | CPU ms | Peak MiB |
| --- | ---: | ---: | ---: |
| Maps | 6.24 | 0.46 | 619 |
| Sun | 22.88 | 0.77 | 1083 |
| Reflections | 269.94 | 0.90 | 1000 |
| Both | 268.22 | 0.77 | 1169 |
| Both, one mirror ray and roughness cutoff 0.16 | 262.90 | 0.78 | 1162 |
| Sun, 4,222 instances including 200 skinned walkers and 3,000 movers | 25.67 | 2.30 | 1114 |

In a separate 36-frame run at `SCALE=0.75`, the sun took 14.37 ms for the frame and both effects took 151.27 ms.
Start with maps. For hardware shadows try a lower internal scale and measure several views. Reflections on this device suit stills.

One NVIDIA GPU with Vulkan, `games/render_demo` at 1920x1080 with 4x MSAA, 1022 instances, least time seen per timer slot. GPU ms, whole frame (`sun` + `opaque` + `late` in brackets):

| | Maps (`BONES_RAYS=0`) | Traced shadows (`RAYS=1`) | And reflections (`RAYS=3`) |
| --- | --- | --- | --- |
| Day, `TIME=15 VIEW=0` | 3.8 (0 + 2.5 + 0.1) | 4.6 (0.9 + 2.5 + 0.1) | 9.6 (1.0 + 6.3 + 1.3) |
| Close leaves, `TIME=15 VIEW=3` | 4.7 (0 + 3.5 + 0) | 5.9 (1.0 + 3.8 + 0) | 11.6 (1.0 + 9.5 + 0) |
| Dusk, 420 lamps, `VIEW=0` | 8.7 (0 + 7.1 + 0.3) | 8.0 (0.9 + 5.6 + 0.3) * | 18.9 (1.0 + 14.3 + 2.4) |

\* Other programs used the GPU during this run, so it may be a little less. The two shadow maps cost 0.15 ms here: the scene is small and mostly still, which suits them.
Building the scene: 0.14 ms for 1022 instances; posing 200 skinned ones with 32 joints 0.8 ms.
CPU: `update` 0.02 ms, 0.27 with 200 skinned and 3000 moving instances. wgpu adds about 0.8 us per instance when it builds the scene: 0.7 ms for 1022, 3.4 ms for 4222.
A wet ground turns every pixel into a mirror: over 20 ms. Repeat with `RAYS`, `SUN_RAYS`, `MIRROR_RAYS` and `RAY_ROUGH`.

## Limits
- Only the batch is in the scene and gets this. Terrain, water, grass and particles keep the shadow maps, so a game that has them must still draw those, and rays do not see them.
- Glass and other blended surfaces neither cast traced shadows nor appear in reflections. Refraction still bends the picture on the screen.
- No normal maps on what a reflection shows. Lamps light it within 24 m to the sides and 12 m up and down. Rough reflections (0.1 to `rough`) have some grain; nothing smooths them over time.
- Reflections make the shader of every surface in the batch heavier, polished or not. Shadows alone do not.
- A model with levels of detail is traced at its finest. Joints bend what rays see, morph weights do not. The far pictures of a model are shaded with traced shadows too.
- Meshes are built anew when they bend, not refitted: wgpu cannot. At most 512 skinned instances; `instances` of the largest are in the scene.
- Measured on one NVIDIA GPU with Vulkan and one M4 with Metal. Other devices may differ.
