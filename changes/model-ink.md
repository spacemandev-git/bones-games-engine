### Added
- `bones model view --ink "steps=3 line=3 inner=1.5"` draws a model as ink on flat colour: light in steps, a contour, lines between parts and colours, hatching, with widths in pixels of the picture. `--ink paper` gives matt layers with soft shadows. The contour stays with `--transparent`. In Blood: `model.View { ink: .Some(model.Ink { … }) }`, `model.PAPER` and `Bake { flat: true }`; see `bones model guide ink`.
- `bones model view --size 38` sets the side of the picture in pixels.
- Model recipes: `stack NAME gap=0.01 to=front` lays every line on the one before, with a gap that `check` accepts, and `blocks NAME` makes one body of blocks that share a face, without the faces between them.
