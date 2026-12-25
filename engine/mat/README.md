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

- **Recipes**: `mat.recipe("brick")` prints one, `mat.node_help("")` lists all nodes. `Program.run(n)` is the CPU reference.
  `mat.blended(top, under, amount)` joins two recipes by height.
- **Shaders**: `mat.surface_names()` toon, hologram, dissolve, force field, triplanar, parallax, interior, puddles, flag, hair.
  Add `displace` or `cutout` functions to move or cut the mesh (shadows follow), and `// @blend` to draw over the scene.
  `shader_file(path)` with `reload()` follows edits natively. A refused shader draws a magenta checker, a refused edit keeps
  the last good version.
- **Effects**: `mat.effect_names()` film grain, chromatic aberration, crt, toon outline, pixelate, underwater, heat haze,
  colour blind (simulate or correct), vignette.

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

- `SurfaceIn`: `world`, `local` (metres from the mesh's origin), `normal` (the mesh's, facing the eye), `view`, `uv` (counts tiles), `pixel`, `time`, `seed`, `tint`, `front`.
- `Look`: `albedo` (linear), `rough`, `normal` (in the world), `metal`, `emissive`, `ao`, `clearcoat`, `sheen`, `translucency`, `ior`, `alpha`, `unlit` (1 shows
  only `emissive`), `aniso`, `transmission`, `height`, `curve`.
- Start with `standard(in)`, `base(uv)`, `base_box(in.local, in.normal)` (no texture coordinates needed), or `look(albedo, normal, rough, metal)` without textures.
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
