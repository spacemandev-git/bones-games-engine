# store: a second visit makes nothing again

Piece `store` of the second round, branch `r2/store`. How it works for makers is in [`kept`](../engine/kept/README.md#the-next-visit); this page has the reasons, and what was tried and left out.

## Who does what
| Where | What |
| --- | --- |
| `kept` | keys, and `@derive(kept.Data)`: a result as bytes and back. No files and no clocks |
| `app.recall`, `app.keep` | the rule what is worth keeping |
| `plat.Plat.kept_get`, `kept_put` | the store: `larder` and `stow` in `host.js`; natively a stub that keeps nothing |
| `kit`, `stage` | ask and hand over: `Kit.actor`, `Hero.new`, `Level` (models, ground materials, the first bake of the walkable mesh), `land_from`, the grass mask of `Stage.new`. They need `plat.Plat` already, so no signature of theirs changes |

A pure function cannot ask the store by itself: Blood lets no package hide a call to the host behind a function without `needs`. So `terrain.build`, `cast.make` and `nav.Mesh.bake` called directly gain nothing; `kit.land_from` and `cast.make_once` do.

## Why nothing wrong can come back
- The cache is named by page and build (`?v=` behind `host.js`, made from the content of the files by `tools/web-version.mjs`). No mark, no store.
- The key has all that a pure function was given: the text of a land, name and wishes of a person, every placed mesh of a level for its walkable mesh, the whole `Scene` for a stage. Not one is a list of fields somebody chose.
- The derive writes every field, private ones too, and a test compares the bytes of the whole result before and after: every ready character, people in three looks with three kinds of hair, a land with road and river, a walkable mesh that goes on being updated.
- What `cover` and `vary` of a scene do is not stored: they come after the stored models. Tried with one build mark and a scene changed under it (another cover, larger differences): the same picture as without a store, and the walkable mesh took a new key by itself.
- A sum over the bytes. What does not fit it is forgotten and made anew.

## What is kept
By a clock on the player's machine: what took more than 10 ns for each of its bytes. Coming back takes 2 ns a byte for a land of 26 MB in Chromium (45 ms), and the reading before it happens while the page waits for its graphics card. With several threads making is quicker, and less is kept; that is right.

People are kept without their pictures. Those are 8 of 12 MB and drawn from a few functions in less time than they take to come back (`Cast.strip`, `Cast.draw`).

## In the browser
- The Cache API against IndexedDB (32 MB in 8 entries, busy machine, only the ratio counts): the same in Chrome, two to three times as fast in Firefox, and a build goes away in one call.
- The game waits for the store 400 ms at most beyond everything else it waits for.
- Written after the start is over by a worker that lives as long as it writes, under a lock that all tabs share. The page starts it, also for a game in a worker: Firefox on Linux now and then never comes back from `new Worker` in a worker (`notes/site.md`), and that would have stopped the game.
- Tested in Chromium, on the page and in a worker: next visit, new build, no mark, two tabs at once, damaged entry, page closed while writing, a browser that forbids, refuses, never answers or is full, no worker, entries that three visits did not ask for, both limits.
- Firefox without a window finds no graphics card on this machine, so no game starts there. `larder` and `stow` were driven by themselves in Firefox 150: next visit, two tabs, new build are right.

## Left out
- **Plants**: 4 MB of pictures each, made in about 50 ms: 13 ns a byte. 20 MB on a player's disk for 0.2 s.
- **Notes of the music**: made after the first picture already.
- **A folder for programs outside a browser**: not started. `kept_get` and `kept_put` are there, `platform.c` answers "none wanted".
- **Recipes that stand in a game's code, baked by the build**: not started. The build would have to run the start of the game in Node with a store that writes to a file; `kept` and the file rule of 50 Mbit/s are ready for it.
- **Lands of 2048 samples a side**: 104 MB, over the limit of 32 MB for one result. They are built as before.
