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

- **Shadows**: loop over `f.shadows()`. It adds lamp shadows and redraws far cascades every 2nd and 4th frame. At most 4 lamp views are drawn a frame: lamps that are new or moved first, the rest in turn, those out of sight rarely. Evenly glowing parts (`emissive` of 0.5 or more, no emissive map) throw no lamp shadow, so a bulb does not darken its own lamp. The older `0..gfx.CASCADES` still works, without lamp shadows. A renderer whose `cast(c, cascade)` takes a cascade number must skip `k >= gfx.CASCADES`, or read its matrices from `view_of(c)`.
- **Indoors**: `Environment.roofs` (0 off, 0.9 suits houses) looks down on 120 m around the eye and takes sky light away under a roof, softly near its edge. One small depth view every 8th frame. A GI volume does it better and replaces it.
- **Lights**: up to 4096 point and spot lights in 32 x 18 x 24 cells; the 2 points and 12 spots that matter most cast shadows (`Light.shadow` opts out).
- **Lights with a shape**: `form: .Rect`, `.Disc` or `.Tube` with a `size` makes a window, a softbox, a neon tube, up to 512 in the same cells. See below.
- **Materials** (`geo.Material`): colour, normal, ORM and emissive maps, cut-outs, blending, clearcoat with flakes over metal, sheen, translucency, glass. Glass and blended parts are sorted. Transmitting material is solid and bends what is behind it; with `alpha: .Blend` too it is a thin wall, for bottles and domes with something inside. `b.add_maps(mesh, baked.material(), baked.maps())` takes textures that are on the GPU already, such as `mat`'s. `env.wetness` wets everything.
- **Animation**: `b.push_posed(id, m, nodes, weights)` takes the node matrices of `model.pose` and morph weights per mesh, and moves rigid parts, any number of skeletons and morph targets (`geo.Mesh.morphs`) at once; glass too. `push_skinned` takes skinning matrices for one skeleton. Only morphs with a weight cost anything.
- **Levels of detail**: `b.add_levels([Level { model: fine }, Level { model: coarse, error: 0.02 }], Far {})` gives a handle like any other. Every instance in every pass, sun and lamp shadows included, takes the coarsest level whose `error` in metres stays under `b.detail` pixels. `Far` adds pictures from 64 directions for the far end (11 MB per model at 128 pixels a picture, `Far.NONE` for none); they are lit, fogged, tinted and shadowed like the model. Take `error` from `vgeo.lods`. Without one it is guessed from the triangle count, which suits levels made on purpose (`foliage.Plant.model(0..2)`). Things built from many separate slabs, such as `town` houses, do not survive edge merging: give one level and let the pictures follow. `games/detail_demo` shows both.
- **Sky**: `f.set_sky(gfx.Sky { wgsl: "fn sky(d: vec3f) -> vec3f {...}", layout, group, every })` replaces it. It is captured for reflections and ambient light when it changes, easing from one capture to the next when `every` is set; `f.refresh_sky()` forces that at once. `gfx.SKY_PAINTED` is a ready one with soft clouds, for games without a sky system. `f.set_gi(view)` binds a volume at `bones_gi`.
- **Picture**: `f.post` has exposure, local exposure, bloom, grade, vignette, grain, AO, `aperture`/`focus`, `motion_blur`, FXAA, sharpen, `scale`, and `target_ms` with `least_scale` for dynamic resolution. The defaults are meant to look good.
- **Film focus**: `f.post.lens` (focal length over f-number, in metres) with `focus` blurs what lies before and behind the focus apart, so sharp things keep clean edges. At 1080p it makes a frame 1.1 to 2.2 ms longer on an M4 Max; on a busy M4 its passes add up to 2.2 ms (close-up) and 3.6 ms (large blurred foreground) at best. Blur stops at 6 % of the picture's height; nothing is built while it is 0. `f.blur_from` sets the camera that `motion_blur` starts at. Glass and particles blur with what is behind them.
- **Your own effect**: `f.add_effect("fn effect(uv: vec2f, color: vec3f) -> vec3f {...}", hdr)`, then `f.set_effect(id, on, params)`.
- **Culling for your own draws**: `gfx.view_of(c)` in any pass gives a `View`; ask `view.sees(centre, radius)`.
- **Timers**: 4..12 are yours (`terrain` takes the one you pass; the `kit` and the demos pass 4). No two systems share a slot: `gfx` has 1..3, 24..46 (`gfx.TIMER_...`: all sun cascades, the first 12 lamp views of a frame), 59 for copies, 60 for the roof view, and 16 and 18 once a late pass is split; `vfx` 13..15, `fluid` coats 17, `sky` 19..23, `gi` 47..51, `vgeo` 52..55, `water` 56, `foliage` 57 and 58, `ui` 61 and 62, `sprite` 63 and 64. Read them by name (`water.TIMER`). Two passes with one slot in a frame show the time of the later one only, so give a second `Vfx` or `Water` a slot of its own. `rhi.TIMER_FRAME` is the whole frame with overlapping passes counted once; `post.target_ms` steers by it. `BONES_TIMES=1` makes a native game print the least and middle time of every pass when it ends, and of "any pass", which is what the frame costs, since passes overlap. It waits for the GPU after each frame, so frames do not overlap; numbers taken without that are up to several times too high.
- **Behind glass**: inside the late pass and before `b.draw_late`, `if f.begin_behind(mut c, b) { …; f.end_behind(mut c) }` draws things that glass then tints, bends and blurs. Their shader keeps fragments with `p.z < bones_scene_depth.y`, the nearest glass; whatever you draw after the glass drops those. `begin_under(mut c, level)` is the same for water. `engine/vfx` does this for you.
- **Call `bones_light` once in a shader.** Branches should fill in the surface and meet at one call. A large shader with a second call ran ten times slower on Apple GPUs, for every pixel, even where the second was never reached.

