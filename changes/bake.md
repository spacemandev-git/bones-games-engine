### Faster
- Browser builds make beforehand what a game would make at its start: people with their moves, ground materials, where people can walk, and what your own code hands to `app.keep`. It lies in `game.kept`, so the first visit finds it too. The page asks for it after the game's own file and never waits for it. A result goes in only if it takes three times as long to make as to come at 20 Mbit/s, and only if it is the same to the bit in two runs. The file counts for nothing but the very `game.wasm` it was made with. `BONES_BAKE=0` leaves it out.
- What the recipes of a level worked out beforehand (`SCENE.scene.baked`) travels zipped to browsers, about half the bytes: 156 instead of 289 KB in `start_third`.
- A scene added with `Level.also` finds what was worked out for it when the game was built, as the level's own scene does.

### Fixed
- `tools/bench-start.mjs` stopped at once with every game that has letters of its own.
- The page of a game no longer asks for `favicon.ico`, which was missing at every visit.
