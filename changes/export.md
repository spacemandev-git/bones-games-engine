### Changed
- `model export --atlas`: the one material has the name of the model, or of the file for a kit, no longer always `atlas`. Whoever looks for it by name asks for the new one.
- `model export --atlas` and all files with levels of detail leave a level out that saves less than an eighth of the triangles of the one before it, and say so. Whoever loads a level by its number asks `gltf.levels` how many there are.
- `gltf.write` with `jpeg` stores a picture as PNG where that is smaller, such as a glow that is nearly all black. With `small` the weights of a skin take a byte each instead of a float.

### Added
- `bones model export` and `bones sculpt export` take `--for web`: small numbers, joined meshes, pictures as JPEG or PNG, and maps no larger than is sharp. A chest with three levels takes 1.2 MB instead of 3.5, a painted knight 2.1 MB instead of 5.8. In our pictures from twelve metres off no difference shows. At one metre fine cracks and scratches of a painted thing are softer, for its map has 1024 texels a side and no longer 2048: `--map 2048` keeps them.
- Every exported model says in one line what it weighs: bytes for maps, shape and list of contents, memory on the graphics card, meshes to draw. `gltf.weight` and `bones model export FILE.glb --list` have it for any `.glb`.
- `bones model export barrel,crate,chest --atlas --save build/kit.glb`: several recipes in one file, each a part under its own name, on one set of maps. `gltf.together` does it for models.
- `bones model export --no-maps`: no pictures, each material one colour. `--map 512` with `--atlas` sets the size of the map.
- `bones sculpt export knight --piece all --save "build/knight_{piece}.glb"`: every piece of a line `wear` into a file of its own; `--piece helmet,belt` some of them.

### Fixed
- `model.lods_apart` makes coarser levels of a model without vertex colours or without texture coordinates too. It stopped the program there.
- Models in levels, and those of `model export --light`, are no longer dark all along where only their ends lie in shade: the planks of a chest, the sides of a bookshelf. The quick bake asked for shade at corners alone; it now cuts long edges where shade changes, in 3 % more triangles over the library, for 6 % more rays. `model.Bake.coarse` is that way of cutting, and `--shade corners` the old one.
- `model export` with levels no longer ends with `CHANGED on the way: normals` for a shape that had a sliver without width: thinned out, that got a normal of no length. Where something does change it says by how much.
- A coarser level that has nothing left of a part says which one, and that `keep` holds it. Empty meshes no longer get into the file.
- An atlas is solid everywhere. Between its pieces it was see-through, and programs that pack pictures lost the colour there.
- `sculpt export` says in its last line how many things of the text are not in the file.
