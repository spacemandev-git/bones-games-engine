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
