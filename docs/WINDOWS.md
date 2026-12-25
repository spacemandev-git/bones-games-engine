# Bones on Windows

Games run on 64-bit Windows through Vulkan (wgpu-native) and SDL3. This is new and was tried on one PC only:

| Card | Processor | Driver | System |
| --- | --- | --- | --- |
| RTX 5080 | Ryzen 7 5800X | NVIDIA 617.42 and 621.47 | Windows 10 22H2, 64 GB |

There is no Bones for Windows to install yet: games are built for it on Linux. Building on Windows itself works for a first game, by hand: see below.

## What a player needs

- Windows 10 from version 1903, or Windows 11 (not tried).
- A processor with AVX2: Intel from 2013, AMD from 2015.
- A graphics driver with Vulkan. The newest one from NVIDIA, AMD or Intel brings it. Without Vulkan the game says so and ends.
- Microsoft's Visual C++ runtime, which many games have installed already. If Windows says that `VCRUNTIME140.dll` is missing,
  [this installer](https://aka.ms/vs/17/release/vc_redist.x64.exe) brings it.

Games are not signed, so Windows may say that it protected the PC: "More info", then "Run anyway", and only
for a game that came from its own page; the README in the zip says so to players. Saves are in `%APPDATA%\bones`.

## Build a game for Windows

On Linux, with Clang, LLD and the parts of [docs/LINUX.md](LINUX.md), and Microsoft's headers and libraries from
[xwin](https://github.com/Jake-Shadle/xwin), whose licence you accept:

    tools/fetch-native.sh windows
    xwin --accept-license splat --output SDK
    export INCLUDE="SDK/crt/include;SDK/sdk/include/ucrt;SDK/sdk/include/um;SDK/sdk/include/shared"      # full paths in place of SDK
    export LIB="SDK/crt/lib/x86_64;SDK/sdk/lib/ucrt/x86_64;SDK/sdk/lib/um/x86_64"
    tools/blood build starter.main --target x86_64-pc-windows-msvc -o build/starter.exe
    tools/pack.sh starter "My first game" windows                                                        # a zip for players

A program started by hand needs `engine/plat/third_party/sdl3/windows/lib/SDL3.dll` beside it. The zip holds that file, the assets, the
licences and a README; the program in it opens no console, and has its name and `games/GAME/icon.png` as its icon.

Settings from the environment work as elsewhere; in PowerShell: `$env:BONES_HEADLESS = 1; $env:BONES_FRAMES = 60; $env:BONES_SHOT = 'out.png'; .\starter.exe`.

## Build on Windows itself

Tried with `starter` alone, on a PC without Visual Studio and without administrator rights. Everything is a folder that you unpack:

- Blood 0.0.22, the Windows archive of its [release](https://github.com/anomalyco/blood/releases). Blood calls its Windows version experimental.
- Clang, `lld-link` and `wasm-ld`: `clang+llvm-23.1.7-x86_64-pc-windows-msvc.tar.xz` from [LLVM](https://github.com/llvm/llvm-project/releases). The `tar` of Windows 10 cannot open it; we unpacked it on Linux.
- Microsoft's headers and libraries, the `SDK` folder of xwin from above. We copied the one made on Linux.
- [Portable Git](https://git-scm.com/download/win), which brings `sh`, and [Node](https://nodejs.org).

In PowerShell, in a clone made with `git clone -c core.autocrlf=false`:

    $env:Path = "BLOOD\bin;LLVM\bin;NODE;GIT\cmd;GIT\usr\bin;$env:Path"                  # full paths in place of the big words
    $env:INCLUDE = "SDK\crt\include;SDK\sdk\include\ucrt;SDK\sdk\include\um;SDK\sdk\include\shared"
    $env:LIB = "SDK\crt\lib\x86_64;SDK\sdk\lib\ucrt\x86_64;SDK\sdk\lib\um\x86_64"
    sh tools/fetch-native.sh windows                                                      # wgpu-native and SDL3, 21 s
    blood pkg fetch
    blood check starter.main
    blood build starter.main --release -o build/starter.exe

For the browser, `sh tools/build-web.sh starter` stops at the linker: Blood gets `tools/wasm-ld.sh` as its linker, and Windows starts programs only, no scripts. With a small
program in its place, made for this trial and not part of Bones, that starts `sh` with the script, the build went to its end. It has no `game.threads.wasm`, so the game runs on one thread:
`tools/wasm-ld-threads.sh` did not understand how Blood calls the linker there. We did not open that game in a browser.

| On the PC above, with 10 of its 16 threads | |
| --- | --- |
| `blood pkg fetch` | 25 s |
| `blood check starter.main`, the first time | 45 s |
| `blood build starter.main --release`, the first time | 29 s |
| `sh tools/build-web.sh starter`, with that program, the second time, on 6 threads | 38 s |

Frame 180 of that `starter.exe` is the same picture, bit for bit, as from the program built on Linux.
There is no `flock` here, so `tools/blood` does not limit how many compilers run at once. The tests and the other tools were not tried.

## What was tried

With programs built on Linux. Games named here that are not in `games/` are in [v0.4.0](https://github.com/spacemandev-git/bones-games-engine/tree/v0.4.0/games). In a window, on one screen of 3840x2160 with its scale at 125 %:

- `starter` took sizes from 300x190 to the whole screen, 40 sizes in one second, being minimised and brought back, maximised, and losing
  the focus, and showed a right picture each time. A key held for a second (sent by a test, not by a hand) moved the ranger. It closed in under a second, and in one and a half while it still loaded.
- `starter` and `rally` kept the 60 frames a second of the screen, in a window of 1280x720.
- Bones after 0.4.0, on 24 December 2026: `starter` and `show_sprites` went through seven sizes and 40 more in a second, lay minimised for eight seconds and came back. They kept
  about 60 frames a second all the time, also minimised, with 3 to 13 % of one processor thread, and their memory stayed the same. They closed in 0.15 s, also when minimised
  from the start, and in 0.6 to 1.1 s while they still loaded.

Without a window:

- `starter`, `mixer_demo`, `logic_demo`, `start_tiles`, `rally`, `terrain_demo` and `vfx_demo` ran 120 frames without a graphics error, and their
  pictures look right. Scenes of the trailer were filmed in 4K with `lantern_demo`, `foliage_demo` and `globe_demo`.
- `rally` at its default size took 1.6 ms of the graphics card a frame (median), while other programs were at work beside it.
- The first start of `starter` took 16 s, because its shaders are compiled then; the next ones took 2 s.
- Assets are found when a game is started from another folder. Pictures and saves work in folders with accents and Japanese letters in their
  names, and a save was there after a restart.
- `mixer_demo` wrote its sound to a file.
- Two players of `net_demo` on the same PC stayed equal over 900 ticks with bad lines played, by UDP and through the relay. Windows did not
  ask about its firewall, since both listened on 127.0.0.1 only.
- Two copies of `dogfight` on the same PC found each other and ended four matches with the same score. When the first one closed, the other went on as the host.
- With Vulkan switched off, a game says that it needs a driver with Vulkan, and ends.
- Packed zips of `show_sprites`, `start_third` and `show_isle`: unpacked elsewhere and started from another folder, they find their assets. In 0.4.0 they did not: `show_sprites`
  was black and `start_third` had no village, because a game asks for `games/NAME/assets/FILE` and the zip holds `FILE` beside the program.

Whole frames at 1920x1080 without a window, so without waiting for the screen; 600 frames, the median of three runs, the versions in turn:

| Milliseconds a frame | 0.4.0 | after it, 24 December 2026 |
| --- | --- | --- |
| `starter` | 2.28 | 2.22 |
| `rally`, its title | 3.70 | 3.63 |
| `show_isle` | 1.10 | 1.08 |
| `show_sprites` | 0.61 | 0.50 |
| `dogfight` | not there yet | 2.35 |

The first start of `dogfight` took 40 s, the next one 2 s: the driver compiles its shaders once and keeps them.

## Direct3D 12

`BONES_BACKEND=dx12` starts a game on Direct3D 12, only to try it: the two games tried there showed no picture. wgpu-native hands the shaders to the
old compiler that comes with Windows, which refuses some of the engine's compute shaders (`error X3511`,
`X3500`). `BONES_BACKEND=vulkan` is the normal way; both settings name the card and its driver at the start.

## Not tried

- Mouse, keyboard layouts, and screens faster than 60 pictures a second. The engine has no full screen of its own.
- What Windows says when the Visual C++ runtime is missing.
- Gamepads, several screens, and what a loudspeaker sounds like: the sound output of the PC opened (WASAPI, 48000 Hz) and played silence at the right pace.
- The default folder for saves.
- A server for many. `market_server` stops at its start with `signal unsupported on Windows`: `realm` waits for the signals of the system, which Blood does not have there.
- Cards from AMD and Intel, laptops with two cards, and Windows 11.
- Playing between two computers.
- On Windows itself: the tests, `tools/pack.sh`, `tools/dev.sh`, `tools/bones` and live editing.
