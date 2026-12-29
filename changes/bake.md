### Faster
- The build works out the textures of every `material` of a scene and lays them into `SCENE.scene.baked`, so the first start of a game does not make them any more: about a third of a second of work for the grass of `start_third`, for 110 KB. Native games have them too.
- The build also works out where one can walk in a level and lays it into the same file: another fifth of a second of work for `start_third`, for 270 KB (150 to 400 KB in the other starters). A game that uses `Level.also` makes it on the player's machine as before.
- What the recipes of a level worked out beforehand (`SCENE.scene.baked`) travels zipped to browsers, about half the bytes: 156 instead of 289 KB in `start_third`.
- A scene added with `Level.also` finds what was worked out for it when the game was built, as the level's own scene does.

### Fixed
- `tools/bench-start.mjs` stopped at once with every game that has letters of its own.
- The page of a game no longer asks for `favicon.ico`, which was missing at every visit.
