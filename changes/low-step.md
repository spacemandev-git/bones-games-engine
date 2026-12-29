### Changed
- `gfx.Post.one_sample` and `KitDesc.one_sample` work without `taa`, too: the scene is drawn with one sample a pixel instead of four, `fxaa` smooths its edges, and the light of the scene is no longer copied before the last passes. A flying game went from 31 to 59 pictures a second on an iPhone by this alone. A game that had set it without `taa`, where it did nothing until now, gets slightly rougher thin lines: take it out for the old picture. `BONES_ONE_SAMPLE=1` or `0`, also in the address of a page, switches it to compare.

### Added
- **A step below Low, for graphics cards to which even Low is too much, as many phones are.** One sample a pixel, no glow, no shade in corners, coarser clouds, the short light; trees, blades of grass, ground and models take their coarser forms sooner; brightness, cloud shadows, waves, foam and the shade in smoke are worked out in turn over several pictures. The size of the picture settles within seconds and then stays. If 60 pictures a second are still too many it holds an even 30 and draws them as sharp as there is time for. Low and all above it look the same bit for bit.
- `app.Quality` finds out by measuring whether a card needs the step, says so in the log, and begins with it the next time, with the size and the pace that held (`Quality.lean`). Games of `kit` and `stage` have it by themselves; `KitDesc.lean = false` forbids it. With a frame of your own: `quality.allow_lean()` after `start`, and `frame.lean(quality.lean)` before the first pipeline and before each `grade`. `BONES_LEAN=1` or `0`, also in the address of a page, shows or forbids it.
- `gfx.Batch.lean`: how much coarser things may be below Low. It counts on top of `gfx.Batch.detail`; what a game sets there stays as it is.
- `water.Water.spread`: the work of the sea in two halves, by turns. Wakes, foam and spray stay.

### Faster
- `foliage.Grass` finds out first whether a blade grows at a place, and works out the rest only for those that do: on every card, with the same picture.
- `stage`: only those mountains are drawn that may be in the picture, about a third of 97,000 triangles.

### Fixed
- `gfx`: on a phone with a Mali card every second row or column of the 3D picture could stay black for seconds, and clouds could stand before hills and trees in every second column along the horizon. The last passes and the copy of the scene's depth no longer begin from black; with that it was not seen again. Why it happens is not known.
- `terrain`: where the processor draws, the ground was black wherever one kind of it covered everything.
- Where a browser gives no times of the graphics card, as with WebGL2, the size of the picture changes about a third as often, and a page that waits for the card is no longer taken for slow code.
