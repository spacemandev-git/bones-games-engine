# Performance, above all in the browser

What a game should reach, how to find out what holds it up, and what to do about it. Every number names its machine; yours will give others.

1. [Measure](#measure), in the running game or from the command line.
2. [Read the verdict](#read-the-verdict): the last line names one thing.
3. [What is usually slow, and what to do](#what-is-usually-slow-and-what-to-do). Change one thing, then measure again.
4. [Quality](#quality), [loading](#loading), [size](#size) and [the worker](#the-game-in-a-worker): what the engine does by itself, and what it costs.

[0.9 beside 0.8.0](#09-beside-080) says what an update brings, and what it costs; [Beside three.js](#beside-threejs) where Bones is ahead of it and where behind.
The record of older versions, up to 0.8.0 beside 0.7.0 and three.js beside 0.7, stands in [this page of v0.9.0](https://github.com/spacemandev-git/bones-games-engine/blob/v0.9.0/docs/PERFORMANCE.md). At the end: [the format of `perf()`](#the-format-of-perf) for programs that read it.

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
**The untouched starters start as fast as with 0.8.0, and their pictures cost the graphics card the same.** The twelve games that `tools/bones new` makes for one machine, each built with both versions, 0.8.0 → 0.9 (1df6d7a57). 28 December 2026, a DGX Spark (Linux arm64, 20 cores, NVIDIA GB10), Chromium, 1280x720, quality held at Ultra (`BONES_QUALITY=3`), standing still. The middle of three rounds in turns. All of them keep the 60 pictures a second of the screen, with both versions. Each version makes its own starters, so a difference can come from the game as well as from the engine: people have finer heads and clothes in 0.9.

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
**All twelve starters hold 60 pictures a second on High at 1080p.** Radeon RX 6600M (8 GB), Ryzen 9 6900HX, Windows 11, driver 32.0.21030.2001, 28 December 2026. The card, the main thread and the starts: programs for Windows through Vulkan, 1920x1080, High, without a window, the middle of three rounds (b4f652b36). Automatic: Chrome 159 with WebGPU, one run a game, after 40 s (649aa35b8).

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
**On an integrated Radeon Vega (Ryzen 5 3550H, 2019) High is too much at 1080p, and automatic quality finds what fits.** Bazzite Linux, Mesa 26.3.3, programs made for Linux, 1920x1080, 28 December 2026 (7b738dcfa). High: `tools/bones profile` for 5 s, the middle of three. Automatic: one run in a window, 900 pictures with the first 4 to 9 s, in which it settles.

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

Apple M5 Max, Chromium without a window, 28 December 2026, 1,056 runs, Bones 64a913648. One scene more, two cars, counts for nothing: it takes a tenth of a millisecond.

| Beside | 1 thread | 4 threads | 8 threads |
| --- | --- | --- | --- |
| Bones 0.8.0 | 0.62 | 0.59 | 0.62 |
| Box3D 0.1.0 | 0.55 | 0.72 | 0.80 |
| Havok | 0.59 | – | – |
| PhysX | 0.59 | – | – |
| Rapier | 0.49 | – | – |
| Jolt, with SIMD | 0.38 | 0.40 | 0.46 |
| Box3D as it stood on 15 December, not released | **1.07** | **1.28** | **1.29** |

A dash: that engine has no build with threads for browsers, or none that we could use. The last state of `phys` (9d7a31f35), measured once more on such a Mac beside two of them: Havok 0.58, Jolt 0.38, 0.37 and 0.42. Median ms a tick there:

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
Intel Core Ultra 9 285K, 28 December 2026. Bones's time divided by the other's, the median tick, the mean over 16 to 18 scenes; **bold**: Bones is behind.

| Beside | Chrome, 1 thread | Chrome, 8 | Firefox, 1 thread | Firefox, 8 |
| --- | --- | --- | --- | --- |
| Box3D 0.1.0 | 0.53 | 0.65 | 0.57 | 0.82 |
| Havok 1.3.14 | 0.62 | – | 0.69 | – |
| PhysX 5.12 | 0.54 | – | 0.54 | – |
| Rapier 0.21.0, with SIMD | 0.43 | – | 0.43 | – |
| Jolt 5.7.0, with SIMD | 0.41 | 0.50 | 0.46 | 0.54 |
| Box3D as it stood on 15 December, not released | 0.93 | **1.14** | 0.97 | **1.21** |

[Every scene, the slowest ticks, what is not reached and how far to trust it](https://github.com/spacemandev-git/bones-games-engine/blob/v0.9.0/docs/PERFORMANCE.md#the-same-on-linux-in-chrome-and-firefox).

### Bytes of 0.9
**Eight of the twelve starters are smaller over the line than with 0.8.0, four are larger.** `game.wasm`, MB, one thread, Linux arm64, 0.8.0 → 0.9 (1df6d7a57):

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

## Beside three.js
Games and small scenes built twice, once with Bones and once with three.js r188 (`WebGPURenderer`), so that both draw the same: the same triangles, lights, pixels and passes, as far as three.js has them. Where three.js has a quicker way than its usual one (`BatchedMesh`, meshlets, bundles, a baked walk), it is told to take it, and the quickest one counts. The three.js side is not in this repository.
"The quickest one" was the quickest that we knew of then. In December 2026 somebody whose task was to speak for three.js went through what r188 offers and found three more ways; they are in [the tables of 0.8](#small-scenes-with-08), and [what they change in those of 0.7](https://github.com/spacemandev-git/bones-games-engine/blob/v0.9.0/docs/PERFORMANCE.md#three-quick-ways-that-07-left-out) is said there.

**There is no single number** for "Bones beside three.js", in any version. It is ahead in some scenes and behind in others, and the browser, the card and the state of a machine move each ratio by more than most changes of an engine do.

- **0.8**: [small scenes](#small-scenes-with-08), [a start on a slow line](#a-start-on-a-slow-line-with-a-slow-processor), [three.js's own examples](#threejss-own-examples-with-08), [five games on an M4](#five-games-on-an-m4-with-08).

- [Where Bones is behind](#where-bones-is-behind), first.
- [Short frames without a window](#short-frames-without-a-window), which prove nothing on Linux, and [what else these numbers cannot say](#what-these-numbers-cannot-say).

### Small scenes with 0.8
Nine scenes that each load one thing, the same triangles, lights and pixels on both sides, three.js r188 driven as quickly as it can be with the same picture. *Times* is three.js / Bones by the milliseconds from picture to picture at 1920x1080, **bold** where Bones is behind; a difference under 8 % is none. 27 December 2026; on the RTX cards 5 s after a scene is ready, on the M4 over the whole way of the camera.

| Scene | RTX 5080, Chrome | RTX 5090, Chromium | M4, Chrome |
| --- | --- | --- | --- |
| 4,000 things of their own | 2.11 | 1.75 | 1.22 |
| 400 panes that blend | 1.13 | **0.91** | 1.28 |
| 200,000 sparks, moved by the card | 1.18 | 1.03 | **0.79** |
| 500 lamps that move | 1.28 | 1.07 | 1.25 |
| 1,000 people who walk | 1.20 | 1.52 | 1.45 |
| 100,000 copies | 1.16 | 1.30 | 2.92 |
| the same, a grainy far field allowed | 1.01 | – | 2.13 |
| 20,000 that move, `push_all` | 2.10 | 1.62 | 2.01 |
| 20,000 that move, a plain loop | 1.31 | 0.98 | – |
| 50,000 pictures in 2D | 2.52 | 2.72 | – |
| 40,000 large things, standing still | 2.29 | 1.82 | 1.91 |

**The state of a card, the browser and the view move these ratios**, some by a third; three.js needs less of the page's thread with people and copies. The panes are the same, their light is not: Bones keeps what a pane reflects at full strength. [Milliseconds, conditions and all that was tried](https://github.com/spacemandev-git/bones-games-engine/blob/v0.9.0/docs/PERFORMANCE.md#small-scenes-with-08).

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
The same twelve pages as [with 0.7](https://github.com/spacemandev-git/bones-games-engine/blob/v0.9.0/docs/PERFORMANCE.md#threejss-own-examples). **Of twelve, Bones is ahead in two on an M4, level in five and behind in one. Four have no verdict**, for Bones did less there than the page, and the way that does as much was not run.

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
The [five shows](https://github.com/spacemandev-git/bones-games-engine/blob/v0.9.0/docs/PERFORMANCE.md#five-games), Bones held at High. The same Mac, browser and day as the examples above, no limit, three rounds a side by turns, 1.5 s after a game is ready, in motion. Milliseconds from picture to picture, **Bones in its worker / three.js on the page**.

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

### Where Bones is behind
With 0.8, three.js at its best:
- **[A start on a slow line](#a-start-on-a-slow-line-with-a-slow-processor)**: the first picture 0.9 to 2.0 s later at a first visit, and twice the bytes. Small pages start later at some later visits too ([four of five start as early at the first](#threejss-own-examples-with-08)).
- **Panes that blend**: 0.91 times on an RTX 5090 after 5 s, level at 1.2 s (0.93).
- **On an RTX 5080 only while the card was in a slow state** that nobody could explain: a crowd (0.92 times), panes (0.92) and 100,000 copies where a grainy far field is allowed (0.84). In its quick state no scene is behind there.
- **200,000 sparks on an M4**: 0.79 times (0.65 with 0.7). All of it is the card.
- **three.js's own examples on an M4**: a city of meshlets, 0.85 times beside meshlets and about 0.68 beside the visibility buffer. With states on the way to 0.8 occlusion smoothed over time stood at 0.85 and sun shadows in four maps at 0.89; [neither was measured again](#threejss-own-examples-with-08). `show_players` in motion is level at 0.93, on three.js's side.
- **The second visit of games on an M4**: 0.2 to 0.35 s later in [three of five](#five-games-on-an-m4-with-08).

**Behind its own 0.7**: 20,000 things moved with `push_all` take 1.23 instead of 1.14 ms a picture at 1.2 s, and 1.17 instead of 1.14 after 5 s (RTX 5090, the middle of six rounds). The page's thread needs 0.04 ms more, which is beyond the spread of the rounds, and the card a little less; what else the picture at 1.2 s waits for is not known.

**With 0.7** there were more places, by machine, in [the record](https://github.com/spacemandev-git/bones-games-engine/blob/v0.9.0/docs/PERFORMANCE.md#where-bones-is-behind): things with a mesh and a material each in their first seconds, moving things sent in a plain loop, the first picture and the size of very small pages, memory of the card. Those that the scenes above hold were measured again with 0.8, the others were not.

**One thing on the screen** is a case of its own. There the browser's work for a picture takes longer than that of either engine, so nobody can be 1.2 times as fast, whatever the engine does.
**A crowd in which nobody does anything of their own** is another: three.js can bake one walk for all and showed 36,000 people at 60 pictures a second, Bones 7,700, each with a pace and a life of their own. With a mixer for each, as people of three.js need who shall do the same, 1,000 of them keep the page's thread busy for 76 ms, those of Bones for 2.6.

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
loading, second visit: first picture after 3.06 s; fetch 52 other files 8.92, device 0.06, game file 0.04, game started 0.15, pipelines 2.67, first picture 0.06, graphics card done 0.08, last picture 0.07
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
The numbers here are from a Mac mini with an M4, Chrome and the engine before 0.5, [below](https://github.com/spacemandev-git/bones-games-engine/blob/v0.9.0/docs/PERFORMANCE.md#what-was-measured-before-05). They show what is worth looking at first, not what your game will gain.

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
A first visit has a new profile and an empty shader cache. The first picture may still lack trees, grass or rocks; `bones.busy()` is true until they are there.
[What the starts took before and after each change, up to 0.7](https://github.com/spacemandev-git/bones-games-engine/blob/v0.9.0/docs/PERFORMANCE.md#loading).

### What a start consists of
- **Bytes.** GitHub's pages send `game.wasm` as `application/wasm` and gzip it on the way, also text: 1.4 MB for a small demo, 2 MB for dogfight, 4.2 MB for a game with whole characters. Brotli
  would save about a quarter more, but these pages do not send it, and a page that unpacks brotli itself would need the unpacker first. `wasm-opt` saves 3.6 % of what is sent. Neither is done.
- **Compiling the wasm** goes on while it arrives. Chrome keeps the compiled code for the next visit, but only of an answer that comes straight from the network: not of one made by hand, and not beside a `<link rel=preload>` for the file.
  The page hands on the answer itself and counts the bytes on a copy ([a page of your own](../engine/rhi/README.md#a-page-of-your-own)).
- **The graphics card.** Adapter and device take 0.3 s here, and the game file comes in beside them.
- **Shaders** are the largest part of a first visit. dogfight has 130 pipelines in 68 shaders of 2.5 MB, of which the browser gets 1.25 since 0.6.0. Their compile times add up to 12.6 s, shared out among the browser's threads.
- **The world**, built in one go on the page thread: 1.8 s for dogfight with four threads, 0.4 s and a frame of 0.4 s for the players, nothing worth naming in the other three. Since 0.6.0 no sound is made before the first picture, and a level brings along what its model recipes had to work out for longest (`tools/build-web.sh` writes it beside the scene).

### What the engine does by itself
1. Pipelines are asked for as soon as the game names them, and made beside the building of the world. The first picture waits only for those it cannot do without; what is marked `//#later` is left out until its pipelines are made
   ([engine/rhi/README.md](../engine/rhi/README.md)): leaves, grass, rocks, glass, effects. Ground, figures and words never are. The same goes for what appears for the first time in play.
2. **Safari and Firefox make shaders one after the other**, so there only those are made that something is drawn with, and the others after the first picture, one at a time. That took the first visit to `start_third` on an iPhone 15 Pro Max from 28.1 to 13.3 s (two runs each).
3. `vfx` asks for nothing before there is an effect. A game that opens no scene does not compile what draws scenes, effects and ponds: `start_tiles` makes 10 pipelines instead of 66.
4. The page asks for the game's file beside `host.js` and compiles it while the worker gets its graphics card.
5. No more than 20 frames with a picture run ahead of the first ones, so a player sees the first moments of a game.
6. What took long to make at the start is kept in the browser for [the next visit](https://github.com/spacemandev-git/bones-games-engine/blob/v0.9.0/docs/PERFORMANCE.md#the-second-visit): a land of 26 MB comes back in 45 ms.

### On a Mac, Chrome gets ten shaders at a time
Chrome on a Mac holds up the page while it takes in new pipelines, the longer the more come at once, up to 3.6 s. So while a game starts, `host.js` lets at most ten be made at a time there, and the page stands still for half a second to one. Once a game runs, what nothing has used yet is made four at a time in every Chrome.

### What a shader costs to compile
Milliseconds for each of 200 copies made at once, Linux, RTX 5090, 26 December 2026: `gfx.Batch`, a lit material, 28 to 39; `terrain`, a rock, the heaviest, 57 to 84; three.js r188, `MeshStandardNodeMaterial`, 12 to 18, with everything switched on 22 to 31.

It is the driver that takes the time, not the browser, and it takes it for code: calls are put in place, so a function that is called twice is compiled twice, and a branch that is never taken costs as much as one that is. So:
- **What a material does not name is not in its shader.** The light of coats, cloth, leaves, skin, hair, rain and roofs is left out by `//#if` unless the shader says its words ([rhi](../engine/rhi/README.md)).
- **One call instead of two**: a loop over sun and moon, near and far shadow, both looks of a shadow; far ground and near ground share lamps, rain and decals.
- **An effect's look is made with the first effect that has it.** 28 patterns had been in the shader of every spark.

What is left is spread evenly: sun shadow, lamps and the light of the sky take 15 to 20 % each. Some 30 pictures of demos and starters differ by 0 to 6 of 255 at the most and by 0.000 on the mean; `start_world` by 24 on a few pixels at far edges.

A second visit is no faster for it, for the browser keeps what it compiled.

### The first second after the first picture
Pictures are missed there, the same in the worker and on the page. A trace of `show_players` and `starter` on a second visit says why:
- **The climb of the quality.** A browser begins on Low, and 0.75 s later `Quality` has seen enough and goes to High. The four sun shadow maps are then made anew (64 MB) with two pictures of half the size, and one submit holds the browser's graphics process for 31 ms: a gap of 50 to 100 ms, once 216. With `BONES_QUALITY=2` there is none.
- It is not the page's cover: the gaps stay when it goes without fading, and when it never goes. Nor render bundles, nor late pipelines: one start every two pictures instead of four at once changed nothing.

A browser that has just been started takes 0.2 s and more for the first line that anything draws, also in the page's cover, because its graphics process is still waking. In one that is already open the cover takes 2 ms. So open an empty page first when you measure a second visit.

### What did not help
Dropping unused functions from shaders, more than four threads for building a world, one loop for sun and lamps, a small pipeline to wake the compiler, more spare pipelines beside a loading screen, keeping plants for the next visit, IndexedDB in place of the Cache API: [measured, with numbers](https://github.com/spacemandev-git/bones-games-engine/blob/v0.9.0/docs/PERFORMANCE.md#what-did-not-help).

### How to find what a start waits for
`tools/bench-loading.mjs --detail GAME` lists every pipeline with its time and every long frame, also of a game in its worker. Chromium slows no worker, so with `--cpu=4` the game runs on the page; until 0.5.0 that switch left the game at full speed. In a profile of a build with names, small copies look dearer than they are: measure the change itself with `bench-start`.
## Size
A browser fetches and compiles all of `game.wasm` before the first picture. `tools/build-web.sh` keeps it small in eight ways, and `tools/test.sh size` fails when a kit grows by a tenth.

1. **Parts that no file of the game names stay out.** A level may name anything the engine can build, so all of that is reachable from every game with levels. `tools/wasm/held.mjs` looks
   through the code, the levels and the asset names of a game for the words that ask for a part, and hands the linker `held/PART.o` for each that nothing asks for. That file says `false` under the
   very name of `held.PART` ([engine/held](../engine/held/README.md)), comes first and so counts, and the optimiser drops what lay behind the question. `node tools/wasm/held.mjs --why GAME` shows what is
   kept and for which file; `BONES_WITHOUT= tools/build-web.sh GAME` keeps everything. A game whose level names something that was left out says so in its log; build it again.
   People weigh the most, so they are parts of their own: `facets` (low-poly people), `painted`, and `beings` (animal heads and golems; without them `start_third` is 36 kB smaller).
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

What each game weighs now stands [above](https://github.com/spacemandev-git/bones-games-engine/blob/v0.9.0/docs/PERFORMANCE.md#bytes-of-080). What the first two brought in 0.5, at 9f0e2142:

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