## Lights with a shape, a pattern, a group

```blood
let u = gfx.Units {}
lights.push(gfx.Light { pos, dir, range: 14.0, color: gfx.kelvin(6800.0).scale(u.nit(1800.0, 1.6 * 1.5)), form: .Rect, size: math.Vec2.new(1.6, 1.5) })   // a window
lights.push(gfx.Light { pos, dir: along, range: 6.0, color: pink.scale(8.0), form: .Tube, size: math.Vec2.new(2.4, 0.03), shadow: false })                // a neon tube
lights.push(gfx.Light { pos, dir, range: 16.0, color: warm.scale(70.0), spot: true, angle: 0.3, picture: f.picture("leaves") })                          // light through a tree
lights.push(gfx.Light { pos, range: 7.0, color: gfx.kelvin(2900.0).scale(u.lumen(400.0)), profile: f.profile("shade"), contact: 0.3, groups: 2 })
env.contact = 0.4    env.mirror = 1.0
```

- **Shape**: a rectangle and a disc face `dir` and shine from that side, or from both with `two_sided`; `up` turns them. A tube lies along `dir`. `color` is the strength straight before the light, so a point light becomes a window and far walls stay as bright. The lamp itself is not drawn: put a glowing mesh there, for a flat light just behind it.
- **Shadows** of these are soft by the size of the lamp and the distance of what is in the way. One-sided flat lights take one of the 12 spot views, two-sided ones and tubes one of the 2 round ones. The rest shine through things: give them `contact`. What stands within the last 15 % of the way to the lamp throws no soft shadow, so place a window's light before its bars.
- **Pattern**: `f.profile(name)` (`gfx.PROFILES`) or `f.add_profile(gfx.Profile.from_ies(text)?)` spreads the light like a real lamp; `f.picture(name)` (`gfx.PICTURES`) or `f.add_picture(image)` makes a spot a slide projector. `inner` is the half angle that is fully lit.
- **Units** are helpers, nothing more: `Units.lumen`, `lumen_spot`, `lumen_flat`, `lumen_tube`, `candela`, `nit` and `sun` (lux) turn real numbers into the ones `gfx` always used, 100 lux to 1; `gfx.kelvin` gives a colour of luminance 1.
- **Contact shadows** (`Light.contact`, `Environment.contact` for the sun, in metres) walk through the depth of the last picture, 12 steps. **`Environment.mirror`** lets surfaces below a roughness of 0.45 mirror the last picture; where it holds nothing they show the sky or the GI volume as before.
- **Groups**: `Light.groups` lights only things whose `geo.Material.groups` share a bit. Things have group 1 unless told otherwise.

