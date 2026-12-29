### Changed
- `mat.Painter`: a mesh that is closed no longer shows its inside while the eye is outside it. Nothing has to be said: it is proven for each mesh, and meshes with a gap, with holes, glass or a shader that moves them stay as they were. A shader of your own that moves points far says how far: `// @reach 1.2`, in the measure of the mesh; without that line such a mesh is never left out.

### Added
- `mat.Painter`: the log names the shader that was refused, with its line and the reason; also one that only the graphics card's compiler refuses. Before, the line stood there without a name.

### Faster
- What stands near is drawn before what it hides, now also for models with levels, which are most things of a scene; floors and ground come after what stands on them; and a mesh draws its outside before its rooms. The picture and the number of draw calls stay the same, fewer pixels are lit only to be painted over. Pixels lit, as multiples of the picture, in the first view of each starter: start_top 3.42 to 1.41, start_third 2.63 to 1.80, start_first 2.04 to 1.45, start_side 1.53 to 1.45, start_world 1.49 to 1.33.
- `mat.Painter` leaves out what lies outside the view or is too small to see, in the picture and in each shadow map, as `gfx.Batch` does, and draws the nearest first. Shadow maps rest while nothing of the painter's moves.

### Fixed
- `mat.Painter.set`: a value is cut only where the parameter has an `@range`; one without is free, as its page says.

### Known limits
- Where two things have a face in exactly the same plane, the one that is drawn first shows, and that can now be the other one, or change as the camera moves. Move one of them by a millimetre.
