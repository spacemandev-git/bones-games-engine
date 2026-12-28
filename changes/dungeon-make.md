### Added
- `dungeon`: `Recipe.plan` (in text `plan`, in a sentence the word itself) says what the whole level is: `ring`, `wings`, `hub`, `court` (a walk round the hall of the goal) or `hall` (a long one with rooms along it). Without it the seed picks, so levels differ in kind and not only in detail. `dungeon.PLANS` lists them, `Dungeon.loops()` counts the ways round.
- `dungeon`: `d.notes` says in plain words where a recipe makes a dull level: `loops: 0`, fewer than five rooms, nothing that waits anywhere.

### Changed
- `dungeon`: with `loops` above 0 there is always a way round through entrance and goal, so nobody walks back the way they came; a deeper level has two flights of stairs from storey to storey. `loops: 0` means none at all. A lock may close all doors of a hall together, so that no way leads round it.
- `dungeon`: the goal has a hall of its own, the largest, highest and brightest of the level; rooms come in two or three sizes, some cross-shaped, bent or with piers. In a dead end waits a key or, with `loot`, a chest. Foes stand where one must pass and grow more towards the goal; the room before it is quiet.
- `dungeon`: a seed gives another level than in 0.8. Recipes and saved texts are read as before.

### Fixed
- `dungeon`: from inside one no longer sees the sky: gaps beside the frames of a mine, over the landing at the foot of its stairs, and beside a door next to stairs.
- `dungeon`: a chest or a key no longer stands in the gap behind a pier, where furniture could shut it in.