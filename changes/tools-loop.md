### Changed
- `tools/bones go`: plays QUICK builds, natively and for the browser, and says so in its last line. They play the same, tick for tick, but are neither small nor fast. `bones go GAME --full` takes the builds that players get: do that before you hand a game in or publish it.

### Faster
- `tools/bones go` and `go --web`: check, tests and builds run at the same time, the browser plays while the best run is drawn natively, and the picture is taken as soon as that run is known. After a changed line the builds take seconds, not a minute.
- `tools/bones check` and `test`: each has a store of the compiler for itself, so that after an edit only what it touched is looked at again, also when both are asked in turn.
- `tools/bones playtest --web`, `go --web` and every picture of a browser build after a longer play: ticks that nobody sees are played as fast as the browser can, not one for each picture of the screen. A minute of play takes three seconds.
