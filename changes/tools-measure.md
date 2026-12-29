### Changed
- While somebody measures on a machine, `tools/blood` begins no compiler. A build or a check waits five minutes at most and then goes on with two cores, behind everybody else; tests wait to the end. Whoever waits is told who measures, what, and for how long at most. `BONES_MEASURING=1` in front of a command goes ahead; an empty `BONES_CARD_LOCK` no longer does that. A folder in `BONES_CARD_LOCK` counts as before.

### Removed
- `tools/card-free.sh`. Scripts of your own that asked it call `node tools/quiet.mjs`.

### Added
- `tools/bones measure -- COMMAND` measures while nobody builds: it waits for the compilers that run, lets none begin, holds the quality of games at High, and gives the machine back at the end, after ten minutes (`--for`), or when its process dies. It says how far the number scatters, how busy the machine was with other work before, during and after, and how fast the graphics card ran its clock. `--read "GPU total"` takes a number from what the command says, else it is the time.
- `tools/bones measure --pair A -- B` runs two commands by turns and says how much they differ, or that it can show no difference.
- `node tools/web-paths.mjs GAME --browser=safari` counts pictures in Safari itself, on a Mac.
- `BONES_QUALITY` in front of `tools/bones` reaches the game that it starts, in a browser too.