Off by default, and then every picture is the same to the bit and the shaders are the old ones: the parts for all this are left out until a frame first uses it (`rhi.more`). In one program that drew `render_demo` with both in turn, the opaque pass took 4.4 to 4.7 ms with the old shader, 4.3 with this one, and 5.1 with the parts in it but unused (1280x720, the best tenth of 370 frames each on a busy NVIDIA GPU). So the first such light builds every pipeline again: have one in the first frame, or call `rhi.more()` while loading. In scene files all of this is in the `light`, `sun`, `sky` and `mesh` blocks; `games/scene_view/assets/lamps.scene` has one of each, and `games/light_demo` shows them beside a reference.

How far the light is from the truth, against 16384 small lamps in its place, mean difference in % by roughness (`games/light_demo/gpu_tests.blood`):

| | 0.1 | 0.2 | 0.3 | 0.5 | 0.7 | 1.0 |
|---|---|---|---|---|---|---|
| rectangle, matt | 0.8 | 3.0 | 6.2 | 5.3 | 4.0 | 1.8 |
| rectangle, metal | 0.5 | 3.2 | 5.3 | 10.9 | 8.1 | 5.5 |
| half under the floor, matt | 3.1 | 0.8 | 1.8 | 5.7 | 4.7 | 2.3 |
| half under the floor, metal | 3.1 | 0.8 | 3.1 | 7.6 | 8.4 | 2.1 |
| disc, matt | 1.0 | 2.8 | 6.0 | 5.3 | 3.9 | 1.8 |
| disc, metal | 0.8 | 2.9 | 5.7 | 11.2 | 8.6 | 5.4 |
| tube, matt | 2.3 | 3.9 | 6.6 | 5.3 | 3.6 | 2.1 |
| tube, metal | 3.0 | 3.5 | 5.9 | 12.1 | 7.1 | 5.2 |

A clear coat, against 16384 rays: rectangle 1.0, half under the floor 0.6, disc 2.4, tube 4.9.

What they cost, opaque pass at 1920x1080 with three lights that each reach the whole picture (`light_demo`, a busy NVIDIA GPU, the best tenth of 70 to 180 frames, all in turn in one program): no light 1.3 ms, three points 1.5, three shapes 2.1, with contact shadows 3.3, with mirrors 2.9. Their soft shadows are the dear part: 3.1 ms more for all three.

Limits of these: one colour for the whole shape, no pictures on it. Tubes are dark at their ends. `Light.room` keeps only plain point lights in. Fog, water, fluids, grass and hair see plain lights only; bounce light (`gi`) takes them, but leaves out lights whose groups lack 1 and follows no patterns finer than its volume. Pictures and profiles have one level of detail, so a picture seen from far away can shimmer. Contact shadows and mirrors know what was on screen a frame ago and nothing else. A point light's highlight on a mirror is capped, a shape's is not.

## Decals: pictures laid onto what is there

