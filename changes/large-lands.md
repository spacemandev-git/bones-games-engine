### Added

- `nav.Bake.bare`: metres per voxel where a map holds nothing but its ground, for lands of kilometres. `nav.World.across()`: how wide a map is.

### Faster

- A level of 3,000 m has its ways after a quarter of the time, and they weigh 90 MB instead of more than a gigabyte. Those of smaller levels take about a third less memory while the game runs, and are the same as before.

### Fixed

- An empty flying game (`bones new NAME --kind flight --empty`) took gigabytes as soon as it was tested, and was killed on machines of 16 GB. Each copy that a playtest keeps of a game held the ways of the whole land.
- A playtest under Linux keeps fewer copies of a game while less than 3 GB of memory are free.

### Known limits

- On a level wider than 1,200 m the ways are worked out on a grid of 1 m where nothing stands, near everything else on 25 cm as before. Wider than 4,800 m the coarse grid grows with the land, to 2.5 m. A level wider than 12 km has no ways of its own, and the log says so: keep a `nav.Mesh.open` round whoever walks there.
