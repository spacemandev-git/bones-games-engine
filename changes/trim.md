### Added
- Model recipes: `keep` on a part, a group or a shape of your own leaves its shape whole in levels of detail, so rims, rings and inlays no longer break; `keep=0.5` leaves at least half of its triangles.
- `bones model look`, `lods` and `check --lods` tell what every part costs: its triangles in every level and the bytes of its textures. `--lods "0.3,0.1"` picks the levels. In code: `model.cost(levels, shares)`.
- `geo.Mesh.pieces`: which triangles of a mesh came from which part of a model.
