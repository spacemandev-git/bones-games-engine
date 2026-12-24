# rhi: the host layer

The only package that talks to a machine: GPU, window, input, sound, files, saves and sockets. Games use it through `app` and `gfx`.
`host.blood` declares the calls. `native/*.c` answers them with wgpu-native and SDL3, `web/host.js` with WebGPU and the browser; a call added
to one is added to both. In a browser the game runs in a worker where that can be done ([how](../../docs/WEB_THREADS.md)): in `host.js` what touches
the document, the window or the canvas's element belongs into `face`, on the page; `play` runs in either place and reaches the page only through `page`,
whose stand-in in `serve` passes it on. `tools/fetch-native.sh` gets the libraries, `tools/test-host.sh` and `tools/test-web-host.mjs` test the two sides.

| System | GPU through | State |
| --- | --- | --- |
| macOS ARM64 | Metal | what Bones is made on |
| Linux ARM64 | Vulkan | runs; releases by `tools/pack.sh` start on glibc 2.31 and newer |
| Linux x86-64 | Vulkan | runs (`docs/LINUX.md`); a release by `tools/pack.sh` has not been tried there |
| Windows x64 | Vulkan | runs, tried on one PC (`docs/WINDOWS.md`); built on Linux |

wgpu-native 29.0.1.1 never names `CopyDst` in what a surface can do, though it works. Do not check for it.

## Browsers without WebGPU
`host.js` then fetches `webgl.js`, a device shaped like WebGPU's over WebGL2, and `wgsl.wasm`, which turns the shaders into its language
([wgsl](../wgsl/README.md)). Experimental. Nobody else loads them: 37 KB and 0.52 MB, together 211 KB with gzip. `?gpu=webgl2` in the address takes this way anywhere.
**Never make shaders from text that came from a player, a graft or a room.**

| | |
| --- | --- |
| Works, and looks the same: at most 1 step of 255 apart in the pictures compared | `sprite`, `ui`, `puppet`, and what a `kit` game draws without a 3D scene: `sprite_demo`, `puppet_demo`, `start_tiles`, every widget of `ui_demo` |
| Works, and looks nearly the same: 0.4 to 2 steps of 255 apart on average, from the list below | `gfx`, `sky`, `cast`, and still or gently moving `water`: `start_third`, `start_click`, `start_top`, `start_first`, `start_side`, `start_coop`, `start_split`, `start_party`; `start_world` too, which leaves out its meadow there |
| Says that it needs WebGPU, while it loads | forests and grass (`foliage`), clusters of triangles (`vgeo`), `fluid`, and textures baked from recipes (`mat`, and with it the decals of `kit`; those from your own pictures, `f.decals.picture`, work): `start_race`, `start_boat`, `start_flight`. Voxels (`start_blocks`) read more than 16 textures at once: they run on cards that allow more through WebGL2, as one from NVIDIA did, and say it on others, as Apple's |
| Tried in | Chromium 1248 on Linux, x86-64, NVIDIA, with keys, fingers and sound; Chromium 148 and the WebKit of Safari 27.3 on macOS, Apple GPU, the latter with keys, made-up fingers and sound; Safari in the simulator of iOS 27.2, without sound. In 3D: all eight starters above in Chromium, all but `start_coop` and `start_split` in both Safaris, `start_world` there before it had its meadow. **Not yet in Firefox or on a real phone** |

- **Left out in 3D**: grass, particles from the GPU (fire, smoke, dust, sparks; their lights stay), light that bounces (`Gi`), soft edges of the four samples in very bright places, some
  steps of fog and clouds. Lamps, shadows, clouds, fog, exposure and bloom are there.
- `caps().compute` is false there. A game that can do without a thing that needs it asks for it, as `ui_demo` and `start_world` do, and does not make that thing.
- The memory of the page may climb to 1.5 GB in the first seconds of `start_world`: much for a phone.
- Only those compute shaders run in which each invocation writes one texel, the one with its own number: they are drawn. The others count as **owed**, below.
  `gfx` and `sky` have a second text for each of theirs that does more (`twins.blood`). `const WEBGL2` in a shader with `gfx.PRELUDE` is true there.
- Asking for other compute work is no fault: what it would have written counts as owed. The first draw that reads such a thing, or whose shader cannot be translated,
  ends the game with a sentence for the player, "This game needs WebGPU, …", and names shader, line and reason on the console. A buffer with `BUF_STORAGE` and
  `BUF_INDIRECT` ends it when it is made, before the first picture. It never shows a black picture instead.
- Shaders are translated when their pipeline is made, a few milliseconds each. Compressed textures, storage buffers bound from their middle and GPU times are missing.
- A browser that has `navigator.gpu` but no adapter is asked ten times, 2.3 seconds in all; the two files are fetched after the second refusal.
- `node tools/test/webgl.mjs GAME` compares the same frame of a build both ways: slowly at first, so that both build the world in the same frame of the game, or waves and
  clouds would be moments apart. `tools/test-web-host.mjs "without WebGPU"` tests the way itself, and
  `tools/test.sh webgl` starts every starter this way: a new one has to run, or to say that it needs WebGPU.

Speed at 1920x1080: medians of three runs, both ways in turn, in Chromium on Linux, x86-64, 24 cores, NVIDIA. **The machine was busy with other work** (load 25 to 55),
so compare the two ways, not these numbers with another machine's.

