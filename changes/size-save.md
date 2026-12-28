### Faster
- Browser builds are linked with LLVM's `-O2` instead of `-O3`: `game.wasm` is 1 to 2 % smaller (`start_third` 154 kB, `start_top` 207 kB), with the same results to the bit and no loss of speed. Materials with scattered marks (`scatter`) are made faster, and so are voxel columns in Safari.
