### Added
- `bones model look`, `check` and `sheet` take `--long`: every copy and place of every fault, and the full report of sound recipes too. In code: `model.report(kit)`, with `sound()` and `text(long)`.

- Model recipes: `use parts/crest.txt` takes shapes, params, lets and materials from another recipe of the project, `use barrel` a model of the library as one shape. Your params set those of the same name in the file; other names never mix. Faults are told with the file and its line. In code: `model.collect`, `model.wants`, `model.build_files`; `bones model guide use`. Scenes do not follow `use` yet.
- Params of recipes hold words, colours and texts as well as numbers: `--with 'name="Old Tom" lid=no'`; a value of the wrong kind is refused. `text name+" "+value` joins texts and numbers.
- `bones model params FILE` lists what can be set, and `bones model export FILE --save build/crest_{value}.glb` names the file after a setting.

### Changed
- `if` in a model recipe takes the words `no`, `off` and `false` as no; every word counted as yes.
- `bones model check` is short: one entry for a fault however many copies `mirror`, `ring` and `repeat` make of it, with the part as you wrote it and its line. For a floating part it names the nearest support, the gap, and what to add to the line's `at=`; that shift was tried before it is told. Several recipes that are all sound give one line. What parts cost is told by `check` only with `--lods`; `look` and `lods` tell it as before.

### Fixed
- `bones model check` no longer calls a model sound when the parts that hang in the air are more in number than those that stand.
- `bones assets use` copies the files that a model recipe uses as well.
- `bones preflight` fails on a model recipe that cannot be built; it called it sound.
- `geo.Model.clashes` tells the place of a flicker that can be seen, not one on the hidden side of the same two parts.
