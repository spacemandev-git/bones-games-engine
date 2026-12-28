# WebGL2 in 0.9: one list out of five studies

Made by the coordinator on 28 December 2026 from [card](card.md) (RTX 5090, Linux), [start](start.md) (RTX 5080, Windows), [thread](thread.md) (GB10, Linux), [measure](measure.md) (all beside each other) and [mac](mac.md) (M4). The tools and rows named in them lie on their branches `v09/gl-*`. The user chooses; then ONE maker builds, for nearly all of it is `engine/rhi/web/webgl.js`.

| | What | Measured gain | Size | Picture | Advice |
| --- | --- | --- | --- | --- | --- |
| 1 | Shadow comparisons as `texture` | card's time 8 to 37 % less on NVIDIA by OpenGL; 0 to 5 % on the M4; Direct3D not measured | half a day | same to the bit | yes |
| 2 | Exposure in short steps | 11 to 17 % at 1080p on NVIDIA, about 3 % on the M4 | a day | last bits | yes |
| 3 | Several layers a pass | 11 to 14 % on NVIDIA, 13 to 23 % on the M4: a change of target costs 3 us there and 40 us here | 3 to 5 days | last bits, look at it before joining | yes, the most for Apple and probably for phones |
| 1 to 3 | together | 37 to 48 % on NVIDIA, 14 to 27 % on the M4 | | | |
| 4 | Bind only what changed; copies stay on the card; errors asked before a picture | page's thread 13 to 30 % less; a picture holds the page 27 to 40 % shorter | a day | same to the bit | yes |
| 5 | Start: draw once after linking, one program for equal texts, loops the compiler can count, slowest programs first | Windows, first visit of `starter` 6.8 to 4.1 s; nothing on a Mac, second visits a little slower there: only where Direct3D compiles | 2 to 3 days | same | yes, behind that test |
| 6 | Quality steps without making the shadows anew | two stops of 70 to 90 ms in the first seconds go | 1 to 2 days | same | yes |
| 7 | WebGL2 in a worker | page's thread 1.78 to 0.10 ms a picture; a busy page no longer holds up pictures. Not in Safari, Firefox untried | 2 to 3 days | one picture differed twice: find out why | yes, after 1 to 6 |
| 8 | Fewer passes elsewhere (sea, bloom, sky), no blits to join samples | estimated 1 to 3 ms of 9 to 16 on the M4 | a day or two each | same | only if the goal is missed after 1 to 7 |
| 9 | Clouds with one output | estimated a second of the first visit on Windows | medium | must stay | try after 5 |
| 10 | A plain light for the first moments | 12 % of a first visit | large | **shows a flat picture for 1 to 3 s** | no |

**What it will not do.** On the M4 WebGL2 took 1.4 to 4.1 times as long as WebGPU for a picture; with 1 to 3 it was 1.4 (`starter`), 1.5 (`start_boat`) and 2.6 times (`start_third`) at 720p. The goal of 1.15 times is for the RTX 5080 and is not sure there either.
**Beside it:** in Safari's engine our WebGPU is slower than WebGL2 in two of four games (12 against 30 pictures a second in `start_boat`). To be looked at in Safari itself; if it holds, Bones should take WebGL2 there until WebGPU is mended.
**Not measured at all:** a phone. About one page view in five comes without WebGPU, and more than half of those are Android.
