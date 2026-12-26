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

## Measured
SpaceTower, 25 Dec 2026, load 2 to 3, Chromium, 1280x720, game in a worker; `join/0.5.1` c9a39a81 against `r2/store` 43216786. Milliseconds to the first picture, median of 5 (least to most), base and store in turn, each visit pair in a profile of its own. The untouched starters gain by what they make themselves.

| Second visit | without, several threads | with | without, one thread | with |
| --- | --- | --- | --- | --- |
| `start_flight` | 1560 (1497-1583) | 784 (761-804) | 2630 (2611-2671) | 953 (944-987) |
| `start_third` | 903 (844-928) | 718 (687-731) | 1146 (1133-1186) | 700 (692-728) |
| `start_world` | 810 (774-856) | 666 (653-752) | 1096 (1068-1148) | 644 (627-666) |
| `show_players` | 755 (714-797) | 712 (678-746) | 763 (738-812) | 713 (698-748) |
| `starter` | 577 (549-671) | 634 (613-672) | 703 (661-714) | 773 (762-794) |
| `starter`, all there | 985 (904-994) | 885 (864-906) | 1254 (1222-1282) | 1023 (996-1038) |

- **First visits**: between 28 ms sooner and 38 ms later, within or near the spread; `starter` with several threads once 113 ms sooner, which is chance.
- **`starter` shows its first picture later and is whole sooner.** Its start is over 160 ms sooner, and then two things race: the pipelines of the first picture, and `Stage.grow`, which begins at the third frame whether a picture was shown or not (`if a.frame > 2` in `stage.blood`) and takes 260 ms. Two runs on the page: 534 ms when the pipelines won, 1032 when the trees did. To grow only after a picture was shown would end it.
- **Bytes**: `game.wasm` grows by 1.4 % in `start_third` (109 KB, 31 KB compressed), 0.4 % in `start_flight` (13 KB, 3 KB), 1.7 % in `starter` (91 KB, 25 KB), 1.4 % in `show_players` (101 KB, 29 KB).
