# What came of the list

Points 0 to 7 of [list.md](list.md), as made in v09/gl-make. Card: ms a picture, medians of rounds by turns, Chromium on Linux, RTX 5090, 1920x1080, a quiet machine (28 Dec 2026, 09:15). Windows: a gaming PC, Chrome 159,
Direct3D 11, headless, five visits by turns.

| Point | Promised | Measured | |
| --- | --- | --- | --- |
| 0 six pictures that differ | | pixels more than 3 of 255 apart, limit 921: `start_third` 92: 111,378 -> 1,023, 100: 102,116 -> 3,409; `start_side` 92: 74,788 -> 2,371, 100: 80,672 -> 5,862; `show_players` 260: 20,789 -> 729, 420: 25,733 -> 823 | joined; four stay above the limit, for dust, low clouds and a dark pier front that the eye does not see |
| 1 comparisons as depth textures | card -8 to -37 % | `start_third` 3.55 -> 3.01 (-15 %), `starter` 2.25 -> 1.89 (-16 %) | joined |
| 2 exposure in short steps | card -11 to -17 % | 3.01 -> 2.21 (-27 %), 1.89 -> 1.50 (-21 %) | joined |
| 3 several layers in one pass | card -11 to -14 % | 2.21 -> 1.90 (-14 %), 1.50 -> 1.21 (-19 %) | joined; `wgsl.wasm` +3.9 kB with gzip |
| 1 to 3 together | card -37 to -48 % | -46 % in both; at 3840x2160 `start_third` 5.95 -> 2.86 (-52 %) | |
| 4 bind only what changed | page -13 to -30 %, a picture holds the page 27 to 40 % shorter | page -15 % (`start_third`) and -18 % (`starter`), held 26 % shorter in both (1280x720) | joined |
| 5 the start under Direct3D | a first visit 6.8 -> 4.1 s | first picture: `start_third` 7,206 -> 6,874 ms, `starter` 8,751 -> 6,878, `show_space` 3,876 -> 3,832; smooth: 8,375 -> 7,413, 10,048 -> 7,749, 13,428 -> 12,729; slowest picture of `start_third` 431 -> 162 | joined by decision, below |
| 6 quality steps without new shadow maps | two stops of 70 to 90 ms go | the slowest picture at a step is 18 ms with it and without (Windows), 17 to 33 on Linux | **not joined**: there was nothing to halve. It lies on v09/gl-start-steps |
| 7 the worker | the page's thread 1.78 -> 0.10 ms | `starter`, the page busy for 30 of every 50 ms: pictures 17.0 ms apart at the 95th percentile, 56.7 on the page; at the start the page stands still for 71 ms, not 703 | joined; `BONES_WORKER=0` keeps a game on the page |

**Point 5 and its rule.** The rule was set before the measurement: it stays if the first picture of `start_third` comes at least 1.35 s sooner, half of what the list promised. It came 0.33 s sooner (48 to 1,158 ms, in all five
rounds). The rule is not met in the game that it named. The point is kept all the same, by decision of the coordinator: the first picture of `starter` comes 1.87 s sooner (at least 1,550 ms in every round), and a second visit is not
slower to its first picture.

A second round of five visits by turns, each side with a profile of its own that the second visit finds used (ms, medians, lowest to highest):

| | | before | point 5 |
| --- | --- | --- | --- |
| `start_third`, first visit | first picture | 7,155 | 6,966 |
| | slowest picture | 414 | 162 |
| `start_third`, second visit | first picture | 2,615 (1,730 to 2,743) | 2,386 (1,926 to 2,787) |
| | smooth | 2,707 | 2,815, later in four of five |
| | slowest picture | 36 (36 to 54) | 144 (142 to 162), always the fifth |
| `starter`, first visit | first picture | 8,634 | 6,847 |
| | stands | 9,864 | 7,576 |
| | slowest picture | 414 | 539, longer in all five |
| `starter`, second visit | first picture | 2,745 | 2,256 |
| | smooth | 2,906 | 2,741 |
| | slowest picture | 144 | 144, and one more of 126 to 144 at the fifth |

The price is that fifth picture. It is most likely the draw that makes programs with several outputs ready (`warm`): a second visit has them from the browser's store and does not need it, but gets it all the same.

Beside the list:
- The samples of a pixel are weighed by the exposure, as with WebGPU. No cost that could be measured.
- The size of a texture that is read from a smaller level on comes from `webgl.js`: Chrome over Direct3D gives half of it.
- The driver is asked for errors when a fence says that nothing is on its way: in the first 8 seconds of `starter` on a crowded machine 60 ms in all, before 343 and 482.
- `bones.perf()` has times of the card in a game whose quality is held.

**How far behind WebGPU on the same card** (1920x1080): `start_third` 1.90 against 1.00 ms, 1.9 times, before 3.5; `start_side` 1.36 against 0.72 to 0.84. `starter` cannot be compared: the grass of `foliage` is left out over WebGL2.

Left:
- The first question to a freshly linked program (`getUniformLocation`) waits for all that the graphics process still does, up to 1.7 s on a crowded machine.
- `show_space` over WebGL2 on Windows takes 13 s until it runs smoothly, with one picture of 1.5 s; nothing here helps it.
- Nobody has played it on the M4 since (the mark was `start_third` at 720p under 2.6 times its WebGPU time), in Safari, in Firefox with `BONES_WORKER=1`, or on a phone.
