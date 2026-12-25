### Added
- Model recipes: `keep` on a part, a group or a shape of your own leaves its shape whole in levels of detail, so rims, rings and inlays no longer break; `keep=0.5` leaves at least half of its triangles.
- `bones model look`, `lods` and `check --lods` tell what every part costs: its triangles in every level and the bytes of its textures. `--lods "0.3,0.1"` picks the levels. In code: `model.cost(levels, shares)`.
- `geo.Mesh.pieces`: which triangles of a mesh came from which part of a model.

### Changed
- Levels of detail of models made from parts look different: thin parts (rims, rings, bars, roof tiles) stay whole where they used to break. A level has 1 to 2 % more triangles at a share of 0.4 to 0.32, 8 to 10 % at 0.15 to 0.05, and `model.lods` takes 1.2 to 2 times as long. Imported meshes and full models are as before. Files that you exported earlier keep their levels until you export them again. To get the old levels in code, clear the list of parts before you make them: `for g in mut m.meshes { g.pieces = [] }`, then `model.lods(m, …)`; the marks `keep` do not count then. A recipe has no word for the old way.
