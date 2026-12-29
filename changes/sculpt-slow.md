### Changed
- `sculpt`: large hollow parts with many cuts, torn holes and deep marks take seconds and under one gigabyte, where they took minutes and up to 18 GB: a box of three metres with eighty cuts takes six seconds. The net asks only near the surface, and each place only the lumps and marks that reach it. Models whose parts have less than three million points in their net are the same to the bit.
- `sculpt`: a part whose net would have more than three million points gets wider cells and says so with its name and what to do, instead of taking all memory.

### Added
- `sculpt`: `sculpt NAME rot=(13,0,4) at=(0,-0.2,0)` turns the finished thing round (0,0,0) and moves it, its joints, moves and points too.

### Fixed
- `sculpt look --clip "die 1"` shows the last moment of a clip of one second, not its first.
- `sculpt`: numbers put into a text are written `12` and `0`, not `12.0` and `-0.0`, and a wrong name of a joint is told the nearest one also where it stands on both sides.
