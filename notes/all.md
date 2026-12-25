# Piece `all`: faults that block the release

State: `join/0.5.1` (98fd6e48) + `v051/anywhere` (4b2d85bc) + `tools/mix-join.mjs`, Linux x86-64, NVIDIA.

1. **Open. In browsers with WebGPU every 3D game that reads the shared shadows draws one flat colour** (`start_race` 228 GPU errors, `start_boat` 226). From `anywhere`.
   Shaders have `a || SOFTWARE && b` without parentheses: `bones_shadow` in `engine/gfx/prelude.blood` and the far shadow of `engine/terrain`. Chrome refuses to mix `||` and `&&`; native takes it.
   Do not merge `v051/anywhere` at 4b2d85bc without the mend.
2. **Open. `games/gputest`: three tests fail natively**: "no definition in scope for identifier: `SOFTWARE`" (the meadow, land on which nothing grows, a hero walks evenly). From `anywhere`.
