### Changed
- `gfx`: green says up in every normal map, as in glTF. The patterns of `model` recipes (brick, planks, tiles, scales, cloth), printed marks and the ground of `globe` had it the other way round, so that the light
  on their relief came from below: they look different now. A game that made its own maps for `geo.Material.normal_tex` after the look of those turns their green round (255 - green).

### Added
- `geo.Material.baked`: the relief of a material was baked for its mesh, by Blender, Maya, Substance, Marmoset or `model` itself, and is shown without seams and without turned slopes. Models that `gltf` reads
  (glTF, FBX, OBJ) have it by themselves. `geo.Mesh.tangents` gives the tangents (MikkTSpace), `geo.Mesh.split_mirrored` gives both sides of a mirrored seam vertices of their own. Only parts with such a
  relief pay for it, and only builds that can read models hold it.
- `gltf`: normal maps whose green says down (DirectX) are recognised, turned round and named in the warnings; `geo.Image.green_down` tells of any map.
- `gltf` reads KTX2 pictures packed with Zstandard, and `gltf.squeeze_ktx2` makes them: half the download or less, and the blocks go to the graphics card as they are.
- `tools/assets.sh texture MODEL OUT bc` gives all maps of a material one size and packs them for the download too: four maps of 2048 come to 8 to 12 MB, and to 21 MB on the graphics card where they took 85.
- `gfx`: many different fine figures with joints (2,000 triangles or more each, 100,000 together in view) get coarser meshes by themselves, as many copies of one do. Only in builds that can read models.
- `anim.Own`: a figure from a file keeps its own skeleton and its own clips, whatever it is built like, and finds idle, walk, attack and die by their names. `tools/bones character adopt FILE --own` shows it.
- `anim.Own.begin` reads such a figure one clip at a time, for a game that runs meanwhile. Clips of files are taken in quicker than before, to the same bit.
- `asset.Store.take_model` hands a model over to whoever changes it. `gltf.take_any` and `gltf.coded_in` read a file without copying it.
- `model.atlas` takes skinned meshes, with their joints and shapes.
- `tools/bones character adopt` says which pictures of a file were not found, which clips were left out, and in one line each that a body has more than two arms or a head that no skin follows.
- `cast.adopt`: a robe, a coat or a long skirt of a figure from a file hangs on joints of its own and falls over the knees, where it was pulled along with the legs. `robe = none` in the table leaves it to the legs.
- `cast.adopt` takes figures without a skin whose stiff parts hang on each other, as robots often are: each part follows one joint. It says so in words when all parts hang on one root, and what to change.
- `bones character adopt` tells how large the file and its maps are, at what size they are drawn, what they take on the graphics card and what would make them lighter. Its picture also shows the figure walking from the side and from afar, 100 and 40 pixels tall.
- Guides `figures from files`, what the report of `adopt` means, and `exporting figures`, what to switch on in Blender, Maya and others.

### Fixed
- `cast.adopt`: a hard plate that followed one joint of the file keeps its shape when that joint is shared out to several of ours. Joints called `Leg05` or `hand06`, which name no side, are told apart by where they are.
- Pictures: a PNG with zeros behind its end, as many exporters pack them into a `.glb`, was taken for damaged and left out, so that a figure came without its colours.
- `rhi`: a browser without WebGPU draws maps packed as BC7, ASTC and ETC2, where it has them (`caps().bc`, `.astc`, `.etc2`): a quarter of the memory on the card. Until now it said no to all.
- `asset`, `gltf`: a model with large maps held up a browser game for 100 to 450 ms while it was read, because its bytes were copied about ten times. Four packed maps of 2048 now cost one late picture at most.
- `model.atlas` and `model.Scene`: a baked relief keeps its slopes when parts are turned, mirrored or packed into one picture.
- `model`: a file with several skeletons is posed with the right one for each mesh; a picture of such a file could end the program.
- `gfx`: the coarser meshes that many copies get by themselves keep the tangents of a baked relief.
- `gfx`: a clear layer that lies exactly on a wall, as lit windows on a hull, is drawn. Where a picture is clear nothing shines or glows, and what a file calls unlit mirrors nothing.
- `gltf`: a clip that is damaged is left out and named in the warnings; it no longer refuses the whole file. Draco and meshopt are named, with what to switch off in the export.
- `cast.adopt`: clips move every mesh of a file whose meshes have a skeleton each, and a joint called `headbase` is the head.
- `cast.adopt`: a weapon in the hand makes neither hand nor forearm thicker, and a plate on one shoulder no longer pushes that arm out.
- `bones model export --light`: a model whose relief is baked was called changed on the way ("triangles or texture coordinates") though its file was right.
- `gltf`: a part whose normals look into it, as some exporters leave mirrored arms and hands, was lit from the wrong side. They are turned round, and a warning names the part (`geo.Mesh.mend_normals`). `bones assets check` goes on naming such parts, and says whether the normals or the triangles are turned.
