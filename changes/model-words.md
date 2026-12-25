### Added
- `bones model look`, `check` and `sheet` take `--long`: every copy and place of every fault, and the full report of sound recipes too. In code: `model.report(kit)`, with `sound()` and `text(long)`.

### Changed
- `bones model check` is short: one entry for a fault however many copies `mirror`, `ring` and `repeat` make of it, with the part as you wrote it and its line. For a floating part it names the nearest support, the gap, and what to add to the line's `at=`; that shift was tried before it is told. Several recipes that are all sound give one line. What parts cost is told by `check` only with `--lods`; `look` and `lods` tell it as before.

### Fixed
- `bones model check` no longer calls a model sound when the parts that hang in the air are more in number than those that stand.
- `bones preflight` fails on a model recipe that cannot be built; it called it sound.
- `geo.Model.clashes` tells the place of a flicker that can be seen, not one on the hidden side of the same two parts.
