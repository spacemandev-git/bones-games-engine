### Changed
- `gfx.Post.one_sample` and `KitDesc.one_sample` work without `taa`, too: the scene is drawn with one sample a pixel instead of four, `fxaa` smooths its edges, and the light of the scene is no longer copied before the last passes. A flying game went from 31 to 59 pictures a second on an iPhone by this alone. A game that had set it without `taa`, where it did nothing until now, gets slightly rougher thin lines: take it out for the old picture. `BONES_ONE_SAMPLE=1` or `0`, also in the address of a page, switches it to compare.

### Added
- A step below Low, for graphics cards to which even Low is too much, as many phones are: one sample a pixel, no glow, no shade in corners, coarser clouds; brightness, cloud shadows, waves, foam and the shade in smoke are worked out in turn over several pictures, which keeps pictures even. If 60 pictures a second are still too many it holds an even 30 and draws them as sharp as there is time for. `app.Quality` finds out by measuring, says so in the log, and begins with it the next time (`Quality.lean`). Games of `kit` and `stage` have it by themselves; `KitDesc.lean = false` forbids it. With a frame of your own: `quality.allow_lean()` after `start`, and `frame.lean(quality.lean)` before the first pipeline and before each `grade`. `BONES_LEAN=1` or `0`, also in the address of a page, shows or forbids it.
- `water.Water.spread`: the work of the sea in two halves, by turns. Wakes, foam and spray stay.

### Fixed
- `gfx`: on a phone with a Mali card every second row or column of the 3D picture could stay black for seconds. The last passes over the picture now begin from a colour and not from black, which nobody sees; with that it was not seen again. Why it happens is not known.
- `terrain`: where the processor draws, the ground was black wherever one kind of it covered everything.
