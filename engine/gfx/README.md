# gfx: the shared renderer

Forward renderer with 4x MSAA in linear HDR and reverse-Z. It owns bind group 0 and the WGSL that lights every system (`PRELUDE`), so a surface written by any package gets sun, lamps, shadows, sky, fog and wetness from one call to `bones_light`.

```blood
let f = gfx.Frame.new()
let b = gfx.Batch.new(f)
let ball = b.add_mesh(geo.sphere(0.5, 48), geo.Material { metal: 0.8, rough: 0.4, clearcoat: 1.0 })  // car paint
let crowd = b.place(tree, matrices, [])                       // stays on the GPU until b.unplace(crowd)
b.remove(ball)                                               // gives its mesh, material and textures back; for models made while the game runs
let later = b.reserve()                                      // a number for a model that is still being made: push it, place it; `b.fill(later, m, true)` when it is there (`live` does this)

b.clear(); b.push(ball, m); b.push_skinned(who, m, joints); b.upload()
f.begin(w, h, time, camera, env, lights)
let c = rhi.Cmd.new()
for v in f.shadows() { f.begin_shadow(mut c, v); b.cast(mut c); c.end() }
f.begin_opaque(mut c); b.draw(mut c); c.end()
f.begin_late(mut c); b.draw_late(mut c); c.end()
f.finish(mut c); let _ = c.submit()
```

- **Shadows**: loop over `f.shadows()`. It adds lamp shadows and redraws far cascades every 2nd and 4th frame, or in every one while something of a `Batch` moves in them by more than two texels a frame, such as a car. Every lamp view that lights something on screen is drawn in every frame in which something moved in it, so nobody stands in the shadow of where they were a moment ago; views in which all stands still keep their map. Of those out of sight at most 4 a frame, in turn. Evenly glowing parts (`emissive` of 0.5 or more, no emissive map) throw no lamp shadow, so a bulb does not darken its own lamp. The older `0..gfx.CASCADES` still works, without lamp shadows. A renderer whose `cast(c, cascade)` takes a cascade number must skip `k >= gfx.CASCADES`, or read its matrices from `view_of(c)`.
- **Indoors**: `Environment.roofs` (0 off, 0.9 suits houses) looks down on 120 m around the eye and takes sky light away under a roof, softly near its edge. One small depth view every 8th frame. A GI volume does it better and replaces it.
- **Lights**: up to 4096 point and spot lights in 32 x 18 x 24 cells; the 2 points and 12 spots that matter most cast shadows (`Light.shadow` opts out). When another lamp comes to matter more, the shadow of the old one goes in 0.3 s, and only then that of the new one comes.
- **Lights with a shape**: `form: .Rect`, `.Disc` or `.Tube` with a `size` makes a window, a softbox, a neon tube, up to 512 in the same cells. See below.
- **Materials** (`geo.Material`): colour, normal, ORM and emissive maps, cut-outs, blending, clearcoat with flakes over metal, sheen, translucency, glass, hair (`strands`: two bands of light across the hairs, whose direction `gfx.combed` puts into the vertex colour). `paint` shades a solid surface as if by hand, in shaders of its own (warm light and cool shade with a soft step, brush marks that stay on the model, highlights with a clear border, light along the edge), and `contour` draws a thin dark outline, its width in pixels but never over 3 mm. Glass and blended parts are sorted. Transmitting material is solid and bends what is behind it; with `alpha: .Blend` too it is a thin wall, for bottles and domes with something inside. `b.add_maps(mesh, baked.material(), baked.maps())` takes textures that are on the GPU already, such as `mat`'s; maps with the same `tag` share one copy. `env.wetness` wets everything.
- **Front sides only**: `geo.Material { sides: .Front }` leaves out the far side of every triangle of a solid part, rigid or posed: a quarter to a third of the opaque pass for figures and other fine meshes. Closed rigid meshes need no word, the batch finds them. Mirror images are drawn from both sides, and shadows are as before.
- **Memory of shadow maps**: the sun's are made with the first frame that begins (64 MB on High), those of lamps with the first lamp that throws a shadow (25 MB). A game that draws only sprites holds none. One in which no sun throws a shadow, a street at night or a cave, sets `f.sun_casts = false` before the first `begin` and never has the sun's. `f.shadow_mb()` says what they hold now.
- **Shadows that stand still cost nothing**: a shadow map whose pass would draw exactly what it shows already is not drawn. That holds for what is placed, and for up to 512 pushed rigid copies in the view of the map that stand where they stood, to half a millimetre; anything that moves, comes or goes in it, a skinned figure, terrain, plants in the wind or a pass of your own has it drawn at once. A far map over what stands still also keeps its place while the camera walks inside it. A drawer of your own says the same of its commands with `rhi.Cmd.still`. Stamp 0 there means that something in them moves.
- **Compressed textures**: `f.pack_textures()` right after `Frame.new` keeps the textures of batches, plants, towns and ground as BC7, or as ASTC 4x4 on phones and Apple devices: a quarter of the memory. A card with neither stays as it is. Off by default, and then every bit is as before. Models may bring KTX2 files (`geo.Image.ktx`); `b.trouble` says why one could not be shown. See [press](../press/README.md).
- **Thousands that move**: `b.push_all(fish, all.len()) { _, mut p => for i in p[0].from..p[0].to { p[0].put(all[i].placed(time), all[i].tint) } }` pushes many copies of one model and shares the work among the threads, in a browser with `provide { par.Web }`. The picture is that of a loop with `push_tinted`. A few hundred are not worth it. In a browser a plain loop is shared out in part by itself: from the 65th copy of a rigid mesh in a row on, a push only writes down where it is and in which colour, and `upload` does the rest on several threads. What the loop itself works out stays on one thread.
- **Many things, few calls**: rigid meshes share large buffers. What `place` put down one by one is gathered once nothing has changed for a moment, and then neighbours share a draw call, whatever their meshes and materials; `b.gathered()` counts them. Single things that come by the hundred between two uploads (256 and more: a town, a level, a world that streams in) are gathered at that upload, and have no list of their own on the card until one of them is needed alone; `b.own_lists()` counts those that have one. Of what is pushed, each view gets a list of the copies it sees, with one call for a mesh. Skin, glass, bending things and models with levels of your own are drawn as before.
- **Animation**: `b.push_posed(id, m, nodes, weights)` takes the node matrices of `model.pose` and morph weights per mesh, and moves rigid parts, any number of skeletons and morph targets (`geo.Mesh.morphs`) at once; glass too. `push_skinned` takes skinning matrices for one skeleton. Poses that an `anim.Crowd` has marked as kept stay on the card, and all who take one share it; see [`stay.blood`](stay.blood). Only morphs with a weight cost anything.
  Meshes marked `firm` are skinned with dual quaternions (Kavan et al. 2007), the others by mixed matrices; `Mesh.loose` goes between the two for each vertex, in eighths.
