### Faster
- Every game that draws through `gfx.Batch`, `kit` or `stage` draws only the parts of large models that the camera, the sun's shadows and the lamps see. A ground, a house or a level in one mesh used to be drawn whole or not at all, and so were 32 copies of a model, wherever they stood. NUMBERS. Nothing to do, and the picture stays the same.

### Added
- `geo.Mesh.heaps` and `geo.heaps` sort a mesh or many copies into heaps of neighbours, and `gfx.View.rows` says which of them a view sees: for games with a pipeline of their own. `gfx.View.holds` tells whether a view holds a ball, wholly, partly or not at all.
