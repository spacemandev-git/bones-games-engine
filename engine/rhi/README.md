# rhi: the host layer

The only package that talks to a machine: GPU, window, input, sound, files, saves and sockets. Games use it through `app` and `gfx`.
`host.blood` declares the calls. `native/*.c` answers them with wgpu-native and SDL3, `web/host.js` with WebGPU and the browser; a call added
to one is added to both. `tools/fetch-native.sh` gets the libraries, `tools/test-host.sh` and `tools/test-web-host.mjs` test the two sides.

| System | GPU through | State |
| --- | --- | --- |
| macOS ARM64 | Metal | what Bones is made on |
| Linux ARM64 | Vulkan | runs; releases by `tools/pack.sh` start on glibc 2.31 and newer |
| Linux x86-64 | Vulkan | runs (`docs/LINUX.md`); a release by `tools/pack.sh` has not been tried there |
| Windows x64 | Vulkan | runs, tried on one PC (`docs/WINDOWS.md`); built on Linux |

wgpu-native 29.0.1.1 never names `CopyDst` in what a surface can do, though it works. Do not check for it.

## Browsers without WebGPU
`host.js` then fetches `webgl.js`, a device shaped like WebGPU's over WebGL2, and `wgsl.wasm`, which turns the shaders into its language
([wgsl](../wgsl/README.md)). Experimental. Nobody else loads them: 27 KB and 0.48 MB, together 195 KB with gzip. `?gpu=webgl2` in the address takes this way anywhere.
**Never make shaders from text that came from a player, a graft or a room.**

| | |
| --- | --- |
| Works, and looks the same: at most 1 step of 255 apart in the pictures compared | `sprite`, `ui`, and what a `kit` game draws without a 3D scene: `sprite_demo`, `start_tiles`, every widget of `ui_demo` |
| Does not | `gfx` and all that builds on it: compute shaders and buffers or textures that shaders write do not exist there |
| Tried in | Chromium 1248 on Linux, x86-64, NVIDIA, with keys, fingers and sound; Chromium 148 and the WebKit of Safari 27.3 on macOS, Apple GPU, the latter with keys, made-up fingers and sound; Safari in the simulator of iOS 27.2, without sound. **Not yet in Firefox or on a real phone** |

- `caps().compute` is false there. A game that can do without its 3D scene asks for it, as `ui_demo` does.
- Asking for compute work is no fault: what it would have written counts as owed. The first draw that reads such a thing, or whose shader cannot be translated,
  ends the game with a sentence for the player, "This game needs WebGPU, …", and names shader, line and reason on the console. It never shows a black picture instead.
- Pipelines are translated when first drawn with, a few milliseconds each. Four samples a pixel become one. Compressed textures, one layer of an array as a
  texture, storage buffers bound from their middle and GPU times are missing.
- A browser that has `navigator.gpu` but no adapter is asked ten times, 2.3 seconds in all; the two files are fetched after the second refusal.
- `node tools/test/webgl.mjs GAME` compares one frame of a build both ways; `tools/test-web-host.mjs "without WebGPU"` tests the way itself.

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

## Windows
[docs/WINDOWS.md](../../docs/WINDOWS.md) tells how a game is built for Windows, what a player needs, and what was tried. For work on this package:

- wgpu-native is linked in, SDL is `SDL3.dll`, and `windows: Link` in `package.blood` names the libraries. The development link (`link.c`) is off there.
- Vulkan only (`bones_gpu_instance` in `gpu.c`): on Direct3D 12 the older shader compiler refuses some of the engine's compute shaders. `BONES_BACKEND=dx12` tries it.
- Blood gives every program a manifest that makes UTF-8 the code page, so names of files need no wide characters. Paths come with `/` and with `\`.
- Not done: building on Windows itself (Visual Studio Build Tools, clang, and Git Bash for `tools/*.sh`), and `blood test engine/net` there.