- **Skin and eyes**: `geo.Material.skin` 1 is living skin, 2 the skin of a face, -1 an eyeball. Pores, stubble and freckles are worked out in the shader and fade with distance; light spreads inside after d'Eon and Luebke, "Advanced Techniques for Realistic Real-Time Skin Rendering" (2007), with wrapped light for their blurs.
  Paint, skin and hair are lit by lights with a shape, in groups and under decals like all else. Skin and hair take a panel or a tube as one point as strong as the whole, whose width softens the glint. Materials with `skin` or `strands` get a shader of their own, so nothing else pays for theirs.
- **Coarser meshes by themselves**: when all copies of a solid mesh together, rigid or bent by joints, have 30,000 triangles or more, or when many different figures with joints, of 2,000 triangles or more each, have 100,000 together, the batch makes coarser ones of it, each with about two fifths of the triangles. It begins 60 pictures after the start and does half a millisecond of work in each `upload`, so nothing has to be baked, shipped or waited for, and models from files or made in play get theirs like the others. Figures of `cast` bring a middle and a far model of their own, so many different ones of them are no reason; say the same of models you made from near to far with `b.graded([near, middle, far])`. Models that have the same mesh and differ in their material alone get them together, for the work of one, even those of which few copies stand anywhere. A copy shows one only where nobody can tell: its outline is off by less than half a pixel, a turned normal or another colour adds up to less than one, and it lies no deeper than a texel of the shadow map there. Shadow maps, whose texels are larger, take the coarser ones sooner. Shiny metal keeps more triangles than plaster, and a knee or an elbow more than a shin: a corner that follows the wrong joint counts as wrong by as far as that would carry it. Wide flat faces stay in their plane, so that a plate does not let through what lies right behind it, and what is closed is drawn without far sides in every level that is closed as well. Neighbours share a level: eight of what `place` has put down, and 32 of what is pushed anew in every frame, because to ask costs time too; a copy that saves 3000 triangle corners or more, pushed, or 9000, placed, chooses for itself. All meshes of a part lie in the same buffers, so a level is a first index and a base vertex, and nothing is bound for it. `b.thins = false` refuses it all, `b.detail` moves the limit, `b.coarser(model)` tells how many there are so far. Left alone: meshes under 128 or over 60,000 triangles, cut-outs, glass, painted things, skin, what has morph targets, models with levels of your own, and what `remesh` or a repaint has changed. See [`fewer`](../fewer/README.md).
- **Levels of detail of your own**: `b.add_levels([Level { model: fine }, Level { model: coarse, error: 0.02 }], Far {})` gives a handle like any other. Every instance in every pass, sun and lamp shadows included, takes the coarsest level whose `error` in metres stays under `b.detail` pixels. `Far` adds pictures from 64 directions for the far end (11 MB per model at 128 pixels a picture, `Far.NONE` for none); they are lit, fogged, tinted and shadowed like the model. Take `error` from `vgeo.lods`. Without one it is guessed from the triangle count, which suits levels made on purpose (`foliage.Plant.model(0..2)`). Things built from many separate slabs, such as `town` houses, do not survive edge merging: give one level and let the pictures follow. [`detail_demo`](https://github.com/spacemandev-git/bones-games-engine/tree/v0.4.0/games/detail_demo) of v0.4.0 shows both.
- **Baked light** comes from [a saved probe volume](../gi/README.md). Load the bytes once with `gfx.Baked.open(bytes)`, call `volume.apply(mut f)`, and keep drawing direct lights and shadows. Use `volume.strength(0.8)` for less bounce. Before `volume.destroy()`, detach with `f.set_gi(.None)` or attach another volume. Invalid files and unsupported devices return `.None`.
- **Your own sky from the start**: `let f = gfx.Frame.bare()`, then your `set_sky` or `sky.Sky.new`, then `f.equip()`: `Frame.new` would first compile a plain sky that you throw away. The kit and the stage do it so.
- **Sky**: `f.set_sky(gfx.Sky { wgsl: "fn sky(d: vec3f) -> vec3f {...}", layout, group, every })` replaces it. It is captured for reflections and ambient light when it changes, easing from one capture to the next when `every` is set; `f.refresh_sky()` forces that at once. `gfx.SKY_PAINTED` is a ready one with soft clouds, for games without a sky system. `f.set_gi(view)` binds a volume at `bones_gi`.
- **Picture**: `f.post` has exposure, local exposure, bloom, grade, vignette, grain, AO, `aperture`/`focus`, `motion_blur`, FXAA, sharpen, `scale`, and `target_ms` with `least_scale` for dynamic resolution: it falls as soon as frames are late, climbs after three calm seconds, and leaves a scale that was too slow alone, longer after every try. The defaults are meant to look good.
- **Drawn styles**: `f.post.flat`, `geo.Paint.Written` and `bones_written` let colours arrive as they are written, see [below](#colours-as-they-are-written).
- **A picture without all that** costs less: what `f.post` has switched off is neither made nor drawn. `bloom: 0.0`, `ao: 0.0`, `fxaa: false`, `sharpen: 0.0` and what `Post.STILL` sets leave the scene, its depth and one pass into the window. Say so before `Frame.equip`, then nothing is made in vain. What a game switches on later is made then: natively that picture takes a little longer, and in a browser the one before stays until it is there.
- **The plain sky** is drawn at the end of the opaque pass, only where nothing stands, or just before the first thing that lets it through: a pipeline that is not `rhi.Pipeline.solid`. Whoever adds words to `rhi.Cmd` by hand there calls `c.settle()` first.
- **Quality**: `f.grade(tier, scale)` every frame fits pixels, enlargement, shadow maps and sky captures to an [`app.Quality`](../app/README.md#quality). `post.quick` enlarges a smaller `scale` without looking for edges: 0.03 ms instead of 0.82 at 1080p on a GB10. `sharpen: 0` only stretches.
- **One scene pass**: `begin_late` copies the scene and begins a second pass over it. A frame that needs neither can end with the opaque one: `Frame.seam`, `rejoins`, `rejoin` and `skip_late`, shown at the top of [one_pass.blood](one_pass.blood). `Kit.show` and `stage` do so by themselves. Flat clear glass needs neither: `transmission` with `rough` up to 0.05, no normal or ORM map, and no thicker than 3 % of its width, or hollow (`alpha: .Blend`), only colours what is there and adds its own light. Frost, lenses, bumps and slabs bend or blur the scene, and keep the late pass while they are drawn. What reads the scene outside the late pass, such as an effect of yours that names `bones_scene_color` or a group with `scene_color`, is noticed when it is made (`rhi.Caps.reads_scene`), and the late pass stays.
  Why water and frosted glass keep it: the picture of the frame before has them in it already, so glass would tint its own tint again and a sea would find its own surface in place of its bed; and water needs the depth behind it in this very frame, for its colour, its soft shore and its foam.
- **Shade**: `Environment.skylight` multiplies what the sky gives to things, not the sky one sees: 1.5 lights what lies in the shade without touching the sun or the picture of the sky. `Light.near` leaves out of a lamp's shadow what is closer to it than that, such as the post that carries it. `Light.hazy: false` keeps a point light out of the mist of `engine/sky`, so that nobody sees where it hangs.
- **Shaders of your own in the scene**: return `bones_weigh(light)` instead of `vec4f(light, 1)`. What is see-through returns its light times its cover, and the cover, and blends with `.Premul`, or with `.Additive`. The GPU then averages the four samples of a pixel finely without writing them all to memory first. One pipeline in the scene without it (or with `.Alpha`), and they are averaged in a pass of its own, as it was before: the picture is the same, a frame takes longer on Apple GPUs and phones. That holds for pipelines with `f.layout` as their first layout; one with another blends with `.WeighedAdd` and `.WeighedOver` in place of `.Additive` and `.Premul`, or the scene comes out too dark or too bright. A target of your own, such as a portrait, is another matter: `rhi` takes every pipeline with `f.layout`, four samples and `RGBA16F` for one of the scene, so in a texture cleared to alpha 0 what is see-through or glows is not drawn at all. Take a `gfx.Eye` for it (`eyes.blood`), or clear alpha to 1, and divide by alpha what a `Batch` or `bones_weigh` drew. `rhi` reads from the shader's text which entry points call it, themselves or through a function (`engine/rhi/weighs.blood`); an entry point that calls it on one way out must call it on all. With `alpha_to_coverage` alpha has to be the cover, so a scene with such a shader is averaged in a pass of its own. In WebGL2 a scene with automatic exposure is always averaged in a pass of its own: to know the exposure there, the page would have to wait for the card.
- **Cut-outs of your own** with `alpha_to_coverage` or a `sample_mask`: give the shader a part `//#single` for `Post.one_sample`, see [Pictures of one sample](../rhi/README.md#pictures-of-one-sample). Without it they are drawn whole there, with hard edges.
- **Corners of your own shapes**: `gfx.shared_corners` finds those that triangles share, for an index buffer: one order for the picture, another with far fewer corners for shadows.
- **Edges in motion**: `f.post.taa = true`, see below. FXAA is for games without it.
- **Film focus**: `f.post.lens` (focal length over f-number, in metres) with `focus` blurs what lies before and behind the focus apart, so sharp things keep clean edges. At 1080p it makes a frame 1.1 to 2.2 ms longer on an M4 Max; on a busy M4 its passes add up to 2.2 ms (close-up) and 3.6 ms (large blurred foreground) at best. Blur stops at 6 % of the picture's height; nothing is built while it is 0. `f.blur_from` sets the camera that `motion_blur` starts at. Glass and particles blur with what is behind them.
- **Your own effect**: `f.add_effect("fn effect(uv: vec2f, color: vec3f) -> vec3f {...}", hdr)`, then `f.set_effect(id, on, params)`. `f.time_effect(id, 4)` measures it: `rhi.timing(4)`, in milliseconds. The last effect on light (`hdr`) also develops the picture and takes no pass of its own, unless it is measured or bloom, antialiasing over time or a lens follows. It is cheapest when it takes the picture from `src_at` and not from the texture `src`, and says no word that begins with `depth_` if it wants no depth.
- **Culling**: a `Batch` draws what the camera, each cascade of the sun and each lamp sees, and nothing has to be done for it. Of a rigid mesh of 2000 triangles or more, a ground or a level in one piece, it draws the parts in view: `add` sorts the triangles into heaps of 1000 that lie close together. A copy wholly in view is drawn in the order you gave. Copies of a model of more than 125 triangles are looked at one by one, lighter ones 32 at a time. So one large mesh costs no more than the same in pieces.
- **Near things first**: the camera's pass draws the solid models of a `Batch` from near to far, by itself, so that what a wall hides is not lit first. The order goes by groups of copies and in steps of a fifth of the distance, so it stays the same while the camera hardly moves; cut-outs, glass and shadow maps keep their own. In a renderer of your own do the same: what fills the picture near the eye first, a ground and a sky last.
- **Closed models without their far sides**: a rigid, solid model whose surface has no hole is drawn with `cull` in the camera's pass, half the triangles to fill. Every edge must have two sides, which the batch sees when the model is added, and behind every triangle there must be something solid. That it knows at once of plain shapes and of meshes that bring their verdict along (`geo.Mesh.settle`, `Batch.know`): the models and houses of a level when it was built with `tools/build-web.sh` or `tools/pack.sh`, and every .glb that Bones wrote. The others wait their turn (`closed.blood`), a few in each picture, first those that fill most of it. Until it knows, and for ever where a piece is inside out or folded through another, both sides are drawn, as for mirrored copies and for whatever the eye stands inside of. Meshes that joints or blended shapes move are drawn from both sides unless their material says `sides: .Front`: a closed one can come out through itself where it bends. Coarser meshes are asked one by one. `b.far_sides_left_out(model)` tells what is known by now. To gain from it, close your meshes: a box without its bottom counts as open.
- **What both are worth**: an NVIDIA GB10 needs 3.00 instead of 4.85 ms for `start_top`, 4.30 instead of 5.12 for `start_third`, 2.34 instead of 2.78 for `show_players`, and the same as before for `starter` (Chromium, 1920x1080, the card's own clock).
- **Culling for your own draws**: `gfx.view_of(c)` in any pass gives a `View`; ask `view.sees(centre, radius)`. For large meshes and many copies of your own, `geo.Mesh.heaps` or `geo.heaps` sorts them once, and `view.rows(heaps, gap, reach)` gives what to draw, in few rows: `for r in view.rows(heaps, gfx.DRAW_WORTH * 3, 0.0) { c.draw_indexed(r.1 - r.0, 1, r.0, 0, 0) }`. `games/show_isle/paint.blood` does both.
- **Fog with two colours**: `Environment { fog_hues: true, fog_near, fog_far }`. Colour and thickness of the fog go together, so thin fog has the near colour and what is hidden the far one, and the sky ends in the same formula: land and sky meet without an edge. With `sky` its lit fog takes the tints. A shader part, `hues`, that joins when a game first asks; without it nothing changes.
- **Timers**: 4..12 are yours (`terrain` takes the one you pass; the `kit` and the demos pass 4). No two systems share a slot: `gfx` has 1..3, 24..46 (`gfx.TIMER_...`: all sun cascades, the first 12 lamp views of a frame), 59 for copies, 60 for the roof view, and 16 and 18 once a late pass is split; `vfx` 13..15, `fluid` coats 17, `sky` 19..23, `gi` 47..51, `vgeo` 52..55, `water` 56, `foliage` 57 and 58, `ui` 61 and 62, `sprite` 63 and 64. Read them by name (`water.TIMER`). Two passes with one slot in a frame show the time of the later one only, so give a second `Vfx` or `Water` a slot of its own. `rhi.TIMER_FRAME` is the whole frame with overlapping passes counted once; `post.target_ms` steers by it. `BONES_TIMES=1` makes a native game print the least and middle time of every pass when it ends, and of "any pass", which is what the frame costs, since passes overlap. The last column, *own*, is how much later the frame ended because of a pass: those add up to the frame, so sort by them. It waits for the GPU after each frame, so frames do not overlap; numbers taken without that are up to several times too high.
- **Behind glass**: inside the late pass and before `b.draw_late`, `if f.begin_behind(mut c, b) { …; f.end_behind(mut c) }` draws things that glass then tints, bends and blurs. Their shader keeps fragments with `p.z < bones_scene_depth.y`, the nearest glass; whatever you draw after the glass drops those. `begin_under(mut c, level)` is the same for water. `engine/vfx` does this for you.
- **A shader pays for what it names.** The light of clear coats, cloth, leaves, skin and hair joins a shader whose text says `.clearcoat`, `.sheen`, `.translucency`, `bones_skin` or `bones_strand` (or builds a `BonesSurface(…)` by hand) and is left out of every other: a driver compiles all that a shader can reach, also where no material asks for it. Nothing has to be done for it, but leave out `s.sheen = 0.0;`, which `bones_surface(…)` has set already. A `Batch` has four shaders for that reason: for materials without textures, for those with, for those with a coat, sheen or translucency, and for people. The first is for browsers with WebGPU, where the second draws until it is made. Natively each shader more delays the first picture by 0.1 to 0.45 s until the driver has kept it, so there `batch.apart = true`, before the first model, asks for it. See `//#if` in `engine/rhi`.
- **Fog in the opaque pass**: `bones_fog_solid(light, world)` instead of `bones_fog`. The picture is the same there, for the clouds before a thing are drawn later, and the shader is a twentieth quicker to compile. In the late pass (glass, water, particles) it must be `bones_fog`.
- **Two kinds of light by distance**: give the shader a `fn bones_far_light(s: BonesSurface, v: vec3f, world: vec3f) -> vec3f` with sun and sky in fewer steps, set `bones_far = true` where it will do, and call `bones_light` as ever. Lamps, rain and decals are then compiled once, where two functions with an `if` between them have them twice. `terrain` and `foliage` do this.
- **`gfx.DepthFirst` for a dear shader of your own, where one wall hides another**: `let from = walls.begin(mut c)`, the draws, `walls.end(mut c, from)`. The card first finds what is nearest and then lights every pixel once. The picture is the same. At 3840 x 2160 the lamps of `show_worlds` then cost 0.5 instead of 0.9 ms, and its scene pass 1.1 instead of 1.5 (RTX 5090, 4 samples). It draws all corners twice, so it is for few corners and much light; the vertex stage needs `@invariant` on its position ([more](depth_first.blood)).
- **Call a large function from one place**, and in a loop if it must be asked twice: `bones_shadow`, `bones_lamps` or a noise of your own is compiled again for every call in the text.
- **`Batch.expect` asks for the plain scene shader before the first model comes.** In a browser it is then made while the game builds its world, and the first picture does not wait for it. `Kit.open` calls it; with a `Batch` of your own call it yourself, after `extend`.
- **Call `bones_light` once in a shader.** Branches should fill in the surface and meet at one call. A large shader with a second call ran ten times slower on Apple GPUs, for every pixel, even where the second was never reached.

## Beauty and speed
What costs no beauty is always on. The rest are fields of `f.post` and of the systems, which may change while the game runs; `app.Quality.tier` can choose them:

| Field | low | medium | high, ultra | What the cheap value does |
|---|---|---|---|---|
| `Post.soft_sun` | false | true | true | edges of sun shadows are equally soft everywhere, not sharper near what throws them |
| `Post.fine_edges` | false | false | true | the GPU averages the samples of a pixel itself; a dark edge before a bright sky is a little harder |
| `Post.shadow_rest` | 2 | 1 | 1 | sun shadow maps beyond the nearest are drawn half as often, but for the second while something other than plants moves in it |
| `Post.ao_step` | 3 | 0 | 0 | occlusion once in 3 x 3 pixels; 0 does that only from 1600 lines on |
| `water.Water.mirror` | false | false | true | water mirrors the sky alone |
| `foliage.ForestDesc.shade` | 0.4 | 0.7 | 1 | trees throw simpler shadows |

On a plain M4 the four fields of `Post` at low take 13 to 16 % off a frame of `show_isle` and the start kits at 1920x1080 and 7 to 15 % at 3024x1964 (native), and 3 % or nothing off `show_worlds`. What 0.5 made faster with no difference to be seen in the pictures, ms of GPU time for a whole frame, before → now, in Chrome with `scale` held at 1:

| | 1512x982 | 1920x1080 | 3024x1964 |
|---|---|---|---|
| `show_isle` | 4.2 → 4.3 | 5.1 → 5.0 | 9.0 → 8.3 |
| `show_worlds` | 4.3 → 4.0 | 5.1 → 4.7 | 9.2 → 8.6 |
| `start_third` | 11.1 → 10.0 | 12.9 → 11.7 | 26.3 → 22.7 |
| `start_first` | 8.5 → 7.8 | 10.2 → 9.0 | 19.8 → 16.3 |
| `start_race` | 11.4 → 10.5 | 12.8 → 12.9 | 25.5 → 24.6 |
| `dogfight` | | 12.5 → 10.8 | 15.1 → 14.1 |

**Code that never runs costs, most of all in Chrome.** Its compiler plans registers for the whole shader. Bounce light that no game had asked for made lit pixels of `show_beacons` cost 10.4 instead of 6.7 ms; it now waits behind `//#gi` (`rhi.part`). Give rare branches of your own a part, too.

**A lit shader has only what the scene has had.** Lamps, fog and air, the shadow of clouds and occlusion are parts as well (`lamps`, `haze`, `clouds`, `occlusion`): there from the start, left out in Chromium with WebGPU and a graphics card when the start is over and had none of them (other browsers, WebGL2 and a processor that draws keep them, for making a shader holds up their page), and asked for gently when a scene gains one later. The start is over after 120 pictures that brought nothing new, no pipeline drawn with for the first time and no other tier: so no shader is made twice while a game loads, or while a tier that begins on Low climbs and brings occlusion with it. Where nothing was left out a thing that comes is drawn at once, as it always was. Where its part was, the old shaders draw on until every one has it; lamps stay dark so long, and fog and occlusion come in over 0.4 s. `bones_lamps`, `bones_haze`, `bones_fog_solid`, `bones_cloud_shadow` and `bones_ao` keep their names and answer as in a scene without the thing, so a shader of your own needs no change. Scene pass in Chrome on an RTX 5090 at 1920x1080, ms by the card's clock, middle of five by turns, before → now: 400 blended panes 0.597 → 0.554, 1,000 people who walk 0.259 → 0.242, 4,000 things of a kind each 0.209 → 0.193, things under 500 lamps, which keep theirs, 0.414 → 0.405, a wide land 0.217 → 0.211, 100,000 copies 0.900 → 0.888. The pictures are the same but for one or two pixels in two million that differ by one step of 255 in one colour: the same pixels in every run, and each build is the same as itself to the pixel, so it is taken for the order of sums that the card's compiler chooses in the shorter shader. A game with lamps, fog, a sky system and occlusion gains nothing and makes the shaders it made before: so the starters.

Tried on an M4 and not worth it: the scene in RG11B10 (0.3 ms, bands in skies), fewer taps of the sun's shadow (0.1), four probes instead of eight for bounce light (under 0.1), blurring only what lies behind the panels that ask for it (under 0.1).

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

Off by default, and then every picture is the same to the bit and the shaders are the old ones: the parts for all this are left out until a frame first uses them. In one program that drew `render_demo` with both in turn, the opaque pass took 4.4 to 4.7 ms with the old shader, 4.3 with this one, and 5.1 with the parts in it but unused (1280x720, the best tenth of 370 frames each on a busy NVIDIA GPU). **Each part joins alone**: `shaped` (lamps with a form, a profile or a picture, and spots with `inner` that throw a shadow), `contact`, `mirror` and `decals`. Together they take a driver longer than all the light of a plain surface: a room with one soft spot compiled in 312 ms with all four and in 123 with none (Chromium, one NVIDIA GPU, nothing kept). A spot with `inner` that throws no shadow is a plain lamp and needs none of them. In a browser a running game goes on without the part until its shaders are made, so what is new shows a moment later; natively the picture waits, once. Whoever wants it at once has one in the first frame or says `rhi.part("shaped")` while loading; `rhi.more()` joins all four. In scene files all of this is in the `light`, `sun`, `sky` and `mesh` blocks; `games/scene_view/assets/lamps.scene` has one of each, and `games/gputest/shapes_tests.blood` measures them against a reference.

How far the light is from the truth, against 16384 small lamps in its place, mean difference in % by roughness (`games/gputest/shapes_tests.blood`):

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

What they cost, opaque pass at 1920x1080 with three lights that each reach the whole picture ([`light_demo`](https://github.com/spacemandev-git/bones-games-engine/tree/v0.4.0/games/light_demo), a busy NVIDIA GPU, the best tenth of 70 to 180 frames, all in turn in one program): no light 1.3 ms, three points 1.5, three shapes 2.1, with contact shadows 3.3, with mirrors 2.9. Their soft shadows are the dear part: 3.1 ms more for all three.

Limits of these: one colour for the whole shape, no pictures on it. Tubes are dark at their ends. `Light.room` keeps only plain point lights in. Fog, water, fluids, grass and hair see plain lights only; bounce light (`gi`) takes them, but leaves out lights whose groups lack 1 and follows no patterns finer than its volume. Pictures and profiles have one level of detail, so a picture seen from far away can shimmer. Contact shadows and mirrors know what was on screen a frame ago and nothing else. A point light's highlight on a mirror is capped, a shape's is not.

## Colours as they are written

Exposure and the tone curve are for light. A drawn style has a palette, and wants to see it.

| For | How | What is left of the lens |
| --- | --- | --- |
| a whole game or scene | `f.post.flat = true`, or `picture flat 1` in a look | `bloom` as a glow of what is brighter than 1, added; `grain`; focus, motion blur, fxaa, `taa` |
| one model | `geo.Material { paint: .Written }`: `albedo` with its texture, vertex colours and tint, plus `emissive`; `contour` draws round it | nothing: it goes by exposure, curve, grade, bloom, lens and your effects on light, and the meter does not count it |
| a material of [`mat`](../mat/README.md) | `return written(color);` | the same |
| a shader of your own | `return bones_written(color);` in place of `bones_weigh` | the same |

Colours are linear as everywhere (`geo` and the scene files turn `#e23b2e` into that), 0 to 1, and come out within 1 of 255 on every quality level, with `taa` and at a smaller `scale`.

- With `flat`, light still works: a lit surface of colour `c` in full light `l` shows `c * l`. A sun of `sun_color` 3.14 (pi) and no sky shows `c` where it falls straight on. Brighter than 1 is cut off, so keep the sum of the lights near that. `Environment.exposure`, and with it the player's setting for brightness in `kit`, does nothing.
- Written things are opaque. What is blended over them, smoke or glass, mixes as colours of the screen there. Water and frosted glass see them behind themselves as things in light of 1.
- A shader of your own that is solid and returns neither `bones_weigh` nor `bones_written` does not wipe the mark of a written thing behind it, and would be taken for one. Use one of the two.
- Written things need the plain averaging of samples (`Post.fine_edges`), like any shader without `bones_weigh`: that is a pass more on Apple GPUs and phones. `flat` alone does not.
- Under a [drawn look](#a-drawn-look) a written thing keeps its colour as well: the look's light, its air, its page and its lines all leave it alone, so paper grain does not lie on it. `flat` changes nothing there, for a look's colours are those of the screen anyway.
- Both are parts of the shaders that join when first used. Without them every picture is the same to the bit.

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
- **Load the first picture before the first frame.** Until then no shader has the part `decals`; after it, each pipeline that exists is made again, in a browser while the game runs on.

Without decals `render_demo` (6 views) and `mat_demo` are the same as before to the bit, natively; one view of each in Chromium too. What decals add, with and without in turn in one program (`TURNS=1` in [`decal_demo`](https://github.com/spacemandev-git/bones-games-engine/tree/v0.4.0/games/decal_demo)), 1280x720 on a busy NVIDIA GPU, the quickest fiftieth of 1000 frames, two runs:

| GPU ms of the opaque pass | without | with |
|---|---|---|
| street, 48 in view | 0.67, 0.68 | 0.83, 0.86 |
| field on `terrain`, 226 in view | 0.78, 0.84 | 0.95, 0.96 |
| 500 laid, 114 in view | 0.65, 0.71 | 0.88, 0.89 |
| 4100 laid, 787 in view, heaped on one road | 0.66, 0.69 | 2.4, 4.2 |

Sorting them into cells takes 0.02 ms, 0.15 with 787. The CPU spends about 0.01 ms a frame, 0.04 with 4100 laid. A picture of side 512 takes 2.8 MB, 256 a quarter of that; the texture doubles when it is full, so 23 pictures hold 85 MB.

Limits of these: 4096 in view and 64 in a cell of the view (32 x 18 x 24), the ones on top are kept, and in such a heap the straight edge of a cell can show. Not on water, glass and other things of the late pass, grass, hair or `fluid`; not in reflections of what is off the screen, nor in bounced light. A decal has no thickness: moss does not stand out against the sky. Boxes can be turned and evenly scaled, not sheared. With `Environment.mirror` their pictures are read without filtering between mips, a little coarser far away. All pictures together fill at most 8192 x 8192: 128 of side 512, or 512 of 256. More than that show the first one.

## A drawn look

`f.wear(.Some(gfx.Ink { name, code, set, … }))` draws everything by the light and the page of a look, `f.wear(.None)` brings back the renderer's own, to the bit. `kit` does it for a game from a file of `library/styles/`; [how a look is made](../style/README.md#making-a-look). Until the first `wear` its parts of the shaders are left out.
- `b.hold(f.beat(time))` before `b.upload()` keeps figures in their pose for as long as the look's `beat` says. Where they stand goes on.
- `f.inked` has the look's `pulse`, the pictures a second of effects; `vfx.Vfx.compute` keeps to it.
- Alpha of the scene is 1 where the page may draw lines and 15/16 where not, so that what is blended with `.Premul` or `.Additive` keeps its light. `rhi.Blend.Marks` takes from it what it covers, and the page reads the shape of effects from that.
- `b.is_ground(model)` says that a model is the ground of a place.
- A shader of your own that does not go through `bones_light` says what it draws between `//#ink` and `//#end`: `bones_what = BONES_GRASS;`, `bones_pixel = i.p.xy;`, as `engine/foliage/grass.blood` does.

## A camera without perspective
```
let camera = gfx.parallel(target, math.Vec3.new(1.0, 0.816, 1.0), 18.0)   // 18 m from the bottom to the top of the picture, seen from the corner: tiles twice as wide as high
camera.snap = true                                                         // the picture slides over the world by whole pixels: nothing swims while it pans
```
`Camera.wide` above 0 takes the vanishing point away; with `kit` and `seq` it is `iso wide 18`. Lamps, sun shadows, occlusion, contact shadows, fog, focus, mirrors, reflections, `taa`, decals, labels, culling and coarser meshes work as for a lens. A game that never uses it compiles none of it and draws what it drew, to the bit.

- **It stands somewhere all the same**: `Camera.reach` metres away, where a lens of its `fov` would see as much. What goes by the distance to the eye (coarser meshes, how far grass grows, how thick fog is) goes by that. `parallel` puts the eye there; if you place it by hand, do the same.
- **The sky** is the one a lens of `fov` sees, for with parallel lines it would be a single colour. It stands still while the camera slides.
- **Oblique pictures**: `shift` leans the lines of sight, so `parallel(target, Z, 18.0)` with `shift.y` shows fronts undistorted and roofs too. Occlusion takes the lines for upright there.
- **Drawn looks** have the lines, marks and light that they have through a lens `reach` metres away. A look of your own asks `bones_to_eye(w)` and `bones_range(w)` instead of using `bones.eye`, and compares `page_near` only as a share of itself.
- **Picking**: `Camera.ray(x, y, aspect)` gives where a line of sight begins and where it goes, for both kinds. The line does not begin at `eye`.
- **In shaders** ask `bones_to_eye(world)` (the way to the eye, length 1), `bones_range(world)` (metres), `bones_deep(z)` (metres of a depth), `bones_eye_of(world)` (where the line of sight through a point begins). `normalize(bones.eye.xyz - world)` and `near / z` hold for a lens only.
- Depth is even from `near` to `Camera.far`, 4000 m in most views, so two surfaces need about a millimetre between them.

## Several cameras
```
f.expect([main, other])                       // the cameras of this moment: the first draws lamp shadows and captures the sky for all
f.trade(mut eye) … begin, passes, finish … submit … f.trade(mut eye)      // `eye.picture` holds what `other` saw; the frame's own memory is untouched
```
An `Eye` is what a frame remembers of one camera: exposure, `taa`, bloom, occlusion, depth, and its picture. `Eye.shadow` gives it sun shadows of its own; 0 borrows the frame's. `mapped` keeps the picture as a texture for `Batch.add_live`, `Wall` lays pictures over the window, `mirrored` finds the camera behind a mirror.
A system that remembers pictures asks `f.eye()` whose turn it is (0 is the frame's own), one that computes the same for all asks `f.again()`. A game of one camera needs none of this and draws what it drew, to the bit. With `kit` all of it is one call: see [kit](../kit/README.md), with numbers and what cannot do it.

## Numbers

Games named here that are not in `games/` are in [v0.4.0](https://github.com/spacemandev-git/bones-games-engine/tree/v0.4.0/games).

**Coarser meshes by themselves**, in Chrome on a rented RTX 5090 at 1920x1080, scenes of the project's comparison with three.js, by turns, middle of three. ms for a frame, in brackets the thread that draws and the card. This was 0.7 on the way, with other work in it too, and three.js with `InstancedMesh`. The browser had no window, so [go by the brackets](../../docs/PERFORMANCE.md#short-frames-without-a-window); newer numbers, against three.js's fastest ways, stand [there too](https://github.com/spacemandev-git/bones-games-engine/blob/v0.9.0/docs/PERFORMANCE.md#small-scenes-that-load-one-thing):

| | 0.6.0 | 0.7, on the way | three.js 0.188 |
|---|---|---|---|
| `copies`: 100,000 copies of 384 triangles | 3.06 (0.47, 2.88) | 2.06 (0.67, 1.07) | 6.64 |
| `still`: 40,000 copies of 768 triangles, from the ground | 1.97 (0.44, 1.13) | 2.10 (0.69, 0.66) | 2.63 |
| `moving`: 20,000 copies of 384 triangles, each pushed anew | 5.52 (5.31, 1.05) | 4.96 (4.68, 0.69) | 3.31 |

So the card gains and the thread loses a little. In `copies` 6.2 million triangles were drawn in a frame in place of 22.7. Two native scenes with 33 models of the library, on an RTX 5090: 1.55 ms of the card to 1.12, and 1.81 to 1.37. **Ordinary games gain next to nothing**: `start_first` draws 11 % fewer triangles and `start_third` 9 %, nearly all of them in shadow maps. To make the levels takes 1.7 to 2 microseconds for each triangle of the full mesh, once, natively on a Core Ultra 9 285K.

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

**A draw call against triangles** (`DRAW_WORTH`), natively on a DGX Spark (GB10), five runs each: 4000 more draw calls a frame took 0.39 ms of the processor and 0.03 ms of the GPU, 4 million more triangles 0.30 ms of the GPU. So a call is worth about 1400 triangles there. On a plain M4 `show_isle` won 0.81 ms by 690,000 triangles fewer, about 1.2 ns each; what a call costs there is not measured. In Chrome on the Spark a call more took about 0.8 µs of the page thread. So a browser wants fewer calls than a native game: with 3000 instead of 1000, `start_third` makes 340 calls instead of 635 and `start_world` 282 instead of 522, both record in 15 to 20 % less time, and the card's time stays within what two runs differ. On an M4 Max in Chrome, turning, 3000 halved what the page paid for the parts and kept what the pictures won; 10000 lost that.

In Chrome a pass that repeats word for word is replayed from a bundle (see [rhi](../rhi/README.md)). While the camera stands, that is so as before. While it turns, the parts in view change nearly every frame, and more calls are written anew: `start_first` 199 a frame instead of 26, the page thread 1.28 instead of 1.14 ms, the GPU 2.03 instead of 2.14 ms; `start_top` 1.46 and 1.38 ms of the page.

## Labels and motion

Matching 10,000 unkeyed instances of the same model took 0.39 ms on an Apple M4 with Blood 0.0.20 in release mode. This is the median of 16 runs after two warmups with unchanged positions and draw order. It covers CPU matching alone.

For any frame the renderer can tell what every pixel shows: distance, thing, class, normal, and where that spot was in the frame before.

```blood
g.frame.labels(gfx.Layers.ALL, 256, 256, g.tick)   // before begin
// begin … finish, submit as always
while g.frame.take_labels(false) is .Some(shot) { save(shot) }
```

- Shots come back some frames later, in order, none lost. `Frame.label_things` names the numbers. `Batch.name(model, "wolf", "animal")` gives a model name and class, `Batch.thing(key)` before a push says which thing it is: do so for things made of parts, else every part is a thing.
- Numbers: 0 sky, 1 nobody said, 2 ground, 3 water, 4 plants, 5 things nobody counted, 6 people, 7 cars and 9 road of `city`, 10 cloth; 256 and up single things. Labels are exact or say that they are not: `marks` is a sum of 1 where something see-through lies in front of the labelled surface, 2 where a surface has no labels, and 4 at an edge, where the smoothed pixel shows another surface too while the labels tell of the one in its middle. In a meadow nearly every pixel is an edge.
- With labels: everything in a `Batch` (so `cast`, `vehicle`, most of `kit`), `terrain`, `foliage`, `water`, `town`, `cloth`, `kit`'s pools, the far country of `stage`, `city` (a number for every building, one for all cars, one for all people, one for all trees), `vgeo`, debris of `vfx`, painted meshes of `mat` and the ground and sea of `globe`. Debris and painted meshes are number 5, things, all of them. Without: `fluid`, and pipelines of a game's own.
- Draw see-through things in the late pass: what blends inside the opaque pass gets no mark. Solid things drawn late need a twin, else they count as see-through.
- A class of the game's own gets the number 64 + hash % 65472. When two names meet on one number no more shots come, and `Frame.label_error` (and the log) names both: rename one. With 17 classes of your own the chance is 0.2 %.
- `flow` leads to the same spot in the last labelled frame. Its third number is 1 if the spot was visible there. With `taa`, ask for labels in every frame you draw: after one without, no spot is known. Never seen are water, cloth, debris of `vfx`, meshes of `mat`, `globe`, and in `city` the cars, people and whatever stands closer than 60 m: where a spot of them was is not known.
- While labels are asked for, render scale is 1 and `taa`, motion blur, depth of field, lens faults and grain are off.
- `Frame.truth = true` draws the same layers live, in browsers too: nothing is read back, `scale` and `taa` stay, and `Frame.truth_maps` gives two textures for a pass of your own. `games/show_worlds` lays them over the picture. It costs one more pass over the geometry at one sample a pixel.
- `Frame.motion = true` gives motion alone at the size of the scene, see `Frame.was_map` and `Frame.before`.
- A pipeline of your own joins in with `gfx.twin(mut c, pipeline) { … }` right after `c.pipeline(pipeline)`; `terrain/stones.blood` is a short example. Without it its surface is "nobody said".

## Antialiasing over time

`f.post.taa = true` moves the camera by part of a pixel every frame and adds each picture to the ones before it, moved to where every surface is now. Railings, cables, leaves, hair, highlights, dither and soft shadows stop flickering in motion.

- **How**: 4x MSAA stays (WebGPU knows 1 and 4 samples only) with half a pixel of shift, unless `one_sample` is set, see below. The past is moved by the camera and depth, and by `Frame.was_map` where pushed models, joints, morphs, grass and trees moved by themselves; kept within the colours around the pixel; and dropped where a surface was hidden. Smoke, rain, sparks and glass have no depth: where they come or go, only the present frame counts. Motion blur, depth of field, bloom and your effects work on the result. `taa` takes the place of FXAA, reads the textures of a `Batch` finer, and the last pass sharpens what moving has softened.
- **Smaller scenes**: the past has the size of the screen, so `post.scale` below 1, or `target_ms`, gets filled up instead of blurred, and a change of scale does not show as a jump. 0.7 with `taa` costs less than full size without, but `taa` itself works at the size of the screen: 0.2 ms at 1080p on a GB10, 0.5 where smoke or glass is in the picture, and the late pass is one of its own again. So `f.grade` does without. Choose it at the start: switched on later it makes every pipeline a second time, which held Chromium for 7 s.
- **One sample a pixel**: `f.post.one_sample = true` beside `taa` draws the scene with one sample a pixel instead of four, a whole pixel of shift, and leaves the smoothing to time alone. **It saves** a sixth to a fifth of the card's time: 16 to 20 % on an RTX 5090, in a plain scene and in one with grass; weaker cards are not measured. **It costs** calm: a bright line thinner than a pixel flickers 3.5 times as much while the camera turns (64403 against 18260, counted by `flicker` in gputest; without `taa` it is 61602, so for such lines this is no better than none) and shimmers even while it stands, a light that goes out takes twice as long to leave the picture, and an edge that has just come into view has steps for some frames. **For** dense scenes on weak cards; **not for** wires, blades of grass or thin bright bars against the dark. It is off by default, no quality level and no `f.grade` switches it on, and without `taa` it does nothing. Labels are always drawn from four samples.
  Set it at the start if you can (`KitDesc.one_sample`): then only the pipelines for one sample are made. It may change while the game runs; every pipeline of the scene is then made a second time. A browser goes on with the old way until they are there, natively the first picture after the change waits for them.
- **What it asks of the card**: the samples are averaged in the tile where every shader of the scene returns `bones_weigh(light)` (see `Post.fine_edges`), and are then never written to memory. A late pass in which nothing was drawn goes, and so does the map of motion when nothing moved. A late pass that writes depth, as water does, costs one more copy of it. A picture over which nothing came late has a shorter pass of its own, which keeps only the depth beside the light.
- **What to do**: `f.cut()` where the picture jumps to another place (jumps over 12 m or 37 degrees are noticed). `f.rebase` as always. A pipeline of your own whose surface moves by itself needs a `gfx.twin`; without one it is followed as if it stood still. A twin with `still: true` is left out.
- **Films** that average subframes set `blur_from`; `taa` is then off by itself, as it is for labels. Switched off it costs nothing: no pass, no memory, the same bits.

GPU milliseconds of a whole frame at 1920x1080 on an RTX 5090 under Linux, one frame at a time, the least of 2 x 110 frames in turn; two rounds differed by at most 0.04. Eleven other programs ran beside it (load 76 to 118 on 24 cores). Not measured on Apple GPUs nor in browsers, where only pictures and errors were checked.

The table is from before 0.8, when the pass still read every sample; on a GB10 `start_third` pays 1.10 ms for `taa` at 1080p instead of 1.35, `start_race` 1.06 instead of 1.29.

| | today | `taa` | today, scale 0.7 | `taa`, scale 0.7 |
|---|---|---|---|---|
| `show_ruins` | 1.90 | 2.13 | 1.30 | 1.45 |
| `start_third` | 1.27 | 1.45 | 0.94 | 1.06 |
| `show_neon` | 1.09 | 1.17 | 0.82 | 0.88 |
| `show_cast` | 1.00 | 1.11 | 0.77 | 0.88 |
| `town_demo` | 0.88 | 0.97 | 0.70 | 0.78 |
| `foliage_demo` | 0.70 | 0.91 | 0.44 | 0.59 |

The pass itself takes 0.06; the rest is drawing what moves once more, most of all grass and trees. At 1080p it holds 56 bytes a pixel, 116 MB, and 72 from the first picture on over which smoke, rain, glass or a finished colour came.

The picture in a pan of about a pixel a frame, `start_third` walking; 0 to 255. *Shimmer* is the mean change from frame to frame after moving each frame along the motion, *jumps* the share of pixels that change by more than 12. *Sharpness* is how much of the fine detail of a picture drawn at twice the size is there. Rain and fire change by themselves and are in the numbers.

| | shimmer | jumps, % | sharpness | the same at 0.7: shimmer | sharpness |
|---|---|---|---|---|---|
| `start_third` | 4.50 → 3.12 | 9.3 → 3.2 | 0.73 → 0.83 | 3.31 → 2.55 | 0.18 → 0.42 |
| `foliage_demo` | 5.59 → 4.01 | 13.2 → 9.2 | 0.64 → 0.51 | 3.70 → 3.31 | 0.15 → 0.19 |
| `show_neon` | 4.54 → 3.82 | 9.1 → 6.8 | 0.83 → 0.73 | 3.68 → 3.31 | 0.37 → 0.47 |
| `show_jungle` | 4.15 → 2.45 | 8.3 → 2.6 | | 2.80 → 2.00 | |
| `show_ruins` | 2.30 → 1.52 | 3.0 → 1.7 | 0.73 → 0.63 | 1.86 → 1.39 | 0.30 → 0.38 |
| `town_demo` | 1.25 → 0.92 | 1.3 → 0.3 | 0.82 → 0.70 | 0.99 → 0.87 | 0.24 → 0.37 |
| `show_cast` | 2.48 → 2.21 | 2.9 → 2.3 | 0.87 → 0.82 | 2.23 → 2.10 | 0.52 → 0.58 |

What is left: a slow pan is a little softer than without it, and standing still a little sharper. Cloth, water and scrolling signs are followed as if they stood still, so their finest detail is softer in motion; ripples in puddles, too. The same holds for the blades of `foliage`'s film grass (`GrassDesc.fine`), which also have no labels. What comes out from behind something else has MSAA alone in its first frame, and at a small scale a thin ragged rim for a few. Leaves cut from a coarse picture keep their steps, and single bright holes in moving trees get fewer but do not vanish. Only the textures of a `Batch` are read finer. A thin bar that covers one sample of a pixel still changes by up to a thirtieth of its contrast when nothing moves.

## Limits

- A cell holds 128 lights. With more, all shadowed lamps and an even choice of the others are kept and brightened; neighbours keep the same ones, so no tiles show, but single lamps lose exactness.
- A whole model whose matrix scales after a turn, so that it stands askew, can go a little early at the edge of the picture.
- Glass bends only the opaque picture on screen, and what was drawn with `begin_behind`; it does not show other glass bent. Flat clear glass bends nothing, and shows everything behind it that is drawn before it.
- AO comes from the last frame. Motion blur follows the camera only, not moving objects.
- Out-of-focus highlights are grainy (48 samples).
- `Batch.between` knows things only by their order and their place. For one tick a thing may glide in from up to 1.5 m away, from where a neighbour of the same model stood:
  - when one goes and another comes in the same tick, for those behind the gap: as many things as before are paired in their order;
  - when one is put in the middle, such as something hidden that shows again, for those behind it. Push new things last;
  - when some have gone and the others move more than half their distance from each other in a tick.
- Sky light reaches interiors unless `Environment.roofs` or a GI volume blocks it. `roofs` sees only what is above: light through windows and doors is not told apart.
- Clouds of `sky` hide blended things and glass behind them by the cloud map, each column as an even slab, so the edge is softer than the cloud's own.
- Cut-outs are drawn twice, shape first, so that every pixel is lit once.
- Solid meshes are drawn from both sides, unless nobody can see the far ones or the material says `sides: .Front`. Maps are resampled to squares of at most 2048.
- Pictures of a model do not move with joints or wind, have one roughness for the whole model, and show no glass. Lamps never see them: they get the coarsest mesh.
- Pipelines are built when a model first needs them, so the first glass or skinned model can cost a hitch.

## Papers

Karis 2013 (split-sum), Ramamoorthi and Hanrahan 2001 (SH irradiance), Krivanek and Colbert 2008 (filtered sampling), Walter 2007 and Heitz 2014 (GGX), Olsson 2012 (clustered shading), Fernando 2005 (PCSS), Jimenez 2016 (GTAO), Bjorge 2015 (dual filter), Chen, Paris and Durand 2007 (bilateral grid), Tokuyoshi and Kaplanyan 2019 (specular antialiasing), Lottes 2009 (FXAA), Estevez and Kulla 2017 (sheen), Kajiya and Kay 1989 and Marschner et al. 2003 (hair), Kavan et al. 2007 (dual quaternion skinning), Brucks 2018 (octahedral impostors), Heitz, Dupuy, Hill and Neubelt 2016 (linearly transformed cosines; the table is our own fit, made by `games/light_tables` with Nelder and Mead 1965), Lambert 1760 (light of a polygon), Vogel 1979 (even points on a disc), Wyman, Sloan and Shirley 2013 (colour of a temperature). IES files: LM-63. For `taa`: Yang, Liu and Salvi 2020 (a survey of temporal antialiasing), Karis 2014 (high-quality temporal supersampling), Salvi 2016 (variance clipping), Halton 1960 (the shifts), Catmull and Rom 1974 with Jimenez 2016 (reading the past with five samples).
