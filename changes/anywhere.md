### Added
- Forests, seas, landscapes, voxels, clusters of triangles (`vgeo`) and materials from recipes (`mat`) show in browsers without WebGPU, through WebGL2. All starters play there; `start_race`, `start_boat` and `start_flight` refused before.
- `?gpu=software` in the address of a browser game, and `BONES_GPU=software` or `webgl2` natively: see your game as a machine without a graphics card, or without WebGPU, shows it.
- `node tools/web-paths.mjs GAME`: how fast a browser build plays with WebGPU, with WebGL2 and without a graphics card.

### Faster
- Without a graphics card, as in containers and test browsers, 3D starters show 3 to 14 pictures a second instead of about 1, and the first comes after 8 to 22 seconds instead of 22 to 47. Bones measures how fast the machine draws and gives it a smaller picture, plainer light and coarser distant models by itself.

### Fixed
- A game whose grass, `fluid`, bounced light (`gi`) or `vfx` needs WebGPU no longer stops without it: the thing is left out, and one line in the log that begins "without WebGPU" names it.

### Known limits
- Without a graphics card only 2D games come near 30 pictures a second (`start_tiles`). The 3D starters do not, whatever is left out: houses, trees and people have too many small triangles for a processor.
