# Browser builds and releases

```sh
tools/build-web.sh my_game                         # build/web/my_game: game.wasm, host.js, index.html and the game's assets
node tools/web-shot.mjs my_game build/web.png 60   # 60 frames in headless Chromium; must print "gpuErrors":0
tools/pack.sh my_game "My Game"                    # build/release/my_game: an app, web/, a zip of it, and size.txt
```

The build leaves out what no file of the game names: castles, cars, FBX and so on (`node tools/wasm/held.mjs --why my_game`). A level that names one later needs a new build; until then the log says what is missing.

To play it yourself: `python3 -m http.server -d build/web/my_game 8000`, then open http://localhost:8000. Opening `index.html` as a file does not work: browsers refuse to load wasm that way.

A game begins on Low in a browser and climbs within seconds where the machine has time to spare (`app.Quality`). Look at every quality, for many players stay on Low: `BONES_QUALITY=0 tools/shot.sh my_game build/low.png 90`, to 3 for Ultra; the same word works in the address. `node tools/quality-trial.mjs my_game` prints how it climbs and falls in Chromium while the graphics card and the processor are kept busy.

## What differs from native

| | Browser |
| --- | --- |
| Threads | up to four where the page may share memory, else one, with the same results. Plan for one: move long generation to `init`, make it smaller, or bake it |
| Files | fetched beside `index.html`; put them in `games/NAME/assets`. Saves go to the browser's local storage |
| Settings | URL parameters instead of environment variables: `?SEED=4` for `app.env("SEED")` |
| Sound | starts after the first key, click or touch, as browsers require |
| Network | WebSocket through a relay, or WebRTC straight to the other player, instead of UDP |
| Clock | `std.perf.now_ns()` is always 0; `plat.Plat.now_ms()` works in both, in steps of 0.1 ms. For measuring only, never in rules |
| GPU | 8 storage buffers per stage, 4 bind groups, no 64-bit, no subgroups, no hardware ray tracing |

Rules give the same bits in both, so a replay recorded natively checks in the browser: `tools/play.sh NAME check FILE web`.

## Browsers without WebGPU

**A plainly started Chromium has no WebGPU.** For a picture take `tools/bones screenshot NAME --web` or `node tools/web-shot.mjs NAME out.png`; in a test of your own, `launch` from `tools/browser.mjs`. `await launch()` has WebGPU, `await launch(true)` has WebGL2 on the graphics card, `await launch('software')` has no graphics card.

Without WebGPU Bones draws through WebGL2, by itself; this is experimental. All starters and show games play. Look at yours with `?gpu=webgl2` in the address, and with `?gpu=software` as on a machine without a graphics card.

- **Left out by itself**, with one line in the log that begins "without WebGPU": grass and flowers of `foliage` (what `cover` grows in a scene stays), particles of `vfx` (their lights stay), spray, `fluid`, bounced light (`gi`).
- **A game with compute shaders of its own** asks `rhi.caps().compute` first and does without them; if it draws what they would have made, it ends with "This game needs WebGPU".
- **Without a graphics card** light, shadows, clouds, water and distant models get plainer by themselves. More: [engine/rhi](../../../engine/rhi/README.md#browsers-without-webgpu).

What a kind of game costs, in pictures a second (seconds to the first picture), at 1280x720 on an M4 with ten cores, Chromium 1259 without a window:

| What it draws | Game | WebGPU | WebGL2 on the card | Processor alone |
| --- | --- | --- | --- | --- |
| 2D tiles and sprites | `start_tiles` | 1060 (0.3) | 627 (0.2) | about 30 (1.8) |
| a small lit scene | `starter` | 146 (1.3) | 82 (1.1) | 14 (17) |
| voxels | `start_blocks` | 185 (2.8) | 76 (1.5) | 12 (19) |
| rooms and lamps | `start_first` | 225 (0.7) | 70 (1.0) | 8.6 (13) |
| from above, many figures | `start_top` | 242 (0.8) | 70 (1.2) | 8.9 (9.6) |
| a village with people | `start_third` | 172 (1.1) | 47 (1.4) | 6.0 (10) |
| a wide land | `start_world` | 132 (1.0) | 69 (1.2) | 6.9 (8.5) |
| the sea | `start_boat` | 90 (2.1) | 46 (2.1) | 5.8 (21) |
| a forest | `start_race` | 170 (2.0) | 75 (1.9) | 5.6 (20) |
| two cameras | `start_split` | 143 (1.2) | 41 (3.2) | 3.2 (13) |

- The first two ways at High and free of the screen's 60 beats; the last with automatic quality, which draws a quarter of the width there. Single runs; the processor alone swings by a third from run to run, `start_tiles` from 13 to 42.
- Measured before the levels of the starters had `cover`. The grass of `foliage` is in the first column only. A game that takes under 60 through WebGL2 at High is given less by `app.Quality`.
- For a machine without a graphics card, a 2D game is the honest choice. In 3D: few models, few triangles, one camera.
- Yours: `tools/build-web.sh NAME`, then `node tools/web-paths.mjs NAME --table`. The first two columns above: `--paths=webgpu,webgl2 --free --query=BONES_QUALITY=2`.

## The next visit

`kit` and `stage` keep in the browser what took long to make, and find it at the player's next visit: people, land from `kit.land_from`, models from recipes, ground materials. Nothing to do. For work of your own `app.recall` and `app.keep` ([kept](../../../engine/kept/README.md#the-next-visit)). `BONES_KEPT=0` in the address switches it off, for instance to measure a start that makes everything. A new build finds nothing of an old one.

## Hosting

Publish the whole folder, `fonts/` too: letters that the build found no use for lie there and are fetched when they are drawn after all.

Any static host will do. All paths are relative, so a sub-folder works. Requirements: https (or localhost), and compression, which more than halves the wasm. Let it send `.wasm` as `application/wasm`: with another name the game starts too, but Chrome compiles it anew at every visit.
No special headers are needed. For threads the page must be isolated: `isolate.js`, which lies beside the game, sees to that from the second visit on; or send `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: require-corp`. On itch.io switch on "SharedArrayBuffer support". Without them the game runs on one thread.

## Size

An empty lit game is about 0.6 MB of wasm; every package adds to it. The game in [frame.md](frame.md) with physics, sky, models, effects, sound and a HUD is 3 MB. `size.txt` from `tools/pack.sh` lists every part.

## Before you call it done

1. `tools/bones screenshot NAME --web` beside the native picture: same light, same colours, same things in it.
2. `gpuErrors` is 0.
3. Load it once with an empty cache: how long is the first picture away? Browsers compile shaders on first use.
4. This project has tried games most in Chromium, some in Firefox and in Safari on a Mac, none on a real phone. Say so, and ask the user to try them.
