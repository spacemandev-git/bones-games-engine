# gltf

Reads and writes models. glTF 2.0 (`.gltf`, `.glb`), FBX, OBJ with MTL, STL and PLY all become `geo.Model`, motion capture as BVH a `geo.Model` with a skeleton and a clip; 16-bit PNG height maps become `geo.Heights`.

```blood
let r = gltf.read_any("robot.glb", bytes, gltf.Options {})?   // r.model, r.warnings
let want = gltf.depends_any("house.gltf", bytes)?             // files to pass as Options.files
let glb = gltf.write(r.model)?                                 // one self-contained GLB
print(gltf.report(gltf.check(glb, [])))                        // "" when it follows the specification
let hills = gltf.read_heights(png, 2.0, 0.0, 300.0)?           // cell size, height of black, height of white
```

**Pictures beforehand**: `gltf.coded(bytes, options)` gives the pictures that a read of a `.glb` or `.gltf` would decode, `Coded.decode()` decodes one, on any thread and at any time, and `gltf.read_any_with(name, bytes, options, decoded)` builds from them the model that `read_any` builds, to the byte and with every warning. What is not among them is decoded as ever. `gltf.take_any` is the same for a file that nobody needs any more, and `gltf.coded_in` for one that is needed until then: neither copies it, which is most of the time that a model with large maps takes. `asset.Store` does that a few pictures a frame, a level of `kit` on all threads of the game.

**A note of your own** goes into the file as `asset.extras.NAME`, for tools and shaders that ask for it: `gltf.noted(glb, "style", json)`.

**Names**: nodes and meshes keep theirs, materials those in `geo.Model.material_names`. A node whose mesh has several materials comes in as a node and children `NAME part 2`, …, and goes out as one mesh again.
`gltf.outline(glb, [])` prints the tree with pivots in the file's own metres, triangles and materials: `bones model export FILE.glb --list`.

**Far sides**: a mesh that was settled (`geo.Mesh.settle`) has its verdict in the `extras` of its primitive, as `"verdict": "NUMBER"`, and `read` gives it back. Other programs pass over it, and one that moves a corner makes it void. `bones model export` and `tools/assets.sh` settle what they write.

**One thing out of a file that holds many**: `gltf.part(model, "wall")` gives that node with all that hangs on it, standing at the origin; `gltf.parts(model)` lists the names. In a scene: `model file=masonry.glb part=wall`. The file is read once, and its parts share the pictures on the card.

**A whole stage** in one file: `gltf.Stage` takes things by `node(name, parent, local)`, models by `show(id, model, name, parent, local, tint)` and lamps by `light(...)`, and `write()` gives the .glb. A model that stands ten times is in the file once, in another tint its corners are, and equal materials and pictures are one.
`kit.Level.hand_over` fills it from a scene, which is `bones scene export`. `gltf.write_lit(m, lights)` writes the lights of any model as KHR_lights_punctual, and `read` gives those of a file in `Import.lights`: points, spots and suns.

**Levels of detail** share one file the way the extension MSFT_lod has them: `gltf.write_lods([fine, coarse, far])` puts the finest into the scene and names the others from it (top nodes `NAME_LOD0`, `NAME_LOD1`, …), so other programs show the finest. `gltf.read_lods(bytes, gltf.Options {})` gives them all back, and `gltf.notes_of(bytes, file)` what the old file said of itself, for a tool that writes it again.
`gltf.levels(bytes)` counts them, `gltf.Options { level: 2 }` reads one alone, with only its own meshes, materials and textures. `gltf.turn(mut m)` turns a model half round, between recipes (-Z) and files (+Z).
`tools/bones model export NAME --save x.glb --lods "1,0.4,0.15" --atlas` does all of it for a recipe, reads the file back and compares.

**Small files**: `gltf.write(m, true)`, or `--light` on the command line, which also bakes the model as a level would. Places stay exact; normals take 4 bytes instead of 12, colours 4 or 8 instead of 12, texture
coordinates 4 instead of 8 where they stay inside of the picture. Other programs must know KHR_mesh_quantization for it. The same picture, and the same corners of two meshes, lie in any file once.
`gltf.write(m, false, true)` is what `bones model export` uses: normals stay whole, colours and coordinates take 16 bits, and every program reads it without an extension.
`jpeg: 92` in either, and in `write_lods`, stores pictures without holes as JPEG: painted maps of 2048 take 40 % of their PNG at 42 decibels, their relief is off by 1 degree on average.

`gltf.weight(glb)` says in one line what a file weighs: bytes for maps, shape and contents, memory on the card, meshes to draw. `gltf.together(models, "kit")` puts several models into one file with their maps once, and `part` gives each back. For browsers `bones model export --for web` does all that makes a file small.

