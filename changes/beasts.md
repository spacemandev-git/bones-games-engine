### Added
- `bones character sheet`, `film`, `check`, `text` and `export` take animals and other creatures: a ready name (`wolf`), plain words (`"red fox"`) or the file of `describe --save`. The sheet shows one from all sides, its levels, a walk, a gallop and a view at 40 pixels; `check` tells how thick its legs are at that size and what goes into the ground; `export` writes a `.glb` with skeleton and clips that loop. `character list animals` shows the ready ones.
- `cast.Creature.export`, `cast.Creature.gait`, `cast.creature_kind` and `cast.Being.corners`: the same for programs of your own.

- `cast`: forms `fox`, `cat` and `eagle`, and a coat `pattern=hood`.

### Changed
- `cast`: animals have legs that carry and heads that are seen: in flat planes about a quarter to a third as thick as the trunk is deep (a sixth before), in painted and real a part of that. A fox is low and long with a tail nearly as large as its trunk, a cat small and round-headed with its tail up, an eagle upright on feathered legs; a dragon has a deep chest, a heavy head and wings that stand over its back. Ruffs, manes, cheeks and tails are masses with a torn hem instead of loose blades. Animals of existing games change by themselves; `drawn as=0.8` keeps the earlier body.

### Fixed
- `cast`: the tail of a horse no longer sinks into the ground, nor do the haunches of a bear and a hare that sit.
- `cast`: `look painted` in the recipe of an animal was taken for `look facet` in silence, and `beast canine` for the default; the line that names the kind of body may now stand anywhere.
