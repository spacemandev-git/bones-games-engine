# Papers for 0.6.0: what the merger has to know

Written for 9a829da6. Goes before the release, with the rest of `notes/`.

## 1. Gaps
`git grep -n 'TO MEASURE' -- ':!notes' ':!docs/ENGINE.md'` has to be empty before the release; the release tool does not look for them. Replace the dashes, then take the line with the two words away.

| Where | What is missing | What fills it |
| --- | --- | --- |
| `docs/PERFORMANCE.md`, On other machines, MacBook | ten games, 0.5.0 → 0.6.0, seven columns | on the MacBook `sh series-mac.sh COMMIT 3` (about 2 h of a quiet Mac), then `node notes/papers-fill.mjs results/FILE.jsonl mac-COMMIT`: its first block is the rows, in the order of the columns |
| the same, Beside three.js | five demos, four tables | the same run and the same command: blocks two to four. The start is then "ready", not "first whole picture": change the first two headings, take notes 1 to 4 away, and name the MacBook, its Chrome and the commit in the lines above (the command prints them last) |
| the same, On other machines, Windows | five starters in Chrome, Edge, Firefox: `first / second s, pictures a second` | gaming PC, `tools/bench-loading.mjs` |
| the same, The five demos in 0.5 | the five demos in three browsers on the PC, in Chrome on the Mac | gaming PC as above; MacBook from the first block. Safari itself was not measured again: leave its column out or as it is, with its date |
| `README.md`, Numbers, `show_players` | first picture, first and second visit, Chrome | the row of that game from the PC's table |
| `README.md`, Firefox | `starter` and `start_blocks`, first picture, Windows | the PC's Firefox column |
| `docs/WINDOWS.md`, The tests | last column | gaming PC, `sh tools/test.sh` with Blood 0.0.23 |
| `docs/PERFORMANCE.md`, Twelve games | the table with the finished version | the DGX Spark, by whoever measured 507f187d |
| the same, Firefox on Linux | seconds to the first picture of the starters | SpaceTower, `/usr/bin/firefox` |
| the same, 120 Hz | one game that is too slow for it | the MacBook's own screen, in a window |
| the same, Bytes, and `CHANGELOG.md`, What it costs | `start_race` | build it again once the fault below is mended: `BONES_THREADS=0 tools/build-web.sh start_race`, `gzip -9c … \| wc -c`; then "twelve" and "four games" in the change log |

"First whole picture" of the MacBook's tables is used nowhere: the measure is wrong for views that move at the start.

## 2. Found while writing
- **`start_race` weighs 18 % more than in 0.5.0, for nothing.** `making` in `tools/wasm/held.mjs:16` looks for `.build(`, and the game has its own `Track.build(mut k, mut map)` (`games/start_race/start_race.blood:66`). 4.46 MB, 1.70 with gzip; with `making` left out by hand 3.69 and 1.38. Another name in the game mends it (`Track.lay`), a narrower pattern would mend it for everybody who writes such a function. `tools/test/size.mjs` has no number for this game, so nothing told.
- `changes/small.md` said that every starter is 1 to 7 % smaller than in 0.5.0. True for that piece alone; joined, eleven of fifteen are larger with gzip. The change log and the page have what 9a829da6 weighs.
- `site/index.html`, Browsers without WebGPU, says "3D without grass": the grass of `cover` grows there.

## 3. Two small pieces: join their code, leave their files of `changes/` out
- `r2/first-look` 485e14f4, `changes/first-look.md`: in 0.5.0 a song's instruments were made before the first picture; the stop came with 5516d696, so players of 0.5.0 never met it. The entry about `mixer` under Changed covers what they notice.
- `r2/ground` 5ffd53f7, `changes/ground.md`: the black land in Firefox on Windows was in 0.5.0 already, so it stands under Fixed in `CHANGELOG.md`. The slower start on Windows was made after 0.5.0 and mended again, so it stands nowhere; and the paint of the materials is no longer named among the shaders that compile sooner. **Both lines are true only with `r2/ground` joined.**

## 4. The other files here
| File | Still in no paper | Where the rest went |
| --- | --- | --- |
| `all.md` | the baked files of the Mac have to be made once more from the joined state and laid beside `bake-x86.txt` | the bits of `mix`: change log; the limit of 5 ms: `engine/rhi` |
| `bake.sh`, `bake-x86.txt` | the check itself, whether all machines bake alike: worth a place under `tools/test`, for whoever owns that | |
| `compat.md` | how much of 0.5.0 was tried on the new engine | what builds again: `docs/ENGINE.md`; askew models: `engine/gfx` |
| `land.md` | a test of `live` that takes 83 s on the DGX Spark and is stopped after 30 | numbers and what still stops: `docs/PERFORMANCE.md` |
| `late.md` | what was tried for the copies of the late pass | numbers: `docs/PERFORMANCE.md`; why water and frost keep the pass: `engine/gfx` |
| `live.md` | ideas for later: a tree of a part that is kept while others ask it | `engine/live`, `docs/PERFORMANCE.md`, `docs/ENGINE.md` |
| `looks.md` | faces of the `facet` people, left for later; one loop of `phys.Hull` was 7 times slower when the compiler made no vector code of it | `engine/kit`, `docs/PERFORMANCE.md` |
| `small.md` | ideas for later: 20 bytes a corner, patterns shared between files, blanks out of shaders | `docs/PERFORMANCE.md` |
| `store.md` | ideas for later: a folder for programs outside a browser, recipes in code baked by the build; `Stage.grow` only after a picture was shown, which would end the 60 ms of `starter` | `engine/kept`, `docs/PERFORMANCE.md` |
| `site.md` | to decide: without WebGPU the site shows a film for demos that would run there | the steps of a release: `docs/ENGINE.md` |
| `site/visit.mjs`, `site/nest.mjs` | the only way here to visit the site in a real Firefox: worth a place under `tools/test` | |

## 5. Not checked
Numbers of single pieces are those of their notes; I measured no time again. I built the sizes, looked up every name in the change log in the source, and read in 0.5.0 whether the faults under Fixed were there where that was in doubt. Which Chrome measured the Mac mini's clear glass and the people of `start_world` is written nowhere; the page names Chrome without its version there.