`write_obj`, `write_stl` and `write_ply` export too; `walker()` (skinned, morphing, two clips) and `swatches()` (every material feature) are models to test with.
`tools/test.sh viewers` opens exported files in three.js and in the validator of Khronos (first `npm ci --prefix tools/test/viewers`).
Load through `engine/asset` in a game. From a terminal: `tools/assets.sh check|info|time|convert`.

**glTF covers** all component types, normalised, interleaved and sparse accessors; strips and fans; node trees; skins with up to 16 influences (the strongest 4 are kept);
morph targets; step, linear and cubic clips (cubic ones are resampled at `Options.sample_rate`); PNG, JPEG, WebP and KTX2 with ready blocks, plain or under Zstandard (`gltf.squeeze_ktx2` makes such a one); the extensions clearcoat, transmission, sheen, ior, emissive strength, unlit, texture transform, KHR_texture_basisu and mesh quantisation.
Occlusion, roughness and metalness are merged into one texture, texture transforms are baked into the coordinates.
A KTX2 file goes to the card as it is (`geo.Image.ktx`), a PNG beside it stays for cards that lack its blocks. Nothing can be merged into blocks: occlusion must be in red of the roughness file, and `normalTexture.scale` is left out.

**FBX:** versions 6000 to 7700, with skeletons and moves. `tools/bones assets info FILE` says what was left out. Ship .glb: it is smaller and loads faster.

**It covers** files as bytes or as text, written by Blender, Maya, 3ds Max, MotionBuilder and others:
- polygons of any size, hollow ones too; normals, coordinates and colours by corner, point or face; several materials per mesh; units, axes, pivots, rotation orders, ways of inheriting scale, mirrored parts.
- Phong, Lambert and the usual PBR materials; gloss becomes roughness. Pictures inside the file or beside it: `gltf.depends_any` names them and `gltf.other_places` says where else to look; `asset`, `kit` and the tools do so by themselves, and a missing one is named.
- lights and cameras as data in `Import.lights` and `Import.cameras`; what draws them is up to the game.
- skins (the strongest 4 bones), blend shapes with steps between, every take with its layers and key kinds, resampled at `Options.sample_rate`. A skinned file with moves stands at rest as its skin was bound, whatever frame it was saved at.

Tried with 882 files that other programs wrote, none of which lies here. 859 load; 23, damaged on purpose, big-endian or older than version 6000, are refused with a sentence. For 314 frames there is an OBJ to compare with:

| Program | Versions of the format | Every point in its place |
| --- | --- | --- |
| Maya 2015 to 2027 | 6100 to 7700, bytes and text | 141 frames of 211; the rest creases, dual quaternions, moved skins, NURBS, caches, moves past the last key |
| 3ds Max 2009 to 2025 | 6100, 7400, 7500, 7700, bytes and text | 31 of 34; the rest caches, and one uneven scale that is not handed down |
| Blender 2.70 to 5.1 | 6100 and 7300 text, 7400 | 15 of 22; the rest subdivision, creases, and one reference with other content |
| MotionBuilder 7 and 2023 | 6000, 7700, bytes and text | 5 of 15; the rest one limb whose bones do not inherit an uneven scale |
| ZBrush | 6100, 7500 | 12 of 12 |
| Marvelous Designer | 7200 to 7700 | cloth stands still: its moves lie in a file of their own |
| Revit 2023 | 7400, 7700 | loads; its reference is in another unit |
| An exporter inside a game editor | 7700 | 61 files; 43 figures equal their GLB in place, normal, coordinates and colour |

Untried: Cinema 4D, Houdini, Mixamo, and motion-capture programs themselves (only MotionBuilder), for want of files with a clear licence.

`gltf.fbx.write(model, gltf.fbx.How {})` writes one, so do `tools/assets.sh convert` and `bones assets convert`. Skin, eyes, hair, clearcoat, sheen and translucency of this engine come back from such a file; other programs do not see them. The reader follows public descriptions of the format and files that programs wrote; it holds no code of a vendor's kit or of another reader.

**Sides**: a material without `doubleSided` shows only the front of its triangles (`geo.Material.sides` is `.Front`), as the format has it. Where a model has holes through which one looks at the inside, set `doubleSided` in the file, or `m.materials[i].sides = .Any` after reading.
What Bones writes says `"extras": {"sides": "any"}` where the game drew both sides, so that its own models come back as they were. FBX, OBJ, STL and PLY say nothing about it and stay `.Any`.

**The checker** says where and what to fix: `error /accessors/3/max: ...`. It covers container, buffers, accessors and their bounds, indices, images, materials, nodes, skins and clips, and warns about inside-out meshes.
It is this package's own reading of the specification; the Khronos validator has not been run against it.

