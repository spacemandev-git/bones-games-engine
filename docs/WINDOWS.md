# Bones on Windows

Games run on 64-bit Windows through Vulkan (wgpu-native) and SDL3. This is new and was tried on one PC only:

| Card | Processor | Driver | System |
| --- | --- | --- | --- |
| RTX 5080 | Ryzen 7 5800X | NVIDIA 617.42 and 621.47 | Windows 10 22H2, 64 GB |

There is no Bones for Windows to install yet: games are built for it on Linux. Building on Windows itself has not been tried.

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

A program started by hand needs `engine/rhi/third_party/sdl3/windows/lib/SDL3.dll` beside it. The zip holds that file, the assets, the
licences and a README; the program in it opens no console, and has its name and `games/GAME/icon.png` as its icon.

Settings from the environment work as elsewhere; in PowerShell: `$env:BONES_HEADLESS = 1; $env:BONES_FRAMES = 60; $env:BONES_SHOT = 'out.png'; .\starter.exe`.

## What was tried

With programs built on Linux. Games named here that are not in `games/` are in [v0.4.0](https://github.com/spacemandev-git/bones-games-engine/tree/v0.4.0/games). In a window, on one screen of 3840x2160 with its scale at 125 %:

- `starter` took sizes from 300x190 to the whole screen, 40 sizes in one second, being minimised and brought back, maximised, and losing
  the focus, and showed a right picture each time. A key held for a second (sent by a test, not by a hand) moved the ranger. It closed in under a second, and in one and a half while it still loaded.
- `starter` and `rally` kept the 60 frames a second of the screen, in a window of 1280x720.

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
- With Vulkan switched off, a game says that it needs a driver with Vulkan, and ends.
- A packed zip: unpacked elsewhere, the game starts from it.

## Direct3D 12

`BONES_BACKEND=dx12` starts a game on Direct3D 12, only to try it: the two games tried there showed no picture. wgpu-native hands the shaders to the
old compiler that comes with Windows, which refuses some of the engine's compute shaders (`error X3511`,
`X3500`). `BONES_BACKEND=vulkan` is the normal way; both settings name the card and its driver at the start.

## Not tried

- Mouse, keyboard layouts, and screens faster than 60 pictures a second. The engine has no full screen of its own.
- What Windows says when the Visual C++ runtime is missing.
- Sound from a loudspeaker, gamepads, several screens.
- The default folder for saves.
- Cards from AMD and Intel, laptops with two cards, and Windows 11.
- Playing between two computers.
- Building on Windows, and the tools of this repository there (`tools/dev.sh`, `tools/bones`, live editing).
