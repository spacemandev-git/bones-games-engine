# Bones on Windows

Games run on 64-bit Windows through Vulkan (wgpu-native) and SDL3. This is new. We tried it on two PCs:

| Card | Processor | Driver | System |
| --- | --- | --- | --- |
| RTX 5080 | Ryzen 7 5800X | NVIDIA 617.42 and 621.47 | Windows 10 22H2, 64 GB |
| Radeon RX 6600M | Ryzen 9 6900HX | AMD 32.0.21030.2001 | Windows 11 Pro 26H2, 64 GB |

**Windows 11 works, as a user reports** ([issue 7](https://github.com/spacemandev-git/bones-games-engine/issues/7), 27 December 2026). They built and ran 0.6.0 (`5919a5b`) there, and no step needed Linux:
Windows 11 26H2, Ryzen 7 9800X3D, 32 GB, RTX 5080 with driver 610.88, a screen of 144 Hz, Blood 0.0.23. `starter` gave the same picture twice, bit for bit, and a small game of their own ran smoothly in a window.
3044 of 3045 tests of packages and 18 of 20 suites passed. The three tests that failed were mended after 0.8, see [below](#screens-faster-than-60-hz-and-the-shell-of-git); nobody has run them again on that PC yet.

There is no Bones for Windows to install yet: games are built for it on Linux. Bones can also be built and tested on Windows itself, by hand: see below. Live editing does not work there. The tools do: those that play a game or look at one take its browser build there, see [the next part](#make-a-game-on-windows).

## What a player needs

- Windows 10 from version 1903, or Windows 11.
- A processor with AVX2: Intel from 2013, AMD from 2015.
- A graphics driver with Vulkan. The newest one from NVIDIA, AMD or Intel brings it. Without Vulkan the game says so and ends.
- For [films](../engine/video/README.md#what-plays-where): nothing on most PCs. Windows N and KN need Microsoft's "Media Feature Pack", from the settings under optional features. Without it the game runs, and leaves its films out.
- Microsoft's Visual C++ runtime, which many games have installed already. If Windows says that `VCRUNTIME140.dll` is missing,
  [this installer](https://aka.ms/vs/17/release/vc_redist.x64.exe) brings it.

Games are not signed, so Windows may say that it protected the PC: "More info", then "Run anyway", and only
for a game that came from its own page; the README in the zip says so to players. Saves are in `%APPDATA%\bones`.

## Make a game on Windows

This needs neither Microsoft's headers nor administrator rights: Blood, Clang with LLD, Portable Git and Node, as in the list [below](#build-on-windows-itself), and `npm ci` once in the clone. Edge, which every Windows has, is the browser. In PowerShell:

    node tools/bones new fox --kind tiles       # in the clone, or in any folder of your own, by the full path of tools/bones; the path may hold blanks
    node tools/bones go fox                     # check, tests, playtest and a picture; --web asks for nothing more here
    node tools/bones screenshot fox --play "hold D 2s"

Tools cannot play a program for Windows, for games open their link to tools as a Unix socket. So `go`, `playtest`, `screenshot`, `sheet`, `run`, `play`, `review` and `profile` take the browser build, and the tester plays in up to six pages at once, each with a browser
of its own and 0.7 GB for a small game: a playtest takes minutes where a native one takes seconds. The way that won last time is played first, so the next ones are shorter. `run NAME --window` asks for a program for Windows.

Without Microsoft's headers no test can be linked. `bones test` then lets the compiler run the tests itself. That is slower and stops a long test, for instance one that plays whole rounds. The answer names each test that it could not judge: such a test has not passed.
Where the headers are, all tests run as elsewhere once `sh tools/fetch-native.sh` has run.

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

- Blood 0.0.28, the Windows archive of its [release](https://github.com/anomalyco/blood/releases). Blood calls its Windows version experimental.
- Clang, `lld-link` and `wasm-ld`: `clang+llvm-23.1.7-x86_64-pc-windows-msvc.tar.xz` from [LLVM](https://github.com/llvm/llvm-project/releases). The `tar` of Windows 10 cannot open it; we unpacked it on Linux. That of Windows 11 can, the user of issue 7 reports: 47 s.
- For browser builds and the modelling tools (`tools/bones model`, `sculpt`, `sound` …), Clang and LLD 23.1.8 or newer: versions 23.1.0 to 23.1.7 can make wrong code of a loop, and these builds refuse them. LLVM has no archive of 23.1.8 for x64 Windows (29 December 2026), but [MSYS2](https://www.msys2.org) has both: `pacman -S mingw-w64-ucrt-x86_64-clang mingw-w64-ucrt-x86_64-lld` in its window. `start_tiles` and `model_demo` were built with them.
- For programs for Windows only: Microsoft's headers and libraries, the `SDK` folder of xwin from above. We copied the one made on Linux. xwin has a program for Windows too, and the same user reports that `xwin --accept-license splat --output SDK` makes the folder there in 25 s (xwin 0.10.0).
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
    $env:BLOOD_CC = "MSYS2/ucrt64/bin/clang.exe"; $env:BONES_WASM_LD = "MSYS2/ucrt64/bin/wasm-ld.exe"      # for browsers and the modelling tools; MSYS2 is C:/msys64
    sh tools/build-web.sh starter                                                         # the same game for browsers
    Remove-Item Env:BLOOD_CC, Env:BONES_WASM_LD                                           # programs for Windows are built with LLVM's own Clang
    sh tools/test.sh                                                                      # the tests, see below

| On the PC with the RTX 5080, with 8 of its 16 threads, 29 December 2026. Other builds and browsers used the other 8 threads; where two times stand, there was less of that during the first | |
| --- | --- |
| `blood pkg fetch` | 17 s, 21 s |
| `blood check starter.main`, the first time | 11 s, 14 s |
| `blood build starter.main --release`, the first time | 37 s, 51 s |
| `sh tools/build-web.sh starter`: the first time, and the second time | 100 s, 18 s |

Frame 180 of that `starter.exe` is the same picture, bit for bit, as from the program built on Linux.
There is no `flock` here, so `tools/blood` does not limit how many compilers run at once.

Windows starts programs only, no scripts. For the linker of browser builds `tools/linker.sh` makes a small program that starts the script; for the tests and for `tools/bones` `tools/windows.mjs` lets Node start
scripts with the shell of Git. Both do nothing on other systems. PowerShell does not start `tools/bones` itself: type `node tools/bones assets check FILE`. Up to 0.6.0 whatever needs the compiler ended there with `spawn ... tools\blood ENOENT`. A browser build has everything there: one `game.wasm`, for one thread and for several.

### The tests on Windows

`sh tools/test.sh` runs what Windows can do and names the rest in its last line. **What it names there was left out; it has not passed.** The results of each release up to 0.9 stand in [this page of v0.9.0](https://github.com/spacemandev-git/bones-games-engine/blob/v0.9.0/docs/WINDOWS.md#the-tests-on-windows), those of 0.10 [below](#010-on-both-pcs), and those of 0.11 [there too](#011-on-both-pcs).

Left out, and why:

| Suites | Why Windows cannot run them |
| --- | --- |
| `bare` `hot-art` `kinds` `library` `make` `mcp` `playtest` `record` `tiers` `world` | They steer a native game through a Unix socket. Games for Windows do not have that door. `tools/bones` plays the browser build there; these suites ask for the native one |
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

Windows of every size, the whole screen, minimising, packed zips in other folders, folders with accents, play between two copies, and starts without Vulkan: [the log of 0.4 to 0.7](https://github.com/spacemandev-git/bones-games-engine/blob/v0.9.0/docs/WINDOWS.md#what-was-tried). The first start of a large game takes up to 40 s, for the driver compiles its shaders once and keeps them; the next one takes 2 s.

### 0.11, on both PCs

Tried on 30 December 2026.

| Native programs, built on Windows itself, RTX 5080 | |
| --- | --- |
| The whole of `sh tools/test.sh --fresh` (`76fcf7983`, before the last mends) | 4873 of 4896 tests passed |
| Mended since, and passed there (`4f1b745f5`) | 407 of 407 tests of `model` `geo` `sculpt` `organs` `nav`, and `far-sides` `check` `lint` `web-first`. The whole was not repeated |
| Failed, with 0.10 as well | 18 more tests of the package `realm` and the one of `realm_data`, whose server does not run on Windows; `loading`, which wants a library that Windows does not have (`m.lib`); in `tools:place`, a game beside yours that does not compile stops `bones check`, and `bones pack` for Linux is not possible |
| Fails now and then | `web-host:worker`, with 0.10 too; the test of `ws` for whoever does not take what is sent, which needs about 4.9 of its 5 s |

| Without Microsoft's headers, Radeon RX 6600M, in Edge (`4f1b745f5`) | |
| --- | --- |
| Passed | `check` `styles` `threads`, and all 41 games of `tools/check-all.sh web` |
| Failed, with 0.10 as well | In `docs:rest`, Enter pressed at the very first pictures of a game is lost; 5 s later, or after a click, it counts. In `tools:place`, a folder could not be removed at the end (`EPERM`) |

### 0.10, on both PCs

Tried on 29 December 2026. Most of it was before the last faults were mended; what ran again after that (`edf7fdc08`) says so.

| Native programs, built on Windows itself, RTX 5080, driver 621.47 | Passed |
| --- | --- |
| Card tests (`games/gputest`) | 389 of 389 after the last mends. Before them 378 of 388; the other ten failed on Linux too |
| `gfx` · `rhi` · `telemetry` | 102 of 102 · 11 of 11 · 16 of 16 |
| `kit` · `ui` | 151 of 151 · 203 of 203 after the last mends. Before them 147 of 148 · 195 of 201; the seven failed everywhere |
| `games/vfx_test` · the pages of `games/ui_demo` | 48 of 48 · 3 of 3, after the last mends |
| `plat` | 7 of 7, after one was mended: an answer that a site breaks off no longer counts as a whole one |
| Seven starters packed for players, picture 180 of each | as it should be; `start_third` and `start_side` again after the last mends |

| Without Microsoft's headers, Radeon RX 6600M, no graphics card used | |
| --- | --- |
| Passed | `check` `docs:first` `no-adapter` `list` `fold` `lint` `picture` `snippets` `workgroup` `web-first` `styles` `size:parts` |
| Failed on Windows only, and pass now | Five cases of `tools:place`: an engine whose folder is write protected could serve a game only once. One case each of `go` and `loads` and seven of the tests of `tools/`: there the tests were wrong, not the tools. With `loads` a second fault showed: `bones test` with the title of a test that is not there said that the game has no tests |
| Not tried there, for they need the headers | `host` `places` `bake` `font` `world-data`, most of `docs:more` |
| The tests of packages that need no card, 4441, built as WebAssembly and run in Node (`44b38258d`, before the last mends) | 4181 passed, 90 failed, 170 cannot be judged this way |

Of the 90 that failed, 74 failed on Linux too. 13 failed only because they were built for the browser, which leaves those parts out on purpose: ten of the package `agent` pass in Blood's interpreter, three about gamepads in `ui` pass as a native program on this PC.
The last three are the pages of `games/ui_demo`: the test draws them without `Ui.pads_page`, which brings a browser build its words for gamepads (`ui.pad_none`). The demo itself calls it. Nothing else on its pages was wrong, in any theme or language, and as native programs they pass.
Of the 170, 111 need sockets, processes, signals or temporary folders, 46 call C, and 13 were not started, for they need real threads or start programs of others.

**A game in a folder of its own, with this PC's card** (`tools/agent/test/place.test.mjs`, long cases).

- Passed (`4ccb235d3`): a new game, the paths that are refused, a game made over MCP, and an engine that is untouched at the end.
- Passed after a mend (`c53755c7e`): `bones go` and `go --web` (without the headers both play in the browser), then test, lint, two checks, a picture and a playtest, all started at the same moment. Before, one of them could end with `EPERM: operation not permitted, rename … by.json`.
- Passed after a mend (`4e9964710`): `run`, `play`, `look`, `state` and `stop`, taking a model and a figure, looking at them, and a new level. Before, a page ended together with `bones run` where the tools of one engine had started those of another, and `play` began a new game without a word.
- Not possible there: `bones pack` for Linux, which is what it packs when no system is named. It needs libraries and programs of Linux.
- Not possible without the headers: two native builds at once.

**Native programs of `44b38258d` on the Radeon RX 6600M**, built on another PC, one after the other. This was before the last mends, and has not been repeated since.

| Radeon RX 6600M | Passed |
| --- | --- |
| Card tests (`games/gputest`) | 377 of 388. Ten of the eleven failed on the RTX 5080 and on Linux too. Only on this card: a spot with the usual rim, drawn in two ways, differs in 123 pixels where the test wants fewer than 122 (`shaped_tests.blood:174`); it failed there with 0.9 too |
| `gfx` · `rhi` · `telemetry` | 102 of 102 · 11 of 11 · 16 of 16 |
| `kit` · `ui` · `plat` | 147 of 148 · 195 of 201 · 6 of 7. The same eight failed on the RTX 5080 |
| Seven starters packed for players, picture 180 of each | twice the same to the byte, and as it should be. From the start to the end of picture 180 it took 12 to 21 s the first time and 3 to 5 s the second |
| Telemetry | a small game sent its two letters through WinHTTP, and they arrived |

Not tried with 0.10 on the Radeon: F2, dragging, the wheel and saves in a window. The tests of `ui` for dragging with mouse, finger and keys pass there, without a window. The times of a frame were not measured.

With the tools: `bones go` of a small game took 216 s the first time and 110 s after that, in a folder with a blank in its path. `build --web` of the same game took 26 s with Clang 23.1.8; `start_tiles` from nothing, with four threads, 250 s.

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
