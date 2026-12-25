# store: a second visit makes nothing again

Piece `store` of the second round. Branch `r2/store`, from `join/0.5.1` 98fd6e48. This page is the design; what was measured is added below it.

## What a game does: nothing
`kit` and `stage` ask before they make something that takes long, and hand over what they made. A maker can do the same for work of their own:

    let key = kept.key("maze").number(seed)          // everything that can change the result
    let old = app.recall(key)                        // [] when nothing is kept
    let t = plat.Plat.now_ms()
    let maze = if old.is_empty() { dig(seed) } else { read(old) }
    if old.is_empty() { app.keep(key, write(maze), plat.Plat.now_ms() - t) }

`recall` answers at once, `keep` only hands over. Neither can fail: without a store everything is made as before.

## Who does what
| Where | What |
| --- | --- |
| `kept` | keys (as in 0.5.1), and `Out` and `In`: a result as bytes and back. Still no files and no clocks |
| `figure`, `foliage`, `terrain`, `water`, `model` | a key for what they make, and the result as bytes and back. Pure, so their tests need no store |
| `kit`, `stage` | ask and hand over: `Kit.actor`, `Hero.new`, `Level`, `land_from`, `Country.new`. They have `plat.Plat` already, so no signature changes and every 0.5.0 game compiles |
| `app.recall`, `app.keep` | the sum over the bytes, and the rule what is worth keeping |
| `plat.Plat.kept_get`, `kept_put` | the store itself: host.js in browsers, platform.c natively |

Tried and refused by the language: a pure function that asks the store by itself, so that `terrain.build` called directly would gain too. Blood lets no package hide a call to the host behind a function without `needs`, and that is right. What a game makes by itself, without `kit`, it has to hand over by itself.

## What is kept
By a clock, on the player's machine: what took longer to make than its bytes take to come back (read, copied and unpacked: 3 to 6 ns a byte here; the rule asks for 15). The two sides are the same bits, so it does not matter which one a visit gets. This is another rule than the one for `SCENE.scene.baked`, where bytes come over a line and two builds must give the same file.

## In the browser
- The Cache API, one cache for each page and build, `bones PAGE ?v=BUILD`. Against IndexedDB (32 MB in 8 entries, busy machine, so only the ratio counts): the same in Chrome, two to three times as fast in Firefox, and a build goes away in one call.
- `play` opens it at once and reads everything while the graphics card and the game file come. The game starts without it when it is later than they are by more than a moment.
- Written after the start is over (`started`), one entry at a time, each in a turn of its own.
- **A new build never reads an old entry**: BUILD is made from the content of the files (`tools/web-version.mjs`). A page without it has no store. Caches of other builds of the same page are deleted when the first entry of this one is written.
- Limits: 64 MB for a page, 256 MB for all pages of an address, and never more than a tenth of what the browser says there is. The page that was not visited for longest goes first.
- Private windows, full disks, a browser that never answers: every step may fail, and then nothing is kept. `BONES_KEPT=0` in the address switches it off.

## Natively
Files in the folder for caches of the system (`~/.cache/bones`, `~/Library/Caches/bones`, `%LOCALAPPDATA%\bones`), a folder for each program, named by its path, size and time of change: another build is another folder. Written by a thread of its own, beside the old file and then put in its place. Only games with a window keep things: tools, tests and pictures (`BONES_HEADLESS=1`) make everything, so that a store never hides a fault. `tools/dev.sh` switches it off, for there the code changes under a program that stays. `BONES_KEPT=DIR` or `0` decides otherwise.

## A field forgotten
A `Cast` has some twenty kinds of parts. Each is taken apart completely when it is written (`let Drape { h, long, … } = d`, without `..`), so a new field does not compile until somebody has thought of it, and a test writes, reads and writes every ready character and compares the bytes.

## Recipes that stand in code
Last, and only if it pays: the build runs the start of the game in Node, takes what it wanted to keep, and lays beside it what is worth its bytes on a line of 50 Mbit/s. The files' own rule decides.

## Files of others
Small commits of their own in `engine/figure`, `engine/foliage`, `engine/terrain`, `engine/water` (a new file `keep.blood` each), `engine/kit`, `engine/stage`, `engine/app`, `engine/plat`.