**BVH:** `read_bvh`, or `read_any` with a name that ends so. Such a file says neither its unit nor which way is up. The unit is the one of seven (metres, centimetres, inches, feet, that of CMU and others) in which the joints span the size of a person, or `Options.unit`; up is where the head is over the hips while it moves, and for somebody who crawls the way in which the lowest point keeps its height.
It begins over the middle, looking where the rest pose looks. Read as well: UTF-16, decimal commas, broken lines, `nan` (the joint keeps what it had), positions for every joint, a pose for measuring in front (left out). Of several figures the first is taken; sizes that change are not. `cast.Cast.learn` puts the clip on a body.

**Untrusted files** never trap and never allocate more than `Options.max_bytes` (1 GiB). Tests damage valid files; 120,000 broken glTF, 800,000 broken FBX and 300,000 broken OBJ, STL, PLY and PNG files were tried.
Time is bounded too, but not short: a hostile FBX of 10 MB can cost about a minute before it is refused. A game that opens files from strangers does it off the main thread, or sets a limit on their size.

## Numbers
M4, best of five on a busy machine (`tools/assets.sh time`):

| File | Triangles | Read | Write GLB | Check |
| --- | --- | --- | --- | --- |
| walker.glb, 454 KB | 9,560 | 1.2 ms | 4.0 ms | 2.7 ms |
| hill.glb, 23 MB | 999,698 | 32 ms | 31 ms | 113 ms |
| hill.ply, 18 MB | 999,698 | 129 ms | | |
| hill.obj, 91 MB | 999,698 | 676 ms | | |

FBX against the same model as GLB, on a 20-core ARM Linux machine, best of four on a busy day:

| FBX file | Triangles | Read | The same as GLB |
| --- | --- | --- | --- |
| 9.6 MB, not deflated | 216,000 | 14 ms | 5 ms |
| 9.9 MB, deflated | 718,000 | 57 ms | 17 ms |
| 97 MB, not deflated | 2,200,000 | 188 ms | 52 ms |
| 100 MB, deflated | 6,500,000 | 736 ms | 240 ms |

So convert what you ship: `tools/assets.sh convert hero.fbx hero.glb`. [A figure from an FBX file](../../docs/RECIPES.md#a-figure-from-an-fbx-file-that-moves-and-holds-things) is short code for one.

`games/gltf_demo` shows any of these files: `BONES_MODEL=path build/gltf_demo`, or `BONES_SHEET=out.png` for a sheet of angles and clip times.
It draws with `gfx.Batch`: `batch.add(import.model)` is all a file needs.

## Limits
- glTF models face +Z and are kept so; the engine's forward is -Z. `gltf.turn` changes that; scenes of `engine/kit` do it for you.
- Not read: Draco, meshopt and KTX2 data of Basis Universal (the warning says how to make a file that works), cameras of a glTF, points, lines. `Import.warnings` says what was left out.
- A clip that is damaged is left out, and a warning names it; the rest of the file is read.
- FBX, not read, with a warning where the file says so: NURBS and patches, point caches, subdivision (the cage is shown), dual quaternion skinning (done linearly), pictures as EXR or PSD, node materials of single renderers, takes that move the look of a material.
  Without a warning: moves that go on past their last key by a rule hold still there, and uneven scale of a parent under "scale of the parent is not inherited" is only near. A skinned mesh follows its bones alone, as in most engines; Maya moves it once more if its own node was moved too. Versions before 6000 are refused with a sentence.
- An FBX says its own unit. Old Blender text files (6100) call their metres centimetres, so a model comes out 100 times too small; a warning says so when it is less than 30 cm at its widest, and `Options.unit: 1.0` sets it right.
- A file of moves alone, or of curves, holds no polygons: it loads, and `gltf.unseen(model)` says that there is nothing to see. `asset`, scenes and the tools say why a file cannot be read; an empty one and a note of Git LFS are named as such.
- One set of texture coordinates per mesh, always repeating.
- Normal maps are read as Blender, Maya, Substance and Marmoset bake them: against MikkTSpace tangents. Those are worked out again from the mesh (`geo.Mesh.tangents`), so a file needs none, and
  tangents of another kind in a file are not used. Such a material says `geo.Material.baked`. The mesh must be the one the map was baked for: the same triangles, coordinates and normals.
- Green says up in a normal map (OpenGL). A map whose green says down (DirectX) is recognised by its slopes, turned round, and named in `Import.warnings`.
- An unlit material becomes a purely emissive one. Sheen and transmission keep their strength, not their colour or volume.

Rotations come out of matrices by Shepperd's method, 1978.