| | WebGPU: frames per second | WebGL2 | WebGPU: seconds until the world stands | WebGL2 |
| --- | --- | --- | --- | --- |
| `start_third` | 60 | 49 (41 to 59) | 4.0 | 3.6 |
| `start_click` | 60 | 57 (39 to 60) | 5.1 | 3.8 |
| `start_top` | 60 | 60 | 4.9 | 2.9 |
| `start_first` | 60 | 59 (54 to 60) | 3.5 | 3.5 |
| `start_side` | 60 | 59 (56 to 60) | 4.3 | 5.0 |
| `start_world` | 60 (37 to 60) | 59 (55 to 59) | 3.4 | 3.9 |

- Measured before `start_world` had its meadow. Frames were counted behind the title, once the world stood. The screen allows 60, so a WebGPU game may have more to spare than the table shows.
- Single starts took 2 to 10 seconds in both ways, without the download and with shaders that the driver knew: too far apart to call one of them faster. The first start
  ever compiles them all: 33 seconds once in `start_coop` over WebGL2, 39 once in `start_side` over WebGPU, on that machine under more load (70 to 80).

## Gamepads
`Plat.gamepad(i, …)` gives six axes and fifteen buttons of pad 0 to 7, in the same order for every make. `pad_info` tells name, maker, family and what the pad can, `pad_raw` its numbers as the device sends them, `pad_map` lays a map over those, `pad_motion` reads its sensors, `pad_rumble` runs four motors, `pad_light` colour and number. `app.Pads` is the comfortable way. A run without a window sees no device unless `BONES_PADS=1`; [docs/CONTROLLERS.md](../../docs/CONTROLLERS.md) says what was tried.

## Compressed textures
`Format.BC1` to `BC7`, `ASTC4`, `ASTC6`, `ASTC8`, `ETC2_*` and `EAC_*`, plain and `_SRGB`, are optional: `caps().bc`, `.astc` and `.etc2` say which a card has, and
`caps().holds(format)` asks for one. Desktops have BC, Apple devices ASTC (new Macs both), phones ASTC and ETC2. `write_blocks` uploads them. Sides must be multiples of the block, 4, 6 or 8;
a copy between textures takes whole blocks even where a mip is smaller. They cannot be drawn into. [press](../press/README.md) makes and loads them.

## When pipelines are compiled
Games call `rhi.pipeline` and `rhi.compute` and get a handle at once; no call says when the compiler runs. Each host decides that alone:

| | made | compiled | meanwhile |
| --- | --- | --- | --- |
| native | description checked | at once; with `BONES_LAZY=1`, which the tools set, when a pass first uses it (`pipe_of` in `gpu.c`) | that frame waits |
| browser | by the browser, side by side in the background; at once when its layout comes from the shader | before the first submit that uses it; WebKit again at the first draw | that submit waits and all that follows it (`late` in `host.js`); the old picture stays and no frame starts until the GPU is done (`settle`) |

The two are the same idea at the same places, where a handle is made and where a pass uses it (`PipeRec` and `pipe_of` in `gpu.c`, `pipeline` and `case 2` of `encode`
in `host.js`), but answer different needs: tools that draw one thing want nothing compiled that is not used, a visitor wants everything soon. So `BONES_LAZY` does
nothing in a browser, and natively nothing is compiled in the background. In a browser a tool's `link.hold` stops the frames too, apart from `settle`.

## Parts of a shader for later
A branch that is never taken still slows a large shader: the compiler plans its registers for the whole. What stands between a line `//#more` and a line `//#end` is therefore left out (blank lines take its place) until somebody calls `rhi.more()`, once and for all. From then on new shaders have everything, and each older pipeline is made again when it is next used. `gfx` does this for lights with a shape.

A shader with a line `//#later` holds what a picture can do without for a moment: an explosion's flash, glass, the leaves of plants, the sea from below. With names after it, `//#later star bolt`, that goes for these entry points only (for a pipeline with a fragment shader, that one's). In Chrome no picture waits for such a pipeline. It is made after those that a picture cannot do without, and until all marked ones of its shader are there, what is drawn with them is left out: plants fill the depth with one pipeline and are lit with another, and half of that would be a hole. So never mark what is drawn once and then kept, a picture in an atlas or a cached shadow. A submit that holds nothing but compute work with marked pipelines goes apart: it is sent when they are ready, and what comes after it does not wait. What it reads must not be written again meanwhile, and what it fills is empty until then. While a game starts, `bones.busy()` is true as long as a picture still lacks something, so a page around the game can keep its cover until the whole one stands. Safari and Firefox stand still or wait while they compile, so there, natively and with `BONES_WHOLE=1` in the address, for pictures to compare, everything is drawn from the start.

In Chrome the pipelines come in this order: what a submit cannot do without, at once; what it can; the others, when the first picture stands; and the marked ones that nothing asked for, when the game runs. A game that builds its world in one long frame gets the others during it.

## Windows
[docs/WINDOWS.md](../../docs/WINDOWS.md) tells how a game is built for Windows, what a player needs, and what was tried. For work on this package:

- wgpu-native is linked in, SDL is `SDL3.dll`, and `windows: Link` in `package.blood` names the libraries. The development link (`link.c`) is off there.
- Vulkan only (`bones_gpu_instance` in `gpu.c`): on Direct3D 12 the older shader compiler refuses some of the engine's compute shaders. `BONES_BACKEND=dx12` tries it.
- Blood gives every program a manifest that makes UTF-8 the code page, so names of files need no wide characters. Paths come with `/` and with `\`.
- Not done: building on Windows itself (Visual Studio Build Tools, clang, and Git Bash for `tools/*.sh`), and `blood test engine/net` there.
