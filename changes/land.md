### Added

- `kit.Ground.open("assets/town.scene")`: the ground of a scene without a window, a graphics card or a `Kit`, for servers, tools and tests. It has the entities, the heights, everything that stands for physics and for whoever finds a way, and says what is wrong with the scene. `Level` stands things up with the same functions.
- `geo.Heights.sum()` and `nav.Mesh.sum()`: a number for a land and for its ways, to compare two programs.
- `nav.World.entrance(point)`: where people come in. Ground that no way leads to from there is no goal any more. Without an entrance nothing changes.
- `nav.Mesh.part(spot)`: which part of the ground a spot lies on. Within one part everybody gets everywhere and back.
- `nav.Mesh.narrower_than(world, width)`: the places of a map that somebody so wide cannot pass although the ways go on behind them.
- `nav.World.outside(shape, point, height)`: metres on the map from an obstacle, below 0 inside it.

### Fixed

- `geo.Heights.ray` meets the very triangles that `Heights.mesh` draws. Before, a click at a flat angle ended beside what one sees, by metres on steep ground. It is also quicker. The normal of the hit is the smooth one, as before.
- `nav.Mesh.nearest`, `random` and paths no longer end on islands that nobody can reach, once the world says where people come from: `world.entrance(point)`.

### Known limits

- `kit.Ground` leaves out what does not stay where it is: doors, people, cars, what scripts move and what physics carries.
- A house with `breaks=yes` stands in `kit.Ground` as its walls, whole.
