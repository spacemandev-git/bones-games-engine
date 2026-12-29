### Faster
- Browser builds make beforehand what a game would make at its start: people with their moves, ground materials, where people can walk, and what your own code hands to `app.keep`. It lies in `game.kept`, which the page fetches beside the game, so the first visit finds it too. A result goes in only if it comes clearly sooner at 20 Mbit/s than it is made, and only if it is the same to the bit in two runs. The file counts for nothing but the very `game.wasm` it was made with. `BONES_BAKE=0` leaves it out.
- What the recipes of a level worked out beforehand (`SCENE.scene.baked`) travels zipped to browsers, about half the bytes: 156 instead of 289 KB in `start_third`.
- A scene added with `Level.also` finds what was worked out for it when the game was built, as the level's own scene does.

### Fixed
- `tools/bench-start.mjs` stopped at once with every game that has letters of its own.
