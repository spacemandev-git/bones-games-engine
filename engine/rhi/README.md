# rhi: the host layer

The only package that talks to a machine: GPU, window, input, sound, files, saves and sockets. Games use it through `app` and `gfx`.
`host.blood` declares the calls. `native/*.c` answers them with wgpu-native and SDL3, `web/host.js` with WebGPU and the browser; a call added
to one is added to both. `tools/fetch-native.sh` gets the libraries, `tools/test-host.sh` and `tools/test-web-host.mjs` test the two sides.

| System | GPU through | State |
| --- | --- | --- |
| macOS ARM64 | Metal | what Bones is made on |
| Linux ARM64 | Vulkan | runs; releases by `tools/pack.sh` start on glibc 2.31 and newer |
| Linux x86-64 | Vulkan | runs (`docs/LINUX.md`); a release by `tools/pack.sh` has not been tried there |
| Windows x64 | Direct3D 12 or Vulkan | compiles and links from Linux; not run |

wgpu-native 29.0.1.1 never names `CopyDst` in what a surface can do, though it works. Do not check for it.

## When pipelines are compiled
Games call `rhi.pipeline` and `rhi.compute` and get a handle at once; no call says when the compiler runs. Each host decides that alone:

| | made | compiled | meanwhile |
| --- | --- | --- | --- |
| native | description checked | at once; with `BONES_LAZY=1`, which the tools set, when a pass first uses it (`pipe_of` in `gpu.c`) | that frame waits |
| browser | by the browser, at once | when the browser likes; WebKit again at the first draw (`fresh` in `host.js`) | the old picture stays and no frame runs until the GPU is done (`settle`) |

A host that compiles in the background belongs in the same two places: where a handle is made, and where a pass uses it (`case 2` of `submit`).
Whoever changes the browser's side takes `fresh`, `settle` and `behind` with it: they are one answer to the same question. A tool's `link.hold` stops
the frames too and must stay separate, and `step` of the tools counts frames, so a frame that waits for a pipeline must not run at all.

## Windows
Nobody has run Bones on Windows, and Blood calls its own support for it experimental. What is known:

- Done: sockets, random numbers and broadcast addresses in `net.c`, paths with a drive in `platform.c`, `windows: Link` in `package.blood`,
  and `tools/fetch-native.sh windows` (wgpu-native as a static library, SDL as `SDL3.dll`). The development link (`link.c`) is off there.
- `starter`, `mixer_demo` and `logic_demo` link into x64 programs of 10 MB on Linux ARM64. Those files were never started.
- The same sources built for Windows ARM64 ran under Wine 8 on Linux: UDP, a WebSocket, files with an accent in the name, saves, and
  `starter` in a window and without one, over Vulkan in software. That build had the C library linked in and a stand-in for
  `bcryptprimitives.dll`, both because of gaps in that Wine. Direct3D 12 did not start in Wine. Sound, gamepads and speed were not tried.

To build on Linux, with Microsoft's headers and libraries from [xwin](https://github.com/Jake-Shadle/xwin), whose licence you accept:

    tools/fetch-native.sh windows
    xwin --accept-license splat --output SDK
    export INCLUDE="SDK/crt/include;SDK/sdk/include/ucrt;SDK/sdk/include/um;SDK/sdk/include/shared"      # full paths in place of SDK
    export LIB="SDK/crt/lib/x86_64;SDK/sdk/lib/ucrt/x86_64;SDK/sdk/lib/um/x86_64"
    tools/blood build starter.main --target x86_64-pc-windows-msvc -o build/starter.exe

With a Windows 10 or 11 machine, try in this order, and write down what happens:

1. Put `engine/rhi/third_party/sdl3/windows/lib/SDL3.dll` beside `starter.exe` and start it. It needs AVX2 and the Visual C++ runtime.
2. `set BONES_HEADLESS=1`, `set BONES_FRAMES=60`, `set BONES_SHOT=out.png`: compare the picture with the one from Linux.
3. Resize, minimise, a second screen with another scale, a gamepad, sound (`mixer_demo`), a save that is there after a restart.
4. Build on Windows itself: Visual Studio Build Tools, clang, and Git Bash for `tools/*.sh`. Then `blood test engine/net`.
5. For a release, still to write: `tools/pack.sh` for Windows, an icon, and no console window (`ld_flags` with the windows subsystem).
