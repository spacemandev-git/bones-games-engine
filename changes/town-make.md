### Added
- `town`: a castle has one of six plans, by seed or `plan court|ring|wall|gate|double|spur`: a square yard, a round wall about a round keep, the keep in the wall or as the gate, two walls, a wall that comes to a point; with two to four storeys, round or square towers, roofs or battlements, and by seed other angles of the walls and another place of the keep. In every yard stand a smithy, a barn, a well and a market stall. `House.castle()` gives its walls, towers, steps and keep as numbers.
- `town`: a village lies in one of six ways, by seed, word or `lie bridge|ford|road|green|crossing|hill`: "village round a green", "hamlet on a hill", "town at a crossroads". Its tracks lead to a farm or off the map, with a tree and a bench to rest at on the way; fields lie along them, low in the land.
- `Town.check` names every room that a body as it comes cannot walk into, by house and place, and every stair that is too steep.
- `ruin`: `piece 0.8` on a wall of stone sets the length of its stones.

### Changed
- `kit`: people walk into the rooms of a `building` and up its stairs. The walkable mesh of a level is three times finer where houses stand; before, more than half of the rooms could not be reached. A level with four houses bakes 30 ms longer, once.
- `town`: a castle is 37 to 50 m wide.
- `town`: the same recipe and seed give another village, another castle and other furniture than in 0.8, for doors, stairs, landings and gaps have grown. Texts of recipes stay readable; `plan court` is the castle of 0.8 in its outline, `lie bridge` its village.
- `town`: the keep of a castle ends in a deck behind battlements that a stair leads to; the walk on the wall runs through every tower.
- `kit.blueprints`: a castle is 10 to 25 structures instead of 13.

### Fixed
- `town`: a body as `phys` gives it gets into every room of houses, chapels, towers, palaces and castles. No stair is steeper than 45 degrees (84 of 154 in single houses were 52), and there is head room over every step. Beds, tables, open doors and rails no longer cut off a part of a room.
- `town`: the two chambers of a palace can be entered; a tower stood in their landing.
- `town`: the inner corners of ruined walls no longer flicker where a lower part meets a tower.
- `town`: no street of a village ends in the water, and tracks stay on the map.
- `foliage`: "desert dunes with mesas" grows cacti on its rocks; before, `Planting.problem` refused it. A planting without plants is valid.
