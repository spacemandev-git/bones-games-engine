### Changed
- Where the processor draws, for want of a graphics card, surfaces take the short light too: shadows of the sun lie half a texel closer, and ground is wet when it rains, where it stayed dry. Nothing to do.

### Added
- A short light for the cards of phones. The step below Low takes it along, so a graphics card gets it only once measuring has shown that Low is too much for it; `BONES_SHORT=1` in the address of a page or in the environment shows it on any other. The sun's shadow takes two looks, lamps shine without throwing shadows, and there is no occlusion, contact shadow or mirror. Materials, scenes and shaders of your own stay as they are. `gfx.Frame.short` says whether it is on.

### Faster
- With the short light a pixel of a plain solid thing takes about a seventh of the steps on a Mali graphics card, one of a person less than a tenth, and its shaders are compiled in three quarters of the time.
