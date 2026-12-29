# mat: materials, surface shaders and screen effects

Textures are computed from short recipes on the GPU; nothing is loaded. 66 materials are ready (`mat.names()`), and every
mistake in a recipe, description or shader is answered with a line and what to change.

```blood
let baker = mat.Baker.new()
let paint = mat.Painter.new(frame)                       // frame: gfx.Frame
let stone = paint.material(baker.bake(mat.library("cobbles", [], 1)?, 1024, .Fine, 0), false)

let m = mat.Material.describe("old mossy brick, wet")?   // m.text() says what was understood, m.recipe() is the text
m.refine("less moss, darker")
let wall = paint.material(baker.bake(m.program()?, 1024, .Fine, 0), false)
paint.set_layers(wall, m.layers)                         // wet dirt snow moss wear, live, over any material

let fire = paint.shader("mine", "param heat: f32 = 1.0; // @range 0 9 glow\nfn surface(in: SurfaceIn) -> Look { var s = standard(in); s.emissive += vec3f(heat, 0.0, 0.0); return s; }")
let lava = paint.custom(fire, .None)
let _ = paint.set(lava, "heat", [2.0])                   // "" or what is wrong; paint.problem(fire), paint.cost(fire)

let screen = mat.Screen.new(frame)
let crt = screen.add("crt", mat.effect_source("crt"))
```

`gfx.Batch` takes the same textures, with instancing, levels of detail and lamp shadows, but without layers, relief or custom
shaders: `batch.add_maps(mesh, baked.material(), baked.maps())`. It copies them, so `baked.destroy()` may follow.

`baker.decal(mut frame, program, 512)` bakes a recipe as a decal: `opacity` is what it covers, and beside the usual fields it may say `stain = 1`
(only darkens), `level = 1` (flat, as water) and `tall = 1.4` (height over width). `library/decals` has 23 to start from: cracks, moss, leaves,
puddles, oil, rust, blood, prints, tyre tracks, posters, signs, graffiti. `tools/bones assets sheet decals` shows them.

Each frame: `paint.clear(); paint.push(mesh, stone, matrix); paint.upload()`, `frame.begin(..)`, `screen.upload(frame)`, then
`paint.cast` / `draw` / `draw_late` inside the shadow, opaque and late passes, and `screen.apply` after `frame.finish`.

**Things that stand still** cost nothing to send: a push is compared with the push at the same place among those of its mesh and material in the picture before, and `upload` sends only what differs. `paint.sent_bytes()` says how much that was.
Keep the order of your loop from picture to picture; a thing that goes from the middle moves all behind it. What never moves can leave the loop altogether: `let h = paint.place(mesh, stone, matrices, tints)` puts it down once,
as `gfx.Batch.place` does, `clear` leaves it, and `paint.unplace(h)` takes it away.
Thousands that all move: `paint.push_all(fish, skin, n) { _, mut r => for i in r[0].from..r[0].to { r[0].put(at(i), tint(i)) } }` shares your own sums for them among the threads.

**Many materials** lie together in few buffers on the card, 256 to each, for a browser pays for every buffer that a picture reads. The first buffers are small: one material has the 512 bytes it always had, three have 2 KB.
A material that is changed sends its own 384 bytes and no other's, and one that is not sends nothing: `paint.sent_material_bytes()` says how much the last `upload` sent.
`mat.Painter.free(move paint)` gives back all that a painter has on the card. The textures you baked are yours: `baked.destroy()`.

**Over a 2D game**, which has no `gfx.Frame`: `mat.Screen.flat()`, then every picture `screen.upload_flat(w, h, seconds, batch.view.points())`, draw the sprites, `screen.apply_flat(cmd)`, then the interface, which stays sharp. `points` tells the effects how large a point of the art is, so that the lines of "glass tube" and the pattern of "dither" fall on whole points; an effect of your own gets it by declaring `param point: f32 = 1.0;` and `param first: vec2f = vec2f(0.0);`. `mat.palette_effect(colours)` leaves only those colours. Effects that ask for depth or normals run too, but find everything flat and far away.

