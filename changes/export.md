### Added
- `bones model export` keeps what the recipe says: every part and group is a node with its own name, a number stands behind it only where two would be the same, `pivot=` and the `at=` of a group are where the node turns, and materials carry the names of the recipe (`trim`, `oak`, `paint_red`). It used to write one mesh for each material. The model looks the same, and files are 13 % smaller over the library.
- `bones model export FILE --list` prints the nodes, pivots, triangles and materials, for a recipe or for a `.glb` that is there. `bones model guide export` tells what is called how.
- `bones model export --joined` writes one mesh for each material as before: fewer meshes to draw, for a model that nobody takes apart. `--light` does so too, as it did. Games that build models from recipes are as they were.
- In code: `model.Bake { apart: true }`, `model.lods_apart`, `Kit.pivots`, `geo.Model.material_names`, which `gltf.read` fills and `gltf.write` writes, and `gltf.outline`.

### Fixed
- `bones model export`: parts whose painted or worn places are brighter than their finish came out too dark or washed out in the file, most of all with textures. The file now looks like the recipe.
- `gltf.write` puts corners and pictures that several meshes share into the file once.

### For the front page
- `bones model export FILE --save x.glb`: every part is a node with its name and pivot, materials keep their names; `--list` prints them, so nobody has to open the file.
- For a file that a game loads and never takes apart: `--light`, or `--joined`; both draw fewer meshes.
