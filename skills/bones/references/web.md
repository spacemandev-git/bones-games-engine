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
Bones then draws through WebGL2, by itself; this is experimental. All starters and show games play. Look at yours with `?gpu=webgl2` in the address, and with `?gpu=software` as on a machine without a graphics card.
- **Left out by itself**, with one line in the log that begins "without WebGPU": grass and flowers, particles of `vfx` (their lights stay), spray, `fluid`, bounced light (`gi`).
- **A game with compute shaders of its own** asks `rhi.caps().compute` first and does without them; if it draws what they would have made, it ends with "This game needs WebGPU".
- **Without a graphics card** 3D starters show 4 to 13 pictures a second, the first after 8 to 22 seconds; only 2D games reach 30. Light, shadows, clouds, water and distant models get plainer there by themselves.
- `node tools/web-paths.mjs GAME` measures a build all three ways. More: [engine/rhi](../../../engine/rhi/README.md#browsers-without-webgpu).

## Hosting

Any static host will do. All paths are relative, so a sub-folder works. Requirements: https (or localhost), and compression, which more than halves the wasm. Let it send `.wasm` as `application/wasm`: with another name the game starts too, but Chrome compiles it anew at every visit.
No special headers are needed. For threads the page must be isolated: `isolate.js`, which lies beside the game, sees to that from the second visit on; or send `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: require-corp`. On itch.io switch on "SharedArrayBuffer support". Without them the game runs on one thread.

## Size

An empty lit game is about 0.6 MB of wasm; every package adds to it. The game in [frame.md](frame.md) with physics, sky, models, effects, sound and a HUD is 3 MB. `size.txt` from `tools/pack.sh` lists every part.

## Before you call it done

1. `tools/bones screenshot NAME --web` beside the native picture: same light, same colours, same things in it.
2. `gpuErrors` is 0.
3. Load it once with an empty cache: how long is the first picture away? Browsers compile shaders on first use.
4. This project has tried games most in Chromium, some in Firefox and in Safari on a Mac, none on a real phone. Say so, and ask the user to try them.
