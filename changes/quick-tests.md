### Faster
- `tools/build-web.sh`: the linker's work is kept once for the whole machine (`~/.cache/bones/lto`, at most 2 GB; `BONES_LTO_CACHE=DIR` puts it elsewhere). A game that was built before, in whatever checkout, is linked with 0.4 instead of 50 to 90 seconds of processor, to the same bytes.
- `tools/test.sh --changed` after a line in one game takes 40 seconds instead of 5 to 7 minutes: a suite does that game alone, or nothing. `--quick` is for after each edit: the tests of the packages that you edited, types and what is written wrong, in seconds.
- What passed for one assistant counts for all of the machine: the name of the session is no longer part of a kept pass.
- A new suite `places` opens every place of the example games for a third of a second, without a graphics card. A place that fell over at its first picture (the portraits of `show_styles`) was seen by no suite.
- `tools/test/faults.mjs PACKAGE` plants faults in a package, one at a time, and writes down which tests notice; `tools/test/faults-table.mjs` makes tables of it. Clothes on every build in every move are tried with `--fresh` only; a short form with the hardest builds and moves always runs.
