# gltf

Reads and writes models. glTF 2.0 (`.gltf`, `.glb`), OBJ with MTL, STL and PLY all become `geo.Model`; 16-bit PNG height maps become `geo.Heights`.

```blood
let r = gltf.read_any("robot.glb", bytes, gltf.Options {})?   // r.model, r.warnings
let want = gltf.depends_any("house.gltf", bytes)?             // files to pass as Options.files
let glb = gltf.write(r.model)?                                 // one self-contained GLB
print(gltf.report(gltf.check(glb, [])))                        // "" when it follows the specification
let hills = gltf.read_heights(png, 2.0, 0.0, 300.0)?           // cell size, height of black, height of white
```

**Levels of detail** share one file the way the extension MSFT_lod has them: `gltf.write_lods([fine, coarse, far])` puts the finest into the scene and names the others from it (top nodes `NAME_LOD0`, `NAME_LOD1`, …), so other programs show the finest.
`gltf.levels(bytes)` counts them, `gltf.Options { level: 2 }` reads one alone, with only its own meshes, materials and textures. `gltf.turn(mut m)` turns a model half round, between recipes (-Z) and files (+Z).
`tools/bones model export NAME --save x.glb --lods "1,0.4,0.15" --atlas` does all of it for a recipe, reads the file back and compares.

`write_obj`, `write_stl` and `write_ply` export too; `walker()` (skinned, morphing, two clips) and `swatches()` (every material feature) are models to test with.
Load through `engine/asset` in a game. From a terminal: `tools/assets.sh check|info|time|convert`.

**glTF covers** all component types, normalised, interleaved and sparse accessors; strips and fans; node trees; skins with up to 16 influences (the strongest 4 are kept);
morph targets; step, linear and cubic clips (cubic ones are resampled at `Options.sample_rate`); PNG, JPEG, WebP and KTX2 with ready blocks; the extensions clearcoat, transmission, sheen, ior, emissive strength, unlit, texture transform, KHR_texture_basisu and mesh quantisation.
Occlusion, roughness and metalness are merged into one texture, texture transforms are baked into the coordinates.
A KTX2 file goes to the card as it is (`geo.Image.ktx`), a PNG beside it stays for cards that lack its blocks. Nothing can be merged into blocks: occlusion must be in red of the roughness file, and `normalTexture.scale` is left out.

**The checker** says where and what to fix: `error /accessors/3/max: ...`. It covers container, buffers, accessors and their bounds, indices, images, materials, nodes, skins and clips, and warns about inside-out meshes.
It is this package's own reading of the specification; the Khronos validator has not been run against it.

**Untrusted files** never trap and never allocate more than `Options.max_bytes` (1 GiB). Tests damage valid files; 120,000 broken glTF and 300,000 broken OBJ, STL, PLY and PNG files were tried.

## Numbers
M4, best of five on a busy machine (`tools/assets.sh time`):

| File | Triangles | Read | Write GLB | Check |
| --- | --- | --- | --- | --- |
| walker.glb, 454 KB | 9,560 | 1.2 ms | 4.0 ms | 2.7 ms |
| hill.glb, 23 MB | 999,698 | 32 ms | 31 ms | 113 ms |
| hill.ply, 18 MB | 999,698 | 129 ms | | |
| hill.obj, 91 MB | 999,698 | 676 ms | | |

`games/gltf_demo` shows any of these files: `BONES_MODEL=path build/gltf_demo`, or `BONES_SHEET=out.png` for a sheet of angles and clip times.
It draws with `gfx.Batch`: `batch.add(import.model)` is all a file needs.

## Limits
- glTF models face +Z and are kept so; the engine's forward is -Z. `gltf.turn` changes that; scenes of `engine/kit` do it for you.
- Not read: Draco, meshopt and supercompressed KTX2 data (Basis Universal, Zstandard; the warning says how to make a file that works), cameras, lights, points, lines, animated materials. `Import.warnings` says what was left out.
- One set of texture coordinates per mesh, always repeating. Tangents are not kept: shaders derive them.
- An unlit material becomes a purely emissive one. Sheen and transmission keep their strength, not their colour or volume.

Rotations come out of matrices by Shepperd's method, 1978.