- **Recipes**: `mat.recipe("brick")` prints one, `mat.node_help("")` lists all nodes. `Program.run(n)` is the CPU reference.
  `mat.blended(top, under, amount)` joins two recipes by height.
- **Shaders**: `mat.surface_names()` toon, hologram, dissolve, force field, triplanar, parallax, interior, puddles, flag, hair.
  Add `displace` or `cutout` functions to move or cut the mesh (shadows follow), and `// @blend` to draw over the scene.
  `shader_file(path)` with `reload()` follows edits natively. A refused shader draws a magenta checker (in a browser its things are missing for the few pictures until the answer comes),
  a refused edit keeps the last good version; the log has the reason and the line either way.
- **Front sides only**: `paint.set_sides(material, .Front)` leaves out the far side of every triangle, up to half the work for a mesh without holes. A mirror image is drawn from both sides all the same.
- **Effects**: `mat.effect_names()` film grain, chromatic aberration, crt, toon outline, pixelate, underwater, heat haze,
  colour blind (simulate or correct), glass tube, dither, vignette.

## The ready materials

brick, painted brick, cobbles, setts, flagstone, castle stone, rubble, rock, granite, marble, black marble, slate,
concrete, asphalt, wet asphalt, gravel, plaster, roof tiles, terracotta, ceramic, mosaic, planks, old planks, timber,
bark, birch, rust, painted metal, steel, iron, copper, gold, bronze, corrugated, tread plate, foil, car paint,
carbon fibre, leather, black leather, denim, wool, silk, velvet, burlap, wicker, skin, scales, sand, snow, ice, mud,
cracked earth, soil, grass, forest floor, moss, lava, obsidian, glass, frosted glass, paper, cardboard, plastic,
rubber, circuit.
`tools/bones mat show NAME` shows one.

## Writing a surface shader

**Never make shaders from text that came from a player, a graft or a room.** A shader is a program for the graphics card, and nothing here checks what one from a stranger does.

```wgsl
param tide: f32 = 0.0; // @range -6 1 where the sea stands
fn surface(in: SurfaceIn) -> Look {
  var s = standard(in);                                  // the material as baked, tinted and weathered
  let wet = 1.0 - smoothstep(tide, tide + 1.0, in.world.y + fbm2(in.world.xz) * 0.3);
  s.albedo *= mix(1.0, 0.5, wet); s.rough = mix(s.rough, 0.1, wet);
  return s;
}
```

