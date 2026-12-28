### Added
- `bones character sheet`, `film`, `check`, `text` and `export` take animals and other creatures: a ready name (`wolf`), plain words (`"red fox"`) or the file of `describe --save`. The sheet shows one from all sides, its levels, a walk, a gallop and a view at 40 pixels; `check` tells how thick its legs are at that size and what goes into the ground; `export` writes a `.glb` with skeleton and clips that loop. `character list animals` shows the ready ones.
- `cast.Creature.export`, `cast.Creature.gait`, `cast.creature_kind` and `cast.Being.corners`: the same for programs of your own.

### Fixed
- `cast`: `look painted` in the recipe of an animal was taken for `look facet` in silence, and `beast canine` for the default; the line that names the kind of body may now stand anywhere.
