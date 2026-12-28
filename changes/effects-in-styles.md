### Added
- Fire, smoke, explosions, magic and sparks are drawn as the art style draws, in all 24 drawn styles and in your own: flat tones, a brushed or a hard rim, one line round the whole effect, and 6 or 8 pictures a second beside big pixels and lines. In `one-bit` fire is white with a rim of dots, in `woodcut` it is bare paper with cuts that rise with it, in `silhouette` what burns is the lightest thing there is. Two settings of a style say otherwise: `tones=` and `pulse=`; `tones=1 pulse=60` keeps effects soft and smooth.
- A style's shader can draw effects itself with `look_effect(q: InkEffect)`; its page knows them by `q.effect` and `page_effect(uv)`.

### Fixed
- In drawn styles, smoke and explosions painted grass, leaves and near ground black, shock waves left dark squares there, and fire lost its glow. `fire_ring` had no flames at all. Glass, rain and see-through things of a game's own had the same fault.
- `one-bit` and `woodcut` show effects by day; before, they were white on white.
- `bones vfx print`, `review` and the others say when there is no effect of that name, and end with an error; before, they went on with `fire`.

### Changed
- `rhi.Blend` has one more entry, `Marks`. A style of your own that reads the alpha of the picture itself must use `page_lined(uv)` instead.
