### Changed
- Flat clear glass (`transmission`, `rough` up to 0.05, no normal or ORM map, thin for its width or hollow) shows what is behind it exactly, without the blur of a pixel or two and the shift it had. For the old look give it a `rough` above 0.05.

### Added
- `Kit.sheer(c)`: says that what a game drew itself between `clear_things` and `close_scene` reads nothing of the finished scene, so that the frame can still do with one scene pass.
- `voxel.View.looks_through(c)`: whether water of a block world is in view, all that still needs the finished scene there.

### Faster
- Flat clear glass and glass blocks no longer ask for a second pass over the scene. Every game that draws with `Kit.show` or `stage` has it without a change, as long as nothing else in view needs that pass (water, frosted or bent glass, heat).
- Panels that blur what is behind them (`ui.Paint.blur`, the look `.Panel` of most themes) blur only the part of the screen they cover, and nothing when they are out of view. The picture is the same to the bit.

### Fixed
- Glass blocks show other glass blocks and water behind them, which vanished before. No bright outlines any more where a dark edge lies behind coloured flat glass.
