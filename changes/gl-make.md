### Changed
- Browsers without WebGPU: in Chrome, Edge and their kin the game now runs in a worker of its own, as with WebGPU, so a page that is busy no longer holds its pictures back. Nothing to do; `BONES_WORKER=0` in the address keeps it on the page. Safari stays on the page, and Firefox too unless the address says `BONES_WORKER=1`.

### Added
- `node tools/test/webgl.mjs GAME 60 gpu=webgl2 --ways` compares a game on the page and in a worker over WebGL2; the comparison waits for files that are still on their way.

### Faster
- **Browsers without WebGPU: the graphics card needs about half.** `start_third` takes 1.9 ms a picture instead of 3.6 and `starter` 1.2 instead of 2.3 (1920x1080, Chromium on Linux, RTX 5090; medians of three rounds by turns; at 3840x2160 `start_third` 2.9 instead of 6.0). Shadows are compared through depth textures, the exposure is weighed in short steps, and a drawn compute shader fills up to eight layers in one pass. For the last of these `wgsl.wasm`, which only such browsers load, is 3.9 kB larger with gzip.
- Browsers without WebGPU: a picture holds the page for a quarter less (`start_third` 3.6 instead of 4.9 ms, `starter` 2.2 instead of 2.9, at 1280x720). Only what changed is bound, copies stay on the card, and errors are asked for between two pictures.
- Browsers without WebGPU: in its first minute a game no longer stops now and then to ask the graphics driver for errors, 10 to 70 ms each time on a busy machine. The question waits until nothing is on its way, and a target that cannot be drawn into is named.
- Browsers without WebGPU on Windows: a first visit waits less for Direct3D. The first picture of `starter` comes after 6.9 s instead of 8.8 and that of `start_third` after 6.9 instead of 7.2, and what follows runs smoothly a second to two sooner (Chrome 159, fresh profile, medians of five visits by turns). Loops of shaders that paint once are not written out, pipelines with the same texts share a program, and programs with several outputs are made ready before they are needed. The price: about the fifth picture takes some 144 ms, also on later visits, where the slowest was 36 in `start_third`; the first picture of a later visit comes no later than before.

### Fixed
- The left and top edge of the picture had a strip five pixels wide of another shade where `Post.ao` is on: a slope towards nothing. It is gone, with WebGPU and without.
- The water of `kit.Pools` has the same waves on every graphics card. Its pattern came from the sine of large numbers, of which each driver makes something else.
- Browsers without WebGPU: edges beside bright windows and lamps are as soft as with WebGPU, for the samples of a pixel are weighed by the exposure there too.
- `bones.perf()` had no times of the graphics card in a game whose quality is held (`BONES_QUALITY=2`): the clock rested until the game asked for its numbers, and such a game never does.
- Browsers without WebGPU, Chrome on Windows: `textureDimensions` of a texture that is read from a smaller level on gave half of the true size or less, for the driver says so. Bloom and whatever else reads such views get the true size now, from `webgl.js`.
- Browsers without WebGPU: the exposure is measured on the same smaller picture as with WebGPU again. For a while it was read from the full one, a way round a fault of Chrome on Windows that `webgl.js` has mended since, and every surface came out a little brighter or darker (`start_third`: 18,856 pixels more than 3 of 255 away from WebGPU, now 2,155).
