# Games of 0.5.0 on the new engine: what was tried and found

For the merger; not for the release. Nothing found blocks it. SpaceSpark, base 98fd6e48, later 1aa9b348; the machine was busy, so no times are given.

## Holds
- 21 games with their sources of 0.5.0 build natively, and look the same beside 0.5.0 at frames 60 and 260, some up to 1200. What differs is under a pixel or in the change log: rounding in long flights (`dogfight` after 900 frames), ways of walkers (`start_top`), the sky's cube in the water (`start_side`), levels of detail (`starter`).
- 161 tests of those games: 160 pass, one of them (`show_players`, "in the sound garden …") only alone, as it takes 15 s in both versions. One is refused, see below.
- In Chromium six games start without a graphics error. `start_first`, `dogfight` and `start_boat` were laid beside 0.5.0; `start_boat` is the same at each of the qualities 0, 1 and 2. A picture at a quality of its own choice can catch the two versions at different steps: set `BONES_QUALITY` when you compare.
- `dogfight-demo` (made for a patched 0.4.0), as a copy: without the fields that only its patch has (`KitDesc.thin_air`, `Country.shade`, `lazy`, `fine`) it builds, its 63 tests pass and it looks right.
- All 266 model recipes of 0.5.0: same area within 2e-5 and same volume within 5e-5 of the whole. In 62 flat faces are cut into other triangles. All 124 sounds are the same to the bit.
- The 43 old tools of `tools/bones mcp` are there with all arguments. No public name is gone.

## Mended on this branch
- `engine/gfx/batch.blood`, `Batch.pick`: a large mesh whose matrix scales after a turn (askew) lost triangles at the edge of the picture, in 3 of 24 views of the new test: the longest column is less than such a matrix stretches.
- `engine/rhi/weighs.blood`, `reads_scene`, and `engine/gfx/extend.blood`: a shader that names `bones_scene_color` in text above `gfx.PRELUDE` was not seen, so its game would lose the late pass that makes that picture. Found by reading; the test is on the function that looks through the text, not on a picture.

## Left as it is
- `games/start_world/rude_tests.blood:76` of 0.5.0 is refused by Blood 0.0.23 (`mut` on the result of a call). The change log says what to do.
- `largest_scale` in `engine/gfx/batch.blood` has the same weakness for whole models, as in 0.5.0: an askew one can go a little early at the edge (by reading, not tried). It also sets the size of surfaces, so it is not for a last stretch.
- `stamp()` in `tools/agent/build.mjs` does not count `tools/bake.sh` or `tools/wasm/held/*.o`: whoever changes only those builds once by hand.

## Not done
- Firefox, Safari, Windows, Mac, WebGL2; real play by hand; the full test run.
- Only skimmed or not read: `engine/draw`, `engine/style`, the new files of `engine/model`, and `idea`, `needs`, `api`, `search` in `tools/agent`. All are new or covered by the comparisons above.
- `kit_tests` ("the kit's hero, its hand …") needs `BONES_HEADLESS=1`, which `tools/test.mjs` sets; without it, it fails in 0.5.0 too.
