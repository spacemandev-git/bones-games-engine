### Changed
- `gfx.Post.one_sample` and `KitDesc.one_sample` work without `taa`, too: the scene is drawn with one sample a pixel instead of four, `fxaa` smooths its edges, and the light of the scene is no longer copied before the last passes. A flying game went from 31 to 59 pictures a second on an iPhone by this alone. A game that had set it without `taa`, where it did nothing until now, gets slightly rougher thin lines: take it out for the old picture. `BONES_ONE_SAMPLE=1` or `0`, also in the address of a page, switches it to compare.

### Fixed
- `gfx`: on a phone with a Mali card every second row or column of the 3D picture could stay black for seconds. The last passes over the picture now begin from a colour and not from black, which nobody sees; with that it was not seen again. Why it happens is not known.
- `terrain`: where the processor draws, the ground was black wherever one kind of it covered everything.
