# Piece `all`: what the version that is to ship showed on Linux x86-64

`join/0.5.1` + `v051/anywhere` + `tools/mix-join.mjs` (from `v051/blood-join`), NVIDIA RTX 5090, 24 cores.

## Faults that blocked the release, mended
1. **In Chrome with WebGPU 3D games drew one flat colour** (`start_race` 228 GPU errors, `start_boat` 226). From `anywhere`: `a || SOFTWARE && b` without parentheses in `bones_shadow`
   (`engine/gfx/prelude.blood`) and in the far shadow of `engine/terrain/wgsl.blood`. Browsers refuse to mix `||` and `&&`, native takes it. Mended in 7f4f240e; the `workgroup` suite finds such conditions now.
   It was also why `agent_demo` did not answer in the browser (`playtest`, `mcp`): both suites pass at 98fd6e48, fail with `anywhere`, and pass again with the mend.
2. **Trees and grass had no shadow shader**: `SOFTWARE` was not known in `SHADOW_PRELUDE` and in `PLANT_BAKE`; three tests of `games/gputest` failed. From `anywhere`. Mended in 7f4f240e and 827013cc.
3. `tools/test.sh tiers` passed while `start_boat` and `start_race` drew nothing, for it compared their state alone. An error of the graphics card fails it now.

## `mix-join` changes bits against 98fd6e48, and that is right
13 of 100 baked files differ from those of 98fd6e48 (`notes/bake-x86.txt`), each in a few bytes. The commit e858bfb6 says "the same bits come out as before": before means Blood 0.0.22.
Tried with 200,000 vectors: `lerp` of 0.0.22 and `mix` give the same bits in all of them, `lerp` of 0.0.23 other bits in 136,646. So this is again what 0.5.0 worked out.
At 98fd6e48 this machine and the Mac bake all 100 files alike. The Mac's list (`v051/compare`, `notes/bake-mac.txt`) has to be made once more from this branch before the two are compared.

## Without WebGPU, at 7b856308 with the mended tools/browser.mjs
All 20 games (15 starters, `show_isle`, `show_worlds`, `show_players`, `show_sprites`, `dogfight`) play through WebGL2 on the card. Drawn by the processor 19 of 20 passed at once, and `start_click` after the mend.
`start_click` was taken for a machine with a graphics card. Two reasons, found in 2 of 35 real starts (`pace` in `engine/rhi/web/webgl.js`):
1. The way there and back was measured twice at the start and taken off. One way of 11.9 ms in a busy moment made 13 to 15 ms into 3.1. **Mended**: it is measured anew before each verdict; case "is busy at the start" of `tools/test-web-host.mjs`.
2. **Open: the limit `SLOW = 5` is near for a fast processor.** An Intel Core Ultra 9 285K with SwiftShader needs 9 to 10 ms in the middle, but 5.3 once and 6.4 once in 35 starts; an RTX 5090 stays below 3.7 under full load. The limit came from an M4 (13 ms).
   Taken for a card, such a machine draws everything in full and is slow until `app.Quality` goes down. What the slowest real cards need was not measured here, so the limit was left alone.
   A sure way beside it: `WEBGL_debug_renderer_info` names SwiftShader and llvmpipe where the browser tells it.
