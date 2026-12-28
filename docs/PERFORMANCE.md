# Performance, above all in the browser

What a game should reach, how to find out what holds it up, and what to do about it. Every number names its machine; yours will give others.

1. [Measure](#measure), in the running game or from the command line.
2. [Read the verdict](#read-the-verdict): the last line names one thing.
3. [What is usually slow, and what to do](#what-is-usually-slow-and-what-to-do). Change one thing, then measure again.
4. [Quality](#quality), [loading](#loading), [size](#size) and [the worker](#the-game-in-a-worker): what the engine does by itself, and what it costs.

[0.9 beside 0.8.0](#09-beside-080) says what an update brings, and what it costs; [Beside three.js](#beside-threejs) where Bones is ahead of it and where behind.
Older versions: [0.8.0 beside 0.7.0](#080-beside-070), [0.7.0 beside 0.6.0](#070-beside-060), [0.6.0 beside 0.5.0](#060-beside-050), and [the five demos in 0.5](#the-five-demos-in-05), the numbers of the web site's demos.
At the end: [what was measured before 0.5](#what-was-measured-before-05), and [the format of `perf()`](#the-format-of-perf) for programs that read it.

Games named here that are not in `games/` are in [v0.4.0](https://github.com/spacemandev-git/bones-games-engine/tree/v0.4.0/games).

## Targets
Aims, not measurements: a game in Chrome on an Apple M4.

| | |
| --- | --- |
| First picture on a warm cache | under 2 s for the starter, under 4 s for the largest demo |
| Frames after the first picture | 95 % within 16.7 ms at 60 Hz on an M4 at the size of its screen (up to 3024x1964 pixels), worst pause under 50 ms |
| Page thread | under 4 ms of a frame |
| Climbing | no pause over 33 ms when the quality changes |

## 0.9 beside 0.8.0
Each table names the state of 0.9 that it saw. **Bold** is worse than before.

### Twelve games with 0.9
**The untouched starters start as fast as with 0.8.0, and their pictures cost the graphics card the same.** The twelve games that `tools/bones new` makes for one machine, each built with both versions, 0.8.0 → 0.9 (751ceeefd). 28 December 2026, a DGX Spark (Linux arm64, 20 cores, NVIDIA GB10), Chromium, 1280x720, quality held at Ultra (`BONES_QUALITY=3`), standing still. The middle of three rounds in turns. All of them keep the 60 pictures a second of the screen, with both versions. Each version makes its own starters, so a difference can come from the game as well as from the engine: people have finer heads and clothes in 0.9.

| Game | First picture, second visit, s | The page's thread, at the end, ms a frame | The graphics card, ms a frame |
| --- | --- | --- | --- |
| starter | **0.92 → 0.95** | 0.93 → 0.88 | **2.53 → 2.59** |
| start_first | **0.84 → 0.85** | **0.94 → 1.01** | **1.84 → 1.87** |
| start_third | 0.99 → 0.98 | **1.65 → 1.72** | 3.06 → 3.03 |
| start_side | 0.87 → 0.86 | **1.11 → 1.18** | 1.87 → 1.87 |
| start_top | **0.77 → 0.79** | 1.19 → 1.15 | **1.86 → 1.97** |
| start_boat | **1.19 → 1.25** | **1.48 → 1.56** | **3.47 → 3.59** |
| start_flight | **1.23 → 1.29** | 1.25 → 1.24 | 2.82 → 2.80 |
| start_race | **1.06 → 1.07** | 1.10 → 1.10 | 3.21 → 3.08 |
| start_tiles | **0.33 → 0.34** | **0.46 → 0.50** | 0.04 → 0.04 |
| start_blocks | 0.96 → 0.93 | 1.06 → 1.05 | **1.67 → 1.71** |
| start_coop | 0.97 → 0.93 | 1.40 → 1.39 | **2.28 → 2.34** |
| start_world | **0.96 → 0.97** | **2.15 → 2.57** | **3.03 → 3.12** |

- **Only `start_world` costs the thread clearly more**: 0.4 ms at the end, and 3.63 instead of 2.50 ms in the first four seconds. The other differences of the thread are hardly larger than those between two rounds of one version.
- `start_boat` and `start_flight` show their first picture 0.06 s later, in every round.
- **A first visit can take longer**: with nothing kept, `start_third` shows its first picture after 1.35 instead of 1.21 s, for its people are finer.
- **How 0.8.0 was measured was at fault.** The tool closed the first visit after a second, often before the game had written down what the second one reads. So first pictures fell into two groups, and `start_top` seemed to start later. Both are gone with a first visit of four seconds.

### Browsers without WebGPU, 0.9
**The graphics card needs about half as long as with 0.8.0.** The card's time for a picture, 1920x1080, Chromium on Linux, RTX 5090, 28 December 2026, medians of rounds by turns:

| Game | WebGL2 before | WebGL2 now | WebGPU |
| --- | --- | --- | --- |
| start_third | 3.55 ms | 1.90 ms | 1.00 ms |
| starter | 2.25 ms | 1.21 ms | not comparable: its grass is left out over WebGL2 |

At 3840x2160 `start_third` takes 2.86 ms instead of 5.95.

Windows, Chrome 159, RTX 5080, Direct3D 11, a first visit, medians of five:

| Game | First picture | Slowest picture after it |
| --- | --- | --- |
| starter | 8.63 → 6.85 s | **414 → 539 ms** |
| start_third | 7.16 → 6.97 s | 414 → 162 ms |

The price: about the fifth picture takes some 144 ms, at later visits too, where the slowest in `start_third` was 36.

On a Mac mini M4 (Chrome, 1280x720, quality held at High, the screen's limit lifted) `start_third` draws 60 pictures a second over WebGL2 and 160 with WebGPU.

### A Radeon in a Windows PC, 0.9
**All twelve starters hold 60 pictures a second on High at 1080p.** Radeon RX 6600M (8 GB), Ryzen 9 6900HX, Windows 11, driver 32.0.21030.2001, 28 December 2026. The card, the main thread and the starts: programs for Windows through Vulkan, 1920x1080, High, without a window, the middle of three rounds (b7379894c). Automatic: Chrome 159 with WebGPU, one run a game, after 40 s (d384e279b).

| Game | The card, ms | The main thread, ms | First picture, first start, s | Later starts, s | Automatic settles on |
| --- | --- | --- | --- | --- | --- |
| starter | 5.50 | 2.12 | – | 1.3 | High, the whole width |
| start_first | 6.29 | 3.03 | 10.6 | 1.8 | High, the whole width |
| start_third | 8.65 | 3.68 | 10.8 | 2.3 | High, the whole width |
| start_side | 6.47 | 2.99 | 11.5 | 1.9 | High, the whole width |
| start_top | 6.73 | 3.09 | 9.1 | 1.7 | High, the whole width |
| start_boat | 10.74 | 3.52 | 17.7 | 3.0 | High, the whole width |
| start_flight | 6.92 | 3.26 | 16.2 | 2.8 | High, 0.82 of the width |
| start_race | 5.62 | 2.44 | 13.6 | 1.8 | High, the whole width |
| start_tiles | 0.34 | 0.65 | 5.2 | 0.6 | High, the whole width |
| start_blocks | 6.12 | 2.64 | 10.0 | 1.0 | High, the whole width |
| start_coop | 7.28 | 3.45 | 11.4 | 2.0 | High, 0.82 of the width |
| start_world | 12.88 | 5.18 | 11.8 | 2.0 | High, the whole width |

A first start has no shaders kept by the driver, and that is what takes long. That of `starter` was measured only while the PC was busy.

### An older AMD chip, 0.9
**On an integrated Radeon Vega (Ryzen 5 3550H, 2019) High is too much at 1080p, and automatic quality finds what fits.** Bazzite Linux, Mesa 26.3.3, programs made for Linux, 1920x1080, 28 December 2026 (dc5e81ae2). High: `tools/bones profile` for 5 s, the middle of three. Automatic: one run in a window, 900 pictures with the first 4 to 9 s, in which it settles.

| Game | High: the card, ms | High: the processor, ms | Automatic settles on | then the card, ms | pictures a second |
| --- | --- | --- | --- | --- | --- |
| starter | 58.4 | – | Low, 0.42 of the width | 14.5 | 51 |
| start_first | 49.4 | 7.9 | Low, 0.42 | 15.1 | 49 |
| start_third | 79.0 | 9.1 | Low, 0.42 | 24.8 | 34 |
| start_side | 47.6 | 7.2 | Low, 0.54 | 16.7 | 48 |
| start_top | 55.8 | 8.5 | Low, 0.42 | 19.7 | 44 |
| start_boat | 88.9 | 8.0 | Low, 0.42 | 27.1 | 32 |
| start_flight | 71.4 | 7.0 | Low, 0.42 | 20.7 | 41 |
| start_race | 59.3 | 4.7 | Low, 0.42 | 16.0 | 49 |
| start_tiles | 0.4 | 1.6 | High, the whole width | 4.5 | 59 |
| start_blocks | 47.2 | 7.8 | Low, 0.54 | 15.2 | 53 |
| start_coop | 64.4 | 8.6 | Low, 0.42 | 19.9 | 41 |
| start_world | 74.5 | 9.3 | Low, 0.42 | 24.7 | 33 |

- Four of the 3D starters then fit into a picture of 60 Hz, `start_side` just so, six do not. The processor is not the limit.
- The pictures a second count the seconds of settling, so the steady rate is higher. `starter` has one run in a window for its High and no time of the processor: `profile` does not take it.

### Physics in a browser, beside other engines
**On one thread no released engine was faster than `phys` in any of 18 scenes. What comes next from Box3D is.** Heaps, stacks, ragdolls, hulls, rain, bullets, rays, a turning drum: each engine in the same page, the same scene and the same step, checked by hand calculation. Bones's time divided by the other's, the geometric mean over the scenes that both can play (15 to 18; 12 on 4 threads); under 1 Bones is faster.

Apple M5 Max, Chromium without a window, 28 December 2026, 1,056 runs, Bones 16e35d6d5. One scene more, two cars, counts for nothing: it takes a tenth of a millisecond.

| Beside | 1 thread | 4 threads | 8 threads |
| --- | --- | --- | --- |
| Bones 0.8.0 | 0.62 | 0.59 | 0.62 |
| Box3D 0.1.0 | 0.55 | 0.72 | 0.80 |
| Havok | 0.59 | – | – |
| PhysX | 0.59 | – | – |
| Rapier | 0.49 | – | – |
| Jolt, with SIMD | 0.38 | 0.40 | 0.46 |
| Box3D as it stood on 15 December, not released | **1.07** | **1.28** | **1.29** |

A dash: that engine has no build with threads for browsers, or none that we could use. The last state of `phys` (c22d20036), measured once more on such a Mac beside two of them: Havok 0.58, Jolt 0.38, 0.37 and 0.42. Median ms a tick there:

| Scene | Bones, 1 / 4 / 8 threads | Havok, 1 | Jolt, 1 / 4 / 8 |
| --- | --- | --- | --- |
| Heap of 1,000 | 1.17 / 0.56 / 0.62 | 1.65 | 3.03 / 1.33 / 1.34 |
| Heap of 10,000 | 11.9 / 4.45 / 3.58 | 17.8 | 37.2 / 13.9 / 11.7 |
| 160 ragdolls | 1.60 / 0.75 / 0.82 | 2.72 | 3.46 / 1.50 / 1.32 |
| 2,000 hulls | 2.95 / – / 1.08 | 4.05 | 9.19 / – / 2.98 |
| Turning drum | 8.97 / 3.88 / 3.54 | 12.1 | 29.6 / 10.6 / 8.83 |
| Rain of bodies | 1.92 / – / 0.76 | 1.89 | 4.15 / – / 1.50 |

- **Behind Box3D 0.1.0:** the turning drum by 5 %, each engine on its best number of threads, and 160 ragdolls by 8 % with 8 threads. Havok is level in the rain of bodies (0.98), Rapier at a wall (0.97).
- **Behind the unreleased Box3D:** in 8 of 16 scenes on one thread (ahead in 7), and in nearly all with threads, by up to 1.79 times (the drum, 8 threads).
- **Small worlds want 4 threads, not 8:** a heap of 1,000 and the ragdolls are slower with 8.
- **The same bits** come out on 1, 4 and 8 threads in all 19 scenes.
- **How far to trust it:** other people used about a fifth of that Mac. Runs with much noise before them are left out by a rule set beforehand (51 of 1,056). The other engines were driven by us, with the settings their makers recommend as far as we know them.

#### The same on Linux, in Chrome and Firefox
**On one thread Bones is ahead of every released engine in 19 of 20 scenes, in both browsers, by the median tick.** The scene it loses, cars on wheels that are balls, takes 0.12 ms a tick. **It is not yet the best everywhere:** with 8 threads its slowest ticks are often behind, and the unreleased Box3D is faster with 4 and 8 threads, and in about half of the scenes with one.

Intel Core Ultra 9 285K, Linux, 28 December 2026, Bones 43c768b8a, in a worker, on a machine that did nothing else. Chrome 148.0.7778.96 and Firefox 162.0.2, both without a window. Bones's time divided by the other's, the geometric mean over the scenes that both play; under 1 Bones is faster. In brackets: in how many of these scenes Bones is ahead. **Bold**: Bones is behind.

The median tick:

| Beside | Chrome, 1 thread | Chrome, 4 | Chrome, 8 | Firefox, 1 thread | Firefox, 8 |
| --- | --- | --- | --- | --- | --- |
| Box3D 0.1.0 | 0.53 (16 of 16) | 0.59 (16 of 16) | 0.65 (16 of 16) | 0.57 (16 of 16) | 0.82 (14 of 16) |
| Havok 1.3.14 | 0.62 (16 of 16) | – | – | 0.69 (16 of 16) | – |
| PhysX 5.12 | 0.54 (16 of 16) | – | – | 0.54 (16 of 16) | – |
| Rapier 0.21.0, with SIMD | 0.43 (18 of 18) | – | – | 0.43 (18 of 18) | – |
| Jolt 5.7.0, with SIMD | 0.41 (18 of 18) | 0.44 (18 of 18) | 0.50 (18 of 18) | 0.46 (18 of 18) | 0.54 (18 of 18) |
| Box3D as it stood on 15 December, not released | 0.93 (10 of 16) | **1.08** (5 of 16) | **1.14** (3 of 16) | 0.97 (8 of 16) | **1.21** (2 of 16) |

The slowest ticks, the 99th of 100:

| Beside | Chrome, 1 thread | Chrome, 4 | Chrome, 8 | Firefox, 1 thread | Firefox, 8 |
| --- | --- | --- | --- | --- | --- |
| Box3D 0.1.0 | 0.56 (15 of 16) | 0.59 (15 of 16) | 0.85 (9 of 16) | 0.59 (16 of 16) | 0.78 (13 of 16) |
| Havok 1.3.14 | 0.68 (16 of 16) | – | – | 0.79 (15 of 16) | – |
| PhysX 5.12 | 0.59 (15 of 16) | – | – | 0.59 (16 of 16) | – |
| Rapier 0.21.0, with SIMD | 0.38 (18 of 18) | – | – | 0.37 (18 of 18) | – |
| Jolt 5.7.0, with SIMD | 0.48 (18 of 18) | 0.51 (18 of 18) | 0.68 (16 of 18) | 0.53 (18 of 18) | 0.75 (13 of 18) |
| Box3D as it stood on 15 December, not released | **1.03** (7 of 16) | **1.09** (6 of 16) | **1.10** (8 of 16) | 0.99 (6 of 16) | 0.96 (12 of 16) |

A dash: that engine has no build with threads for browsers, or none that we could use. The two scenes with cars are in none of these means, because a tick there takes 0.1 to 0.3 ms and one step of the browser's clock is a good part of it. Bones wins one of them (`carsgentle`) and loses the other (`ballsgentle`).

Median ms a tick in Chrome, 1 / 4 / 8 threads:

| Scene | Bones | Box3D 0.1.0 | Havok | PhysX | Rapier | Jolt | Box3D, not released |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Heap of 1,000 | 1.44 / 0.840 / 0.751 | 3.31 / 1.57 / 1.25 | 2.03 | 2.65 | 3.62 | 3.54 / 1.73 / 1.22 | 1.92 / 0.843 / 0.693 |
| Heap of 10,000 | 15.8 / 6.58 / 4.47 | 38.3 / 13.4 / 8.46 | 21.1 | 37.4 | 43.1 | 48.0 / 17.6 / 12.4 | 22.5 / 8.14 / 5.28 |
| 160 ragdolls | 1.89 / 1.07 / 1.03 | 3.17 / 1.59 / 1.28 | 2.54 | 2.86 | 3.93 | 3.87 / 1.95 / 1.35 | 2.19 / 1.02 / 0.785 |
| 2,000 hulls | 3.38 / 1.51 / 1.28 | 12.3 / 4.66 / 3.30 | 5.94 | 6.10 | 8.46 | 9.99 / 4.05 / 2.81 | 4.54 / 1.78 / 1.32 |
| 4,000 bodies on hills | 8.34 / 3.10 / 2.19 | 13.6 / 5.19 / 3.44 | 18.6 | 18.1 | 31.1 | 18.0 / 6.62 / 4.26 | 7.07 / 2.58 / 1.82 |
| Turning drum | 10.9 / 5.01 / 3.92 | 18.5 / 6.91 / 4.96 | 14.1 | 31.4 | 21.1 | 38.2 / 14.1 / 9.81 | 9.73 / 3.66 / 2.86 |
| Rain of bodies | 2.14 / 1.08 / 0.950 | 5.55 / 2.30 / 1.77 | 2.27 | 3.70 | 5.03 | 4.49 / 1.95 / 1.35 | 2.84 / 1.19 / 0.866 |
| Rays | 3.09 / 1.38 / 1.33 | 4.06 / 1.86 / 1.67 | 4.88 | 6.02 | 7.64 | 4.86 / 1.93 / 1.68 | 2.36 / 1.20 / 1.18 |

What is not reached. Our own mark for "the best of its class" is: in every scene no more than 5 % behind the best other, for the median and for the slowest ticks. Even beside released engines Bones misses it here:

- **Cars on ball wheels** (`ballsgentle`), the median: 1.33 times PhysX in Chrome and 1.20 times PhysX and Jolt in Firefox on one thread; 1.58 and 1.50 times Jolt with 8, 1.27 times in Chrome with 4.
- **Slowest ticks on one thread.** Chrome: bullets 1.82 times Box3D, and both scenes with cars, by far (3.0 ms against 0.14, and 1.3 against 0.26). In such small scenes one pause of the browser makes this number. Firefox: only `ballsgentle`, 1.17 times Jolt.
- **Slowest ticks with 4 threads,** Chrome: 100 ragdolls 1.13 times Box3D, and `ballsgentle` by far.
- **Slowest ticks with 8 threads.** Chrome: 160 ragdolls 1.60 times Jolt; pyramids, the drum, 100 ragdolls and bullets 1.18 to 1.27 times, a wall 1.12 times the best other; both scenes with cars again by far. Firefox: bullets 3.4 times Box3D, rain 1.42, ragdolls 1.24 and 1.30 times Jolt, rays 1.08, 24 pyramids 1.06 times Box3D, `ballsgentle` 3.0 (0.3 ms against 0.1).
- **Median with 8 threads in Firefox:** bullets 7 % and 100 ragdolls 2 % behind Box3D; 160 ragdolls level.
- **Beside the Box3D that is not released,** one thread: behind at rays (1.31 times in Chrome, 1.32 in Firefox), bodies on hills (1.18 and 1.21), on a mesh (1.14 and 1.17), the drum (1.12 and 1.19) and a wall (1.12 and 1.13). Ahead in rain, hulls and all heaps (0.68 to 0.81). With 4 and 8 threads it is ahead in most scenes, the drum the worst with 8 (1.37 and 1.61).
- **Rain of bodies in Firefox is level with Havok** (1.00), not ahead.

How far to trust it: every scene was played once or twice, rain and hulls four times, Box3D before and after the others in each block. A block during which others used more than 10 % of the machine, or whose two runs of Box3D lay more than 3 % apart, was played again. The rivals' medians agree with a round of the same morning within 2 % on average. The slowest ticks scatter far more: a row rests on one to four runs, and its one or two slowest ticks. Bones ends every scene with the same bits in both browsers on every number of threads, and natively wherever it played the same number of ticks there.

The other engines were driven by us, with the settings their makers recommend as far as we know them. Havok is `@babylonjs/havok` 1.3.14 and PhysX is `physx-js-webidl` 2.9.1, both as published. Jolt 5.7.0 (cf16769b) with SIMD, Box3D 0.1.0 (8441b4a0) and the unreleased Box3D (804557eb) are our own builds with Emscripten 7.0.5: Jolt's published package has no SIMD, and Box3D has none of its own for browsers. Rapier is `@dimforge/rapier3d-simd` 0.21.0, as published. It and Chrome's 4 threads were played three quarters of an hour after the rest, on the same quiet machine.

Outside a browser, on the same machine, Bones is ahead of Box3D 0.1.0, Rapier 0.36.1 and Jolt 5.7.0 in every scene but `ballsgentle` by the median, on 1, 4 and 8 threads: 0.55, 0.67 and 0.78 of Box3D's time in the mean. Beside the unreleased Box3D it is **1.09**, **1.25** and **1.30**.

### Bytes of 0.9
**Eight of the twelve starters are smaller over the line than with 0.8.0, four are larger.** `game.wasm`, MB, one thread, Linux arm64, 0.8.0 → 0.9 (751ceeefd):

| Game | As it is | With `gzip -9` | Packed |
| --- | --- | --- | --- |
| starter | 5.85 → 5.37 | 2.28 → 2.12 | −7 % |
| start_first | 7.43 → 6.88 | 2.94 → 2.76 | −6 % |
| start_third | 8.22 → 8.21 | **3.25 → 3.30** | +1.5 % |
| start_side | 7.40 → 6.91 | 2.93 → 2.77 | −5 % |
| start_top | **11.59 → 11.70** | **4.58 → 4.71** | +3 % |
| start_boat | 3.93 → 3.81 | 1.48 → 1.46 | −2 % |
| start_flight | 3.93 → 3.82 | 1.48 → 1.46 | −2 % |
| start_race | 4.01 → 3.90 | 1.51 → 1.49 | −2 % |
| start_tiles | 1.68 → 1.62 | 0.68 → 0.66 | −3 % |
| start_blocks | 5.21 → 5.11 | 2.05 → 2.04 | −1 % |
| start_coop | **12.36 → 12.54** | **4.84 → 5.01** | +3 % |
| start_world | **11.63 → 12.09** | **4.59 → 4.86** | +6 % |

This table saw Blood 0.0.25. 0.9 is released with 0.0.26, which makes the same games smaller again: 0.8 to 5.8 % as they are, 1.1 to 5.4 % with `gzip -9`, over all 17 starters 2.3 and 2.6 % (Linux x86-64, 28 December 2026).

### The compiler of 0.9
**Blood 0.0.26 instead of 0.0.25 changes neither the pace of a game nor its start.** Four starters built with both, Linux x86-64, RTX 5090, 1280x720, Ultra, rounds by turns, 28 December 2026: the processor needs 2.0 % less to 0.4 % more a picture natively, 0.6 % less to 4.4 % more on the page's thread, and the first picture comes 1.8 % sooner to 0.6 % later. All of it but the native gains lies within the spread of the rounds. Physics natively: the same within 0.4 %, with the same hashes.

- **Physics in wasm took 4.1 % longer** in one test in Node (0.740 → 0.770 ms a tick). Its loop has the same instructions; how V8 places them differs, and with other settings of V8 the gap is gone.
- **Building:** with nothing kept, `start_tiles` takes about half the time, `start_race` 12 to 19 % less, **`start_third` 26 to 31 % more**, for a reason not found yet.

## 0.8.0 beside 0.7.0
Each table names the state of 0.8 that it saw. **Bold** is worse than before.

### Twelve games with 0.8.0
**The untouched starters are as fast as with 0.7.0, not faster.** The twelve games that `tools/bones new` makes for one machine, each built with both versions, 0.7.0 → 0.8.0 (dc894da62). 27 December 2026, a DGX Spark (Linux arm64, 20 cores, NVIDIA GB10), Chromium, 1280x720, quality held at Ultra (`BONES_QUALITY=3`), standing still. The middle of three rounds in turns; the first picture of four of the games from eleven. All of them keep the 60 pictures a second of the screen, with both versions. Each version makes its own starters, so a difference can come from the game as well as from the engine.

| Game | First picture, second visit, s | The page's thread, at the end, ms a frame | The graphics card, ms a frame |
| --- | --- | --- | --- |
| starter | **0.90 → 0.93** | **0.85 → 0.91** | **2.58 → 2.61** |
| start_first | **0.95 → 1.02** | **0.93 → 0.94** | 1.97 → 1.85 |
| start_third | 1.09 → 0.91 | **1.56 → 1.59** | 3.04 → 2.92 |
| start_side | 0.94 → 0.92 | **1.08 → 1.16** | **1.76 → 1.81** |
| start_top | **0.68 → 1.03** | **1.08 → 1.19** | **1.73 → 1.87** |
| start_boat | **1.04 → 1.06** | **1.46 → 1.49** | 3.47 → 3.44 |
| start_flight | **1.08 → 1.11** | 1.21 → 1.19 | 2.79 → 2.79 |
| start_race | 1.32 → 0.96 | **1.04 → 1.09** | **3.26 → 3.35** |
| start_tiles | 0.29 → 0.29 | **0.46 → 0.47** | 0.04 → 0.04 |
| start_blocks | **0.88 → 0.89** | **0.99 → 1.09** | 2.28 → 1.66 |
| start_coop | 1.10 → 0.89 | **1.22 → 1.24** | **2.19 → 2.24** |
| start_world | 0.88 → 0.88 | **1.93 → 1.94** | **2.80 → 2.97** |

- **The page's thread takes up to a tenth longer**: 10 % in `start_top` and `start_blocks`, 7 % in `starter` and `start_side`, 0 to 5 % in seven others; `start_flight` needs 2 % less. All of it is far below the 16.7 ms of a picture.
- **The card** has 27 % less to do in `start_blocks` and 6 % less in `start_first`; 8 % more in `start_top` and 6 % more in `start_world`. The rest is within 4 %, which may be chance.
- **`start_top` starts later.** Five visits in one browser: 0.42 → 0.46 s; the very first visit: 1.70 → 1.99 s. It was the way of measuring, [as was found later](#twelve-games-with-09).
- **The column of first pictures says little beyond that.** They fall into two groups with both versions, and the middle says mostly which group came more often. So neither the 0.68 → 1.03 of `start_top` nor the 1.32 → 0.96 of `start_race` is what a visit gains or loses.

### The first visit in Safari's engine
**Whoever opens a 3D game in Safari for the first time waits long, and 0.8 does not change that.** `start_third` on a Mac mini M4 (macOS 26.2), in the WebKit of Safari 26.2 in a window of its own, not the Safari app; 27 December 2026, two rounds by turns:

| `start_third` | 0.7.0 (a17a22cc) | 0.8 on its way (0f4bb326) |
| --- | --- | --- |
| First picture, every shader new to the system, s | 17.1 | 17.2 |
| of that, making shaders ready, s | 16.3 | 16.3 |

The very first visit on that Mac, once and with 0.8 only, took 11.6 s, 10.8 of them for shaders. Later visits show their first picture after 1.0 s, and the game then runs at the 60 pictures a second of the screen. Chrome was not timed beside it, and no other game. What the engine compiles is [below](#what-a-shader-costs-to-compile).

### Bytes of 0.8.0
**Most games are 4 to 7 % larger over the line than with 0.7.0**; `start_tiles`, `show_isle` and `show_sprites` are smaller. Built by `tools/build-web.sh` on Linux x86-64, one thread, from dc894da62 and the tag v0.7.0, 27 December 2026.

A plain build of 0.8 leaves `agent` out, the package behind `BONES_LINK`; `BONES_AGENT=1` brings it back. In `start_tiles` that is 47 KB of the 78 saved, packed. So what the games hold of the engine grew by more than the table shows.

| `game.wasm`, MB, 0.7.0 → 0.8.0 | As it is | With `gzip -9` | Packed |
| --- | --- | --- | --- |
| `starter` | 5.47 → 5.83 | **2.15 → 2.28** | +6 % |
| `start_first` | 6.92 → 7.41 | **2.75 → 2.94** | +7 % |
| `start_third` | 7.72 → 8.21 | **3.07 → 3.25** | +6 % |
| `start_side` | 6.90 → 7.39 | **2.75 → 2.93** | +7 % |
| `start_top` | 11.05 → 11.55 | **4.38 → 4.57** | +4 % |
| `start_boat` | 3.70 → 3.94 | **1.40 → 1.48** | +6 % |
| `start_flight` | 3.70 → 3.94 | **1.40 → 1.49** | +6 % |
| `start_race` | 3.77 → 4.02 | **1.43 → 1.52** | +6 % |
| `start_tiles` | 1.96 → 1.68 | 0.76 → 0.68 | −10 % |
| `start_blocks` | 4.88 → 5.20 | **1.93 → 2.05** | +6 % |
| `start_coop` | 11.82 → 12.33 | **4.65 → 4.84** | +4 % |
| `start_world` | 10.76 → 11.60 | **4.28 → 4.59** | +7 % |
| `show_isle` | 2.77 → 2.47 | 1.03 → 0.92 | −11 % |
| `show_players` | 7.22 → 7.75 | **2.86 → 3.06** | +7 % |
| `show_worlds` | 3.03 → 3.22 | **1.17 → 1.24** | +6 % |
| `show_sprites` | 2.75 → 2.50 | 1.07 → 1.01 | −6 % |
| `dogfight` | 4.86 → 5.08 | **1.93 → 2.00** | +4 % |

### Light with only what a scene has
Lamps with shadows, fog, occlusion and the sky's light are parts of the light shader. In a browser of the Chromium family, with WebGPU and a graphics card, 0.8 leaves out those that a scene has not used, about two seconds after its first picture; Safari and Firefox keep the whole shader. The card's time for the scene alone, not for the whole picture, middle of five rounds, 27 December 2026.

| Scene | RTX 5090, Chromium 148 without a window: before → with (three.js) | Mac mini M4, Chrome 160 |
| --- | --- | --- |
| 400 panes that blend | 0.597 → 0.554 ms (0.544) | 13.47 → 11.69 ms from the side of the sun (11.21), 9.19 → 7.50 across it (12.43) |
| 4,000 things of their own | 0.209 → 0.193 ms (0.248) | −8.9 % |
| 1,000 people who walk | −6.6 % | −8.1 % |
| 100,000 copies | −1.3 % | −7.7 % |
| 40,000 large things | −2.4 % | −2.5 % |
| 500 lamps that move | −2.4 % | −1.7 % |

A game that has lamps, a sky, fog and occlusion uses all parts and gains nothing.

## 0.7.0 beside 0.6.0
Each table names the state of 0.7 that it saw; what came in after that state is not in its numbers. **Bold** is worse than before.

- [Twelve games that nobody tuned](#twelve-games-with-070) and [bytes](#bytes-of-070): all of what a new game gets.
- [The first visit](#the-first-visit), [the work of the graphics card](#the-work-of-the-graphics-card) and [its memory](#memory-of-the-card).
- [Many things at once](#many-things-at-once).
- [Models from recipes](#models-from-recipes): what is quicker, and what takes longer.

### Twelve games with 0.7.0
The twelve games that `tools/bones new` makes for one machine, not touched, each built with both versions, 0.6.0 → 0.7 (a17a22cc, the last code but for one repair). 26 December 2026, a DGX Spark (Linux arm64, 20 cores, NVIDIA GB10), Chromium, 1280x720, quality held at Ultra (`BONES_QUALITY=3`), standing still. The middle of three in turns.
The thread is given twice, for the work of 0.7 at the start differs from that later on. A difference of a few hundredths of a millisecond may be chance. The numbers of 0.6.0 are taken anew, so they are not quite those of [its own table](#twelve-games-that-nobody-tuned).

| Game | First picture, second visit, s | The thread that draws, first 4 s, ms a frame | The same, after 10 s | The graphics card, ms a frame | Longest gap in the first 5 s of play, ms |
| --- | --- | --- | --- | --- | --- |
| starter | **0.88 → 0.91** | **0.88 → 0.91** | **0.86 → 0.89** | 2.68 → 2.52 | 17 → 17 |
| start_first | 0.88 → 0.85 | **1.00 → 1.53** | 0.94 → 0.94 | 2.33 → 1.98 | 17 → 17 |
| start_third | 0.96 → 0.89 | 1.76 → 1.69 | 1.63 → 1.52 | 3.55 → 2.95 | 33 → 17 |
| start_side | 1.20 → 0.97 (1) | **1.03 → 1.18** | **1.04 → 1.17** | 1.97 → 1.76 | 33 → 17 |
| start_top | 0.73 → 0.69 | **1.19 → 1.38** | **1.05 → 1.15** | 2.28 → 1.71 | 33 → 17 |
| start_boat | 1.83 → 1.05 (1) | **1.50 → 1.54** | **1.41 → 1.53** | 3.51 → 3.42 | 33 → 33 |
| start_flight | 1.82 → 1.12 (1) | 1.26 → 1.25 | **1.23 → 1.26** | 2.87 → 2.80 | 17 → 17 |
| start_race | 1.35 → 1.33 | **0.99 → 1.08** | **1.01 → 1.06** | 3.60 → 3.33 | 17 → 17 |
| start_tiles | 0.31 → 0.29 | 0.49 → 0.49 | **0.45 → 0.48** | 0.05 → 0.04 | 17 → 17 |
| start_blocks | **0.83 → 0.87** | 1.57 → 1.50 | **0.95 → 1.01** | 2.26 → 2.25 | 17 → 17 |
| start_coop | 0.92 → 0.88 | **1.07 → 1.43** | **1.12 → 1.14** | 2.79 → 2.33 | 33 → 17 |
| start_world | 0.94 → 0.90 | 2.33 → 2.31 | **1.81 → 2.06** | 3.00 → 2.76 | 150 → 133 |

1. No statement on the start: this game begins in one of two states, about 1.0 or 1.2 to 1.8 s, with both versions, and the middle of three says only which came more often.

- **The card** has 6 to 25 % less work in eight games. In `start_boat` and `start_flight` it is 2 to 3 %, which may be chance; `start_blocks` and `start_tiles` stay as they were.
- **Gaps**: no picture is late any more in `start_third`, `start_side`, `start_top` and `start_coop`. `start_world` still stops for 133 ms.
- **Dearer: the thread that draws, in the first 4 seconds.** `start_first` needs 1.53 instead of 1.00 ms there, `start_coop` 1.43 instead of 1.07, `start_top` and `start_side` about 15 % more, `start_race` 9 %. After 10 s `start_first` and `start_coop` are back where they were; `start_world`, `start_side`, `start_top` and `start_boat` keep 9 to 14 % more, and `start_third` needs 7 % less. All of it is far below the 16.7 ms that a picture has at 60 Hz.
- **The second visit** starts 3 to 7 % sooner in six games, a little later in `starter` and `start_blocks` (3 and 5 %), and as before in `start_race`.

At a first visit, with nothing kept from before, the first picture comes sooner in all twelve, by 4 to 16 %. Two runs of each on the same machine, the slower one counts; these are of an earlier state (59d8065c):

| Game | First picture, first visit, s | Longest gap in the first 5 s of play, ms |
| --- | --- | --- |
| starter | 2.65 → 2.40 | 17 → 17 |
| start_first | 2.43 → 2.20 | 17 → 17 |
| start_third | 2.24 → 1.94 | 67 → 50 |
| start_side | 2.45 → 2.32 | 100 → 83 |
| start_top | 2.13 → 1.95 | 100 → 83 |
| start_boat | 4.19 → 3.85 | 50 → 33 |
| start_flight | 4.15 → 3.75 | 17 → 17 |
| start_race | 3.49 → 3.23 | 17 → 17 |
| start_tiles | 1.12 → 1.08 | 17 → 17 |
| start_blocks | 2.47 → 2.22 | 17 → 17 |
| start_coop | 2.54 → 2.33 | 83 → 50 |
| start_world | 2.37 → 2.00 | 483 → 417 |

### The first visit
Shaders compile in about half the time. Linux, RTX 5090, Core Ultra 9 285K, Chromium 148, 1280x800, nothing kept from before. Seconds to the first picture with everything that had joined 0.7 until then (9c2f7103, 26 December 2026), the middle of four in turns, in brackets the least and the most:

| Game | 0.6.0 | 0.7 |
| --- | --- | --- |
| `starter` | 1.49 (1.37 to 2.28) | 1.26 (1.19 to 1.37) |
| `show_players` | 1.36 (1.25 to 1.94) | 1.15 (1.13 to 1.28) |

[What a shader costs to compile](#what-a-shader-costs-to-compile) has the shaders one by one, and says why. A second visit is no faster for it: the browser keeps what it compiled. How 0.7 starts on Windows and on a Mac was only measured with [the five games](#five-games).

### The work of the graphics card
Solid models are drawn nearest first, and closed ones without the far sides of their triangles. An NVIDIA GB10 (DGX Spark), Chromium without a window, 1920x1080, milliseconds a frame without a limit, 0.6.0 → the branch that brought both (2b75828a), three to five turns a side:

| Game | From picture to picture | The card's own clock |
| --- | --- | --- |
| `start_third` | 5.31 → 4.53 | 5.12 → 4.30 |
| `start_top` | 4.78 → 3.66 (1) | 4.85 → 3.00 |
| `start_first` | 3.85 → 3.34 | 3.61 → 3.14 |
| `show_players` | 2.96 → 2.62 (2) | 2.78 → 2.34 |
| `starter` | no change | no change |

1. The best turn: the machine had other work, and the turns differ much.
2. Hardly more than what this browser itself takes for a picture there ([why](#short-frames-without-a-window)). Go by the card's clock.

For its `show_players` three.js has the card work for 2.23 ms there: Bones was behind and is now level, not ahead.

On a Mac this was not measured. Its card paints in tiles and should gain little from the order.

The pass that lights solid things, alone, by the card's own clock, on the same GB10 in Chrome. *Before* is a state of 0.7 (9026ea49) in which one open mesh in a row kept the far sides of all beside it, *now* is a17a22cc. Milliseconds, the middle of five rounds in turns:

| Scene, 1920x1080 | After the start | Before | Now | three.js |
| --- | --- | --- | --- | --- |
| 4,000 things, each with mesh and material of its own | 2.5 s | 1.30 | 1.03 | 0.96 |
| | 14 s | 1.38 | 1.10 | **0.94** |
| 40,000 large things of 16 kinds | 2.5 s | 1.08 | 1.07 | 1.22 |
| | 8 s | 1.08 | 1.08 | 1.24 |

- The first scene gains a fifth and keeps it. The second gains nothing that lasts: it had found its closed meshes by itself.
- At 3840x2160 the first is better than before and about level with three.js once it has run for 14 s; its rounds lie too far apart for a number. In the first third of a second next to nothing is gained yet.
- **Panes that blend**: Bones 3.74 ms, three.js 3.14 (four rounds). Most of the difference is the shadow of the sun on each pane.

### Memory of the card
`show_players` holds 440 instead of 471 MB: particles take only what they need. three.js holds about 200. On a card that paints in tiles, such as Apple's, every game in Chrome should hold 66 MB less at 1920x1080, for the samples of a picture need no memory there while no pass goes on with them; that is reckoned, not measured.

What Chrome itself reports, 0.6.0 → 0.7, MB. One to three visits of 0.7. three.js stands [below](#five-games).

| Game | RTX 5080, Windows (06102eaf, b74385f0) | Mac mini M4 (a17a22cc) |
| --- | --- | --- |
| `show_isle` | 361 → 353 | 383 → 300 |
| `show_sprites` | 164 → 137 | – |
| `show_worlds` | 638 → 539 | 659 → 615 |
| `show_players` | 584 → 544 | 776 → 529 |

### Many things at once
What the levels of detail do. A rented Linux machine with an RTX 5090 and an EPYC 9654, Chromium 148 without a window, 1920x1080, a plain picture (no occlusion, bloom or FXAA), 26 December 2026. Milliseconds of work for one picture, 0.6.0 → 0.7 on the way, the middle of three rounds in turns. The time from picture to picture is left out: it [says nothing there](#short-frames-without-a-window). Newer numbers of these scenes, beside three.js, stand [below](#small-scenes-that-load-one-thing).

| Scene | The thread that draws | The card's own clock | |
| --- | --- | --- | --- |
| 100,000 copies of one mesh of 384 triangles, standing still | **0.47 → 0.67** | 2.88 → 1.07 | levels of detail by themselves |
| 40,000 large things of 16 kinds, standing still | **0.44 → 0.69** | 1.13 → 0.66 | the same |
| 20,000 copies that each move in every picture | 5.31 → 4.68 | 1.05 → 0.69 | the rounds overlap on the thread |

### Bytes of 0.7.0
The solid shapes of models can do more, and that is most of what comes on top: `start_third` got 171 kB (2.2 %) larger with it, 18 kB with the quicker blobs and 6.5 kB with the new words of recipes, each measured on its own branch and before compression. Moves from recordings and pictures bent by pins cost nearly nothing where a game does not use them: an untouched `start_tiles` is 0.4 KB larger, packed. With pins it is 63 KB larger, packed; a game that reads a `.bvh` gets 90 KB larger, packed, and the file on top.

| `game.wasm`, MB | As it is | With `gzip -9` | Packed |
| --- | --- | --- | --- |
| `starter` | 5.33 → 5.48 | 2.08 → 2.16 | +4 % |
| `start_first` | 6.80 → 6.95 | 2.68 → 2.76 | +3 % |
| `start_third` | 7.62 → 7.74 | 2.99 → 3.08 | +3 % |
| `start_side` | 6.78 → 6.92 | 2.67 → 2.76 | +3 % |
| `start_top` | 10.77 → 11.09 | 4.22 → 4.40 | +4 % |
| `start_boat` | 3.61 → 3.69 | 1.35 → 1.40 | +3 % |
| `start_flight` | 3.62 → 3.69 | 1.36 → 1.40 | +3 % |
| `start_race` | 3.69 → 3.76 | 1.38 → 1.43 | +3 % |
| `start_tiles` | 1.95 → 1.96 | 0.75 → 0.76 | +2 % |
| `start_blocks` | 4.72 → 4.89 | 1.84 → 1.93 | +5 % |
| `start_coop` | 11.55 → 11.87 | 4.49 → 4.67 | +4 % |
| `start_world` | 10.48 → 10.80 | 4.12 → 4.30 | +4 % |
| `show_isle` | 2.86 → 2.78 | 1.05 → 1.03 | −2 % |
| `show_players` | 7.11 → 7.25 | 2.78 → 2.87 | +3 % |
| `show_worlds` | 2.95 → 3.04 | 1.12 → 1.17 | +4 % |
| `show_sprites` | 3.18 → 2.75 | 1.23 → 1.08 | −13 % |
| `dogfight` | 4.80 → 4.86 | 1.89 → 1.93 | +2 % |

0.6.0 → 0.7.0, built by `tools/build-web.sh` on Linux arm64 from 59d8065c; the small mends that came after it are not in these numbers.

### Models from recipes
Times of single steps. The machine is an Intel Core Ultra 9 285K with other work beside it; before is 0.6.0.

| | Before | Now |
| --- | --- | --- |
| The blob of `dragon`, in WebAssembly on one thread | 1,534 ms | 79 ms |
| The blob of `boulders`, the same | 66 ms | 16 ms |
| A plate with 8 by 8 round holes cut into it | 9.5 s, 2.8 million triangles | 0.3 s, 8,460 triangles |
| A plate drawn with 100 round holes | 7,400 ms | 3 ms |
| `bones model look chest`, the program alone | 242 ms | 130 ms |
| Rounding a block after cuts | 0.9 ms | **3.4 ms** |
| Hollowing a part with cuts | 0.8 ms | **21 ms** |

The last two are dearer because the old way spoiled shapes: of 300 made-up parts with cuts, 15 had holes after rounding and 263 passed through themselves after hollowing. Now none does, and one is refused with the reason. A game that makes models while it runs (`k.model`) spreads the work over its frames, so there it takes longer, but stops nothing.

## Beside three.js
Games and small scenes built twice, once with Bones and once with three.js r188 (`WebGPURenderer`), so that both draw the same: the same triangles, lights, pixels and passes, as far as three.js has them. Where three.js has a quicker way than its usual one (`BatchedMesh`, meshlets, bundles, a baked walk), it is told to take it, and the quickest one counts. The three.js side is not in this repository.
"The quickest one" was the quickest that we knew of then. In December 2026 somebody whose task was to speak for three.js went through what r188 offers and found three more ways; they are in [the tables of 0.8](#small-scenes-with-08), and [what they change in those of 0.7](#three-quick-ways-that-07-left-out) is said there.

**There is no single number** for "Bones beside three.js", in any version. It is ahead in some scenes and behind in others, and the browser, the card and the state of a machine move each ratio by more than most changes of an engine do.

- **0.8**: [small scenes](#small-scenes-with-08), [a start on a slow line](#a-start-on-a-slow-line-with-a-slow-processor), [three.js's own examples](#threejss-own-examples-with-08), [five games on an M4](#five-games-on-an-m4-with-08). What stands under other headings is 0.7 or older.

The aim for 0.7 was 1.2 times as many pictures a second in every scene, and a start that is no more than 8 % slower. **It is not reached everywhere.** Of nine small scenes four are there on a Mac mini M4 over the whole way of the camera, and at the moment 20 s after they are ready six on an RTX 5090 (five at 1.2 s), six on an RTX 5080 and five on an M5 Max. Of five whole games in motion all are there on the RTX 5090 and the RTX 5080, four on the M4, one of them only just, and three on the M5 Max. three.js is ahead with sparks (M4, M5 Max), with panes that blend, seen from their dear sides, with thousands of materials in the first seconds, with lamps (RTX 5090), in `show_players` in motion (M4, M5 Max), and in seven of twelve of its own examples (M4). On the RTX 5090 those examples are mostly level, and small pages of three.js start sooner. A mean over the scenes would hide that, so there is none.

**Which numbers are a first try.** The rows of 0.6.0 show Bones as it was before we had seen any of these scenes. We changed 0.7 after we had seen them, so its rows say what Bones can do there, and less about a scene that nobody has tried yet.

**A fault of our own tool**, found on 26 December 2026. Where a game of Bones has several threads, the tool took its pictures about 6 s later after the start than those of three.js, so Bones had more time to settle. The five games and the small scenes have several threads, three.js's own examples have one. Tables that carry the fault say so. Times to the start, bytes and memory do not depend on it. Rows of 0.7 that carried it are left out here until they are measured again. The mended tool was checked on the RTX 5090: beside a page with nothing of ours in it, it adds 0 to 17 % to a picture, on both sides, and explains none of the large differences.

- [Where Bones is behind](#where-bones-is-behind), first.
- [Small scenes that load one thing](#small-scenes-that-load-one-thing), [five games](#five-games), [how many at 60 pictures a second](#how-many-at-60-pictures-a-second), [three.js's own examples](#threejss-own-examples).
- [Short frames without a window](#short-frames-without-a-window), which prove nothing on Linux, and [what else these numbers cannot say](#what-these-numbers-cannot-say).

### Small scenes with 0.8
Nine scenes that each load one thing, the same ones as [with 0.7](#small-scenes-that-load-one-thing): the same triangles, lights and pixels on both sides. Milliseconds from picture to picture, less is quicker; *times* is three.js / Bones, **bold** where Bones is behind. A difference under 8 % is none.

**One scene has not the same light on both sides**: the panes that blend. They are the same panes in the same places, and Bones' are brighter. Bones keeps what a pane reflects at full strength, however clear the pane is; three.js weighs all light with the opacity. Which of the two is right was not judged.

**How three.js was driven**: r188 with `WebGPURenderer`. *As before* is what the tables of 0.7 count. *At its best* is the quickest way of r188 that keeps the picture: `DirectRenderPipeline` where nothing blends, `Object3D.static`, matrices worked out once, meshlets in a static bundle. Each was compared picture by picture before it counted.

**Which 0.8**: dc894da62. The release draws with the same engine but for three lines (e535a21b6): in a browser without the beat of a screen a game could wait for every second picture, by chance, and only where pictures are long. The rows of panes, people, copies and moving things on the M4 are with these lines, all others without them. After the measurements came three small mends (room, mouse, report) and one addition for games in frames of other sites; none was measured again. The mends: a second match in a room hears its guests, a mouse that the browser refused is asked for again at the next key, and the copied report of the measuring panel leaves out what stands behind the `?` of an address. The addition: [several threads in a frame of another site](WEB_THREADS.md), in Chrome and Edge from the second visit on.

**RTX 5080**, Ryzen 7 5800X, Windows 10, Chrome 159 without a window, 1920x1080, no limit, 27 December 2026. Milliseconds from picture to picture, 1.2 s after a scene is ready / after 5 s. 0.7 is the release, 0.8 is 2d56ee89b, whose engine is that of dc894da62. The middle of three rounds by turns. Before and after every scene the same page was measured to see that the card is quick: 0.79 to 0.81 ms each time.

| Scene | Bones 0.7 | 0.8 | three.js as before | at its best | Times with 0.7, at its best | with 0.8 |
| --- | --- | --- | --- | --- | --- | --- |
| 4,000 things of their own | 3.63 / 0.86 | 0.74 / 0.73 | 1.60 / 1.62, one `BatchedMesh` | 1.58 / 1.53 | **0.44** / 1.79 | 2.14 / 2.11 |
| 400 panes that blend (1) | 2.26 / 2.55 | 1.76 / 1.90 | 1.90 / 2.15, sorted, one by one | 1.90 / 2.15 | **0.84** / **0.84** | 1.08 / 1.13 |
| 200,000 sparks, moved by the card (1) | 0.68 / 0.68 | 0.65 / 0.65 | 0.75 / 0.77, on the card too | 0.75 / 0.77 | 1.11 / 1.13 | 1.16 / 1.18 |
| 500 lamps that move | 1.72 / 1.70 | 1.55 / 1.54 | 2.10 / 2.11, `ClusteredLighting` | 1.98 / 1.97 | 1.15 / 1.16 | 1.28 / 1.28 |
| 1,000 people who walk | 1.12 / 1.12 | 1.07 / 1.07 | 1.30 / 1.32, one baked walk for all | 1.27 / 1.28 | 1.13 / 1.14 | 1.19 / 1.20 |
| 100,000 copies | 2.01 / 2.06 | 1.81 / 1.90 | 2.24 / 2.32, meshlets | 2.17 / 2.20 | 1.08 / 1.06 | 1.20 / 1.16 |
| the same, a grainy far field allowed (2) | 2.01 / 2.06 | 1.81 / 1.90 | – | 1.88 / 1.92 | 0.94 / 0.93 | 1.04 / 1.01 |
| 20,000 that move, `push_all` | 1.72 / 1.74 | 1.69 / 1.72 | 3.55 / 3.60, `InstancedMesh` | 3.55 / 3.60 | 2.06 / 2.07 | 2.10 / 2.10 |
| 20,000 that move, a plain loop | – | 2.69 / 2.75 | 3.55 / 3.60, `InstancedMesh` | 3.55 / 3.60 | – | 1.32 / 1.31 |
| 50,000 pictures in 2D (1) | 0.96 / 0.97 | 0.94 / 0.94 | 2.38 / 2.37, one array | 2.38 / 2.37 | 2.47 / 2.45 | 2.54 / 2.52 |
| 40,000 large things, standing still | 0.80 / 0.79 | 0.71 / 0.71 | 1.80 / 1.83, `InstancedMesh` in squares | 1.58 / 1.63 | 1.98 / 2.06 | 2.23 / 2.29 |

1. No quick way of three.js applies there: `DirectRenderPipeline` is wrong where things blend, as its own text says.
2. `VisibilityBufferDrawingPipeline`, with the colours of the copies in a buffer. It draws small triangles without four samples a pixel.

**Behind: none of these scenes, at these two moments. Level**: 100,000 copies where a grainy far field is allowed (1.04 and 1.01), and the panes at 1.2 s (1.08, hardly a difference). The rest is ahead, by 1.13 to 2.5 times. **three.js needs less of the page's thread** with the people, 0.20 against 0.50 ms, and with the copies, 0.48 against 0.58; the card has less to do there with the grainy far field, 1.26 against 1.38.

**The state of the card moves these ratios.** Hours before, until the PC was started anew, the card took a third longer for the same picture, and nobody knows why. There the same scenes stood lower: the crowd 0.93 / **0.92**, the panes **0.92** / 0.97, the copies 1.08 / 0.95 and 1.00 / **0.84** with the grainy far field, lamps 1.04 / 0.97, things of their own 1.57 / 1.59, large things 1.77 / 1.84. Sparks (1.28) and a plain loop (1.41 / 1.36) stood higher.

**Another browser gives other ratios.** The same card, Chromium 148 and Chrome 159 by turns within the same minutes, 0.8 on its way, times against three.js at its best: large things 1.85 and 1.74, things of their own 1.40 and 1.49, copies 1.11 and 0.97 (both beside the visibility buffer), panes 1.01 and **0.93**, lamps 1.12 and 1.05.

**How many copies fit** at 60 pictures a second is no difference worth a number: with meshlets three.js holds nearly as many as Bones.

**Mac mini M4**, macOS 26.2, Chrome 160 in a window, 1920x1080, no limit, 27 December 2026. Milliseconds a picture over **the whole way of the camera**: the seconds of one round (31.4 s, with the large things 125.7 s) divided by the pictures drawn in it, from 20 s after a scene is ready. The middle of two rounds by turns, which agree within 2 %; the rows of 0.7 are of 26 December.

| Scene | Bones 0.7 | Bones 0.8 | three.js as before | at its best | Times with 0.7, at its best | with 0.8 |
| --- | --- | --- | --- | --- | --- | --- |
| 200,000 sparks, moved by the card | 3.49 | 2.87 | 2.28, on the card too | 2.28 | **0.65** | **0.79** |
| 4,000 things of their own | 2.95 | 2.27 | 2.77, one `BatchedMesh` | 2.76 | 0.94 | 1.22 |
| 500 lamps that move | 5.90 | 5.18 | – | 6.50, `ClusteredLighting` | 1.10 | 1.25 |
| 400 panes that blend | 13.69 | 9.22 | 11.91, sorted, one by one | 11.79 | **0.86** | 1.28 |
| 1,000 people who walk | 4.98 | 4.71 | 6.83, one baked walk for all | 6.83 | 1.37 | 1.45 |
| 40,000 large things, standing still | 2.97 | 2.72 | 5.20, meshlets | 5.20 | 1.75 | 1.91 |
| 20,000 that move, `push_all` | 5.03 | 4.70 | 9.48, meshlets | 9.47 | 1.88 | 2.01 |
| 100,000 copies | 6.96 | 6.29 | 18.90, meshlets | 18.33 | 2.63 | 2.92 |
| the same, a grainy far field allowed (1) | 6.96 | 6.29 | – | 13.38 | 1.92 | 2.13 |

1. The visibility buffer, as on the RTX 5080.

**Behind with sparks, 0.79 times. Ahead in the other seven of these eight scenes, by 1.22 to 2.92 times.** The sparks cost the card more in Bones; it moves them in every picture, and three.js 60 times a second. At 60 pictures a second both would do the same work; that was not measured.

- **From 1.2 s after ready** the ratios are the same within 0.02, but for the large things, 1.86. three.js was not measured by turns with Bones there for sparks, things of their own, lamps and large things.
- **The panes are the same, their light is not** ([above](#small-scenes-with-08)), and the view decides: 12.00 against 11.26 ms where the camera stands at 1.2 s, 0.94 times, and 6.14 against 9.99 where it stands at 20 s, 1.63 times.
- **three.js needs less of the page's thread** in two scenes: 0.07 against 0.30 ms with the people and 0.17 against 0.38 with the copies. The card decides both.
- **Not measured with the finished 0.8**: pictures in 2D and a plain loop. With a state on its way (079a8612) they stood at 1.17 and 1.80 times, 1.2 s after ready.

**RTX 5090**, Core Ultra 9 285K, Linux, Chromium 148 in a window, 1920x1080, no limit, 27 December 2026. Milliseconds from picture to picture, 1.2 s after a scene is ready / after 5 s; the camera has gone on in between, so that is another view. 0.7 is the release, 0.8 is dc894da62. The middle of three rounds by turns, or of six where the first three lay more than 5 % apart. Bones draws on the page here, as three.js does (`BONES_WORKER=0`, [why](#small-scenes-that-load-one-thing)).

| Scene | Bones 0.7 | 0.8 | three.js as before | at its best | Times with 0.8, as before | at its best |
| --- | --- | --- | --- | --- | --- | --- |
| 4,000 things of their own | 2.33 / 0.57 | 0.56 / 0.57 | 1.00 / 1.00, one `BatchedMesh` | 0.99 / 0.99 | 1.79 / 1.77 | 1.78 / 1.75 |
| 400 panes that blend | 1.12 / 1.33 | 0.91 / 1.05 | 0.84 / 0.95, sorted, one by one | 0.84 / 0.95 | 0.93 / **0.91** | 0.93 / **0.91** |
| 200,000 sparks, moved by the card | 0.57 / 0.57 | 0.55 / 0.56 | 0.57 / 0.57, on the card too | 0.57 / 0.57 | 1.04 / 1.03 | 1.04 / 1.03 |
| 500 lamps that move | 1.11 / 1.11 | 0.97 / 0.98 | 1.03 / 1.05, `ClusteredLighting` | 1.03 / 1.05 | 1.06 / 1.07 | 1.06 / 1.07 |
| 1,000 people who walk | 0.68 / 0.67 | 0.67 / 0.66 | 1.01 / 1.01, one baked walk for all | 1.00 / 1.00 | 1.50 / 1.53 | 1.49 / 1.52 |
| 100,000 copies | 1.50 / 1.51 | 1.42 / 1.43 | 1.87 / 1.85, meshlets | 1.87 / 1.85 | 1.32 / 1.30 | 1.32 / 1.30 |
| 20,000 that move, `push_all` | 1.14 / 1.14 | 1.23 / 1.17 | 1.90 / 1.92, `InstancedMesh` | 1.89 / 1.89 | 1.55 / 1.64 | 1.54 / 1.62 |
| 20,000 that move, a plain loop | – | 1.73 / 1.92 | 1.90 / 1.92, `InstancedMesh` | 1.89 / 1.89 | 1.10 / 1.00 | 1.09 / 0.98 |
| 50,000 pictures in 2D | 0.56 / 0.55 | 0.55 / 0.55 | 1.55 / 1.50, one array | 1.55 / 1.50 | 2.83 / 2.72 | 2.83 / 2.72 |
| 40,000 large things, standing still | 0.58 / 0.57 | 0.56 / 0.57 | 1.21 / 1.24, `InstancedMesh` in squares | 1.02 / 1.03 | 2.14 / 2.18 | 1.82 / 1.82 |

**Behind: the panes that blend**, 0.91 times after 5 s. At 1.2 s that is 0.93, which we count as level; 0.7 stood at 0.75 and 0.72. **Level**: sparks, lamps, and after 5 s things moved in a plain loop (1.09 at 1.2 s; its rounds lie up to 17 % apart). The rest is ahead, by 1.30 to 2.8 times.

- **Beside 0.7** the panes take a fifth less time and the lamps an eighth. Things of their own are at full speed after 1.2 s, where 0.7 still looked at each mesh and took four times as long; after 5 s both take the same. `push_all` takes [longer](#where-bones-is-behind), by 8 % at 1.2 s and 3 % after 5 s. The rest differs by less than 8 %.
- **The visibility buffer of three.js is slower here than its meshlets**, 2.07 against 1.87 ms with 100,000 copies. On the RTX 5080 and the M4 it is the quicker way.
- **Times near 0.55 ms say little about an engine.** Five scenes of Bones end there, though their threads and cards have quite different work, and a page that only clears the screen takes 0.38. What a lighter picture would gain is hidden below that.

### A start on a slow line with a slow processor
**Bones shows its first picture later than three.js at a first visit, by 0.9 to 2.0 s, and sends more than twice as much.** RTX 5080, Windows 10, Chrome 159 in a window, a line of 10 Mbit/s with 40 ms before each answer, every process of the browser slowed four times; the middle of three visits by turns, 27 December 2026. Seconds to the first picture, and until the page says that all is there. 0.7 is the release, 0.8 has the engine of dc894da62. **Bold** is later than three.js. The copies and the people were measured while the card was in its slow state ([above](#small-scenes-with-08)), the 4,000 things after it: with 0.8 their first picture came 0.3 s sooner then at the first visit, three.js's 0.2 s.

| Scene | Side | Sent | First visit: first picture | all there | Second visit: first picture | all there |
| --- | --- | --- | --- | --- | --- | --- |
| 4,000 things of their own | Bones 0.7 | 800 KB | **5.6** | **6.0** | **2.6** | **3.8** |
| | Bones 0.8 | 785 KB | **4.8** | **5.1** | **2.5** | **2.7** |
| | three.js, one `BatchedMesh` | 343 KB | 2.8 | 4.1 | 1.4 | 1.9 |
| 100,000 copies | Bones 0.8 | 785 KB | **3.4** | 5.4 | 0.7 | 0.9 |
| | three.js, visibility buffer | 343 KB | 2.4 | 10.1 | 1.0 | 3.8 |
| 1,000 people who walk | Bones 0.8 | 820 KB | **3.1** | **7.0** | 0.5 | 0.7 |
| | three.js, one baked walk | 378 KB | 2.2 | 4.8 | 0.8 | 1.3 |

- **4,000 different things stay a loss at both visits.** 0.8 is sooner there than 0.7, by 0.8 s at the first visit. At the second the first picture comes at the same time, and all is there 1.2 s sooner.
- **At the second visit** Bones is sooner with the copies and the people. At the first one the copies are all there after half the time of three.js, and the people 2.3 s later.

**More things than that**: with 90,000 different things a start took more than a minute on that machine (Windows, Direct3D), and 128,000 were not there after two and a half. With 64,000 more than nine tenths of that time went into the program itself, not into the browser or the card, and it grew faster than the number of things. **A cause is found and gone**: the game asked the browser for memory 64 KB at a time, and each such step costs more the more memory there is, in browsers on Windows always, elsewhere where a page has no threads. Now the page sets memory aside by the lot (`engine/rhi/web/host.js`). In Edge 159 on Windows the way to 224 MB took 0.7 to 0.8 s and takes 4 ms; to 900 MB it took 11 to 14 s and takes 0.05 s. With that a start of 64,000 things takes 6.4 s in Edge on that machine, where two visits before the change took 26.5 and 42.4 s. 90,000 were not measured again. Ordinary games start 0 to 4 % sooner there, which is within the spread. On Linux with an RTX 5090 90,000 show their first picture after 8 to 12 s. The card holds a third of what it held before the change, 1.9 instead of 5.9 GB with 64,000. A `BatchedMesh` of three.js with 64,000 was refused by the card on the same machine.

A page of Bones sends about twice as much as a small page of three.js, and on such a line that alone is a third of a second.

### three.js's own examples with 0.8
The same twelve pages as [with 0.7](#threejss-own-examples). **Of twelve, Bones is ahead in two on an M4, level in five and behind in one. Four have no verdict**, for Bones did less there than the page, and the way that does as much was not run.

**Mac mini M4**, macOS 26.2, Chrome 160 in a window, 1920x1080, no limit, 27 December 2026: milliseconds from picture to picture, 1.2 s after a page is ready, the middle of three rounds by turns. The engine is that of the release. *Times* is three.js / Bones; less than 8 % is no difference, a loss is **bold**. The ratios of 0.7 are from another day.

| Example | Bones | Bones 0.8 / three.js | Times | With 0.7 |
| --- | --- | --- | --- | --- |
| `meshlets_city` | `gfx` | 14.28 / 12.16, meshlets (1) | **0.85** | **0.86** |
| `skinning_instancing` | `gfx.Batch` | 1.83 / 1.75 | 0.95 | **0.67** |
| `loader_gltf`: one helmet | `gfx` | 0.85 / 0.85 | 1.00 | **0.77** |
| `mesh_batch`: 512 things of three shapes | `mat.Painter` | 0.94 / 0.96, one `BatchedMesh` (2) | 1.02 | 1.02 |
| `compute_particles` | `rhi` | 1.34 / 1.38 | 1.03 | 1.03 |
| `instance_mesh`: 1,000 heads that turn | `mat.Painter` | 1.06 / 1.13 | 1.07 | **0.89** |
| `ocean` | `gfx` | 1.40 / 1.53 | 1.10 | 1.08 |
| `generator_city` | `gfx` | 7.29 / 8.08 | 1.11 | 1.11 |

1. Not three.js's quickest way there. Its visibility buffer was not run this time; beside 0.7 it took 9.75 ms where the meshlets took 12.15 to 12.4. Beside that, 14.28 would be **0.68** times: reckoned, not measured.
2. Nor is this. With its copies drawn together three.js was 5 % quicker beside 0.7. That would still be level.

**Without a verdict** in this run, **Bones / three.js**, ms. These times say what a game could do, and not who is quicker:

| Example | What is less in Bones | Time | The way that does as much, as far as we know |
| --- | --- | --- | --- |
| `performance_renderbundle` | one material and fifteen draws, where the page has 4,000 of each | 0.95 / 4.04 | **0.89** times with 0.7, not measured with 0.8 |
| `postprocessing_ao` | no smoothing over time | 1.83 / 2.28 | 2.66 / 2.27, **0.85** times, with a state on the way to 0.8 |
| `shadowmap_csm` | one batch, where the page has a mesh for each of 80 boxes; the far shadow maps are drawn in turns | 0.96 / 1.18 | 1.04 / 0.93, **0.89** times, with a state on the way to 0.8 |
| `lights_clustered_city` | lamps with a harder edge | 2.56 / 3.42 | 1.13 times with 0.7, not measured with 0.8 |

**The card has more to do in Bones** in `meshlets_city` (14.4 against 11.9 ms by its own clock), `skinning_instancing` (2.05 against 1.75) and `mesh_batch` (0.55 against 0.36).

**The start of small pages**, RTX 5090, Linux, Chromium 148 without a window, 0.8 is dc894da62, three.js in one small file with only what the page needs; milliseconds to the first picture at the first / second / third visit, the middle of five rounds by turns, 27 December 2026, with a fast line. **Bold** is more than 8 % later than three.js.

| Page | Bones 0.8 | three.js | Sent at a first visit, Bones / three.js |
| --- | --- | --- | --- |
| `instance_mesh`, 1,000 heads | 198 / **167** / 164 | 190 / 152 / 158 | 532 / 251 KB |
| `mesh_batch`, 512 things | 203 / **172** / **170** | 189 / 151 / 152 | 528 / 253 KB |
| `shadowmap_csm`, sun shadows | **305** / 179 / 176 | 239 / 183 / 181 | 477 / 251 KB |
| `skinning_instancing`, figures | 289 / 186 / 194 | 297 / 195 / 192 | 3.18 / 2.44 MB |
| `loader_gltf`, one helmet | 457 / 416 / 401 | 569 / 436 / 437 | 4.63 / 4.24 MB |

On such a machine four of five start as early as three.js on a first visit, the helmet a fifth sooner, and the one with sun shadows 66 ms later. At the second visit two of five start later, by 15 and 21 ms. A small page of Bones still sends about twice as much, which these times do not show and [a slow line](#a-start-on-a-slow-line-with-a-slow-processor) does.

### Five games on an M4 with 0.8
The [five shows](#five-games), Bones held at High. The same Mac, browser and day as the examples above, no limit, three rounds a side by turns, 1.5 s after a game is ready, in motion. Milliseconds from picture to picture, **Bones in its worker / three.js on the page**.

| Game | 1920x1080 | Times | With 0.7 | 3024x1704 | Times |
| --- | --- | --- | --- | --- | --- |
| show_players | 4.96 / 4.59 | 0.93 | **0.91** | 8.61 / 8.45 | 0.98 |
| show_sprites | 1.01 / 1.22 | 1.21 | 1.20 | no verdict (1) | |
| dogfight | 11.63 / 14.44 | 1.24 | 1.23 | 20.60 / 26.41 | 1.28 |
| show_worlds | 9.78 / 12.51 | 1.28 | 1.26 | 20.37 / 26.19 | 1.29 |
| show_isle | 3.32 / 4.78 | 1.44 | 1.47 | 5.17 / 7.90 | 1.53 |

1. 1.60 / 1.17 ms, but Bones draws all 3024x1704 pixels there and three.js 1512x852, a quarter of them.

**Ahead in four of five at 1920x1080. Not in `show_players`**: 0.93 counts as level by our rule, but three.js was the quicker one in every round. Beside 0.7 nothing moved by more than a few hundredths: what 0.8 makes quicker in small scenes does not show in these games.

- **The second visit starts later with Bones**: the last large change of the picture comes after 0.57 against 0.23 s in `show_players`, 0.34 against 0.07 in `show_sprites` and 0.28 against 0.05 in `show_isle`. For `show_worlds` and `dogfight`, whose views drift on after the start, this rule gives no time worth printing.
- **`show_worlds` took 8.4 to 9.0 ms in states of 25 and 26 December** and 9.78 here. Nobody has looked into it yet.
- **three.js with WebGL** was not ready after 90 s in `dogfight`, in all six tries. We do not know why.
- **Bones on the page, without its worker,** is left out where a picture takes 8 ms and more: without the beat of a screen its waiting for the card says nothing about speed. In the other games it is as quick as in the worker, within 4 %.

### Three quick ways that 0.7 left out
What the tables of 0.7 below say about the RTX 5080 changes so, with three.js at its best (measured again with Bones 0.7, 27 December 2026, in the night, with the card in its quick state, Chromium 148):

| Scene | Printed for 0.7 | With three.js at its best |
| --- | --- | --- |
| 500 lamps that move | 1.10 | 1.01: level |
| 100,000 copies | 1.23 | 1.15, and 0.98 beside the visibility buffer: level |
| 40,000 large things, standing still | 2.60 | 2.19 |
| the other six | | less than 5 % from what was printed |

So on that card three scenes of nine reach 1.2 times with 0.7 at 1.2 s: things given by `push_all`, pictures in 2D, and large things that stand still. The sentence below that counts six is about 20 s after the start and three.js as it was driven then. Measured again only in the slower state of the machine, two of those six did not reach 1.2 there, with either way of three.js; in the quiet state six should become five, which is reckoned, not measured. Whether the rows of the other machines move as much is not known.

### Where Bones is behind
With 0.8, three.js at its best:
- **[A start on a slow line](#a-start-on-a-slow-line-with-a-slow-processor)**: the first picture 0.9 to 2.0 s later at a first visit, and twice the bytes. Small pages start later at some later visits too ([four of five start as early at the first](#threejss-own-examples-with-08)).
- **Panes that blend**: 0.91 times on an RTX 5090 after 5 s, level at 1.2 s (0.93).
- **On an RTX 5080 only while the card was in a slow state** that nobody could explain: a crowd (0.92 times), panes (0.92) and 100,000 copies where a grainy far field is allowed (0.84). In its quick state no scene is behind there.
- **200,000 sparks on an M4**: 0.79 times (0.65 with 0.7). All of it is the card.
- **three.js's own examples on an M4**: a city of meshlets, 0.85 times beside meshlets and about 0.68 beside the visibility buffer. With states on the way to 0.8 occlusion smoothed over time stood at 0.85 and sun shadows in four maps at 0.89; [neither was measured again](#threejss-own-examples-with-08). `show_players` in motion is level at 0.93, on three.js's side.
- **The second visit of games on an M4**: 0.2 to 0.35 s later in [three of five](#five-games-on-an-m4-with-08).

**Behind its own 0.7**: 20,000 things moved with `push_all` take 1.23 instead of 1.14 ms a picture at 1.2 s, and 1.17 instead of 1.14 after 5 s (RTX 5090, the middle of six rounds). The page's thread needs 0.04 ms more, which is beyond the spread of the rounds, and the card a little less; what else the picture at 1.2 s waits for is not known.

**On an RTX 5090** (Linux, 1920x1080), with 0.7:
- **Thousands of things that each have a mesh and a material of their own, in their first seconds**: 0.41 times as many pictures as three.js with one `BatchedMesh`. Bones looks at every mesh first. In an earlier state (d9ab3b73) that lasted 2.5 s without a limit and 13.75 s at 60 pictures a second, where it took 3 to 4 ms of the thread and made no picture late. After it Bones shows 1.67 times as many.
- **400 panes that blend**: 0.74 times from one side, level from another (0.96). [The view decides](#small-scenes-that-load-one-thing), not the time.
- **500 lamps that move**: 0.84 times at 1.2 s and 0.81 at 20 s.
- **20,000 things that each move, sent in a plain loop**: 2.89 against 1.92 ms at 1.2 s, in rounds that lie far apart; level at 20 s (0.94). With `Batch.push_all`, which shares the work among the threads, 1.7 times as many.
- **How many things fit at 60 pictures a second** with the drawing that a game has by itself (`mat.Painter`, `gfx.Batch`): a twelfth of three.js's in `mesh_batch` (111,000 against 1,368,000), 0.75 times the heads (147,000 against 195,000), 0.86 times the skinned figures, 0.89 times the things with a material each. With a pass of its own a game has 0.79 times the heads and as many things of `mesh_batch`.
- **Skinned figures in the first seconds**: 0.77 times at 1.2 s, level at 20 s. Neither the thread nor the card explains it; the cause was not looked for.
- **The first picture and the size of small pages**, see [below](#the-start-and-the-size-of-the-examples): 0.28 against 0.19 s for 1,000 heads and for a batch, 0.55 against 0.25 MB.
- **At 3840x2160** the card decides. Five of the nine small scenes were measured at that size, on this machine only and in an earlier state (b74385f0): Bones was behind with panes (0.73 times) and with thousands of things of their own (0.91), level with large things that stand still and with the crowd (both 0.97), and ahead with 100,000 copies only (1.10).

**On a Mac mini with an M4**, with 0.7. Of 49 comparisons at single moments there 14 are behind by more than 8 %, 14 more stay under 1.2 times, and 21 reach it:
- **200,000 sparks**: 0.65 times, from every side. All of it is the card: 3.4 against 2.4 ms.
- **400 panes that blend**: 0.87 times over a whole circle of the camera, 13.69 against 11.91 ms, and from 0.68 to 1.15 from single sides.
- **Thousands of things of their own**: 0.88 times at the start, when Bones looks at all 4,000 meshes once. After that 0.94 over a whole circle, no difference.
- **40,000 large things from single views**: 1.75 times over the whole walk, but down to 0.86 from some places, always beside meshlets.
- **`show_players` in motion**: 0.89 times. Standing still it is level.
- **Seven of the twelve examples**: occlusion that is smoothed over time 0.53 times, a city of meshlets 0.67, skinned figures 0.67 (0.76 with a pass of their own), sun shadows in four maps 0.70, one helmet 0.77, 4,000 things with as many materials 0.89, 1,000 heads 0.89 (1.06 with a pass of their own).

**On an M5 Max** (rented, without a screen), with 0.7:
- **200,000 sparks**: 0.68 times at 1.2 s, 0.63 at 20 s. Here too it is the card.
- **400 panes that blend**: 0.65 times from one side, level from another (0.94).
- **`show_players`** after some play: 0.92 times. The card alone is no reason here, 1.20 against 1.26 ms, and neither is the thread.
- **A crowd** is level at 1.2 s and 1.14 times at 20 s; 20,000 moving things in a plain loop are level at 20 s (1.06).

**On an RTX 5080** (Windows, without a window), with 0.7:
- **4,000 things that each have a mesh and a material of their own, in their first three seconds**: 3.8 ms a picture against 1.5 with one `BatchedMesh`, 0.40 times. After that 0.83 against 1.47.
- **20,000 things that each move, sent in a plain loop**: 3.33 against 2.41 ms, 0.72 times. With `Batch.push_all` 1.63 times as many.
- **400 panes that blend**: 0.86 times from one side, level from another (1.04).
- **A batch of 512 things**: 0.84 times, 0.44 against 0.37 ms.
- **The work of the card** in four of the examples, though all four are level or ahead in pictures a second: a city of meshlets 1.42 against 1.10 ms, occlusion smoothed over time 0.43 against 0.37, clustered lamps 1.09 against 1.01, sun shadows in four maps 0.16 against 0.06. Here the thread of three.js or the waiting between its parts takes longer than that. **A smaller card shows it**: on the M4 three of the four are behind, at 0.67, 0.53 and 0.70 times.
- **The first picture** of the batch and of the sun shadows: 0.42 against 0.27 s (0.35 with a pass of its own) and 0.55 against 0.39. With 0.6.0 it took 0.95 and 1.03. **The second visit** of the occlusion: 0.31 against 0.28 s.
- **The size** of all seven examples measured there, 1.07 to 2.2 times that of three.js's small file.

**The start and the memory**, with 0.7:
- **`show_players` on the RTX 5080**: its picture is at rest after 2.69 against 1.90 s on a first visit and after 0.79 against 0.49 on the second.
- **The second visit** of `show_sprites` (0.23 against 0.19 s on the RTX 5080, at rest after 0.27 against 0.20; 0.15 against 0.07 on the M4) and of `show_players` on the M4 (0.51 against 0.21).
- **The longest gap in the first seconds of a first visit**, on the M4: `show_worlds` stands still for 0.9 to 1.1 s behind its loading screen, `show_players` for 0.18 to 0.23 s in play (0.10 to 0.17 with 0.6.0), `show_isle` for 0.10 s. three.js stays at 0.02, in `show_worlds` at 0.08. On the RTX 5080 `show_worlds` has 0.15 against 0.06, `show_players` 0.08 against 0.05.
- **The first picture of very small pages** on the RTX 5090: `instance_mesh` 0.28 against 0.19 s, `mesh_batch` 0.28 against 0.19, `skinning_instancing` 0.36 against 0.28, `shadowmap_csm` 0.31 against 0.24. [All of them](#the-start-and-the-size-of-the-examples). Bones makes pipelines that a game may need, three.js only those that it draws with. Compiling a lit material takes 39 ms now where it took 80; in three.js it takes 18.
- **Memory of the card** on the RTX 5080: `show_players` 551 against 326 MB, `show_worlds` 540 against 434, `show_isle` 360 against 286 and `show_sprites` 129 against 75. Only `dogfight` is level, 774 against 835. On the M4 only `show_players` holds more, 529 against 374.
- **`show_sprites`** also sends more, 1.28 against 0.90 MB, and its page holds more memory, 104 against 58 MB on the RTX 5080 and 96 against 59 on the M4.
- **The work of the card** in `show_players`: 0.83 against 0.59 ms on the RTX 5090, 5.2 against 4.3 on the M4.

**One thing on the screen** is a case of its own. There the browser's work for a picture takes longer than that of either engine, so nobody can be 1.2 times as fast, whatever the engine does.
**A crowd in which nobody does anything of their own** is another: three.js can bake one walk for all and showed 36,000 people at 60 pictures a second, Bones 7,700, each with a pace and a life of their own. With a mixer for each, as people of three.js need who shall do the same, 1,000 of them keep the page's thread busy for 76 ms, those of Bones for 2.6.

### Small scenes that load one thing
Each scene has one load and hardly anything else. A plain picture (no occlusion, bloom or FXAA), 1920x1080, no limit, **in a window**, Bones a17a22cc. Both sides are measured 1.2 s and 20 s after a scene is ready. Milliseconds from picture to picture, **Bones / three.js**; *times* says how many times as many pictures Bones shows. Losses are **bold**; less than 8 % is no difference. three.js counts with the fastest way that we knew then ([three more](#three-quick-ways-that-07-left-out) came later) and with the quicker of its two canvases.

- **The two times are two views as well.** The camera goes round a scene once in 31.4 s, so at 20 s it stands nearly across from where it stood at 1.2 s, at the same place for both sides of the comparison. Each ratio is right for its view; none of them is a mean over all. On the M4 the whole way was measured, and at its end each side takes what it took at its begin: what changes is the view, not the state. Lamps and sparks do not depend on it.
- **Panes** are dear from some sides and cheap from others; that is no slow start.
- **The 40,000 large things** are seen by somebody who walks a round of 125.7 s and looks about. Only on the M4 was the whole walk measured. On the other machines their numbers hold at these two moments and say nothing about the rest.
- **Things of their own** do have a slow start: Bones looks at every mesh first, seen second by second on the RTX 5080 below.
- **Sparks**: three.js moves its own 60 times a second, Bones moves them in every picture. Without the limit of a screen that helps three.js. The loss stands.

**RTX 5090**, Core Ultra 9 285K, Linux, Chromium 148, the middle of three rounds in turns:

| Scene | The way of three.js | At 1.2 s | Times | At 20 s | Times |
| --- | --- | --- | --- | --- | --- |
| 4,000 things, each with mesh and material of its own | one `BatchedMesh` | 2.43 / 1.00 (1) | **0.41** | 0.59 / 0.98 | 1.67 |
| 20,000 copies, each moving, sent in a plain loop | `InstancedMesh` | 2.89 / 1.92 (2) | **0.66** | 2.00 / 1.87 | 0.94 |
| 400 panes that blend | sorted, one by one | 1.14 / 0.84 | **0.74** | 0.82 / 0.78 | 0.96 |
| 500 lamps that move | `ClusteredLighting` | 1.12 / 0.94 (3) | **0.84** | 0.96 / 0.78 | **0.81** |
| 200,000 sparks, moved by the card | on the card too | 0.57 / 0.58 | 1.02 | 0.56 / 0.57 | 1.02 |
| 100,000 copies of one mesh, standing still | meshlets | 1.53 / 1.88 | 1.23 | 1.45 / 1.91 | 1.32 |
| 1,000 people who walk | one baked walk for all | 0.68 / 0.96 (3) | 1.42 | 0.64 / 0.92 (3) | 1.44 |
| 20,000 copies, each moving, `Batch.push_all` | `InstancedMesh` | 1.13 / 1.92 | 1.70 | 1.14 / 1.87 | 1.64 |
| 40,000 large things of 16 kinds, standing still, at these two moments | `InstancedMesh` | 0.57 / 1.17 | 2.04 | 0.57 / 1.11 | 1.94 |
| 50,000 pictures in 2D, given anew in every picture | one array | 0.56 / 1.41 (3) | 2.54 | 0.57 / 1.31 | 2.32 |

1. Bones still looks at its meshes: the three rounds lie between 1.45 and 2.94 ms.
2. Not steady: 2.34 to 2.97 ms. At 20 s it is.
3. With an opaque canvas, which is the quicker one of three.js here.

The work behind the times at 20 s, ms a picture, **Bones / three.js**; what costs more is **bold**:

| Scene | The thread that draws | The card's own clock |
| --- | --- | --- |
| 4,000 things of their own | 0.27 / 0.82 | 0.28 / 0.27 |
| 20,000 moving, plain loop | **1.93** / 1.30 | 0.51 / 1.48 |
| 400 panes | 0.29 / 0.59 | **0.58** / 0.53 |
| 500 lamps | 0.17 / 0.38 | **0.62** / 0.54 |
| 200,000 sparks | 0.07 / 0.09 | **0.22** / 0.19 |
| 100,000 copies | **0.36** / 0.21 | 0.95 / 1.02 |
| 1,000 people | **0.28** / 0.10 | 0.44 / 0.64 |
| 20,000 moving, `push_all` | 0.93 / 1.30 | 0.51 / 1.48 |
| 40,000 large things | 0.30 / 1.04 | 0.32 / 0.41 |
| 50,000 pictures in 2D | 0.41 / 1.24 | 0.16 / 0.24 |

**RTX 5080**, Ryzen 7 5800X, Windows 10, Chrome 148 without a window, a17a22cc, the middle of three rounds in turns:

| Scene | The way of three.js | At 1.2 s | Times | At 20 s | Times | The card's own clock, at 20 s |
| --- | --- | --- | --- | --- | --- | --- |
| 4,000 things, each with mesh and material of its own | one `BatchedMesh` | 3.81 / 1.46 | **0.38** | 0.71 / 1.42 | 1.99 | **0.40** / 0.31 |
| 20,000 copies, each moving, sent in a plain loop | `InstancedMesh` | 3.33 / 2.41 (3) | **0.72** | 3.33 / 2.42 | **0.73** | 0.72 / 1.89 |
| 400 panes that blend | sorted, one by one | 2.20 / 1.88 | **0.86** | 1.60 / 1.66 | 1.04 | **1.42** / 1.02 |
| 200,000 sparks, moved by the card | on the card too | 0.64 / 0.69 (3) | 1.08 | 0.63 / 0.68 (3) | 1.08 | **0.31** / 0.23 |
| 500 lamps that move | `ClusteredLighting` | 1.82 / 2.00 | 1.10 | 1.50 / 1.64 | 1.10 | **1.11** / 0.98 |
| 1,000 people who walk | one baked walk for all | 1.06 / 1.26 | 1.19 | 1.00 / 1.23 | 1.23 | 0.66 / 0.87 |
| 100,000 copies of one mesh, standing still | meshlets | 1.85 / 2.27 | 1.23 | 1.69 / 2.25 | 1.33 | 1.39 / 1.58 |
| 20,000 copies, each moving, `Batch.push_all` | `InstancedMesh` | 1.53 / 2.41 (3) | 1.58 | 1.48 / 2.42 | 1.63 | 0.72 / 1.89 |
| 50,000 pictures in 2D, given anew in every picture | one array | 0.88 / 1.92 (3) | 2.18 | 0.86 / 1.74 | 2.02 | 0.24 / 0.34 |
| 40,000 large things of 16 kinds, standing still, at these two moments | `InstancedMesh` | 0.78 / 2.04 | 2.60 | 0.75 / 1.83 | 2.43 | 0.44 / 0.47 |

**Second by second**, the things of their own (the release, one visit a side): Bones takes **3.8** ms a picture for three seconds and 0.7 from then on, three.js 1.5 all the time. Counted from 2.5 s after the start, in three rounds, it is 0.83 against 1.47. three.js has an opaque canvas in this paragraph.

**Mac mini M4**, macOS 26.2, Chrome 160. Where the view matters, the number is for **the whole way of the camera**: the pictures drawn on it, divided by its seconds, given here as milliseconds a picture. It begins 20 s after a scene is ready. Two rounds, which agree within 1 %, with panes within 2.5. A cheap view weighs more that way, for more pictures are drawn in it; if every half second weighs the same, panes are at 0.84 and no verdict changes. The last column says how the ratio moves from view to view, in steps of half a second. Lamps and 2D have three rounds at 20 s.

| Scene | The way of three.js | Bones / three.js, ms | Times | From single views |
| --- | --- | --- | --- | --- |
| 200,000 sparks, moved by the card | on the card too | 3.49 / 2.28 | **0.65** | 0.64 to 0.68 |
| 400 panes that blend | sorted, one by one | 13.69 / 11.91 | **0.87** | 0.68 to 1.15 |
| 4,000 things, each with mesh and material of its own | one `BatchedMesh` | 2.95 / 2.77 (4) | 0.94 | 0.90 to 1.02 |
| 500 lamps that move | `ClusteredLighting` | 5.89 / 6.47 | 1.10 | 1.08 at 1.2 s |
| 50,000 pictures in 2D, given anew in every picture | one array | 2.50 / 2.91 | 1.16 | 1.17 at 1.2 s |
| 1,000 people who walk | one baked walk for all | 4.98 / 6.83 | 1.37 | 1.29 to 1.47 |
| 40,000 large things of 16 kinds, standing still | meshlets | 2.97 / 5.20 | 1.75 | 0.86 to 2.21 (5) |
| 20,000 copies, each moving, `Batch.push_all` | meshlets | 5.03 / 9.48 | 1.88 | 1.59 to 2.17 |
| 100,000 copies of one mesh, standing still | meshlets | 6.96 / 18.90 | 2.71 | 2.32 to 2.91 |

4. Its start is slower: 3.30 / 2.91 ms at 1.2 s, **0.88** times, while Bones looks at its 4,000 meshes once.
5. Under 1.2 in 11 of 251 half seconds, at the lowest 54 s after the start. The pictures of meshlets come in bursts, so a single half second is rough; the number for the whole walk does not suffer from that.

- **The canvas of three.js** is premultiplied when nobody says otherwise. An opaque one costs Chrome a pass more, which shows in most scenes: panes 0.91 instead of 0.84 ms on the RTX 5090, things of their own 1.10 instead of 1.00. In a few rows it is the quicker one all the same (3).
- **On the RTX 5090 Bones runs on the page**, as three.js does (`BONES_WORKER=0`). As people get it, it runs in a worker, and in a window Chrome gives a worker its pictures at the pace of the screen, so no limit can be lifted there.

**Apple M5 Max**, 18 cores, macOS 27.2.1, Chromium 148, three rounds a side. A machine by itself in what it can say: it is rented, others work on it at the same time, and it has no screen, so pictures begin by a clock of our own. A round counts only when a fixed test picture took its usual time just before and just after, and of each round only the calmest quarter counts, for both sides alike. Do not compare its times with those of the tables above. three.js has its default canvas; an opaque one made no difference in the three scenes where we tried it.

| Scene | The way of three.js | At 1.2 s | Times | At 20 s | Times |
| --- | --- | --- | --- | --- | --- |
| 200,000 sparks, moved by the card | on the card too | 0.81 / 0.55 | **0.68** | 0.88 / 0.55 | **0.63** |
| 400 panes that blend | sorted, one by one | 4.29 / 2.76 | **0.65** | 2.48 / 2.34 | 0.94 |
| 20,000 copies, each moving, sent in a plain loop | `InstancedMesh` | 1.92 / 2.46 | 1.28 | 1.97 / 2.10 | 1.06 |
| 500 lamps that move | `ClusteredLighting` | 1.66 / 1.74 | 1.05 | 1.63 / 1.75 | 1.07 |
| 1,000 people who walk | one baked walk for all | 1.26 / 1.25 | 0.99 | 1.07 / 1.22 | 1.14 |
| 4,000 things, each with mesh and material of its own | one `BatchedMesh` | 0.90 / 0.94 | 1.04 | 0.74 / 0.92 | 1.24 |
| 50,000 pictures in 2D, given anew in every picture | one array | 0.65 / 1.02 | 1.58 | 0.64 / 0.97 | 1.51 |
| 40,000 large things of 16 kinds, standing still, at these two moments | `InstancedMesh` | 0.75 / 1.35 | 1.80 | 0.72 / 1.22 | 1.68 |
| 20,000 copies, each moving, `Batch.push_all` | `InstancedMesh` | 1.50 / 2.46 | 1.64 | 1.15 / 2.10 | 1.82 |
| 100,000 copies of one mesh, standing still | meshlets | 2.03 / 3.77 | 1.86 | 1.64 / 3.77 | 2.30 |

**The first try, with 0.6.0.** Only the work of the thread and of the card, for this was a machine without a window: a rented one with an RTX 5090 and an EPYC 9654, Chromium 148, 1920x1080, ms a picture. These rows carry the fault of our tool: three.js was measured 1.2 s after it was ready, Bones after about 7. In the scene of 40,000 large things the card of three.js has twice as much to do after 8 s as after 1.2.

| Scene | Thread: Bones 0.6.0 | three.js | Card: Bones 0.6.0 | three.js |
| --- | --- | --- | --- | --- |
| 100,000 copies of one mesh, standing still | **0.47** | 0.34, `InstancedMesh`; 0.76, meshlets | 2.88 | 7.01; 1.12 |
| 40,000 large things of 16 kinds, standing still | 0.44 | 2.35, `InstancedMesh` | **1.13** | 0.36 |
| 20,000 copies, each moving | **5.31** | 3.17, `InstancedMesh` | 1.05 | 1.53 |
| 4,000 things, each with mesh and material of its own | **4.52** | 2.54, `BatchedMesh` | **1.78** | 0.34 |
| 1,000 people who walk | **2.66** | 0.43, one baked walk; 76 with a mixer each | **0.95** | 0.63; 1.34 |
| 50,000 pictures in 2D, given anew in every picture | **3.49** | 2.47 | 0.16 | 0.23 |
| 500 lamps that move | 0.40 | 1.16, `ClusteredLighting` | **0.95** | 0.71 |
| 400 panes that blend | 0.78 | 1.82 | **1.22** | 0.60 |
| 200,000 sparks, moved by the card (8) | 0.23 | 0.41 | **0.40** | 0.19 |

8. The sparks of the two sides did not end alike then: no verdict.

A rented machine shares its processor with others, so the times of the thread compare the two sides, measured in turns, and say little about how fast either is elsewhere. The last seven were measured while others used it much.

### Five games
The shows of the web site, Bones held at High so that both draw the same.

**`dogfight` had to be measured anew.** Pictures taken on 26 December 2026 showed that its two sides did not fly the same fight: the page of three.js had the rules of the game from an older Bones. It has those of 0.7 now, and our tool refuses a row when the two sides are not at the same moment of the same fight. The [numbers of 0.5](#beside-threejs-in-05) were not touched by it.

**On an RTX 5090**, Core Ultra 9 285K, Linux, Chromium 148 in a window, 1920x1080, no limit, Bones a17a22cc on the page as three.js is, the middle of three rounds in turns. Milliseconds a picture, **Bones / three.js**; what costs more is **bold**.

| Game | In motion | Times | Standing | Times | The thread that draws | The card's own clock |
| --- | --- | --- | --- | --- | --- | --- |
| show_players | 0.94 / 1.15 | 1.22 | 0.83 / 1.14 | 1.37 | 0.46 / 0.48 | **0.83** / 0.59 |
| show_worlds | 1.69 / 2.20 | 1.30 | 1.60 / 1.99 | 1.24 | 0.50 / 1.18 | 1.32 / 1.56 |
| show_sprites | 0.49 / 0.68 | 1.39 | 0.48 / 0.67 | 1.40 | 0.09 / 0.13 | 0.06 / 0.07 |
| show_isle | 0.65 / 1.22 | 1.88 | 0.63 / 1.20 | 1.90 | 0.25 / 0.61 | 0.32 / 0.36 |
| dogfight | 1.70 / 4.35 | 2.6 | 1.29 to 1.87 / 4.19 to 4.35 | 2.3 to 3.2 | – | 0.96 to 1.45 / 1.15 to 1.58 |

`dogfight` stands at four moments of the fight, both sides at the same. The card needs about the same for it on both sides. What holds three.js up is the first thread of Chrome's graphics process, which works for 4.4 ms on each of its pictures and for 1.3 on those of Bones. A part of that is known: three.js hands its work to the card in about 40 parts a picture, one for each `render` and `compute`, and Bones in 2. That makes about 40 % of the gap on this thread, in a trace of 0.7 s of play. Most of the rest is reading and carrying out the commands of the page, 1.87 against 0.41 ms. Nobody has tried a three.js that hands over less often. An opaque canvas is no quicker for three.js where we tried it, in all but `show_isle`.

**On an RTX 5080**, Ryzen 7 5800X, Windows 10, Chrome 148 without a window, 1920x1080, no limit, a17a22cc, the middle of three rounds in turns. People get Bones in its worker; three.js runs on the page, so both ways of Bones stand here. three.js has its own default canvas, which is the quicker one in all three games where we tried both. **Bones / three.js**, ms a picture.

| Game | In motion | Times | In motion, Bones on the page | Times | Standing | Times | The card's own clock, standing |
| --- | --- | --- | --- | --- | --- | --- | --- |
| show_worlds | 2.36 / 3.49 | 1.48 | 2.37 / 3.49 | 1.47 | 2.18 / 3.25 | 1.49 | 1.85 / 2.02 |
| show_players | 1.32 / 2.04 | 1.55 | 1.26 / 2.04 | 1.62 | 1.18 / 2.03 | 1.72 | 0.87 / 0.89 |
| show_sprites | 0.46 / 0.97 | 2.11 | 0.38 / 0.97 | 2.55 | 0.45 / 0.97 | 2.16 | 0.08 / 0.10 |
| dogfight | – | | 2.19 / 5.36 | 2.45 | 1.72 to 2.47 / 5.26 to 5.99 | 2.4 to 3.1 | 1.33 to 1.96 / 1.78 to 2.40 |
| show_isle | 0.79 / 2.22 | 2.81 | 0.75 / 2.22 | 2.96 | 0.77 / 2.25 | 2.94 | 0.40 / 0.48 |

`dogfight` is the same ten seconds of flight on both sides and stands at the same four moments, with Bones on the page, for only there its clock can be held.

**Standing still at several sizes**, the same machine and state, Bones in its worker: how many times as many pictures Bones shows, beside the quicker canvas of three.js. Below it 0.6.0, the first try, beside an opaque canvas in `show_worlds`.

| Game | 1280x720 | 1920x1080 | 2560x1440 | 3840x2160 | 5120x2880 | ms at 3840x2160, Bones / three.js |
| --- | --- | --- | --- | --- | --- | --- |
| show_players | 2.16 | 1.64 | 1.32 | 1.22 | 1.18 | 2.83 / 3.44 |
| show_worlds | 1.96 | 1.47 | 1.34 | 1.30 | 1.25 | 5.37 / 6.98 |
| with 0.6.0 | – | 1.38 | 1.21 | 1.11 | 1.11 | – |
| show_isle | 3.70 | 2.86 | 2.21 | 1.48 | 1.32 | 1.47 / 2.17 |
| with 0.6.0 | – | 2.7 | 2.1 | 1.25 | 1.12 | – |
| show_sprites | 2.07 | 2.09 | 2.11 | 1.96 | 1.36 | 0.52 / 1.02 |
| dogfight, Bones on the page | – | 2.52 | 2.10 | 1.34 | 1.25 | 4.65 / 6.21 |

The more pixels, the smaller the lead, for then the card decides. `dogfight` stands at one of its four moments here, the same on both sides, three rounds a size; its number is the lower of two, standing still and creeping forward.

In these rows, but for `dogfight`, the page was opened at 1920x1080 and then changed its size. Opened at 3840x2160 the lead there is smaller in `show_isle` (1.36) and `show_sprites` (1.84), and the same within 2 % in the other two.

In motion at 3840x2160, three rounds, it is 1.88 times in `show_sprites`, 1.51 in `dogfight` (4.14 against 6.27 ms, the same ten seconds of flight, Bones on the page), 1.37 in `show_isle`, 1.28 in `show_worlds` and 1.19 in `show_players`.

**On a Mac mini with an M4**, Bones a17a22cc, the last code of 0.7 but for one repair that none of these games meets. Chrome 160, 1920x1080, no limit, three rounds a side (one for `show_isle`), both sides taken at the same moment: *early* is 1.5 s after a game is ready, *settled* 20 s. Milliseconds from picture to picture, **Bones / three.js**; losses are **bold**, less than 8 % is no difference. three.js has its own default canvas, which is its quicker one in every row.

| Game | Moving, early | Times | Moving, settled | Times | Standing, early | Times | Standing, settled | Times |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| show_players | 4.73 / 4.30 | **0.91** | 4.73 / 4.23 | **0.89** | 4.17 / 4.38 | 1.05 | 4.17 / 4.23 | 1.01 |
| show_sprites | 0.89 / 1.07 | 1.20 | 0.89 / 1.07 | 1.20 | 0.89 / 1.08 | 1.22 | 0.89 / 1.07 | 1.20 |
| dogfight, in flight | 11.40 / 13.98 | 1.23 | – | | 11.53 / 14.23 | 1.23 | – | |
| show_worlds | 9.81 / 12.36 | 1.26 | 9.60 / 12.21 | 1.27 | 8.83 / 11.13 | 1.26 | 9.85 / 11.34 | 1.15 |
| show_isle | 3.27 / 4.81 | 1.47 | 3.35 / 4.83 | 1.44 | 3.10 / 4.60 | 1.49 | 3.28 / 4.55 | 1.39 |

`show_sprites` stands right on 1.2: say "about 1.2", not "over". `dogfight` stands at four moments of the fight, both sides at the same.

**`show_players` is where Bones loses.** The card has 5.2 ms of work for a picture and in three.js 4.3, by its own clock and with one picture at a time. The times in the table let pictures overlap, as a game does: the next one is begun while the card still draws the last. From picture to picture with only one at a time was not measured in this series.

**On the M5 Max**, measured as its [small scenes](#small-scenes-that-load-one-thing) were, three rounds a side: *early* nobody plays yet, *settled* comes after 18 s of play. **Bones / three.js**, ms.

| Game | Early | Times | Settled | Times |
| --- | --- | --- | --- | --- |
| show_players | 1.10 / 1.03 | 0.93 | 1.20 / 1.10 | **0.92** |
| show_worlds | 2.69 / 3.25 | 1.21 | 2.38 / 2.67 | 1.12 |
| dogfight | 2.53 / 2.83 | 1.12 | 1.70 / 2.11 | 1.24 |
| show_isle | 0.66 / 0.95 | 1.44 | 0.59 / 0.93 | 1.57 |
| show_sprites | 0.30 / 0.40 | 1.37 | 0.20 / 0.39 | 1.97 |

`dogfight` is the same fight on both sides here, but each flies it by a clock of its own, so they are not the very same pictures. `show_sprites` takes so little that its rounds lie far apart: read it as a direction.

**The first try in motion**, 0.6.0. Milliseconds from picture to picture while the camera moves, without a limit, **Bones 0.6.0 / three.js**, 1920x1080, the middle of three rounds in turns. They carry the fault of our tool: three.js was measured from 1.5 s after it was ready, Bones from about 7.5 s.

| Game | RTX 5080, Windows, Chrome 148 | Times | Mac mini M4, Chrome 160 | Times | MacBook M4 Max, Chrome | Times |
| --- | --- | --- | --- | --- | --- | --- |
| show_isle | 0.85 / 2.26 | 2.7 | 3.55 / 4.78 | 1.35 | 1.26 / 1.60 | 1.27 |
| show_sprites | 0.50 / 1.06 | 2.1 | – | | – | |
| show_worlds | 2.53 / 3.47 | 1.37 | – | | – | |
| show_players | 1.64 / 2.11 | 1.29 | – | | 1.76 / 2.39 | 1.36 |


**The start on the RTX 5090**, seconds, **Bones / three.js**, a17a22cc, three visits each; the better one is **bold**. *At rest* is the last large change of the picture. three.js has the canvas that is quicker in play.

| Game | Ready, first visit | At rest, first visit | Ready, second visit | At rest, second visit |
| --- | --- | --- | --- | --- |
| show_sprites | **0.45** / 0.61 | **0.50** / 0.59 | 0.46 / **0.35** | 0.52 / **0.45** |
| show_players (2) | **1.30** / 1.44 | 1.41 / 1.46 | 0.73 / 0.70 | 0.78 / 0.73 |
| show_isle | **0.54** / 1.01 | **0.64** / 1.02 | **0.50** / 0.64 | **0.56** / 0.65 |
| show_worlds | **0.59** / 2.55 | **1.17** / 2.50 | **0.39** / 1.13 | **0.67** / 1.09 |

2. With an opaque canvas three.js is at rest after 0.71 s on the second visit, and Bones is 10 % later than that.

**The second visits in this table are those of somebody whose graphics driver keeps nothing**, for both sides alike: our tool named the driver a folder that was not there, so it compiled every shader anew. That was found after the measuring, on 26 December 2026. With a driver that keeps them, as players have it, a second visit begins sooner; by how much is measured with the next version. First visits and the other machines are not touched.

**The start and the memory with 0.7**, Bones / three.js; the better one is **bold**, less than 8 % is no difference.

RTX 5080, Windows, a17a22cc, the middle of three visits a side. In each column three.js has the better of its two canvases. *At rest* is the last large change of the picture:

| Game | Ready, first visit, s | At rest, first visit, s | Ready, second visit, s | At rest, second visit, s | Longest gap, first visit, ms | Longest gap, second visit, ms |
| --- | --- | --- | --- | --- | --- | --- |
| show_players | 2.27 / **1.88** | 2.69 / **1.90** | 0.51 / **0.46** | 0.79 / **0.49** | 83 / **46** | **19** / 47 |
| show_sprites | **0.44** / 0.60 | **0.47** / 0.59 | 0.23 / **0.19** | 0.27 / **0.20** | 17 / 17 | 17 / 17 |
| show_worlds (3) | **0.66** / 3.00 | **2.18** / 3.87 | **0.35** / 0.82 | **1.26** / 1.63 | 145 / **58** | 63 / 60 |
| show_isle | **0.54** / 1.31 | **2.12** / 3.00 | **0.26** / 0.44 | 1.98 / 2.13 | **17** / 19 | 17 / 18 |
| dogfight | **4.89** / 6.53 | **5.91** / 7.14 | **0.99** / 3.43 | **2.36** / 4.92 | **18** / 572 | **66** / 225 |

| Game | Sent, MB | Memory of the page, MB | Memory of the card, MB |
| --- | --- | --- | --- |
| show_players | **3.00** / 4.35 | 163 / 152 | 551 / **326** |
| show_sprites | 1.28 / **0.90** | 104 / **58** | 129 / **75** |
| show_worlds | **1.25** / 5.78 | **171** / 262 | 540 / **434** |
| show_isle | **1.14** / 4.43 | **115** / 157 | 360 / **286** |
| dogfight | **2.01** / 9.61 | **265** / 384 | 774 / 835 |

**Several of the [small scenes](#small-scenes-that-load-one-thing) say "ready" later with Bones** on the RTX 5080: sparks after 1.58 against 0.90 s, panes 1.48 against 0.90, thousands of things of their own 1.31 against 0.98. That is each side's own word and not from a film, so it is measured less well than the table above.

Mac mini M4, Chrome 160 (a17a22cc, the middle of two or three visits):

| Game | Ready, first visit, s | Ready, second visit, s | Longest gap, first visit, ms | Sent, MB | Memory of the page, MB | Memory of the card, MB |
| --- | --- | --- | --- | --- | --- | --- |
| show_isle | **1.48** / 3.03 | **0.15** / 0.27 | 100 / **18** | **1.14** / 4.43 | **107** / 168 | **300** / 373 |
| show_sprites | **1.18** / 1.91 | 0.15 / **0.07** | 18 / 18 | 1.28 / **0.90** | 96 / **59** | **92** / 122 |
| show_worlds | **0.60** / 6.82 (3) | 0.42 / 0.41 | 859 and 1127 / **84** | **1.25** / 5.78 | **177** / 314 | 615 / 653 |
| show_players | **3.65** / 4.42 | 0.51 / **0.21** | 184 and 234 / **18** | **3.00** / 4.35 | 160 / 152 | 529 / **374** |

3. Bones is ready with its loading screen here, and stands still once behind it, for the time under *Longest gap*. On the M4 the world itself was seen after 4.1 to 4.4 s in visits of an earlier state (fffd1262), after 4.6 to 5.0 with 0.6.0.

With 0.6.0 `show_worlds` stood still for 1.1 to 1.3 s on the RTX 5080 soon after it was ready; now it is 0.15.

### How many at 60 pictures a second
The same small scenes with more and more things, until a picture takes a sixtieth of a second: long enough that the browser's own work does not decide. The rented machine, 26 December 2026, 0.7 on the way. These counts carry the fault of our tool as well; the differences are many times larger than what a side changes in its first seconds.

| What | 0.6.0 | 0.7, on the way | three.js | 0.7 against three.js |
| --- | --- | --- | --- | --- |
| People who walk (6) | 6,200 | 7,700 | 36,000, one baked walk for all | **0.21 times** |
| Copies of one mesh, standing still | – | 2,940,000 | 372,000 with meshlets, 264,000 without | 7.9 times |
| Lamps that move | 224,000 | 226,000 | 7,055 (5) | 32 times |
| Panes that blend | 7,000 | 8,100 | 3,200 | 2.6 times |
| 2D pictures, given anew in every picture (7) | 356,000 | 841,000 | 334,000 | 2.5 times |

5. Beyond it three.js reports errors of the graphics card: a limit of its lists, not of its speed.
6. Before the last work on crowds.
7. One run a side, later than the other rows and on a less busy machine.

Sparks are left out: a count of a thousand million came out, which cannot be right.

### three.js's own examples
Twelve pages of the examples of three.js, built again with Bones. Our agents chose them before anything was measured; why these and not others was not written down. Bones runs on one thread there, and both sides were taken at the same time after they were ready. Milliseconds from picture to picture, **Bones / three.js**, 1920x1080; *times* says how many times as many pictures Bones shows, less than 8 % is no difference, losses are **bold**. "A pass of its own" is a game that sends and draws its things itself, with `rhi`; the other rows use the drawing named there. In `mesh_batch` and `shadowmap_csm` three.js draws its copies together as Bones does, which is quicker than its page as it is and gives the same picture to the pixel. A win counts only where both sides do the same work; [what Bones does with less](#examples-without-a-verdict) stands apart.

| Example | Bones | Mac mini M4 | Times | RTX 5090, at 1.2 s | Times | RTX 5090, at 20 s | Times |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `skinning_instancing` | `gfx.Batch` | 2.46 / 1.66 | **0.67** | 0.71 / 0.55 | **0.77** | 0.54 / 0.54 | 1.01 |
|  | a pass of its own | 2.19 / 1.66 | **0.76** | 0.51 / 0.55 | 1.07 | 0.51 / 0.54 | 1.06 |
| `loader_gltf`: one helmet | `gfx` | 1.12 / 0.87 | **0.77** | 0.50 / 0.48 | 0.97 | 0.48 / 0.47 | 0.98 |
| `performance_renderbundle`: 4,000 things | as many materials | 4.58 / 4.09 | **0.89** | 1.45 / 1.38 | 0.95 | 1.43 / 1.36 | 0.95 |
| `instance_mesh`: 1,000 heads that turn | `mat.Painter` | 1.26 / 1.13 | **0.89** | 0.50 / 0.49 | 0.98 | 0.50 / 0.49 | 0.99 |
|  | a pass of its own | 1.07 / 1.13 | 1.06 | 0.51 / 0.49 | 0.97 | 0.49 / 0.49 | 1.00 |
| `mesh_batch`: 512 things of three shapes | `mat.Painter` | 0.85 / 0.82 | 0.97 | 0.48 / 0.47 | 0.98 | 0.47 / 0.47 | 1.00 |
|  | a pass of its own | 0.84 / 0.82 | 0.97 | 0.49 / 0.47 | 0.97 | 0.47 / 0.47 | 1.00 |
| `compute_particles` | `rhi` | 1.33 / 1.37 | 1.03 | 0.50 / 0.54 | 1.08 | 0.48 / 0.54 | 1.12 |
| `shadowmap_csm`: sun shadows in four maps | all four in every picture, as the page | 1.32 / 0.93 | **0.70** | 0.52 / 0.60 | 1.17 | 0.52 / 0.61 | 1.18 |

Both columns are of a17a22cc. **On the RTX 5090 most of these pages are too small to tell the two apart**: a page without any engine, which only clears the screen, takes 0.38 ms there, and these take 0.47 to 0.55 on both sides. What an engine adds is so little that a ratio of such times says hardly anything about it. Only the 4,000 materials and the skinned figures at their start ask for more, and how many things fit tells more about the rest.

How many things fit into a sixtieth of a second on the RTX 5090, a17a22cc, three rounds, in a window; beside it the first try, 0.6.0, without a window and against the page as it is:

| Example | Bones | Bones | three.js | Times | First try, 0.6.0 |
| --- | --- | --- | --- | --- | --- |
| `mesh_batch` | `mat.Painter` | 111,000 | 1,368,000 (7) | **0.08** | **0.47** |
|  | a pass of its own | 1,344,000 | 1,368,000 (7) | 0.98 | – |
| `instance_mesh` | `mat.Painter` | 147,000 | 195,000 | **0.75** | **0.41** |
|  | a pass of its own | 155,000 | 195,000 | **0.79** | **0.76** |
| `skinning_instancing` | `gfx.Batch` | 7,150 | 8,280 | **0.86** | **0.61** |
|  | a pass of its own | 13,400 | 8,280 | 1.62 | 1.81 |
| `performance_renderbundle` | as many materials | 35,500 | 39,800 | **0.89** | **0.92** |

7. With its copies drawn together. The page as it is reaches 176,000 at best. `mat.Painter` sends every thing anew in every picture, though only sixteen of them move.

Particles end at 8,000,000 and boxes with shadows at 200,000 on both sides, where the pages end and not the machine: no verdict.

| Example | Bones | Mac mini M4 (a17a22cc) | Times | RTX 5080, Windows (2) | Times | First try there, 0.6.0 |
| --- | --- | --- | --- | --- | --- | --- |
| `postprocessing_ao` | smoothed over time, as the page | 4.28 / 2.27 | **0.53** | 0.79 / 0.82 | 1.04 | **0.74** |
| `meshlets_city` | `gfx` | 14.43 / 9.78 (1) | **0.68** | 1.62 / 1.99 | 1.23 | 1.16 |
| `shadowmap_csm`: sun shadows in four maps | all four in every picture, as the page | 1.32 / 0.93 | **0.70** | 0.52 / 0.72 | 1.39 | – |
| `generator_city` | `gfx` | 7.28 / 8.07 | 1.11 | 1.40 / 1.82 | 1.30 | 1.22 |
| `lights_clustered_city` | with the soft edges of the page | 3.02 / 3.42 | 1.13 | 1.48 / 1.93 | 1.31 | 1.08 |
| `ocean` | `gfx` | 1.42 / 1.53 | 1.08 | 0.67 / 1.42 | 2.11 | 1.75 |

What else they cost on the RTX 5080, **Bones / three.js**; what costs more is **bold**:

| Example | The card's own clock, ms | First picture, first visit, s | Second visit, s | Sent, KB |
| --- | --- | --- | --- | --- |
| `postprocessing_ao` | **0.43** / 0.37 | 0.67 / 1.13 | **0.31** / 0.28 | **1,633** / 826 |
| `meshlets_city` | **1.42** / 1.10 | 1.57 / 2.50 | 0.33 / 0.92 | **521** / 356 |
| `shadowmap_csm` | **0.16** / 0.06 | **0.55** / 0.39 | 0.18 / 0.22 | **422** / 245 |
| `generator_city` | 0.97 / 0.99 | 1.96 / 5.76 | 0.39 / 0.65 | **510** / 300 |
| `lights_clustered_city` | **1.09** / 1.01 | 0.62 / 1.62 | 0.19 / 0.35 | 275 / 256 |
| `ocean` | 0.15 / 0.15 | 0.53 / 0.87 | 0.22 / 0.22 | **666** / 495 |

1. three.js draws it through a visibility buffer here; with meshlets alone it takes 12.4 ms. Settled it is the same: 14.49 / 9.75.
2. The release (1698b38b), `shadowmap_csm` a491210d, which has the same engine.

The M4: Chrome 160 in a window, 1.2 s after a page is ready, three rounds; one for `skinning_instancing`, `loader_gltf` and `meshlets_city`. `ocean` at 1.08 is hardly a difference: Bones moved from 1.36 to 1.49 ms between the rounds. The RTX 5090: Chromium 148 in a window, three rounds. The RTX 5080: Chromium 148 without a window, three rounds, none of them disturbed. **Do not set its times beside those of the RTX 5090**, which are from a window and another system.

- **What the RTX 5080 hides, the M4 shows.** `postprocessing_ao` is level there and `meshlets_city` ahead, for three.js's thread is the slower part: 0.55 against 0.18 ms and 1.28 against 0.15. The card has more to do in Bones in both, and on the M4, where the card decides, they stand at 0.53 and 0.68. Whoever plays on a small card meets the second pair of numbers.
- **With 0.6.0** the first picture came after 1.82 s in `postprocessing_ao`, 1.12 in `lights_clustered_city`, 0.82 in `ocean`, 1.67 in `meshlets_city`, 2.05 in `generator_city` and 1.03 in `shadowmap_csm`, in the same rounds.
- **On the M5 Max** four were tried, with too few undisturbed rounds for a row here: skinned figures and the city of meshlets are behind there as well.
- **`shadowmap_csm` goes both ways.** The card has more to do in Bones on all three machines, 1.20 against 0.59 ms on the M4, 0.16 against 0.06 on the RTX 5080 and 0.14 against 0.07 on the RTX 5090. On the M4 that decides. On the RTX 5080 Bones is ahead all the same, 1.39 times, and on the RTX 5090 1.17 times; that three.js waits longer between its six submits a picture, where Bones has one, is likely and not proven.
- **`mesh_batch` on the RTX 5080 with 0.7** (a491210d, three rounds): 0.44 / 0.37 ms, **0.84** times. 0.6.0 took 0.56 ms in the same rounds, 0.65 times. First picture **0.42** / 0.27 s, 0.35 with a pass of its own and 0.95 with 0.6.0; second visit **0.22** / 0.18 s. At 60 pictures a second it holds 77,000 things against 1,214,000, **0.06** times, and as many with a pass of its own (1.02).
- **The canvas of 0.7** saves Chrome a pass. In an earlier state without it (b74385f0) Bones was behind in all six of these examples on the RTX 5090, 0.63 to 0.89 times.
- **The thread** still needs more in `performance_renderbundle`, 1.03 against 0.53 ms: a bundle of three.js replays what was recorded, and Bones has nothing of the kind.

#### The start and the size of the examples
RTX 5090, Chromium 148 without a window, a17a22cc, seconds to the first picture, **Bones / three.js**, three or five visits each; what is later is **bold**. three.js counts with its quicker way, which is mostly one small file with only what the page needs. *Sent* is everything a first visit fetches, in KB.

| Example | Bones | First visit | Second visit | Sent |
| --- | --- | --- | --- | --- |
| `instance_mesh` | `mat.Painter` | **0.28** / 0.19 | **0.29** / 0.19 | **554** / 245 |
|  | a pass of its own | **0.22** / 0.19 | **0.21** / 0.19 | **554** / 245 |
| `mesh_batch` | `mat.Painter` | **0.28** / 0.19 | **0.28** / 0.19 | **550** / 247 |
|  | a pass of its own | **0.23** / 0.19 | **0.22** / 0.19 | **550** / 247 |
| `shadowmap_csm` | all four maps | **0.31** / 0.24 | **0.32** / 0.25 | **422** / 245 |
| `skinning_instancing` | `gfx.Batch` | **0.36** / 0.28 | **0.36** / 0.30 | **3,101** / 2,379 |
|  | a pass of its own | 0.30 / 0.28 | 0.29 / 0.30 | **3,101** / 2,379 |
| `loader_gltf` | `gfx` | 0.54 / 0.54 | 0.54 / 0.56 | **4,537** / 4,135 |
| `compute_particles` | `rhi` | 0.22 / 0.22 | 0.23 / 0.23 | 263 / 244 |
| `ocean` | `gfx` | 0.33 / 0.32 | 0.31 / 0.32 | – |
| `postprocessing_ao` | as the page | 0.33 / 0.35 | 0.33 / 0.34 | – |
| `performance_renderbundle` | as many materials | 0.31 / 0.38 | 0.30 / 0.39 | **553** / 245 |

**The second visits in this table are those of somebody whose graphics driver keeps nothing**, for both sides alike: our tool named the driver a folder that was not there, so it compiled every shader anew. That was found after the measuring, on 26 December 2026. With a driver that keeps them, as players have it, a second visit begins sooner; by how much is measured with the next version. First visits and the other machines are not touched.

- **Four of these pages start later with Bones**, by 0.07 to 0.10 s with the drawing a game has by itself, where the aim was at most 8 %. The small ones are about twice as large. The 4,000 materials are there sooner.
- **With 0.6.0**, first visit: `instance_mesh` 0.56 s, `skinning_instancing` 0.58, `loader_gltf` 0.90.

#### Examples without a verdict
Here Bones does less than the page of three.js, so these times say what a game could do, and not who is quicker. **Bones / three.js**, ms, the same machines and states as above.

| Example | What is less in Bones | Mac mini M4 | RTX 5090 | RTX 5080, 0.6.0 |
| --- | --- | --- | --- | --- |
| `performance_renderbundle` | one material and fifteen draws, where the page has 4,000 of each | 0.87 / 4.09 | 0.54 / 1.38 | – |
| `shadowmap_csm` | one batch, where the page has a mesh for each of 80 boxes; the far shadow maps are drawn in turns | 1.25 / 1.06 | 0.51 / 0.72 | 0.50 / 0.91 (0.7) |
| `lights_clustered_city` | lamps with a harder edge, which is cheaper | 3.04 / 3.42 | – | 1.56 / 1.88 |
| `postprocessing_ao` | no smoothing over time; beside the page with four samples as well | 1.90 / 2.85 | – | 0.87 / 0.88 |
| `loader_gltf` | the tone curve of Bones, not that of the page | 0.86 / 0.87 | 0.48 / 0.48 | – |

How many things fit is left out for `meshlets_city`: Bones draws copies together there, where the page has a mesh for each.

### Short frames without a window
On Linux, Chrome without a window puts the page together on the processor (`chrome://gpu` says "Compositing: Software only"). That work comes on top of every picture, whatever the page shows: one person cost as much as 1,000. So a time from picture to picture below about 2.5 ms says nothing about an engine there, and neither does a comparison of two such times. What still holds: the time of the thread, the card's own clock, times well above it, and how many things fit into a sixtieth of a second. Take a window, or a Mac, for what is quicker than that; Windows adds nothing of the kind: on the RTX 5080 the ratios with and without a window differ by 2.9 % at most.

### What these numbers cannot say
- **Which side draws a clear pane right.** In the scene with 400 panes that blend Bones' are brighter than three.js's, for the two weigh reflections in another way ([above](#small-scenes-with-08)). Their times are those of the same panes, not of the same light.
- Times below about 1 ms are mostly the browser's on Windows and on a Mac too. That such a game shows 1,000 pictures a second and not 900 is nothing that a player sees.
- The numbers of 0.7 on the RTX 5090, the M4, the M5 Max and the starters are of a17a22cc. The release differs from it by one repair of `Batch.repaint`, which none of these scenes calls; `show_isle` was measured with both on the M4, and they are 1 % apart.
- Where a table says "one round", nothing says how far its numbers scatter.
- Every number is of Chrome or Chromium. Safari and Firefox were not measured beside three.js.
- The machines had other work beside them in some rounds; what the rounds of both sides overlap in is said to be no difference.
- We know Bones better than three.js. Whoever knows how a scene of three.js could be quicker is asked to say so in an issue.

## 0.6.0 beside 0.5.0
Several tables, for no machine has measured everything at once: each names its machine, its browser and the state of 0.6.0 that it saw. **Bold** is worse than before.

- [Twelve games that nobody tuned](#twelve-games-that-nobody-tuned): the start and a frame.
- [The second visit](#the-second-visit), when the game finds again what it made.
- [People and models that come during play](#people-and-models-that-come-during-play): how long the game stops for them.
- [Ground that is not bare](#ground-that-is-not-bare) and [clear glass](#clear-glass): what they cost the graphics card.
- [Bytes](#bytes), and [browsers without WebGPU](#browsers-without-webgpu).
- [On other machines](#on-other-machines).

### Twelve games that nobody tuned
The twelve games that `tools/bones new` makes for one machine, not touched, each built with both versions. 25 December 2026, a DGX Spark (Linux arm64, 20 cores, NVIDIA GB10), Chromium, 1280x720. The middle of three; 0.5.0 (5338247d) stands left of the arrow and
0.6.0 right of it, the finished version (ae6b179b), quality held at Ultra (`BONES_QUALITY=3`), standing still. A difference of a few hundredths of a millisecond may be chance.

| Game | First picture, second visit, s | The thread that draws, ms a frame | The graphics card, ms a frame | Longest gap in the first 5 s of play, ms |
| --- | --- | --- | --- | --- |
| starter | 0.90 → 0.90 | 0.94 → 0.86 | 2.77 → 2.65 | 17 → 17 |
| start_first | 1.20 → 0.85 | 0.97 → 0.93 | **2.43 → 2.46** | 100 → 17 |
| start_third | 1.31 → 0.95 | 1.64 → 1.60 | **3.63 → 3.75** | 67 → 50 |
| start_side | 1.84 → 1.22 | 1.22 → 1.11 | 2.07 → 2.01 | 100 → 50 |
| start_top | 1.07 → 0.70 | **1.12 → 1.15** | 2.82 → 2.54 | 83 → 50 |
| start_boat | 1.92 → 1.82 | 1.67 → 1.51 | 3.70 → 3.54 | 50 → 33 |
| start_flight | 1.94 → 1.87 | 1.34 → 1.18 | **2.57 → 2.64** | 67 → 17 |
| start_race | 1.44 → 1.37 | 1.25 → 0.99 | 3.03 → 2.52 | 50 → 17 |
| start_tiles | 0.44 → 0.33 | 0.56 → 0.48 | 0.04 → 0.04 | 83 → 17 |
| start_blocks | 0.92 → 0.85 | **1.51 → 1.69** | 2.40 → 2.19 | 83 → 17 |
| start_coop | 1.69 → 1.17 | **1.12 → 1.16** | 3.06 → 2.66 | 67 → 50 |
| start_world | 1.18 → 0.94 | 3.65 → 2.19 | 3.50 → 3.07 | 367 → 150 |

- **Second visit**: the first picture comes sooner in eleven of the twelve, by 4 to 35 %. In `starter` it comes when it did.
- **First visit**: sooner in all twelve, by 5 to 27 % (two runs of each, measured at 507f187d, before what is kept for the next visit and what follows in the tables below).
- **Gaps**: no picture is late in `start_first`, `start_flight`, `start_race`, `start_tiles` and `start_blocks`, where one took 50 to 100 ms. A screen of 60 Hz shows a picture every 17 ms. `start_world` still stops for 150 ms.
- **Where nothing is won**: the thread that draws needs more in `start_blocks` (its three runs lie between 1.48 and 1.87 ms), `start_top` and `start_coop`; the graphics card needs 1 to 3 % more in `start_first`, `start_third` and `start_flight`. The runs of both versions overlap in all of these, in `start_top` only just.

### The second visit
What a game works out at its start is kept in the browser and found again at the next visit ([how](../engine/kept/README.md#the-next-visit)). 25 December 2026, Linux x86-64, RTX 5090, Core Ultra 9 285K, Chromium 148.0.7778.96, 1280x720, untouched games in their worker.
Milliseconds to the first picture of a second visit, the middle of five and in brackets the least and the most; in turns without this store (c9a39a81) and with it (43216786).

| Game | Several threads, without | with | One thread, without | with |
| --- | --- | --- | --- | --- |
| start_flight | 1560 (1497 to 1583) | 784 (761 to 804) | 2630 (2611 to 2671) | 953 (944 to 987) |
| start_third | 903 (844 to 928) | 718 (687 to 731) | 1146 (1133 to 1186) | 700 (692 to 728) |
| start_world | 810 (774 to 856) | 666 (653 to 752) | 1096 (1068 to 1148) | 644 (627 to 666) |
| show_players | 755 (714 to 797) | 712 (678 to 746) | 763 (738 to 812) | 713 (698 to 748) |
| starter | 577 (549 to 671) | **634 (613 to 672)** | 703 (661 to 714) | **773 (762 to 794)** |
| starter, all of it there | 985 (904 to 994) | 885 (864 to 906) | 1254 (1222 to 1282) | 1023 (996 to 1038) |

- **`starter` shows its first picture about 60 ms later, and all of it stands 0.1 to 0.2 s sooner.** The game itself starts 160 ms sooner, but then its trees grow at the same time as the shaders of the first picture are made. When the shaders win, the picture comes early, else late.
- **First visits** stay as they were: between 28 ms sooner and 38 ms later, which is about what one visit differs from the next.
- **What is not kept**: people who first come during play, plants, and lands of 2048 samples a side. They are made again at every visit.

### People and models that come during play
Untouched starters, 25 December 2026, a DGX Spark, Chrome, at Ultra, in turns before (dd421acc) and after (9812983a). The middle of five, in brackets the least and the most. In `start_world` it was the people that stopped the game, not its land.

| | Before | After |
| --- | --- | --- |
| start_world, longest pause in play | 283 ms (267 to 283) | 150 ms (150 to 167) |
| start_world, all pauses together | 633 ms (600 to 667) | 333 ms (300 to 383) |
| start_world, the game in a usual frame | 3.0 ms (2.8 to 3.1) | 1.6 ms (1.5 to 1.6) |
| start_party, longest pause at the start | 117 ms (117 to 133) | 83 ms (83 to 100) |
| start_party, work of the game in those pauses | 191 ms (190 to 193) | 128 ms (125 to 129) |

What still takes a long frame is the first person of a page: the browser compiles that code when it is first used, the pictures of cloth are painted once, and the game makes its own moves there.

**Models.** An empty game that thinks up eight swords and four creatures of blobs within four seconds, 960x540, Chromium 148.0.7778.96, Linux x86-64, RTX 5090, with other programs at work (load 22 to 33 on 24 cores). The game's own time for its longest frame of 400, the middle of four runs:

| | Longest frame |
| --- | --- |
| `build_text(…).finish(…)`, one thread | 175 ms (163 to 195) |
| `k.model(…)`, one thread | 19 ms (12 to 24) |
| `k.model(…)`, several threads | 16 ms (13 to 32) |

A game that calls `build_text(…).finish(…)` itself during play still stops for it: write `k.model(…)`. Land is still made in one go where a player flies fast over a `terrain.World` with tiles, and where `kit.Level` opens another level.

### Ground that is not bare
The levels of the starters have `cover`, `vary` and laid paths now; a game you have already gets them only when you write them. A DGX Spark, natively, 25 December 2026, in turns, the middle of six. The machine was busy (load 20 to 50), so compare the two sides only.

| | 0.6.0 before that (424f3324) | with it |
| --- | --- | --- |
| start_third, the graphics card, 1920x1080 | 4.16 ms (4.04 to 4.40) | **4.52 ms (4.48 to 5.24)** |
| start_first, the same | 2.70 ms (2.63 to 2.87) | 2.76 ms (2.68 to 2.81) |
| start_third, its level loaded | 675 ms (619 to 792) | 675 ms (647 to 987) |

The first start on a machine makes one more shader for the grass, which took 140 to 240 ms here, later 7.

### Clear glass
Flat clear glass and glass blocks go along in the one pass of the scene. A Mac mini (M4), Chrome, 1920x1080, at High; milliseconds from picture to picture when the screen sets no limit, the middle of five, in turns, the machine 90 to 98 % idle.

| | Before | After |
| --- | --- | --- |
| a scene of five clear panes, a bottle and smoke | 4.74 (4.72 to 4.74) | 4.15 (4.14 to 4.18) |
| start_blocks with glass blocks built | 7.23 (7.07 to 7.34) | 6.77 (6.57 to 6.85) |

No other starter has clear glass. A picture with water, puddles, frosted or bent glass in it gains nothing: these read the finished scene.

### Bytes
`game.wasm` for one thread, in MB, as it is and with `gzip -9`. 0.5.0 beside the finished version (ae6b179b), built on Linux x86-64. 0.6.0 can do more, and most games pay for it with one to three hundredths of their size on the line.

| Game | As it is | With gzip | |
| --- | --- | --- | --- |
| start_tiles | 2.09 → 1.95 | 0.81 → 0.74 | −8.2 % |
| start_flight | 3.71 → 3.62 | 1.41 → 1.36 | −4.0 % |
| start_boat | 3.71 → 3.62 | 1.41 → 1.35 | −3.8 % |
| start_race | 3.79 → 3.69 | 1.43 → 1.38 | −3.7 % |
| start_blocks | 4.76 → 4.70 | 1.83 → 1.83 | −0.3 % |
| starter | **5.28 → 5.31** | **2.04 → 2.07** | **+1.6 %** |
| start_side | **6.70 → 6.75** | **2.60 → 2.66** | **+2.4 %** |
| start_first | **6.71 → 6.78** | **2.59 → 2.66** | **+2.9 %** |
| start_click | **7.13 → 7.16** | **2.75 → 2.81** | **+2.3 %** |
| start_split | **7.44 → 7.50** | **2.88 → 2.94** | **+2.3 %** |
| start_third | **7.54 → 7.59** | **2.91 → 2.98** | **+2.4 %** |
| start_party | **8.37 → 8.39** | **3.21 → 3.28** | **+2.0 %** |
| start_world | 10.59 → 10.44 | **4.07 → 4.10** | **+0.7 %** |
| start_top | 10.90 → 10.73 | **4.16 → 4.20** | **+0.9 %** |
| start_coop | 11.72 → 11.51 | **4.44 → 4.47** | **+0.5 %** |
| show_worlds | 3.13 → 2.94 | 1.20 → 1.12 | −6.7 % |
| show_sprites | 3.38 → 3.18 | 1.31 → 1.23 | −6.1 % |
| dogfight | 4.95 → 4.80 | 1.95 → 1.89 | −3.5 % |
| show_players | 7.11 → 7.08 | **2.73 → 2.77** | **+1.6 %** |

Beside it lies what comes only when it is needed: a display face for titles where the game names one (21 to 55 KB, fetched at the start), and the letters with serifs and the heavy ones.

### Browsers without WebGPU
Every starter and show game plays through WebGL2, and without a graphics card too, slowly: [what each kind of game costs there](../skills/bones/references/web.md#browsers-without-webgpu), measured on an M4 in Chromium.

### On other machines
With the finished version.

**A Mac.** Of the ten games meant for a MacBook (M4 Max), Chrome, 1920x1080, held at High, only `show_isle` was measured before the release, three rounds of each version. From 0.5.0 to 0.6.0 (ae6b179b) all threads together need 2.52 instead of 2.98 ms a picture, the page holds 110 instead of 129 MB, and a frame takes the same time, 1.26 and 1.28 ms. After the release `show_players` was measured as well: its first picture comes after 1.88 instead of 2.19 s at a first visit and after 0.49 instead of 0.74 at the second, a frame takes 1.76 instead of 2.08 ms, the page holds 124 instead of 222 MB, and 2.90 instead of 2.80 MB are sent. The other eight were not. [Beside three.js](#beside-threejs) has both.

**Safari's engine** (WebKit 27.2 of Playwright, 1280x720, the same MacBook): at 98fd6e48, on the way to 0.6.0, these ten games started and drew the right picture without an error of the graphics card. Nobody took their times.

**Windows.** Windows 10, RTX 5080, Ryzen 7 5800X, 1920x1080, a screen of 60 Hz, the finished version (ae6b179b), every page as people get it, nothing held at High. A first visit has nothing kept, not even the shaders of the driver. Seconds to the first picture, 0.5.0 → 0.6.0; Edge 159 the middle of three rounds by turns, Firefox 150 (Playwright's) one round of four games. In Edge no visit had an error of the graphics card, and all games show 59 to 60 pictures a second.

| Game | Edge, first visit | Edge, second visit | Firefox, first visit | Firefox, second visit |
| --- | --- | --- | --- | --- |
| starter | 3.86 → 3.59 | 1.19 → 0.52 | 17.6 → 12.6 | 9.6 → 4.6 |
| start_side | 4.54 → 3.61 | 2.10 → 0.66 | – | – |
| start_blocks | 5.82 → 3.33 | 0.95 → 0.78 | 19.2 → 8.3 | 10.2 → 5.3 |
| start_world | **3.38 → 3.83** | 1.07 → 0.75 | – | – |
| start_race | 5.42 → 5.08 | 2.64 → 0.88 | – | – |
| show_isle | 0.52 → 0.48 | 0.33 → 0.34 | – | – |
| show_sprites | 0.76 → 0.74 | 0.41 → 0.40 | – | – |
| dogfight | 5.21 → 4.79 | 2.67 → 1.63 | 31.4 → 21.4 | 16.6 → 11.6 |
| show_worlds | 0.58 → 0.57 | **0.26 → 0.36** | – | – |
| show_players | 3.66 → 3.33 | 1.32 → 0.57 | 19.6 → 7.6 | 11.4 → 3.1 |

- **Worse in Edge:** `start_world` at the first visit, in all three rounds, for its scene has more to show: plants on the ground and two paths laid with stones. With the scene of 0.5.0 the new engine shows it after 2.9 instead of 3.5 s. And `show_worlds` at the second visit. The longest pause of `dogfight` after the first picture of a second visit is 200 instead of 112 ms, while that picture comes a second sooner.
- **What the sooner picture costs in Firefox:** shaders that the first picture does not need are compiled while the game runs, one after another. So the longest pause in the first 30 s is 1.6 instead of 3.2 s in `starter`, but 1.5 instead of 0.13 in `start_blocks`, 0.9 instead of 0.35 in `dogfight` and 3.4 instead of 0.17 in `show_players`, and 4 to 8 s after the first picture of a second visit these games show 32 to 53 pictures a second.
- `dogfight` had a black land and sky in this Firefox with 0.5.0; it is whole now. Chrome on Windows was not measured with 0.6.0 yet.

- **Firefox on Linux.** The five demos of the web site in Firefox 162 with WebGPU switched on, RTX 5090, 1920x1080, four threads, the finished version (ae6b179b), seconds to the first picture at the first and the second visit, the middle of three: `show_isle` 0.43 and 0.42, `show_sprites` 0.59 and 0.44, `show_worlds` 0.63 and 0.55, `show_players` 2.92 and 0.82, `dogfight` 5.09 and 0.93. All hold 60 pictures a second; `dogfight` begins with 30 to 34 for its first 4 s, for a reason nobody has looked into. [Its new order of shaders](#firefox-first-what-is-drawn) was measured alone.
- **A screen of 120 Hz.** Nobody has watched a game there yet that cannot draw every picture. Its even pace was tried with made-up clocks only.

## The five demos in 0.5
Measured with 0.5.0 on 24 December 2026, with a screen of 60 Hz. Seconds to the first picture, first and second visit; then frames a second, one number where both visits agree. Other programs were using the Windows PC; the Mac was quiet for Chrome.
**The Safari column is not a stranger's first visit.** This Mac had made the shaders of the demos before and keeps them for every page: whoever comes for the first time waits longer, see below. Its seconds also run until the world stands with nothing missing, not to the first picture: do not compare it with the others.

| Demo | Chrome, Windows | Edge | Firefox | Chrome, Mac | Safari's engine |
| --- | --- | --- | --- | --- | --- |
| *version* | 159.0.8154.112 | 159.0.4402.78 | 162.0.2 | 148.0.7778.96 (for Testing) | that of 27.3 (22626.1.17.11.6), in a test window |
| *machine* | Windows 10, RTX 5080 | the same PC | the same PC | macOS 27.3, M4 Max | the same Mac |
| *Bones* | web host of 7d9d2583 | web host of 7d9d2583 | web host of 7d9d2583 | 7e5c75ef | 7e5c75ef |
| *pixels* | 1920x1080 | 1920x1080 | 1920x1080 | 1919x1081, `dogfight` 1924x1078, `show_sprites` 3024x1703 | differ, beside the times |
| show_isle | 0.2 / 0.2 s, 60 | 0.3 / 0.3 s, 60 | 1.0 / 1.1 s, 55 and 50 | 0.7 / 0.2 s, 60 | 0.6 / 0.3 s, 60; 2560x1440 / 2150x1210 |
| show_sprites | 0.4 / 0.3 s, 60 | 0.7 / 0.5 s, 60 | 13.9 / 13.7 s, 60 | 0.6 / 0.2 s, 59 and 60 | 0.2 / 0.2 s, 60; 2560x1440 |
| dogfight | 3.2 / 1.6 s, 60 and 59 | 6.3 / 1.4 s, 59 | 29.3 / 41.8 s, 56 and 58 | 2.9 / 0.6 s, 59 and 60 | 1.2 / 0.8 s, 58 and 59; 1578x888 / 1322x744 |
| show_worlds | 0.4 / 0.3 s, 57 and 59 | 1.4 / 0.4 s, 57 and 59 | 10.0 / 11.3 s, 42 and 33 | 0.5 / 0.1 s, 59 and 60 | 0.7 / 0.6 s, 58 and 59; 1706x960 |
| show_players | 3.9 / 2.0 s, 60 | 5.9 / 2.2 s, 60 | 22.7 / 23.8 s, 59 | 2.2 / 0.8 s, 59 and 60 | 1.1 / 1.2 s, 59; 2150x1210 / 1706x960 |

On Windows the site was built again in the middle of the rounds.

Chrome on the Mac began with an empty store of shaders, on one thread at the first visit and four at the second; where there were two rounds, the better one stands here.
Recorded for a minute after the climb, `show_isle`, `dogfight` and `show_players` kept 60.0 pictures a second, with one or two gaps of at most 33 ms.

Safari itself was tried with an earlier build (9d8475a8) at an address it had never seen, while other programs used the Mac: the five demos were live after 2.8 to 8.0 s at the first visit, `show_isle` and `dogfight` the slowest,
and after 1.5 to 2.9 s at the second. There too the system may have had some of the shaders. In Safari's engine `dogfight` goes down to Low by itself after 3 to 5 s.

This table was not made again with 0.6.0.

All that was seen: [Windows](perf/windows-browsers.md), [Safari](perf/safari-mac.md).

### Beside three.js in 0.5
The same five games, written a second time with three.js 0.188.0 as its authors advise: the same triangles, lights, pixels and keys, and the same passes as far as three.js has them.
The three.js games are not in this repository.
**These are numbers of 0.5.0**; newer ones stand under [Beside three.js](#beside-threejs).
**Our tool had a fault then**: it took the pictures of Bones about 6 s later after the start than those of three.js. That touches *Frame to frame*, but not that of `dogfight`, which goes by the clock of its fight, and *Longest gap in the first 3 s*, which covers about 9 s of Bones. Times to the first picture, bytes and memory are right.

Measured on 24 December 2026 on a Mac mini (M4, macOS 26.2) in Chrome 160.0.8195.19 at 1920x1080, Bones at 650a856f, just before 0.5.0. A tool that looks from outside took both sides in turns, three rounds for each side of each game; no round failed, and none was disturbed by other programs.
Every number is the middle of its rounds, always **Bones / three.js**. The better one is **bold**. Where neither is, the two are less than 8 % apart, or the table says why there is no verdict.
Bones is held at High here, so that both draw the same. As people get it, it begins with a small picture and climbs.

**The start.** The files come from the same machine, so what a slow line costs is not in here; the bytes are below. A first visit has nothing kept from before.

| Game | First whole picture, first visit, s | The same, second visit, s | Longest gap in the first 3 s, first visit, ms | The same, second visit, ms |
| --- | --- | --- | --- | --- |
| show_isle | **3.28** / 4.66 | 1.84 / 1.89 | 100 / **18** | 18 / 18 |
| show_sprites | **1.33** / 1.90 | 0.21 / **0.07** | 133 / **18** | 34 / **18** |
| dogfight | not measured / 9.79 (1) | 1.48 / 1.01 (2) | **19** / 889 | **35** / 255 |
| show_worlds | 5.38 / 7.78 (3) | 1.47 / **1.32** | 267 / 80 (2) | 50 / 42 (2) |
| show_players | 4.54 / 4.27 | 1.04 / **0.24** (4) | 267 / **26** | 33 / **19** |

1. The tool took the loading screen of Bones for the first picture. Both pages say they are ready after the same time, 8.84 / 8.86 s; at the second visit after 0.83 / 0.77 s.
2. No verdict: the rounds of the two sides overlap.
3. No verdict: only two rounds of Bones count, for the reason under 1.
4. About 0.5 s of it is the camera of the game driving in, which the tool takes for waiting.

**In play.** *Frame to frame* is the shortest time between two pictures when the screen sets no limit. *The card's own clock* is the graphics card's work for one picture; the work of two pictures may overlap. *The thread that draws* is a worker in Bones and the page in three.js, at 60 pictures a second.

| Game | Frame to frame, ms | The card's own clock, ms | The thread that draws, ms a frame | All threads of the page, ms a frame |
| --- | --- | --- | --- | --- |
| show_isle | **4.36** / 4.81 | **4.51** / 5.22 | **2.13** / 3.01 | **3.66** / 5.19 |
| show_sprites | 1.06 / 1.11 | 0.65 / **0.59** | 1.47 / **1.36** | **3.00** / 3.74 |
| dogfight | **14.45** / 16.82 (5) | **11.3** / 12.9 (6) | 1.70 / 1.39 (7) | 3.67 / 3.25 (7) |
| show_worlds | **8.47** / 12.6 | **7.65** / 11.5 | **2.29** / 2.94 | **3.41** / 4.69 |
| show_players | 6.58 / **4.45** | 6.57 / **4.31** | **2.19** / 3.24 | **3.77** / 6.13 |

5. The same 600 ticks of the fight in motion, with Bones on the page's thread too.
6. The mean of four moments of the fight that both sides hold still, so not the ten seconds beside it.
7. No verdict: left to itself, one side is about three seconds further in the fight than the other, so the two do not do the same work.

**Bytes and memory**, in MB:

| Game | Sent | Memory of the page | Memory of the card |
| --- | --- | --- | --- |
| show_isle | **1.23** / 4.43 | **117** / 169 | 443 / **376** |
| show_sprites | 1.49 / **0.90** | 114 / **59** | 132 / **122** |
| dogfight | **2.01** / 9.60 | **244** / 431 | **1053** / 1168 |
| show_worlds | **1.26** / 5.78 | **150** / 322 | 675 / 681 |
| show_players | **2.80** / 4.35 | 220 / **171** | 739 / **402** |

**Where Bones is ahead:** the time for a frame in `show_isle`, `dogfight` and, by most, `show_worlds`; the first picture of a first visit in `show_isle` and `show_sprites`; the pauses at the start of `dogfight`; the bytes sent in all but `show_sprites`, for Bones makes worlds and sounds in the browser where three.js loads them.

**Where Bones is behind:**
- `show_players`: a frame takes 1.48 times as long, the second visit 4 times, and the card holds nearly twice as much. The three.js side plays movement that was recorded from Bones, as a three.js game would; Bones works out bones, feet, cloth and hair in every frame. Bones also draws more passes there, among them a sky with clouds.
- The second visit: `show_sprites` stands after 0.21 instead of 0.07 s, `show_worlds` after 1.47 instead of 1.32.
- The longest gap just after the first start, in `show_isle`, `show_sprites` and `show_players`: a tenth to a quarter of a second, where three.js stays under 0.03.
- `show_sprites` in small things: the card's work, the thread that draws, bytes and memory. A frame takes the same time.
- Memory of the card in `show_isle`.

**What these numbers cannot say:**
- It is one machine, one browser, one size. On other graphics cards a result may be the other way round.
- Pictures missed in play and the longest gap in play are left out. In `show_worlds` those of the three.js side come mostly from our own version of the game, not from three.js, and in `dogfight` note 7 holds.
- The tool was once checked on work of known length; the 8 % come from there. That check was not made again with today's state of the tool.

## Measure

**In any running game, without tools:** Ctrl+Alt+P, or `?BONES_PROFILE=1` in the address. A panel shows the frames a second, the last gaps between pictures (blue in time, yellow late,
red over 50 ms), the time of the game, the host and the GPU, the five dearest passes, what is sent, the quality and the threads. Its button, or Ctrl+Alt+C, copies a report to paste
into an issue: numbers, browser and graphics card, and of the address only settings of the picture, never a room or a token. Switched on late, by the keys, the small
calls of the host (input, sound, files) count as the game's. `BONES_OVERLAY=0` measures without the panel.

Browsers may round GPU times to about 0.1 ms (Chromium 148 on Linux did not). The panel says so when it sees it, and its means are right all the same; in Chrome whole times come with
`chrome://flags/#enable-webgpu-developer-features`.
The tool below starts Chrome with that switched on. On Linux it runs without a window: there read the thread and the passes, not a time from picture to picture under 2.5 ms ([why](#short-frames-without-a-window)).

**From the command line:** `tools/bones profile GAME --web`, or `node tools/profile-web.mjs GAME…`, which has more options (first lines of the file). It plays the game in Chrome
with a walk or with `--play "hold W 2s, look left 45"`. This is `node tools/profile-web.mjs start_side --seconds 5`, on Linux with an RTX 5090:

```
start_side: 5 s, 291 frames at 1280x720, nvidia blackwell NVIDIA GeForce RTX 5090, 4 threads, screen 60 Hz
loading, second visit: first picture after 3.06 s; fetch 52 other files 8.92, device 0.06, game file 0.04, fetch game.threads.wasm 0.02, game started 0.15, pipelines 2.67, first picture 0.06, graphics card done 0.08, last picture 0.07
fps 57.6, 1.7% of the frames late
  ms                             p50     p95     p99   worst
  gap between pictures          16.7    16.7    33.3   116.7
  page thread                   1.55    2.33    4.61   105.7
    the game                    0.94    1.45    3.83   105.2
    writing commands            0.41    0.69    0.82    0.92
    uploads                     0.04    0.06    0.09    0.10
    submitting                  0.03    0.04    0.07    0.28
    showing                     0.01    0.03    0.03    0.94
    the rest of the host        0.10    0.31    0.42    0.48
  zones of the game
    submit                      0.36    0.62    0.84    1.12
    simulate                    0.33    0.53    0.93    4.62
    record                      0.28    0.45    0.56    0.81
    gather                      0.09    0.13    0.14    0.22
    interface                   0.03    0.05    0.09    0.43
  GPU                           2.10    3.92    4.39    4.49
    sky clouds                  0.37    0.67    0.78    1.23
    opaque                      0.35    0.66    0.78    0.87
    sky fog                     0.27    0.48    0.53    1.33
    sky cube                    0.17    0.29    0.32    0.43
    late                        0.16    0.32    0.34    0.52
    exposure                    0.10    0.16    0.16    0.17
    sun shadow 1                0.05    0.09    0.10    0.10
    sky air                     0.05    0.08    0.09    0.09
  picture done after            6.71    10.6    30.4    37.2   the GPU works 14% of the time
a frame: 585 draws, 25 dispatches, 40 passes, 4 submits, 73 pipelines and 624 groups set, 22 writes of 46 KB
made while playing: nothing; memory: game 93 MB, page 12 MB, cleared 7 times
pauses over 33 ms: 2
  117 ms at 4.0 s: the game 111 ms
  67 ms at 6.7 s: neither the page nor its GPU work: the browser, or other programs
held up by pacing: the usual frame has time to spare (page 1.6 ms, GPU 2.1 ms), but 2% came late and the worst pause was 117 ms, in it: the game 111 ms. Try first: spread that work over several frames, or do it while the game loads
```

`--cold` visits for the first time, with no shader kept anywhere. `--trace FILE` is for [ui.perfetto.dev](https://ui.perfetto.dev): pictures, page thread, zones and GPU above what Chrome tells of itself.
`--json FILE` keeps a run and `--compare FILE` finds what grew by more than 20 %, times also by 1.5 ms (exit 1); smaller growth is only told, since
processors at rest change their clocks, and on a busy machine only counts are judged; `tools/bones profile GAME --web --save` and the next run do the same. Several games end in a table:

```
game         first picture   fps   gap p95   worst    page     GPU  held up by
starter             1.22 s  60.0      16.7    16.7    1.66    1.22  nothing
start_side          3.06 s  57.6      16.7   116.7    1.55    2.10  pacing
show_jungle         0.40 s  60.0      16.7    16.7    1.69    2.15  nothing
render_demo         0.52 s  60.0      16.7    16.7    0.80    0.94  nothing
```

## Read the verdict

Read it from the end. *Held up by* is one of
- **the GPU**: pictures are late and it needs most of the frame. The line names the dearest pass. A browser goes on asking for frames while the GPU falls behind, so look at *picture done after* too:
  over a tenth of a second is a queue. It ends at three pictures on a screen of 60 Hz and at six on one of 144, since the engine leaves out a turn then;
- **the page thread**: the game, or the host writing commands, uploading, submitting. Zones say which part of the game (`agent.zone_start`; `engine/kit` has five);
- **loading**: it is smooth, but the first picture came late (over 4 s, on a first visit 10);
- **pacing**: the usual frame is fast enough and some are not. The pauses say what ran in them;
- **nothing**.

**What it can be trusted with.** `tools/test.sh web-profile` slows a game on purpose, on the page thread, on the GPU, with uploads and with one pause, and the tool must name each. The parts of a frame add up to `page`
because every moment is booked to one of them; Chrome's own tracing counted 0.1 ms a frame more in our runs of `render_demo` (the last line of a run with `--trace`). A pass that waits for another on the GPU counts its waiting, on Apple's cards nearly always; the verdict names the pass that was waited for.

**What it costs.** Without `BONES_PROFILE` `perf.js` is not fetched; the host has one empty check at each step of the start and each `mark`. With it: the hooks took about 0.3 ms of the page thread in each frame of
`render_demo` (308 draws): 0.71 ms without them, 1.06 with them, the medians of six runs each by Chrome's own count (`Performance.getMetrics`, 60 pictures a second, Linux, 24 cores that others used too; single runs lay between
0.5 and 1.0, and 0.9 and 1.7). The panel writes itself four times a second, says what that takes (0.5 to 2 ms), and was lost in the noise of the same runs. On the GPU: one small copy a frame, and the timers that the game writes in any case.

## What is usually slow, and what to do
The numbers here are from a Mac mini with an M4, Chrome and the engine before 0.5, [below](#what-was-measured-before-05). They show what is worth looking at first, not what your game will gain.

| Held up by | What it usually is | What to do |
| --- | --- | --- |
| **loading**, on a first visit | Shaders. `voyage` was ready after 14.3 to 14.8 s, once after 24, and after 4.5 s once the system had its 154 pipelines | Fewer different materials, effects and shaders before the first picture. Always look with `--cold` too: a second visit hides it |
| **loading**, on every visit | The world, built in one go. One frame of `voyage` took 4.4 s with one thread, 2.9 s with four | Build it a piece a frame behind a loading screen (`agent.loading`), make it smaller, or bake it and load the file |
| **the GPU**, everywhere | Pixels. Drawn whole at 1920x1080, `voyage` needed 18.9 ms a frame | Leave the size of the picture to [`app.Quality`](#quality); on a game's own frame call `gfx.Frame.grade` |
| **the GPU**, pass `opaque` | Large surfaces over each other: 8.0 of those 18.9 ms | Fewer of them, and `quality.pick([…])` for how far and how much is drawn |
| **the GPU**, pass `late` | Water, glass and particles: 6.1 of the 18.9 ms | Less of them on the screen, and fewer on Low |
| **the GPU**, shadow passes | 3.8 of the 16.6 ms of `meadow` | A shorter `shadow_distance` on low tiers, fewer things that cast |
| **the page thread**, the game | One zone of it. `agent.zone_start` and `zone_end` say which | Do less there, or spread it over frames. A long loop over thousands of things goes to `par.chunks`; it has [several threads only on some pages](WEB_THREADS.md#what-a-host-must-send), so plan for one |
| **the page thread**, writing commands | Many draws | Draw equal things through one `gfx.Batch`, and leave out what the camera does not see. Passes that make the same calls in every frame are recorded once by themselves in Chrome and Edge ([what each thing costs there](../engine/rhi/README.md#what-a-browser-is-sent)) |
| **the page thread**, uploads | Things sent anew in every frame that did not change | Send what changed. In 2D put what stands still between `sprite.Batch.begin_still` and `end_still` |
| **the page thread**, uploads, now and then for tens of ms | Megabytes a frame in several writes, on a busy machine: Chrome makes the writer wait once too much is on its way | Send less. What must go whole goes in one write rather than sixteen ([what was measured](#several-large-writes-in-a-frame)) |
| **pacing**, the game | Work in bursts: `flight` built its land in frames of 50 to 110 ms | A share of it in every frame |
| **pacing**, pipelines or textures | Something seen for the first time in the middle of play | Make it while the game loads |
| **pacing**, neither the page nor its GPU work | Another program, or the browser | Measure again on a quiet machine, then look with `--trace` |

Keep the numbers before you change something: `tools/bones profile GAME --web --save`, change, and the same without `--save`.

### Several large writes in a frame
A page without an engine writes 4.8 MB in every frame (Chromium 148, Linux, RTX 5090). Time in the calls of `writeBuffer`, ms: the middle, and what 95 of 100 frames keep, from the best to the worst run. Crowded: browser and 24 busy programs share two processors.

| | One write | 16 writes, each its own buffer | 16 writes into one buffer |
| --- | --- | --- | --- |
| calm, two runs | 1.3 to 1.8, 1.4 to 1.9 | 0.6 to 0.7, 0.7 to 0.8 | 0.5, 0.6 |
| crowded, three frames at most on their way, four runs | 0.9 to 1.1, 1.0 to 3.2 | 0.3 to 0.7, 0.5 to 1.2 | 0.2 to 0.7, 0.3 to 0.8 |
| crowded, frames pile up, four runs | 1.3 to 17.6, 12 to 34 | 7 to 32, 35 to 74 | 12 to 34, 25 to 74 |

So it is the frames that pile up which make a write wait, and Bones [holds those back](../engine/rhi/README.md#what-a-browser-is-sent). It does not join writes by itself: that would cost every calm frame of such a game about 1 ms more. Another busy Linux machine did see 71 to 77 ms in 17 writes of 300 KB where one write took 1, and why is not proven, so write once where you can.

### A picture with little in it
A small scene used to pay for the whole look: glow, light meter and a last pass were made and drawn although nobody saw them. Since 0.7 a game pays only for what `f.post` shows. Linux, RTX 5090, Core Ultra 9 285K, Chromium 148.0.7778.96 without the
limit of the screen, 1920x1080, the middle of three by turns, 7a6ddbff left of the arrow and 10d10eca right of it. `instance_mesh` is three.js's example with the same name: heads of 967 triangles, each placed anew in every picture by `mat.Painter`.

| | Picture, ms | The thread that draws, ms | The graphics card, ms | three.js: picture, thread, card |
| --- | --- | --- | --- | --- |
| 1,000 heads | 1.11 → 0.99 | 0.26 → 0.17 | 0.21 → 0.18 | 0.87, 0.14, 0.12 |
| 64,000 heads | 12.44 → 7.15 | 12.03 → 6.91 | 5.83 → 5.78 | 4.91, 4.59, 4.75 |
| one head (f563ecf7 → df13a1d7) | 1.08 → 1.01 | 0.07 → 0.07 | 0.10 → 0.06 | 0.89, 0.05, 0.04 |

- **Below one millisecond the browser counts, not the engine**: one head takes nearly as long as a thousand, on both sides. Compare thread and card there, not pictures a second.
- **For a plain look** set it before `Frame.equip`: `f.post = gfx.Post { bloom: 0.0, fxaa: false, sharpen: 0.0, ..gfx.Post.STILL }` takes three passes and none that computes, where it had been four and two.
- **The start**: `Painter` asks for a shader at once in a browser and no longer has the checker made meanwhile. The first picture of `instance_mesh` came after 530 ms and now after 408 on a first visit, 715 and 432 on the second (three.js 237 and 249; abc1bfcb with 3c881146 against e4118999, middle of three by turns, while others used four to eleven of 24 processors).
- `Painter` also draws the backs of triangles, for it cannot know which meshes are closed. three.js leaves them out here. How much of the rest on the card that is has not been tried.

## Quality
**Quality** is `app.Quality` (`engine/app/quality.blood`): `tier` 0 low, 1 medium, 2 high, 3 ultra, and `scale`, the share of the pixels. It begins low
in a browser and climbs. `BONES_QUALITY=0..3` holds a tier, `auto` lets it look for one. No game measures by itself.

How it decides is in [app](../engine/app/README.md#quality). Since 0.6.0 it also tries a better picture after some calm seconds, whatever the timers say, and goes back in one step; everything measured below is from before that. What the tiers cost on an NVIDIA GB10, natively, held one after the other: the least milliseconds of a whole picture on the graphics card,
of 90 to 150 pictures, on a machine that other programs used too.

| | Low | Medium | High | Ultra |
| --- | --- | --- | --- | --- |
| `starter`, 1920x1080 | 2.0 | 3.1 | 3.4 | 4.3 |
| `show_isle`, 1920x1080 | 1.1 | 1.5 | 1.5 | 1.6 |
| `show_worlds`, 1920x1080 | 3.8 | 5.0 | 5.1 | 5.2 |
| `show_sprites`, 3840x2160 | 0.18 | 0.18 | 0.60 | 0.60 |

Two things cost more than the smaller picture saved, so no tier has them by itself:
- **Antialiasing over time** works at the size of the screen: 0.7 ms at 1080p, whatever the scale. Switched on in the middle of a game it also makes every pipeline a second time; Chromium showed nothing for 6.9 s.
- **Enlarging along edges** reads sixteen pixels for each one: 0.8 ms. `Post.quick` takes 0.03, and pictures of two games side by side showed no loss.

How soon the best quality stands, in seconds after the first picture: Windows 10, RTX 5080, Ryzen 7 5800X, 1920x1080 at 60 Hz, one run each, before and after `app.Quality` learnt what loading looks like.

| | Chrome, first visit | Chrome, second | Edge, first visit | Edge, second |
| --- | --- | --- | --- | --- |
| `show_isle` | 1.5, now 1.2 | 1.5, now 0.8 | 1.5, now 1.7 | 1.5, now 0.8 |
| `show_sprites` | 1.6, now 0.7 | 1.2, now 0.8 | 1.6, now 0.7 | 1.3, now 0.8 |
| `dogfight` | 3.6, now 3.3 | 1.4, now 2.6 | 33.3, now 1.1 | 3.9, now 1.0 |
| `show_worlds` | 35.1, now 3.9 | 1.6, now 1.4 | 35.0, now 4.6 | 1.6, now 1.4 |
| `show_players` | 1.1, now 0.7 | 1.0, now 0.6 | 1.1, now 0.6 | 1.1, now 0.6 |

To see for yourself: `BONES_QUALITY=0 BONES_TIMES=1 BONES_HEADLESS=1 BONES_SIZE=1920x1080 BONES_FRAMES=120 build/GAME`, and in Chromium `tools/build-web.sh GAME`, then `node tools/quality-trial.mjs GAME`.
In Chromium, `start_third` at 1920x1080 on the same machine, with other pages at work on the graphics card and the processor slowed six times by Chromium's own switch. Other programs took half of the
processors in the first run and nearly all in the second, so the second shows what the quality does on a machine that is far too slow, not how fast the game is.

| Second | Load | Tier | Scale | Frames a second |
| --- | --- | --- | --- | --- |
| 1 | none | Low | 0.88 | 59 |
| 3 | none | Medium | 1.0 | 60 |
| 4 to 38 | none, then a little on the card | High | 1.0 | 60 |
| 39 | processor slowed | Medium | 1.0 | 29 |
| 40 to 44 | the same | Low | 1.0 | 18 to 59 |
| 45 to 53 | the same, then none | Low | 1.0 | 60 |
| 54 | none | Medium | 1.0 | 60 |

| Second | Load | Tier | Scale | Frames a second |
| --- | --- | --- | --- | --- |
| 1 | none | Low | 0.88 | 22 |
| 2 to 3 | none | Medium | 0.88, 1.0 | 60, 54 |
| 4 to 8 | other programs | Low | 0.88 down to 0.42 | 13 to 37 |
| 11 to 24 | card loaded by six pages | Low | 0.42 | 11 to 47 |
| 39 to 46 | processor slowed | Low | 0.42 | 16 to 42 |
| 47 to 48 | none | Low | 0.42 | 60 |

The first run is from before three later changes of the rules (stepping down again under 25 pictures a second, late pictures as the only proof, one quick second try at the start); the second from before the last two.
Not measured: the load on the card alone with the rest of the machine quiet, and an Apple M4 with this version.

**Watch the column `machine`**: where all processors are busy, the page waits for the browser's own graphics process, and the trial says more about the other programs than about the game.

## Loading
From the click until the game runs smoothly. `tools/bench-loading.mjs GAME…` measures it as a visitor meets it, `tools/bench-start.mjs FILE.wasm` the game's own code alone.
`tools/film-start.mjs GAME…` makes a sheet of pictures of the first second after the page's sky has gone: nobody should be shown a world that is half there.
Before is fabf71d5, after the same with the changes [below](#what-was-done) (9c44f5bd); neither has the smaller files, the quality governor or the worker of 0.5. Chromium 148, 1280x720, Linux, RTX 5090,
24 cores, up to four threads where a game has them, files as GitHub's pages send them. The middle of three visits, both in turns; a first visit has a new profile and an empty shader cache.
Other programs used the machine at the same time, so that a browser waited 0.3 to 5 s only for its graphics device. The times are therefore **from the device to the first picture, in seconds**; about 0.35 s come before.

| Demo | First visit | Second visit | First, 50 Mbit/s and a processor 4 times slower | Second, the same |
| --- | --- | --- | --- | --- |
| show_isle | 0.14 → 0.04 | 0.06 → 0.05 | 0.60 → 0.15 | 0.29 → 0.16 |
| show_sprites | 0.68 → 0.07 | 0.30 → 0.05 | 2.14 → 1.31 | 0.93 → 0.70 |
| show_worlds, its loading sign | 1.22 → 0.12 | 0.75 → 0.07 | 1.85 → 0.53 | 0.97 → 0.31 |
| show_players | 5.48 → 2.77 | 3.48 → 2.81 | 7.00 → 4.90 | 4.55 → 3.34 |
| dogfight | 10.45 → 4.66 | 4.22 → 2.65 | 11.52 → 8.29 | 8.53 → 7.16 |
| starter | 3.46 → 2.00 | 1.61 → 0.95 | | |
| start_side | 4.83 → 2.28 | 2.95 → 2.10 | | |
| village | 16.31 → 7.69 | 5.82 → 4.85 | | |

The first picture of show_sprites was a menu before a black stage then, on both sides; now the page keeps its cover until the stage is there (`Kit.loading`), and that takes no longer than the old black one.
With the first picture of dogfight, starter and village trees, grass or rocks may still be missing. `bones.busy()` is true until they are there.

**In the worker or on the page** (`BONES_WORKER=0`), with the smaller files, the quality governor and the worker of 0.5, before render bundles. Seconds from the click, read from films of the page, the middle of three visits, both in turns:

| Demo | First visit, page | worker | Second visit, page | worker |
| --- | --- | --- | --- | --- |
| show_isle, game ready | 0.78 | 0.77 | 0.67 | 0.59 |
| show_sprites, whole picture | 0.66 | 0.74 | 0.62 | 0.66 |
| show_worlds, the street stands | 1.69 | 1.74 | 1.00 | 1.04 |

<a id="firefox-first-what-is-drawn"></a>

**Firefox, first what is drawn.** Firefox makes pipelines one after the other. Since 0.6.0 a game there makes first what something is drawn with. Two rounds of trials on Linux with an RTX 5090 and Firefox 162, without a window, a new profile for every visit.

The untouched starters and `dogfight` with the way that is in 0.6.0, first visit, seconds to the first picture:

| | start_tiles | start_side | start_blocks | starter | dogfight |
| --- | --- | --- | --- | --- | --- |
| before → after | 3.3 → 1.6 | 6.7 → 4.8 | 6.8 → 5.0 | 6.7 → 6.1 | 8.7 → 6.2 |

The demos with an earlier form of it (before 1df7f034, after the branch up to e614549a), seconds from the opening of the page, the middle of three; the driver's own store of shaders empty, as on a first visit, and full:

| Demo | First picture, store empty | Whole picture | First picture, store full | Whole picture |
| --- | --- | --- | --- | --- |
| show_sprites | 2.84 → 0.93 | 2.89 → 1.09 | 0.58 → 0.44 | 0.72 → 0.71 |
| show_worlds, its loading sign | 2.15 → 0.93 | 4.27 → 3.44 | 0.68 → 0.45 | 1.30 → 1.15 |
| show_players | 4.66 → 3.28 | 4.75 → 3.43 | 1.33 → 1.27 | **1.38 → 1.52** |
| dogfight | 7.97 → 5.72 | 8.44 → 5.92 | 1.50 → 1.12 | 1.65 → 1.27 |

**The price**: what appears after the first picture stops the game's pictures for as long as it is compiled; before, all of that time came before the first picture. In that earlier form `dogfight` stood three times within three seconds, 0.7 to 0.8 s the longest.
Now pictures run for 0.15 s between two such stops, and what only computes is made one at a time once the game runs: the longest stop of `dogfight`, when its trees come in, is 0.35 s.

### What a start consists of
- **Bytes.** GitHub's pages send `game.wasm` as `application/wasm` and gzip it on the way, also text: 1.4 MB for a small demo, 2 MB for dogfight, 4.2 MB for a game with whole characters. Brotli
  would save about a quarter more, but these pages do not send it, and a page that unpacks brotli itself would need the unpacker first. `wasm-opt` saves 3.6 % of what is sent. Neither is done.
- **Compiling the wasm** goes on while it arrives. Chrome keeps the compiled code for the next visit, but only of an answer that comes straight from the network: not of one made by hand, and not beside a `<link rel=preload>` for the file.
  Until 0.5.0 the site's player and packed games handed over one made by hand, to show progress, so every visit compiled anew. We thought that keeping it would hardly help, since the time goes into code that runs once. It is the other way round:
  just because that code runs once, it runs in Chrome's first, plain translation unless a better one was kept. A second visit with the code kept instead of not: `show_players` shows its first picture after 0.87 instead of 1.01 s and `dogfight` after 0.78 instead of 0.94
  (0.5.0, Chrome 148, Linux, RTX 5090, three pairs in turns). Now the page hands on the answer itself and counts the bytes on a copy ([a page of your own](../engine/rhi/README.md#a-page-of-your-own)).
- **The graphics card.** Adapter and device take 0.3 s here, and the game file comes in beside them.
- **Shaders** are the largest part of a first visit. dogfight has 130 pipelines in 68 shaders of 2.5 MB, of which the browser gets 1.25 since 0.6.0. Their compile times add up to 12.6 s, shared out among the browser's threads.
- **The world**, built in one go on the page thread: 1.8 s for dogfight with four threads, 0.4 s and a frame of 0.4 s for the players, nothing worth naming in the other three. Since 0.6.0 no sound is made before the first picture, and a level brings along what its model recipes had to work out for longest (`tools/build-web.sh` writes it beside the scene).

### What was done
1. Pipelines are asked for as soon as the game names them, and made beside the building of the world instead of after it. Chrome holds such requests back until a frame ends, unless something is submitted.
2. The first picture waits only for the pipelines it cannot do without. The others come when it stands. What is marked `//#later` is left out until its pipelines are made
   ([engine/rhi/README.md](../engine/rhi/README.md)): leaves, grass, rocks, glass, effects. Ground, figures and words never are. The same goes for what appears for the first time in play; that was a pause.
3. `vfx` asks for nothing before there is an effect. Its three bakes and its simulation were two thirds of what show_sprites waited for, and nine tenths of show_worlds.
4. A shader is handed to the browser with its first pipeline. Chrome reads them one after the other on the main thread of its graphics process, 8 ms for each 80 KB, and pictures wait for that thread too.
5. `terrain`: fine ground is a shader of its own, for the plain one had to carry it.
6. Building worlds: shade of all parts of a model shared out at once, four corners of noise at a time, `thermal` and rivers with fewer checks, sounds on all threads, no fonts read twice, no characters copied.
   All of it gives the same bits as before.
7. The game's file is asked for and compiled by the page from the first moment on, while the worker starts and gets its graphics card, and then handed over. Since 0.6.0 it is asked for beside `host.js`, no longer after it: 0.08 to 0.09 s sooner on a first visit with 50 Mbit/s and 20 ms to the server.
8. Firefox makes pipelines strictly one after the other, and its pictures stand still meanwhile. So there only those are made that something is drawn with ([above](#firefox-first-what-is-drawn)). Once the game runs, what is marked
   `//#later` is left out there too, and made one at a time with pauses, and so is what computes.
9. A game that opens no scene in any of its files does not compile what draws scenes, effects and ponds: `start_tiles` makes 10 pipelines instead of 66. A game with a sky of its own compiles four fewer.
10. No more than 20 frames with a picture run ahead of the first ones. On a slow graphics card it had been up to 200, which the card then had to draw unseen. So a player sees the first moments of a game that used to run unseen: on a MacBook (M4 Max, Chrome 160) `start_race` is 0.95 s earlier in its race than with 0.5.0 at the same time after the start.
11. What a game made at its start is kept in the browser for [the next visit](#the-second-visit): what took longer than 10 ns for each of its bytes. A land of 26 MB comes back in 45 ms. The page reads it while it waits for its graphics card, and writes it when the start is over.
12. Chrome's second visit makes first the pipelines that the first picture needed the last time, and the others when it stands. Whether that brings anything alone is open: `start_blocks` took 1.47 s with it (1.40 to 2.10), 1.58 without (1.45 to 2.12) and 1.56 in 0.5.0 (1.44 to 2.31), on a DGX Spark, six visits each.

### On a Mac, Chrome gets ten shaders at a time
Chrome on a Mac holds up the page while it takes in new pipelines, the longer the more come at once: `show_worlds` asked for 47 and its page stood still for up to 2.5 s, `show_players` sent 57.
So while a game starts, `host.js` lets at most ten be made at a time there. The whole picture came just as soon.

| First visit, Mac mini, M4, Chrome, 1920x1080 | The page stood still, before | Now (aa25c22a) |
| --- | --- | --- |
| show_players | 3.2 to 3.6 s | 0.4 to 1.1 s, the middle of nine runs 0.65 |
| show_worlds | 0.7 to 2.5 s | 0.5 to 0.8 s |

Other systems have no such limit, and whether it would help them was not measured. Once a game runs, what nothing has used yet is made four at a time in every Chrome: fifty at once held up `show_sprites` for half a second on this Mac.

### What a shader costs to compile
Linux, RTX 5090, driver 620.85, Chromium 148 without a window, every store of shaders empty. 0.6.0 (5919a5b8) beside the branch v07/shaders (4dec3ea5), 26 December 2026.
200 copies of one pipeline at once, each with a text of its own, milliseconds for each; three rounds in turns, the middle with the least and the most. Other programs were at work in the first two, so the quiet third stands beside them.

| | 0.6.0 | Now | Quiet round |
| --- | --- | --- | --- |
| `gfx.Batch`, a lit material | 80 (73 to 127) | 39 (28 to 49) | 73 → 28 |
| `terrain`, a rock: the heaviest | 145 (128 to 219) | 84 (57 to 88) | 128 → 57 |
| three.js r188, `MeshStandardNodeMaterial` | 18 (12 to 20) | | 12 |
| three.js r188, the material with everything switched on | 31 (22 to 43) | | 22 |

It is the driver that takes the time, not the browser, and it takes it for code: calls are put in place, so a function that is called twice is compiled twice, and a branch that is never taken costs as much as one that is. So:
- **What a material does not name is not in its shader.** The light of coats, cloth, leaves, skin, hair, rain and roofs is left out by `//#if` unless the shader says its words ([rhi](../engine/rhi/README.md)).
- **One call instead of two**: a loop over sun and moon, near and far shadow, both looks of a shadow; far ground and near ground share lamps, rain and decals.
- **An effect's look is made with the first effect that has it.** 28 patterns had been in the shader of every spark.

What is left is spread evenly: sun shadow, lamps and the light of the sky take 15 to 20 % each. Some 30 pictures of demos and starters differ by 0 to 6 of 255 at the most and by 0.000 on the mean; `start_world` by 24 on a few pixels at far edges.

The graphics card draws as fast as before: `render_demo` at 1920x1080 natively, the least of 400 frames, five runs in turns, opaque pass 0.774 and 0.774 ms, by night with 600 lamps 0.983 and 0.993, `starter` 0.320 and 0.317, effects 0.106 and 0.102.

**What a player notices** depends on how many processors compile beside the building of the world. First picture of a first visit, the middle of three in turns, 1280x800, the browser on 8 threads and on all 24:

| | 8 threads | 24 threads |
| --- | --- | --- |
| `starter` as `bones new` makes it | 1.99 → 1.67 s | 1.61 → 1.52 |
| `show_players` | 1.77 → 1.54 | 1.69 → 1.51 |
| `third` as `bones new` makes it | 1.75 → 1.74 | 1.53 → 1.39 |

With everything that joined 0.7 until then (9c2f7103), 24 threads, the middle of four in turns on a busier machine: `starter` 1.49 (1.37 to 2.28) → 1.26 s (1.19 to 1.37), `show_players` 1.36 (1.25 to 1.94) → 1.15 (1.13 to 1.28).

A second visit is no faster for it, for the browser keeps what it compiled.

### The first second after the first picture
Pictures are missed there, the same in the worker and on the page. A trace of `show_players` and `starter` on a second visit says why:
- **The climb of the quality.** A browser begins on Low, and 0.75 s later `Quality` has seen enough and goes to High. The four sun shadow maps are then made anew (64 MB) with two pictures of half the size, and one submit holds the browser's graphics process for 31 ms: a gap of 50 to 100 ms, once 216. With `BONES_QUALITY=2` there is none.
- **The host left out one frame too many** after everything new, such as a first effect: the next frame was let go only after the picture in which it could have been drawn. Now it is made up for in that picture.
  Worst gap of the first 3 s with `BONES_QUALITY=2`, three rounds in turns, the same game file with both hosts: `show_players` 50 → 33 ms on a first and on a second visit (49 to 50, 26 to 33). `starter` stays at 133 and 66, for its gap comes with the first picture itself.
- It is not the page's cover: the gaps stay when it goes without fading, and when it never goes. Nor render bundles, nor late pipelines: one start every two pictures instead of four at once changed nothing.

A browser that has just been started takes 0.2 s and more for the first line that anything draws, also in the page's cover, because its graphics process is still waking. In one that is already open the cover takes 2 ms. So open an empty page first when you measure a second visit.

### What did not help
- Dropping unused functions from shaders in `host.js` helped little: 2.5 MB of WGSL became 1.25 MB, and the first picture came no sooner (dogfight, Chrome on Linux with an empty driver store: 2.20 and 2.16 s; the last pipeline 3.8 and 3.6 s). The compilers do that well themselves.
  A later trial on 0.5.0 saw 1.99 and 1.82 s. `host.js` does it all the same since 0.6.0, as it costs next to nothing (4 to 20 ms for all shaders of a game) and shows equal pipelines: a second `vfx.Vfx` makes none.
- More than four threads: 4.25 s for voyage's world with four, 3.9 to 4.0 with eight.
- One loop for the sun and the lamps: no difference. Telling the driver not to unroll loops: 6 %, and a risk on Apple's cards. Lamps as a part that joins with the first lamp: everything would be compiled twice in most games.
- A small pipeline made while the file still comes, to wake the compiler: nothing.
- Four, eight or sixteen spare pipelines at a time beside a loading screen: no difference in show_sprites and show_worlds.
- Limiting rays of shade by the ground, flat nodes for `model.Bvh`: 1 % at the most.
- Keeping plants for the next visit: their pictures are 4 MB each and made in 50 ms, so it would fill 20 MB of a player's disk for 0.2 s. The pictures of people are drawn again sooner than they come back.
- IndexedDB in place of the Cache API for what is kept: the same in Chrome, two to three times as slow in Firefox (32 MB in 8 entries, on a busy machine).

### How to find what a start waits for
`tools/bench-loading.mjs --detail GAME` lists every pipeline with its time and every long frame, also of a game in its worker. Chromium slows no worker, so with `--cpu=4` the game runs on the page; until 0.5.0 that switch left the game at full speed. In a profile of a build with names, small copies look dearer than they are: measure the change itself with `bench-start`.
## Size
A browser fetches and compiles all of `game.wasm` before the first picture. `tools/build-web.sh` keeps it small in eight ways, and `tools/test.sh size` fails when a kit grows by a tenth.

1. **Parts that no file of the game names stay out.** A level may name anything the engine can build, so all of that is reachable from every game with levels. `tools/wasm/held.mjs` looks
   through the code, the levels and the asset names of a game for the words that ask for a part, and hands the linker `held/PART.o` for each that nothing asks for. That file says `false` under the
   very name of `held.PART` ([engine/held](../engine/held/README.md)), comes first and so counts, and the optimiser drops what lay behind the question. `node tools/wasm/held.mjs --why GAME` shows what is
   kept and for which file; `BONES_WITHOUT= tools/build-web.sh GAME` keeps everything. A game whose level names something that was left out says so in its log; build it again.
   People weigh the most, so they are parts of their own: `facets` (low-poly people), `painted`, `older` (their head of 0.7 and 0.8, for `drawn as=0.8`) and `beings` (animal heads and golems; without them `start_third` is 36 kB smaller).
   The built-in letters with serifs and the heavy ones are such parts too, 131 kB and 62 kB with gzip, but nothing is lost with them: they lie in `fonts/`, and the game fetches them when they are first drawn.
2. **Fewer copies across modules** (`-import-instr-limit=40` in `tools/wasm-ld.sh`; LLVM's own is 100). Blood hands the linker some 300 modules, and functions of up to 100 instructions were copied into each that calls them.
   Small maths in the inmost loops says `@inline(always)`, which is copied at any limit. `@inline` is not enough.
3. **No tools of the workshop.** What only runs natively (recordings, reloading a changed level) stands behind `std.os.target() is .Wasm`.
4. **Addresses no longer than they are** (`--compress-relocations`). The linker leaves five bytes for each, most need two or three: 3 to 4 % of the file.
5. **No comments in shaders.** `tools/wasm/lean.mjs` puts blanks in the place of each once the game is linked: a shader is as long as before, lines and columns in messages stay, and gzip makes nothing of
   blanks, so 1.4 % less comes over the line. It counts for your own shaders too. A comment stays when code looks for it: when a `replace`, `split`, `find` or `contains` of the game names words of it (`//`, capitals or several words;
   one small word is no mark), or any text in the code has its `//` and what follows. `//#later` and the other marks for `host.js` stay. `BONES_COMMENTS=1 tools/build-web.sh GAME` keeps all of them.
6. **No comments in the page's scripts.** Those that have a line of their own leave `host.js` and its kind in the same step: 51 kB with Brotli become 38. The empty lines stay, so a message names the same line. `BONES_COMMENTS=1` keeps these too.
7. **Linked with `-O2`, not with Blood's `-O3`.** 2 % smaller and no slower: loops are written out less often. What needs its copy says `@inline(always)`. In Firefox no system of 34 lost more than about 2 %.
8. **Equal functions are one.** `tools/wasm/fold.mjs` joins them after the link and checks the result against the old file. `--quick` leaves it out.

What each game weighs now stands [above](#bytes-of-080). What the first two brought in 0.5, at 9f0e2142:

| `game.wasm`, MB | Before | After |
| --- | --- | --- |
| start_third | 11.3 | 7.4 |
| start_first | 11.2 | 6.6 |
| start_split | 11.3 | 7.3 |
| show_players | 11.2 | 7.0 |
| starter | 6.2 | 5.2 |
| show_cast | 4.9 | 4.1 |
| show_isle | 3.7 | 3.2 |
| start_top, start_coop (they take grafts, so they hold all that a file can name) | 12.3, 13.1 | 10.7, 11.6 |

What it does to loading: `start_third` is 2.86 MB with gzip instead of 4.30 (Brotli 2.10 instead of 3.07), 1.1 s on a line of 20 Mbit/s instead of 1.7. From a warm cache nothing changes: Chrome compiles
a function when it is first called, so the whole file costs it 6 ms instead of 9, and the first picture waits for shaders. In play the page thread needs no more than before (`start_third` 1.4 to 1.6 ms a
frame at 3024x1964 instead of 1.8 to 2.2, `show_players` 1.6 to 1.9 instead of 2.0 to 2.4; Chromium, Linux, Core Ultra 9 285K, part of it from the sky, which no longer works out the same light for every picture).

**After a new Blood** the names of `held` may be others. Then every part is held, nothing breaks, and the suite `size` fails: `node tools/wasm/held.mjs --make` (needs the clang that belongs to the linker, 23).

**When a kit has grown**, build it with `BONES_WITHOUT=` and without to see whether a part came back, then look for a second way into it that does not ask `held`.

## The game in a worker
In Chrome, Edge and Firefox a game runs in a worker of its own and draws from there; in Safari it stays on the page ([how, and why](WEB_THREADS.md)). `node tools/bench-worker.mjs GAME` compares
it with the game on the page's thread, in turns, also with a page that something else holds up for 30 of every 50 ms.

Chromium without a window, Linux arm64 with 20 cores and an NVIDIA GB10, before f53012fb, 960x540, 60 pictures a second, in milliseconds. Other work kept two to three times as many
threads busy as the machine has cores, so read what differs widely, not the last digits. A gap is the time from one picture to the next, usual / slowest twentieth.

| Game | Where | Gap, page calm | Gap, page held up | Input to picture, calm | Input to picture, held up | The page stood still at the start |
| --- | --- | --- | --- | --- | --- | --- |
| starter, 4 threads | worker | 16.5 / 21.1 | 16.7 / 22.7 | 18.3 | – | 40 |
| | page | 16.7 / 21.0 | 12.3 / 38.4 | 11.4 | – | 876 |
| show_isle | worker | 16.7 / 23.4 | 16.8 / 23.5 | 12.2 / 21.8 | 14.1 / 40.0 | 74 |
| | page | 16.7 / 22.9 | 8.2 / 45.8 | 12.2 / 19.6 | 10.6 / 44.2 | 321 |
| show_sprites | worker | 16.7 / 21.0 | 16.7 / 20.8 | 11.2 / 20.9 | 15.1 / 41.0 | 55 |
| | page | 16.6 / 22.3 | 9.2 / 45.4 | 10.4 / 17.9 | 10.0 / 41.8 | 237 |
| show_players, 4 threads | worker | 16.8 / 37.4 | 17.2 / 48.9 | 16.4 / 103.9 | 24.7 / 124.5 | 55 |
| | page | 16.9 / 30.6 | 27.3 / 57.2 | 15.2 / 83.1 | 29.2 / 266.6 | 1275 |

(show_players calm: 7 rounds of 4 s; held up: 3 rounds of 3 s, where the calm part of the worker was once much worse, 132 against 40 in the slowest twentieth. 7 rounds did not repeat it.)
Without shared memory the starter does the same: with the page held up 18.1 against 46.6 in the slowest twentieth, and 15 against 751 at the start.

- **What it gains**: a busy page no longer holds up pictures, and the page answers while a game starts. The first picture comes no sooner: the graphics card and
  the shaders decide that, and the worker's own start hides behind them: at most 0.1 seconds, either way ([Loading](#loading)).
- **What it does not gain**: a frame costs the same. Where the graphics card or the game itself is too slow, it is too slow in both.
- **What it costs**: on a calm page a move of the mouse is in the picture up to half a frame later, for it changes threads once.
- What is left of the page standing still, on a first visit of some games, is Chrome waiting for its own graphics process (`EstablishGpuChannelSync`).

**A further split**, the game's tick on one thread and the host's work for the graphics card on another, was measured and left out. The host takes 0.2 to 1.6 ms
of a usual frame (starter, show_jungle, rally); that is all it could save, for one more frame between input and picture and a copy of all that a frame
sends. Its rare long calls are waits for the graphics process, which another thread would meet as well.

## What was measured before 0.5
24 December 2026. Mac mini, Apple M4 (10 processor cores, 10 graphics cores, 24 GB), macOS 26.2, Chrome for Testing 160.0.8195.19 in a real window on a 60 Hz
screen of 1920x1080. The page saw a MacBook: 1512x982 at `devicePixelRatio` 2, so a demo's canvas had 3024x1704 pixels. The server sent no headers for shared
memory, as GitHub's pages do: a first visit has one thread, later ones up to four. Not measured: a real MacBook, a 120 Hz screen, heat, battery, a slow line.

    tools/build-site.sh OUT
    node tools/test/site-lag.mjs OUT show_isle visits=2 out=build/lag.jsonl         as it is; `head -12 tools/test/site-lag.mjs` tells the rest
    node tools/test/site-lag.mjs OUT show_isle pixels=0                             without the page's cap on pixels, as before 0.5; also pixels=N, dpr=1, off=2,16,18 (passes)
    node tools/test/site-lag.mjs OUT show_isle uncapped=1 serial=1 hold=1           what the graphics card needs for a frame

A first visit is only cold when macOS has forgotten its shaders as well (`forget=`, best with a copy of Chrome that has a bundle name of its own).

### Every demo as it was published
Built with 0.2 and played by visitors until 0.5. Ready is from the press until the picture shows, then come eight seconds from the third on. Rally, flight, voyage,
Last Post, village and the rest that begin with a menu stood on it.

| Demo | Ready, first visit, s | Ready, second visit, s | Frames a second | Gap: middle / 95 % / worst, ms | Page thread: middle / 95 %, ms |
| --- | --- | --- | --- | --- | --- |
| meadow | 8.4 | 2.4 | 60 | 17 / 18 / 19 | 1.6 / 2.1 |
| rally | 12.5 | 3.3 | 60 | 17 / 18 / 23 | 2.1 / 2.5 |
| flight | 2.9 | 1.7 | 57, first visit 22 | 17 / 19 / 36 | 2.0 / 4.8 |
| voyage | 14.7 | 4.3 | 51 | 17 / 37 / 57 | 3.5 / 6.7 |
| village | 12.9 | 3.5 | 60 | 17 / 18 / 19 | 2.6 / 3.0 |
| show_cast | 4.3 | 0.8 | 60 | 17 / 18 / 19 | 3.1 / 3.5 |
| low_tide | 9.1 | 1.5 | 60 | 17 / 18 / 20 | 2.1 / 2.6 |
| show_neon | 5.0 | 1.1 | 60 | 17 / 18 / 19 | 1.8 / 2.4 |
| show_beacons | 9.5 | 2.0 | 60 | 17 / 18 / 35 | 3.4 / 3.9 |
| show_ruins | 3.7 | 1.2 | 58, first visit 51 | 17 / 18 / 58 | 1.2 / 1.8 |
| show_isle | 2.4 | 0.8 | 60 | 17 / 18 / 19 | 2.1 / 2.9 |
| show_jungle | 4.5 | 1.0 | 55 | 17 / 30 / 61 | 0.8 / 1.9 |
| starter | 10.4 | 1.9 | 60 | 17 / 18 / 19 | 1.4 / 2.4 |
| start_split | 5.7 | 2.1 | 48 | 19 / 40 / 52 | 1.5 / 3.8 |
| sprite_demo | 1.5 | 0.8 | 60 | 17 / 18 / 19 | 1.1 / 1.3 |
| start_tiles | 2.4 | 0.8 | 60 | 17 / 18 / 19 | 1.9 / 2.1 |
| start_side | 7.5 | 2.2 | 60 | 17 / 18 / 19 | 1.2 / 1.7 |
| show_sprites | 4.1 | 0.8 | 60 | 17 / 18 / 19 | 1.8 / 2.1 |
| puppet_demo | 1.6 | 1.2 | 60 | 17 / 18 / 19 | 2.2 / 2.9 |

### Six of them in play, built with the engine before 0.5
"Card" is what the graphics card needs for one frame when frames do not overlap, at the size that the game's own `target_ms` had come down to. The last two columns
are the first three seconds of the picture at 3024x1704 and with at most 1920x1080 pixels.

| Demo | Ready, first / second visit, s | Card, ms, and the size drawn | First 3 s, frames a second | The same, capped |
| --- | --- | --- | --- | --- |
| voyage | 14.5 / 4.5 | 14.4 at 1210x682, its lowest | 41 | 55 |
| meadow | 8.2 / 2.4 | 12.2 at 1210x739, its lowest | 48 | 60 |
| rally | 12.9 / 2.6 | 13.6 at 1210x682 | 58 | 59 |
| flight | 4.2 / 1.7 | 14.1 at 2117x1186 | 15 | 14 |
| show_neon | 4.9 / 1.3 | 8.7 at 1512x852 | 60 | 60 |
| show_sprites | 5.4 / 0.8 | 2.2, all 3024x1704 | 58 | 58 |

### What the lag was
1. **Shaders, on a first visit**: voyage was ready after 14.3 to 14.8 s in four runs and 24 in a fifth, and after 4.5 s once macOS had its 154 pipelines. For eight of these seconds the page thread did nothing but wait.
2. **The world, built in one go on the page thread**: one frame of voyage took 4.4 s with one thread and 2.9 s with four, and the whole web page stood still with it. `Isles.new` 2.4 s (`terrain.Builder.step` 1.7, `Rock.build` 0.5),
   `Scene.new` 1.7 s (`Kit.finish` 0.7). `bones_start` of the meadow took 2.0 s, 1.1 of them for the word (`model.build_text`).
3. **Pixels, in the first seconds and on heavy pictures**: `target_ms` begins at the full size and needs seconds to come down. Capped at 1920x1080, voyage's title went from 52 frames a second with 22 % late to 60 with none late.
   At that size, drawn whole, voyage needs 18.9 ms: 8.0 less without the opaque pass, 6.1 without the late one (water), 2.1 without sky and clouds, 0.9 without shadows, 0.5 without ambient occlusion.
   Of the meadow's 16.6 ms shadows are 3.8 and the late pass 1.3.
4. **Work of the page thread during play**: flight builds its land in frames of 50 to 110 ms. Fewer pixels change nothing in the first three seconds (15, 14 and 15 frames a second at three sizes),
   four threads do: 26 there and 59 after them, in place of 15 and 29 to 47 with one.
5. Small ones: the press on Play in Last Post holds the page for 95 ms. The page's look at the first picture costs one pause of about 8 ms.

Not a cause: the opening scene. It stops when another demo starts, after at most six more frames, and nothing else on the page moves meanwhile.

GPU times on Apple's cards are too long while frames overlap: the passes of voyage covered 23 to 25 ms at a steady 60 frames a second, and 14.4 when each frame waited for the one before. Read them with `serial=1`.
Without a screen to wait for, the middle frame took 14.4 ms in voyage, 14.0 in the meadow, 10.9 in flight, 10.3 in rally and 7.5 in show_neon.

## The format of `perf()`
`window.bones.perf()` is there when the address has `BONES_PROFILE=1`. Without it nothing is measured and nothing costs time. It gives what gathered since the last call:

    { v: 1, info: { adapter, cores, dpr, width, height, threads, worker, hz },
      load: [ { name, at, ms } ],                    what the start consisted of, in ms since navigation
      slots: { "1": "opaque", … },                   names of the GPU timers
      frames: [ { n, at, gap, game, encode, upload, submit, present, gpu, passes: {slot: ms}, late,
                  calls: { submits, passes, draws, dispatches, pipelines, groups, writes, bytes, buffers, textures, pipelinesMade },
                  quality: { tier, scale }, heap } ],
      long: [ { at, ms, what } ] }                   pauses over 33 ms and what ran in them

Times are ms. `gap` is from one picture to the next, `game` the wasm without the host's calls, `encode`, `upload` and `submit` the host's.
`tools/profile-web.mjs` reads it, and so do the overlay and the tests.

It comes from `engine/rhi/web/perf.js`, which `host.js` fetches when it is asked for (also by the keys Ctrl+Alt+P in a running game) and which hooks
itself into the browser's WebGPU classes and `requestAnimationFrame`. Beside the above a frame has

- `host` (sound, input, files, objects made: the rest of the host) and `page`, the whole time of the page thread (of the game's own, where it runs in a worker: `info.worker`): the sum of `game`, `encode`, `upload`, `submit`, `present` and `host`;
- `pictures`, how many it showed (none while the game loads ahead of its picture), and `loading`, true until the start is over; `late` counts the submits that wait for pipelines;
- `calls.groupsMade`, `viewsMade`, `shadersMade`, and `wasm`, the bytes of the game's memory; `heap` is JavaScript's, and 0 where the browser does not tell, as in a worker;
- `zones: [[name, at, ms, depth]]`, what the game itself timed with `agent.zone_start` and `zone_end`; every game on `engine/kit` does;
- `spans: {slot: [at, ms]}`, when each pass ran, in the page's time. The GPU's clock has no known zero: it is laid so that no work begins before it was submitted.

`quality` is null in a game without `app.Quality`. `gpu` is null and `passes` empty where the browser gives no timestamps (Safari); over WebGL2 Chromium gives them with `BONES_PROFILE=1`. A frame whose GPU times are on their way comes with the next call.