```blood
let moss = f.decals.picture([image], 0)                     // colour with coverage in alpha, then, if wanted, normal and ORM; or mat's `baker.decal(mut f, recipe, 512)`
let id = f.decals.add(gfx.Decal { picture: moss, at: hit.at, facing: hit.normal, size: math.Vec2.new(1.2, 1.2) })
f.decals.carry(id, m)      f.decals.set(id, d)      f.decals.remove(id)      // with an object that moves; changed; gone
let holes = f.decals.ring(200)                               // the last 200 marks of a kind; the oldest quarter fades
let _ = f.decals.mark(holes, gfx.Decal { at, facing, life: 30.0, ..hole })
```

A decal is a box, `size` wide and tall and `deep` to both sides of `at`, whose picture falls along `-facing`. What is drawn in the opaque pass inside it takes its colour, bumps, roughness, metal and glow **before** it is lit, so it has the light, shadow, rain and fog of the surface. It works on everything that calls `bones_light`: `Batch`, `mat`, `terrain`, `town`, `vgeo`, the trunks and stones of `foliage`, `cloth`.

- **How it lies**: `turn`, `order` (higher on top, then the later), `steep` (gone at that angle, so nothing stretches down a side), `strength`, `tint`, `stain` (1 only darkens, as oil does), `level` (1 is flat over the bumps below, as a puddle is), `relief`, `rough`, `metal`, `glow`. `life` and `fade` in seconds. A negative width mirrors it. `part` with `size.y` lets a track grow without stretching.
- **What it touches**: `on`, the first 8 groups of `geo.Material.groups`. Models with a skeleton count as `ON_ACTORS` in place of `ON_WORLD`, so marks on the ground do not climb up legs; `on: gfx.ON_ALL` is for a splash that hits everybody. A shader of your own sets `bones_decal_groups`, 0 for none.
- **Pictures** share one texture that grows as needed. Each has mips of its own, so no neighbour shows at an edge or far away. Its size on the ground is worked out from the camera, so outlines of things show no lines.
- **Load the first picture before the first frame.** Until then all shaders are the old ones (`rhi.more`); after it, each pipeline that exists is made again.

Without decals `render_demo` (6 views) and `mat_demo` are the same as before to the bit, natively; one view of each in Chromium too. What decals add, with and without in turn in one program (`TURNS=1` in `games/decal_demo`), 1280x720 on a busy NVIDIA GPU, the quickest fiftieth of 1000 frames, two runs:

| GPU ms of the opaque pass | without | with |
|---|---|---|
| street, 48 in view | 0.67, 0.68 | 0.83, 0.86 |
| field on `terrain`, 226 in view | 0.78, 0.84 | 0.95, 0.96 |
| 500 laid, 114 in view | 0.65, 0.71 | 0.88, 0.89 |
| 4100 laid, 787 in view, heaped on one road | 0.66, 0.69 | 2.4, 4.2 |

Sorting them into cells takes 0.02 ms, 0.15 with 787. The CPU spends about 0.01 ms a frame, 0.04 with 4100 laid. A picture of side 512 takes 2.8 MB, 256 a quarter of that; the texture doubles when it is full, so 23 pictures hold 85 MB.

Limits of these: 4096 in view and 64 in a cell of the view (32 x 18 x 24), the ones on top are kept, and in such a heap the straight edge of a cell can show. Not on water, glass and other things of the late pass, grass, hair or `fluid`; not in reflections of what is off the screen, nor in bounced light. A decal has no thickness: moss does not stand out against the sky. Boxes can be turned and evenly scaled, not sheared. With `Environment.mirror` their pictures are read without filtering between mips, a little coarser far away. All pictures together fill at most 8192 x 8192: 128 of side 512, or 512 of 256. More than that show the first one.

## Numbers

Whole frames on an **Apple M4 Max** at 1920x1080 with `BONES_TIMES=1`; before and now in turn, 2 or 3 runs each, other programs running. That GPU changes its clock by up to 6 times with the load, so each run is scaled by its exposure pass (slot 29), whose work never changes: 0.15 ms at full clock. The middle of the scaled runs:

