### Faster
- **Browsers without WebGPU: the graphics card needs about half.** `start_third` takes 5.7 ms a picture instead of 10.8 and `starter` 4.0 instead of 7.5 (1920x1080, Chromium on Linux, RTX 5090, a busy machine; medians of four rounds by turns). Shadows are compared through depth textures, the exposure is weighed in short steps, and a drawn compute shader fills up to eight layers in one pass. For the last of these `wgsl.wasm`, which only such browsers load, is 3.9 kB larger with gzip.
- Browsers without WebGPU: a picture holds the page for a quarter to a third less (`start_third` 12.3 instead of 18.8 ms, `starter` 6.2 instead of 8.3, at 1280x720). Only what changed is bound, copies stay on the card, and errors are asked for between two pictures.

### Fixed
- The left and top edge of the picture had a strip five pixels wide of another shade where `Post.ao` is on: a slope towards nothing. It is gone, with WebGPU and without.
- The water of `kit.Pools` has the same waves on every graphics card. Its pattern came from the sine of large numbers, of which each driver makes something else.
