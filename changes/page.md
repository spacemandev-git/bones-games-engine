### Faster
- In Chrome a game starts sooner from the second visit on, on Bones' own page, in every release that `tools/pack.sh` makes and on the site: the page of a release and the site's player now let the browser keep the compiled game, as they never did before.
- The page of every game asks for the game's file at once, beside `host.js` and no longer after it. On a slow line the first picture comes sooner by one trip to the server.

### Fixed
- A web server that calls `game.wasm` something else than `application/wasm` no longer keeps the game from starting (Chrome then compiles it anew at every visit). One that has no such file, or sends a page in its place, is told by name: "The server has no file game.wasm."