| GPU ms | before | now | | before | now |
|---|---|---|---|---|---|
| `render_demo`, 428 lights | 5.3 | 4.1 | `net_demo` | 1.2 | 1.1 |
| `vehicle_demo` | 2.5 | 2.2 | `vfx_demo` | 1.6 | 1.4 |
| `seq_demo` | 2.5 | 2.2 | `mixer_demo` | 1.6 | 1.6 |
| `nav_demo` | 1.8 | 1.5 | `logic_demo` | 1.9 | 2.0 |
| `gi_demo` | 2.7 | 2.6 | `town_demo` | 5.6 | 6.2 |
| `mat_demo`, 66 materials | 6.5 | 6.5 | `model_demo` | 2.8 | 3.5 |

"Now" includes lamp shadows, which none of them had before. `model_demo` pays most: two lamps redraw 628,000 triangles, 4 views a frame; without them it takes 2.7. Give such models levels, or `shadow: false` to lamps that only tint.

A plain M4 has a quarter of the GPU cores. Four times these numbers keeps all but `mat_demo` and `town_demo` within 16 ms, with `render_demo` just at it. That is an estimate.

On a plain M4 with yardstick passes in the same program, lighting a full screen (sun, 280 lamps, 8 of them shadowed, sky, AO) went from 5.4 to 3.7 ms: lamps 2.1, of which shadows 0.75; sun shadow 0.9; ambient 0.5. Cut-out bushes went from 2.4 to 1.6 ms by lighting each pixel once. Implicit instead of explicit texture gradients gained nothing.

These older figures are from a loaded M4. Extra load: 300,000 placed instances cost 0.3 + 1.7 ms in the shadow passes. 100,000 instances pushed every frame cost 5.4 ms of CPU in all and 3.4 + 3.7 ms in the shadow passes. 4000 lights in one courtyard take 1.3 ms to sort and 32 ms (loaded) to shade. CPU without extras: about 1 ms a frame.

## Limits

- A cell holds 128 lights. With more, all shadowed lamps and an even choice of the others are kept and brightened; neighbours keep the same ones, so no tiles show, but single lamps lose exactness.
- Glass bends only the opaque picture on screen, and what was drawn with `begin_behind`; it does not show other glass bent.
- AO comes from the last frame. Motion blur follows the camera only, not moving objects.
- Out-of-focus highlights are grainy (48 samples).
- Sky light reaches interiors unless `Environment.roofs` or a GI volume blocks it. `roofs` sees only what is above: light through windows and doors is not told apart.
- Clouds of `sky` hide blended things and glass behind them by the cloud map, each column as an even slab, so the edge is softer than the cloud's own.
- Cut-outs are drawn twice, shape first, so that every pixel is lit once.
- Solid meshes are drawn from both sides. Maps are resampled to squares of at most 2048.
- Pictures of a model do not move with joints or wind, have one roughness for the whole model, and show no glass. Lamps never see them: they get the coarsest mesh.
- Pipelines are built when a model first needs them, so the first glass or skinned model can cost a hitch.

## Papers

Karis 2013 (split-sum), Ramamoorthi and Hanrahan 2001 (SH irradiance), Krivanek and Colbert 2008 (filtered sampling), Walter 2007 and Heitz 2014 (GGX), Olsson 2012 (clustered shading), Fernando 2005 (PCSS), Jimenez 2016 (GTAO), Bjorge 2015 (dual filter), Chen, Paris and Durand 2007 (bilateral grid), Tokuyoshi and Kaplanyan 2019 (specular antialiasing), Lottes 2009 (FXAA), Estevez and Kulla 2017 (sheen), Brucks 2018 (octahedral impostors), Heitz, Dupuy, Hill and Neubelt 2016 (linearly transformed cosines; the table is our own fit, made by `games/light_tables` with Nelder and Mead 1965), Lambert 1760 (light of a polygon), Vogel 1979 (even points on a disc), Wyman, Sloan and Shirley 2013 (colour of a temperature). IES files: LM-63.
