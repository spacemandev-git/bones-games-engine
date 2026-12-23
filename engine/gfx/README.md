# gfx: the shared renderer

Forward renderer with 4x MSAA in linear HDR and reverse-Z. It owns bind group 0 and the WGSL that lights every system (`PRELUDE`), so a surface written by any package gets sun, lamps, shadows, sky, fog and wetness from one call to `bones_light`.

```blood
let f = gfx.Frame.new()
let b = gfx.Batch.new(f)
let ball = b.add_mesh(geo.sphere(0.5, 48), geo.Material { metal: 0.8, rough: 0.4, clearcoat: 1.0 })  // car paint
let crowd = b.place(tree, matrices, [])                       // stays on the GPU until b.unplace(crowd)
b.remove(ball)                                               // gives its mesh, material and textures back; for models made while the game runs

b.clear(); b.push(ball, m); b.push_skinned(who, m, joints); b.upload()
f.begin(w, h, time, camera, env, lights)
let c = rhi.Cmd.new()
for v in f.shadows() { f.begin_shadow(mut c, v); b.cast(mut c); c.end() }
f.begin_opaque(mut c); b.draw(mut c); c.end()
f.begin_late(mut c); b.draw_late(mut c); c.end()
f.finish(mut c); let _ = c.submit()
```

- **Shadows**: loop over `f.shadows()`, which adds lamp shadows and redraws far cascades every 2nd and 4th frame. The older `0..gfx.CASCADES` still works, without lamp shadows.
- **Lights**: up to 4096 point and spot lights in 32 x 18 x 24 cells; the 2 points and 12 spots that matter most cast shadows (`Light.shadow` opts out).
- **Materials** (`geo.Material`): colour, normal, ORM and emissive maps, cut-outs, blending, clearcoat with flakes over metal, sheen, translucency, glass. Glass and blended parts are sorted. `env.wetness` wets everything.
- **Sky**: `f.set_sky(gfx.Sky { wgsl: "fn sky(d: vec3f) -> vec3f {...}", layout, group, every })` replaces it. It is captured for reflections and ambient light when it changes; `f.refresh_sky()` forces that. `gfx.SKY_PAINTED` is a ready one with soft clouds, for games without a sky system. `f.set_gi(view)` binds a volume at `bones_gi`.
- **Picture**: `f.post` has exposure, local exposure, bloom, grade, vignette, grain, AO, `aperture`/`focus`, `motion_blur`, FXAA, sharpen, `scale`, and `target_ms` for dynamic resolution. The defaults are meant to look good.
- **Film focus**: `f.post.lens` (focal length over f-number, in metres) with `focus` blurs what lies before and behind the focus apart, so sharp things keep clean edges. At 1080p it makes a frame 1.1 to 2.2 ms longer on an M4 Max; on a busy M4 its passes add up to 2.2 ms (close-up) and 3.6 ms (large blurred foreground) at best. Blur stops at 6 % of the picture's height; nothing is built while it is 0. `f.blur_from` sets the camera that `motion_blur` starts at. Glass and particles blur with what is behind them.
- **Your own effect**: `f.add_effect("fn effect(uv: vec2f, color: vec3f) -> vec3f {...}", hdr)`, then `f.set_effect(id, on, params)`.
- **Culling for your own draws**: `gfx.view_of(c)` in any pass gives a `View`; ask `view.sees(centre, radius)`.
- **Behind glass**: inside the late pass and before `b.draw_late`, `if f.begin_behind(mut c, b) { …; f.end_behind(mut c) }` draws things that glass then tints, bends and blurs. Their shader keeps fragments with `p.z < bones_scene_depth.y`, the nearest glass; whatever you draw after the glass drops those. `begin_under(mut c, level)` is the same for water. `engine/vfx` does this for you.
- Timer slots 1..3 and 24..32 are taken, 18 and 19 too once a late pass is split; the rest is free.
- **Call `bones_light` once in a shader.** Branches should fill in the surface and meet at one call. A large shader with a second call ran ten times slower on Apple GPUs, for every pixel, even where the second was never reached.

## Numbers

Apple M4 (10 cores), `render_demo` at 1920x1080. **Measured with the GPU 97 to 99 % busy with other programs**; each figure is the least of several runs.

| GPU ms | | GPU ms | |
|---|---|---|---|
| near cascades | 0.13 + 0.23 | resolve | 0.52 |
| light cells, 428 lights | 0.13 | bloom | 0.16 |
| opaque, dusk, 428 lights | 12.9 | exposure | 0.19 |
| opaque, noon | 5.0 | tone, final | 0.19 + 0.13 |
| glass and blended | 1.3 | sky capture, only on change | 0.76 |
| AO | 0.66 | | |

A pass of known arithmetic ran 4 to 5 times slower than an idle M4 should manage under the same load. By that yardstick opaque at dusk would take about 3 to 5 ms alone. That is an estimate: **measure again on an idle machine**.

Extra load: 300,000 placed instances cost 0.3 + 1.7 ms in the shadow passes. 100,000 instances pushed every frame cost 5.4 ms of CPU in all and 3.4 + 3.7 ms in the shadow passes. 4000 lights in one courtyard take 1.3 ms to sort and 32 ms (loaded) to shade. CPU without extras: about 1 ms a frame.

## Limits

- A cell holds 128 lights. With more, a fair share is kept and brightened, which shows as faint tiles when hundreds overlap.
- Glass bends only the opaque picture on screen, and what was drawn with `begin_behind`; it does not show other glass bent. Skinned glass is not supported.
- AO comes from the last frame. Motion blur follows the camera only, not moving objects.
- Out-of-focus highlights are grainy (48 samples).
- Sky light reaches interiors unless a GI volume blocks it.
- Solid meshes are drawn from both sides. Maps are resampled to squares of at most 2048.
- Pipelines are built when a model first needs them, so the first glass or skinned model can cost a hitch.

## Papers

Karis 2013 (split-sum), Ramamoorthi and Hanrahan 2001 (SH irradiance), Krivanek and Colbert 2008 (filtered sampling), Walter 2007 and Heitz 2014 (GGX), Olsson 2012 (clustered shading), Fernando 2005 (PCSS), Jimenez 2016 (GTAO), Bjorge 2015 (dual filter), Chen, Paris and Durand 2007 (bilateral grid), Tokuyoshi and Kaplanyan 2019 (specular antialiasing), Lottes 2009 (FXAA), Estevez and Kulla 2017 (sheen).
