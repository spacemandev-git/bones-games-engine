### Changed
- `tools/bones go`: plays QUICK builds, natively and for the browser, and says so in its last line. They play the same, tick for tick, but are neither small nor fast. `bones go GAME --full` takes the builds that players get: do that before you hand a game in or publish it.

- `tools/bones screenshot`, `sheet`, `play` and `run` without a window take the quick build, too: the picture is the same. `--full` on `screenshot` and `sheet` asks for the build that players get. A full build that is still true to the sources is taken as it is.
- The list of commands that an assistant reads at its start is 4,900 letters shorter, with every command and argument still in it.

### Faster
- An edit of a scene, a screen, a move, a sound or an effect builds no program any more: the next picture natively begins at once, the browser build takes over the file in 0.2 s.
- `tools/bones go` and `go --web`: check, tests and builds run at the same time, the browser plays while the best run is drawn natively, and the picture is taken as soon as that run is known. The pages load while the way is still looked for, and who looks for it needs no graphics card. After a changed line the builds take seconds, not a minute.
- `tools/blood`: where many compile at once, a slot that becomes free goes first to a check, a quick build or the tests of a game. Beside three test batteries the builds after an edit began after 6 s, not after 55. No more compilers run at once than before.
- `tools/bones check` and `test`: each has a store of the compiler for itself, so that after an edit only what it touched is looked at again, also when both are asked in turn.
- `tools/bones playtest --web`, `go --web` and every picture of a browser build after a longer play: ticks that nobody sees are played as fast as the browser can, not one for each picture of the screen. A minute of play takes three seconds.

### Fixed
- `tools/bones check` is quick after an edit also in a checkout beside others: 0.2 s of the processor in place of 15. Its store of the compiler began as a copy of a neighbour's, and a copied one looks at everything again each time.
- `tools/bones go`: where the playtest had to play with `CALM=1`, the picture shows that run and no longer the same keys without it.
