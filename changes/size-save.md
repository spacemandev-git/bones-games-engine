### Faster
- Browser builds are linked with LLVM's `-O2` instead of `-O3`: `game.wasm` is 1 to 2 % smaller (`start_third` 154 kB, `start_top` 207 kB), with the same results to the bit and no loss of speed. Materials with scattered marks (`scatter`) are made faster, and so are voxel columns in Safari.
- Browser builds fold functions that are the same byte for byte: another 25 to 130 kB of `game.wasm` (`start_third` 79 kB, `start_top` 129 kB), 0 to 15 kB with gzip. A quarter of a second more for a build; `--quick` leaves it out. In builds that keep names, such a function bears all of them: `a = b = c`.
- Games with mods are 79 kB smaller in browsers (28 kB with gzip): a graft dropped on the page is kept as the file it came in, no longer unpacked and packed again.
- Browser builds hold what decodes a sound while it plays (`mixer.Mixer.add_stream`) only when the game's code names that call: 38 kB less for every other game.
