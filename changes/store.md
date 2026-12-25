### Added
- `app.recall(key)` and `app.keep(key, x, ms)`: in browsers, what your game took long to make is there on the next visit. `@derive(kept.Data)` turns a struct or enum into bytes and back. See the README of `kept`.
- `cast.make_once`: `cast.make`, with what an earlier visit made.

### Faster
- The second visit to a game in a browser starts sooner: people, land (`kit.land_from`), models built from recipes, ground materials and walkable meshes of `kit` and `stage` are not made again, as far as making them takes longer than bringing them back. Nothing to do, and the same picture. A new build of the game makes everything anew; private windows and full disks only mean that nothing is kept. `BONES_KEPT=0` in the address switches it off.
