### Fixed
- Browser builds made on Windows keep everything that the files in `assets` ask for. They looked for `/assets/` in paths with `\`, so a game whose recipes name an art style came out as `DELIVERY` without any of these models.
- `tools/build-web.sh` ends with an error that names the art style and the recipe when the finished game would not hold a style it asks for. Before, only the console of the player said so.
- `tools/bake.sh` says in one sentence that a computer without C headers bakes no levels, and that the game is whole all the same.
