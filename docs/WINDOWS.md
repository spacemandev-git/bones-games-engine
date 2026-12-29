# Bones on Windows

Games run on 64-bit Windows through Vulkan (wgpu-native) and SDL3. This is new. We tried it on two PCs:

| Card | Processor | Driver | System |
| --- | --- | --- | --- |
| RTX 5080 | Ryzen 7 5800X | NVIDIA 617.42 and 621.47 | Windows 10 22H2, 64 GB |
| Radeon RX 6600M | Ryzen 9 6900HX | AMD 32.0.21030.2001 | Windows 11 Pro 26H2, 64 GB |

**Windows 11 works, as a user reports** ([issue 7](https://github.com/spacemandev-git/bones-games-engine/issues/7), 27 December 2026). They built and ran 0.6.0 (`5919a5b`) there, and no step needed Linux:
Windows 11 26H2, Ryzen 7 9800X3D, 32 GB, RTX 5080 with driver 610.88, a screen of 144 Hz, Blood 0.0.23. `starter` gave the same picture twice, bit for bit, and a small game of their own ran smoothly in a window.
3044 of 3045 tests of packages and 18 of 20 suites passed. The three tests that failed were mended after 0.8, see [below](#screens-faster-than-60-hz-and-the-shell-of-git); nobody has run them again on that PC yet.

There is no Bones for Windows to install yet: games are built for it on Linux. Bones can also be built and tested on Windows itself, by hand: see below. Live editing and the tools that play a game do not work there; those that make pictures, sprites and models do, since 0.6.0.

## What a player needs

- Windows 10 from version 1903, or Windows 11.
- A processor with AVX2: Intel from 2013, AMD from 2015.
- A graphics driver with Vulkan. The newest one from NVIDIA, AMD or Intel brings it. Without Vulkan the game says so and ends.
- For [films](../engine/video/README.md#what-plays-where): nothing on most PCs. Windows N and KN need Microsoft's "Media Feature Pack", from the settings under optional features. Without it the game runs, and leaves its films out.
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

Tried on a PC without Visual Studio and without administrator rights. Everything is a folder that you unpack:

- Blood 0.0.26, the Windows archive of its [release](https://github.com/anomalyco/blood/releases). Blood calls its Windows version experimental.
- Clang, `lld-link` and `wasm-ld`: `clang+llvm-23.1.7-x86_64-pc-windows-msvc.tar.xz` from [LLVM](https://github.com/llvm/llvm-project/releases). The `tar` of Windows 10 cannot open it; we unpacked it on Linux. That of Windows 11 can, the user of issue 7 reports: 47 s.
- Microsoft's headers and libraries, the `SDK` folder of xwin from above. We copied the one made on Linux. xwin has a program for Windows too, and the same user reports that `xwin --accept-license splat --output SDK` makes the folder there in 25 s (xwin 0.10.0).
- [Portable Git](https://git-scm.com/download/win), which brings `sh`, and [Node](https://nodejs.org).

In PowerShell, in a clone made with `git clone --depth 1 -c core.autocrlf=false`:

    $env:Path = "BLOOD\bin;LLVM\bin;NODE;GIT\cmd;GIT\usr\bin;$env:Path"                  # full paths in place of the big words
    $env:INCLUDE = "SDK\crt\include;SDK\sdk\include\ucrt;SDK\sdk\include\um;SDK\sdk\include\shared"
    $env:LIB = "SDK\crt\lib\x86_64;SDK\sdk\lib\ucrt\x86_64;SDK\sdk\lib\um\x86_64"
    $env:BLOOD_CACHE_MAX_GB = 40                                                          # above 10, its own limit, Blood deletes libraries that are still needed
    sh tools/fetch-native.sh                                                              # wgpu-native and SDL3, 21 s
    blood pkg fetch
    blood check starter.main
    blood build starter.main --release -o build/starter.exe
    sh tools/build-web.sh starter                                                         # the same game for browsers
    sh tools/test.sh                                                                      # the tests, see below

| On the PC above, with 10 of its 16 threads and Blood 0.0.22 | |
| --- | --- |
| `blood pkg fetch` | 25 s |
| `blood check starter.main`, the first time | 45 s |
| `blood build starter.main --release`, the first time | 29 s |
| `sh tools/build-web.sh starter`: the first time, while the tests ran beside it, and the second time | 3 min, 23 s |

Frame 180 of that `starter.exe` is the same picture, bit for bit, as from the program built on Linux.
There is no `flock` here, so `tools/blood` does not limit how many compilers run at once.

Windows starts programs only, no scripts. For the linker of browser builds `tools/linker.sh` makes a small program that starts the script; for the tests and for `tools/bones` `tools/windows.mjs` lets Node start
scripts with the shell of Git. Both do nothing on other systems. PowerShell does not start `tools/bones` itself: type `node tools/bones assets check FILE`. Up to 0.6.0 whatever needs the compiler ended there with `spawn ... tools\blood ENOENT`. A browser build has everything there, `game.threads.wasm` for several threads too.

### The tests on Windows

`sh tools/test.sh` runs what Windows can do and names the rest in its last line. **What it names there was left out; it has not passed.** On the PC above, on 24 December 2026, before 0.5.0 and with Blood 0.0.22, natively on the graphics card with Vulkan:

| What | Result | With 0.6.0 and Blood 0.0.23 | Before 0.7.0, 26 December 2026 |
| --- | --- | --- | --- |
| Tests of packages that draw: 48 of `recipes` `gi_test` `press_test` `fluid_tests`, 161 of `gputest` `vfx_test` `vgeo_test` | all passed | all passed: 247, of them 174 of `gputest` | all passed: 317, of them 241 of `gputest` |
| The C host, and the web host in Chrome with WebGPU, with WebGL2 and in a worker | all passed | all passed | all passed |
| `check` `lint` `docs` `tools` `graft` `rtc` `relay` `site` `snippets` `workgroup` `list` | all passed | all passed, and `letters` `font` `size` `bake` `styles` `world-data` too; one check of `relay` came half a second too late while other suites ran, and passed alone | all passed, and `share` `viewers` `graft-room` `pads` `threads` `same` `dogfight` too |
| Tests of packages that draw nothing: 2573 | 2542 passed; the other 31 are named below | 2796 of 2797 passed, see below | all passed: 2928 |
| `web-profile`, which measures time | too slow while the PC had much else to do, passed when it had less | passed | passed |
| `native`: a picture of every demo, on the graphics card | not noted | not noted | all 32 passed |
| `webgl` and `webgl2`: games in Chrome without WebGPU | not noted | not noted | all 20 games passed, and `webgl2` |
| `web`: a picture of every demo in Chrome | not noted | not noted | not run |

**The last column is of commit `9026ea49`. What changed after it was tested again with `a17a22cc`:** all that `tools/test.sh --changed` names passed there (1476 tests of packages, and suites such as `size`, `host` and `web-host`), and so did `native` and `webgl`. The other 209 tests, and `graft` `styles` `letters` `font` `share` `viewers` `graft-room` `threads`, were not repeated.
One change to the engine came later still, to `Batch.repaint`. Its own tests, those of the sides of a surface, ran on Windows with the release (`1698b38b`): 6 of 6 passed. The other suites were not run again for it.

The column of 0.6.0 is of 25 December 2026, on the same PC, with the state just before that release. The one test that failed there is of `ws`, `both sides can say goodbye, and ids are not used again`: twice in the full run, and in none of 61 runs alone; why is not known. Six others of `ws` passed only at the second try, for a server that lets the system pick its port did not always find one: that is mended since, and all 59 tests of `ws` passed there after it.

Of the 31, 25 were left out then; two of them, about the times of files, run again since 0.6.0, and 23 are left out now, see below. Four, of `sky_whales` and `frost_night`, did not link; one of `organs` compared a path as Unix writes it, and one of `residents` did not know two names that the shell of Git
always gives: these six are mended, and pass. Mended too: `size` (browser builds made on Windows lost files that a game names), `font` and `world-data`.

Left out, and why:

| Suites | Why Windows cannot run them |
| --- | --- |
| `bare` `hot-art` `kinds` `library` `make` `mcp` `playtest` `record` `tiers` `world` | They steer a native game through a Unix socket. Games for Windows do not have that door, so `tools/bones` cannot play, watch or test them |
| `realm` `zones`, and 14 tests of the package `realm` | The realm server does not run on Windows, see below |
| 2 tests of the package `ws` | When the other side resets a connection, Windows throws away what arrived and was not read yet; Unix still hands it out. A server on Windows (`tools/relay`) reads before it writes, so whoever hangs up is heard to the end. Whoever is reset is not always: of 300 members who broke off right behind their last word, about 220 were heard, and about 120 when words for them still lay unread on their side |
| 1 test of `realm_data` | It opens the folder of the realm server |
| 5 tests of `bench_run`, 1 of `record` | They start programs of others as on Unix and end them with its signals. `tools/bench`, `tools/players` and `tools/record` do not run on Windows |
| `net` | Its test is made of `fork` and signals. The suites `relay` and `rtc`, which use the same sockets, do run |

Smaller pieces inside suites that do run: the C tests of the native host leave out 5 of 35 cases (`fork`, links between files, that same socket, functions that the SDL3 of Windows does not
hand out), and the test of the plugin does not try a checkout of somebody else, for links to files need special rights there.

`web-profile` leaves out its case `a slow pass is the GPU`. That case overloads the graphics card on purpose, and Windows resets the driver when the card does not answer for about two seconds; every program then loses the card, and several resets within a minute can stop the PC.
It happened on 27 December 2026, three times in eight seconds, while this suite ran; it had passed in every run of the days before. Whether the load itself was the cause is not known: it is meant to take 60 ms a picture, and on Linux, with another card of NVIDIA, the case ran 20 times without a hang. `BONES_OVERLOAD=1 sh tools/test.sh --fresh web-profile` runs it all the same: only on a PC that nobody is using.

### Screens faster than 60 Hz, and the shell of Git

Three tests failed on the PC of issue 7 and passed on ours, for two reasons:

- **The shell of Git** gives `MSYSTEM` back to every program that is started without it, if it had it itself. A thinker ([RESIDENTS.md](RESIDENTS.md)) was therefore told one name more than it should be. Now it is not. The test always has the variable, wherever it is started.
- **A screen of 144 Hz.** `web-profile` and `web-host` counted in pictures of 60 Hz. The profiler for browsers had a fault too: it could take a slow game on a fast screen for a slower screen, and call it smooth. Both suites now try 60, 120, 144 and 165 Hz on any PC,
  with beats that the test makes up. Our screen has 60 Hz: on a real faster one nobody has run them since.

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

### A Radeon RX 6600M, with 0.9

A laptop card with 8 GB beside a small Radeon in the processor, 28 December 2026. Nobody was signed in at its screen, so no game had a window there.

- All twelve starters draw and end cleanly, with programs built on another PC. [Their times](PERFORMANCE.md#a-radeon-in-a-windows-pc-09).
- **The first start takes 5 to 18 s to the first picture**, for the driver compiles every shader; later ones 0.6 to 3 s.
- The card tests found three things, all mended: in Chrome the ground between grass and flowers flickered in every frame, noise in materials had a seam at the edge of its tile (Radeons divide 6 by 6 to a little under 1), and two tests asked for more than such a card can give.
- Still open: the soft shade under things that move trails them by one frame. It is faint; one sees it under a fast car.
- Chrome may take the small card of a PC with two. Without somebody signed in, a page with WebGPU stays empty on pictures of the browser; `bones.picture()` has the right one.
- While Bones was built there, the virus scanner of Windows used more of the processor than the compilers did.

## Direct3D 12 is not used

Vulkan is the default, and the way to play. `BONES_BACKEND=dx12` asks for Direct3D 12. The game first tries two small shaders there that need what the engine's own need. When they are refused, as with wgpu-native 29,
it says "Direct3D 12 cannot make some of the engine's shaders here: the game uses Vulkan instead", and does so. Only without Vulkan it stays with Direct3D 12, and says that parts of the picture will be missing.

What is refused: writing to one part of a vector whose number comes from data (`X3500`, `X3511`), by the old compiler that comes with Windows; and asking a texture that is written to how many layers it has (`X3013`),
which wgpu-native translates wrongly. Microsoft's newer compiler, `dxcompiler.dll` with 20.6 MB, makes the first and not the second (tried on 25 December 2026 with the one of Edge), so it is not shipped. Drawn with Direct3D 12 all the same, of the five demos of the web
site only the one in 2D, `show_sprites`, looked right there on 24 December 2026, and it too reported the error. In `show_isle` the hero and most of the village are missing, `dogfight` has a black sky and
black land, `show_worlds` loses its people. On Vulkan all five look right.
`BONES_BACKEND`, also as `vulkan`, names the card and its driver at the start.

## The realm server does not run on Windows

A server for many players (`engine/realm`) needs Linux or macOS. It waits for the signals of Unix, which Blood does not have on Windows (`signal unsupported on Windows`). It also
refuses a folder or a key that others on the machine can read, and Windows does not have the rights it asks for (`chmod 700`), so it refuses its own fresh folder too.

## Not tried

- Mouse and keyboard layouts. Screens faster than 60 pictures a second, but for what issue 7 reports of one with 144 Hz. The engine has no full screen of its own.
- What Windows says when the Visual C++ runtime is missing.
- Gamepads, several screens, and what a loudspeaker sounds like: the sound output of the PC opened (WASAPI, 48000 Hz) and played silence at the right pace.
- The default folder for saves.
- Cards from Intel.
- Playing between two computers.
- On Windows itself: `tools/dev.sh` and live editing. `tools/pack.sh` is: it packed all twelve starters there, with their baked light.
