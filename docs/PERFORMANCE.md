# Performance, above all in the browser

What a game should reach, how to find out what holds it up, and what to do about it. Every number names its machine; yours will give others.

1. [Measure](#measure), in the running game or from the command line.
2. [Read the verdict](#read-the-verdict): the last line names one thing.
3. [What is usually slow, and what to do](#what-is-usually-slow-and-what-to-do). Change one thing, then measure again.
4. [Quality](#quality), [loading](#loading), [size](#size) and [the worker](#the-game-in-a-worker): what the engine does by itself, and what it costs.

[0.6.0 beside 0.5.0](#060-beside-050) says what an update brings, and what it costs. [The five demos in 0.5](#the-five-demos-in-05) has the numbers of the web site's demos, and those [beside three.js](#beside-threejs).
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

**A Mac.** Of the ten games meant for a MacBook (M4 Max), Chrome, 1920x1080, held at High, only `show_isle` was measured before the release, three rounds of each version. From 0.5.0 to 0.6.0 (ae6b179b) all threads together need 2.52 instead of 2.98 ms a picture, the page holds 110 instead of 129 MB, and a frame takes the same time, 1.26 and 1.28 ms. The other nine, and the tables [beside three.js](#beside-threejs), follow after the release.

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

### Beside three.js
The same five games, written a second time with three.js 0.188.0 as its authors advise: the same triangles, lights, pixels and keys, and the same passes as far as three.js has them.
The three.js games are not in this repository.
**These are numbers of 0.5.0.** The same comparison with 0.6.0 follows after the release.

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
The tool below starts Chrome with that switched on.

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
  over a tenth of a second is a queue. It ends at three pictures, since the engine leaves out a turn then;
- **the page thread**: the game, or the host writing commands, uploading, submitting. Zones say which part of the game (`agent.zone_start`; `engine/kit` has five);
- **loading**: it is smooth, but the first picture came late (over 4 s, on a first visit 10);
- **pacing**: the usual frame is fast enough and some are not. The pauses say what ran in them;
- **nothing**.

**What it can be trusted with.** `tools/test.sh web-profile` slows a game on purpose, on the page thread, on the GPU, with uploads and with one pause, and the tool must name each. The parts of a frame add up to `page`
because every moment is booked to one of them; Chrome's own tracing counted 0.1 ms a frame more in our runs of `render_demo` (the last line of a run with `--trace`). A pass that waits for another on the GPU counts its waiting.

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

### What did not help
- Dropping unused functions from shaders in `host.js` helped little: 2.5 MB of WGSL became 1.25 MB, and the first picture came no sooner (dogfight, Chrome on Linux with an empty driver store: 2.20 and 2.16 s; the last pipeline 3.8 and 3.6 s). The compilers do that well themselves.
  A later trial on 0.5.0 saw 1.99 and 1.82 s. `host.js` does it all the same since 0.6.0, as it costs next to nothing (4 to 20 ms for all shaders of a game) and shows equal pipelines: a second `vfx.Vfx` makes none.
- More than four threads: 4.25 s for voyage's world with four, 3.9 to 4.0 with eight.
- A small pipeline made while the file still comes, to wake the compiler: nothing.
- Four, eight or sixteen spare pipelines at a time beside a loading screen: no difference in show_sprites and show_worlds.
- Limiting rays of shade by the ground, flat nodes for `model.Bvh`: 1 % at the most.
- Keeping plants for the next visit: their pictures are 4 MB each and made in 50 ms, so it would fill 20 MB of a player's disk for 0.2 s. The pictures of people are drawn again sooner than they come back.
- IndexedDB in place of the Cache API for what is kept: the same in Chrome, two to three times as slow in Firefox (32 MB in 8 entries, on a busy machine).

### How to find what a start waits for
`tools/bench-loading.mjs --detail GAME` lists every pipeline with its time and every long frame, also of a game in its worker. Chromium slows no worker, so with `--cpu=4` the game runs on the page; until 0.5.0 that switch left the game at full speed. In a profile of a build with names, small copies look dearer than they are: measure the change itself with `bench-start`.
## Size
A browser fetches and compiles all of `game.wasm` before the first picture. `tools/build-web.sh` keeps it small in five ways, and `tools/test.sh size` fails when a kit grows by a tenth.

1. **Parts that no file of the game names stay out.** A level may name anything the engine can build, so all of that is reachable from every game with levels. `tools/wasm/held.mjs` looks
   through the code, the levels and the asset names of a game for the words that ask for a part, and hands the linker `held/PART.o` for each that nothing asks for. That file says `false` under the
   very name of `held.PART` ([engine/held](../engine/held/README.md)), comes first and so counts, and the optimiser drops what lay behind the question. `node tools/wasm/held.mjs --why GAME` shows what is
   kept and for which file; `BONES_WITHOUT= tools/build-web.sh GAME` keeps everything. A game whose level names something that was left out says so in its log; build it again.
   The built-in letters with serifs and the heavy ones are such parts too, 131 kB and 62 kB with gzip, but nothing is lost with them: they lie in `fonts/`, and the game fetches them when they are first drawn.
2. **Fewer copies across modules** (`-import-instr-limit=40` in `tools/wasm-ld.sh`; LLVM's own is 100). Blood hands the linker some 300 modules, and functions of up to 100 instructions were copied into each that calls them.
   Small maths in the inmost loops says `@inline(always)`, which is copied at any limit. `@inline` is not enough.
3. **No tools of the workshop.** What only runs natively (recordings, reloading a changed level) stands behind `std.os.target() is .Wasm`.
4. **Addresses no longer than they are** (`--compress-relocations`). The linker leaves five bytes for each, most need two or three: 3 to 4 % of the file.
5. **No comments in shaders.** `tools/wasm/lean.mjs` puts blanks in the place of each once the game is linked: a shader is as long as before, lines and columns in messages stay, and gzip makes nothing of
   blanks, so 1.4 % less comes over the line. It counts for your own shaders too. A comment stays when code looks for it: when a `replace`, `split`, `find` or `contains` of the game names words of it (`//`, capitals or several words;
   one small word is no mark), or any text in the code has its `//` and what follows. `//#later` and the other marks for `host.js` stay. `BONES_COMMENTS=1 tools/build-web.sh GAME` keeps all of them.

What each game weighs now stands [above](#bytes). What the first two brought in 0.5, at 9f0e2142:

| `game.wasm`, MB | Before | After |
| --- | --- | --- |
| start_third | 11.3 | 7.4 |
| start_first | 11.2 | 6.6 |
| start_split | 11.3 | 7.3 |
| show_players | 11.2 | 7.0 |
| starter | 6.2 | 5.2 |
| show_cast | 4.9 | 4.1 |
| show_isle | 3.7 | 3.2 |
| start_top, start_coop (they take grafts, so they hold every part) | 12.3, 13.1 | 10.7, 11.6 |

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

`quality` is null in a game without `app.Quality`. `gpu` is null and `passes` empty where the browser gives no timestamps (Safari, WebGL2). A frame whose GPU times are on their way comes with the next call.
