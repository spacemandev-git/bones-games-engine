# Last checks on a Mac, for 0.6.0

Mac mini, 10 cores, 25 December 2026, state **ae6b179b** (`join/0.5.1`). macOS 26.2 (25C56), Blood 0.0.23, Playwright 1.60.0 with WebKit 26.4 (2287) and Chromium 1259 (not the 1223 that belongs to it), the system's WebKit 21623.1.14 (Safari 26.2).
Nothing found that should stop the release.

| Check | Result |
| --- | --- |
| `notes/bake.sh` | 100 of 100 files the same as on x86-64 at ae6b179b (`notes/bake-mac.txt`, and `notes/bake-x86.txt` of `r2/site-demos` 92e15bd4). Only `tree_stump` is another than in the list of 992da140: its recipe was changed (3dd10b79) |
| `build-site.sh --demos`, `site.mjs` | `garden.scene: 22 recipes, 66 KB`, no line of `bake.sh`, 77 s; all cases pass, with the 9 layouts and 3 demo cases in WebKit |
| `BROWSER=webkit test-web-host.mjs` | **not passed, and cannot be here**: this WebKit has no `navigator.gpu`. The run was stopped by hand, see 1. The five cases of the way without WebGPU pass |
| `test.sh gfx gputest kit figure cast mixer terrain check --fresh` | 781 of 781 tests and `check`, Metal, 130 s |

## In place of the host suite
- **WebGPU in Safari's engine**: `swift tools/test/safari.swift build/site-out --visits=2`: all five demos, both visits, 58 to 60 frames a second, no GPU error. One thread also on the second visit: this is the WebKit whose fault with shared memory `host.js` looks for (`docs/WEB_THREADS.md`).
- **WebGL2 in the same engine** (`--query=gpu=webgl2`, `wgsl.wasm` and `webgl.js` laid into each folder): all five draw, 35 (`show_worlds`) to 60 frames a second.
- **Last Post by the button of the site in WebKit 26.4**, desk and phone: live through WebGL2, 60 frames a second.
- **The general cases of the host suite through WebGL2**, with a throwaway copy that serves `wgsl.wasm` from the start, on the page: 65 pass in WebKit. 18 fail there and in a Chromium whose `navigator.gpu` was taken away, for they ask for WebGPU. What fails in WebKit alone: 2, 3 and 4 below, and four cases that count which files are fetched or serve no `wgsl.wasm`.

## The demos as they are committed (50419d9c)
Engine, tools and games are the same there as in ae6b179b. The site made from those files: 9 layouts and the 2 phone cases in WebKit pass, and all five demos run in the system's WebKit at 60 frames a second without a GPU error.
Beside the demos built here from the same source: the baked garden, `host.js` and the games for several threads are the same byte for byte; four of the five games for one thread differ by 7 to 45 bytes in length. Why was not looked into.

## Found, none of it new enough or large enough to wait for
1. **The host suite hangs in a browser without WebGPU.** `a frame has the time of its picture`: the callback throws, its promise never ends, and nothing after it runs. A limit of time for each case in `visit` would mend it.
2. **WebKit leaves the canvas as it was when a frame brings its picture by `blitFramebuffer` and holds no draw call.** Shown with plain WebGL2, without Bones. `copyTextureToTexture` to `screen` in `engine/rhi/web/webgl.js` does that, in 0.5.0 too. Every game draws something in each frame, so no demo shows it; the host test of sharpness does (a black page). A `clear` of the canvas just before the blit mended it in the plain page; not tried in the engine.
3. **A packed page in WebKit whose `game.wasm` breaks off halfway says "TypeError: Load failed"** and not "The game could not be loaded …": the pattern in `tools/pack.html:22` wants `Load failed` at the very beginning. The same pattern was in 0.5.0.
4. `a direct line that had too much to carry`: "no line" in WebKit without a window. Not looked into; WebKit keeps away from loopback (`tools/test/rtc.mjs`).
5. On a phone `show_isle` first shows the keys (W A S D, Space) and speaks of thumbs only after the first touch.

## The pictures
Looked at: the whole page in WebKit at 320, 390, 750x342, 820 and 1440 wide, most of it at 1180, all 35 pictures of the demo cases, and those of the runs above. Nothing cut off, overlapping, empty or in a wrong colour.
Not looked at one by one: 360, 430 and 568x320, and the layouts in Chromium; the test found nothing in them. The foot says 0.5.0, as it must before `minor`.

## Not tested
The WebGPU cases of the host suite in any WebKit; a worker in WebKit; the Safari app itself; a phone; direct lines between WebKit and a game; sound by ear; speed (the numbers above are single runs).