- A mesh that is out of sight is left out. A shader that moves points says how far it moves them, `// @reach 1.2` in metres of the mesh; without that line its mesh is always drawn. A `param` is cut to a range only where it has one: `// @range 0 1`.
- `SurfaceIn`: `world`, `local` (metres from the mesh's origin), `normal` (the mesh's, facing the eye), `view`, `uv` (counts tiles), `pixel`, `time`, `seed`, `tint` (that of the push times the colours of the mesh's vertices, white without any), `front`.
- `Look`: `albedo` (linear), `rough`, `normal` (in the world), `metal`, `emissive`, `ao`, `clearcoat`, `sheen`, `translucency`, `ior`, `alpha`, `unlit` (1 shows
  only `emissive`), `aniso`, `transmission`, `height`, `curve`.
- Start with `standard(in)`, `base(uv)`, `base_box(in.local, in.normal)` (no texture coordinates needed), or `look(albedo, normal, rough, metal)` without textures. `written(color)` is no light at all: that colour (linear, 0 to 1) is on
  the screen to 1 in 255 whatever exposure, tone curve and fog do to the rest; for opaque materials ([how](../gfx/README.md#colours-as-they-are-written)).
- **Say early what a surface is, and it compiles sooner.** Write `s.unlit = 1.0;` on its own, outside of `if` and before the first `return`, and the light of the scene is left out of the shader; so it is where every answer is
  `return written(...)`. A surface that names no `clearcoat`, `sheen`, `translucency`, `aniso` or `transmission`, and none of `standard`, `base`, `base_box`, `weather` and `Look(...)`, goes without the light of coats, cloth, leaves and glass.
- A mesh of many colours is one draw: `geo.Mesh.color` reaches shaders in `in.tint`, and `standard` and the materials that come with the painter multiply by it.
  `painter.meshes(model)` takes a whole model, a recipe's as well, with the colours of its materials.
- Helpers: `hash21` `hash31` `noise2` `noise3` `fbm2` `fbm3` (0 to 1), `grain3(p, lumps_per_metre)` (does not sparkle far away), `turn2(p, angle)`,
  `bump(normal_in_texture_space)`, `base_height(uv)`, `parallax(in, uv, metres)`, `weather(look, in)`, `sun_at(in, normal)`; in the late pass also `behind(in, offset)` and `gap_behind(in)`.
- Optional: `fn displace(in: VertexIn) -> vec3f` (`local`, `normal`, `uv`, `time`, `wind`, `seed`) gives the moved `local`; `fn cutout(in: CutIn) -> f32` (`local`, `uv`, `time`, `seed`) cuts below 0.5.
- Always look at `paint.problem(shader)` after `paint.shader`: "" or what is wrong, with its line.

## Numbers

M4, taken while about 25 other builds shared the machine: the fastest of many runs, so upper bounds. Measure again when idle.

| What | Cost |
|---|---|
| Bake 512: brick / forest floor | 4.8 / 36 ms GPU |
| Bake 1024: brick / forest floor | 21 / 153 ms GPU |
| Opaque pass filled by one material, all layers off / on (640 x 360, scaled by 9 to 1080p) | 1.6 / 3.5 ms |
| Effects (same scaling): vignette / crt / underwater | 0.12 / 1.0 / 1.4 ms |
| CPU per frame, 3 / 132 items, whole demo frame | 0.15 / 1.8 ms |
| Memory at 256, `Raw` / `Fine` / `Small` | 1.78 / 0.45 / 0.37 MB |
| Fidelity of `Fine` / `Small` against `Raw`, worst of three materials | 34 / 32 dB |

Many materials, in a browser (RTX 5090, Chromium 148, 1080p in a window, three pictures on their way, a busy machine; the middle of 5 rounds by turns, from picture to picture; three turns for 4,000):
4,000 things with a material each take 1.07 to 1.23 ms, and took 1.77 to 2.43 while each material had a buffer of its own (three.js r188 with the same scene: 2.28 to 2.48).
With 1,000 it is 0.69 against 0.86 (three.js 0.85), with 100, 10 or 1 the same as before within what the rounds differ by (0.54, 0.58, 0.56 ms).

## Limits

- Without WebGPU the processor bakes the recipes, 256 texels a side at most.
- `Cost.ms` is a guide: within a factor of 1.7 for the nine effects it was fitted to, and it leaves out lighting.
- Natively a type error names the function, not the line; browsers give the line. Browsers also want brackets around `*`
  beside `^`, `&` or `|`, which native accepts, so try a shader in both.
- BC7 uses mode 6 only: about 1 dB below what `press` makes, 49.0 against 50.2 on average, and packed together with the bake. Relief stays uncompressed. Phones and Apple devices get ASTC 4x4 for `Small` and `Fine` alike, made by `press`; `Baker.press` has another card's textures packed by it too. With neither BC nor ASTC every `Pack` is `Raw`.
- Late items are not sorted by depth. Reflections are the frame's sky only, so mirrors look plain.
- `blended` keeps pattern counts per tile: choose two recipes of similar `size`. `flag` wants a cloth one unit square.
- `Baker.images` waits for the GPU: native only.

## Sources

Perlin 2002 (noise); Gustavson and McEwan 2021 (tiling simplex); Worley 1996 (cells); Toksvig 2005 (roughness from lost
normals); Walter et al. 2007 (GGX); Kajiya and Kay 1989, Marschner et al. 2003 (hair); Tatarchuk 2006 (parallax occlusion);
van Dongen 2008 (interior mapping); Machado et al. 2009 (colour blindness); Microsoft's BC1 to BC7 format documents.
