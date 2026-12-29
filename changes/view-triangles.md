### Added
- `gfx.Level.shape`: how far the surface of a simpler level lies from the finest one, apart from what is painted on it. Shadow maps go by this alone, so they take the simpler level sooner.
- `gfx.Batch.add_tiles`: takes one model apart into many pieces, each with its own levels, while its materials and pictures lie on the card once: for a ground, a path, a wall.
- `model.Levels`: works out the simpler levels of a model once (`Levels.of`), can be kept with `kept`, and gives them back in no time (`Levels.models`), each with its measured `error` and `shape`. Each part keeps the colour that it has near by. Whoever keeps levels puts `model.LEVELS_MADE` into the key.
- `town.Town.levels`: a part of a house for near by, for a street away and for afar, to give to `gfx.Batch.add_levels`.

### Faster
- Scenes draw houses, things made from recipes, round `mesh` blocks, the ground and paths plainer the farther away they are, in the picture and in every shadow map. Nothing has to be set, and near by nothing changes. Triangles in a picture and in all its shadow maps together: start_third 2.26 to 1.09 million, start_first 1.37 to 0.93, start_world 2.22 to 1.57, start_party 0.63 to 0.43. The baked scenes of a build are larger for it, by 50 to 360 kB. How far things keep their detail is `Batch.detail`, as before.
- A shadow map rests while only things move that are out of its reach. Before, a coin that turned at the other end of a village had every map drawn again in every picture.
