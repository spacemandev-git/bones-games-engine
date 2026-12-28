# WebGL2: the start, the shaders, the stops, the memory

Piece `v09/gl-start` of [webgl-0.9.md](../webgl-0.9.md), 27 December 2026. Tools: [start/](start/). The trials are in `engine/rhi/web/webgl.js` and `host.js` behind words in the
address (`?gpu=webgl2&GL_TRY=zero1,warm`); without a word nothing changes. They are there to measure, not to be joined.

**In one paragraph.** On Windows a first visit of a 3D starter shows its first picture after 5.5 to 10.5 s, and nearly all of it is Direct3D compiling what ANGLE wrote: 41 s of work on
15 threads for `starter`, the lit fragment shader alone 2.2 s (4 s beside the others), and after that 1.4 to 4.2 s in which the page stands in `readPixels` while the browser's graphics
process compiles every program with two outputs a second time. Downloading, translating WGSL and sending data are 0.1, 0.17 and 0.02 s. Four changes in `webgl.js` bring `starter` from
6.8 s to 4.1 s, `show_players` from 6.5 to 4.2, `start_boat` from 10.1 to 8.0, `start_third` from 5.5 to 4.3. A second visit takes 1.0 s when the browser kept every program and 1.4 to
3.5 s when it did not, which is most second visits. While playing nothing stops after the first three seconds; before that the pictures stand twice for 70 to 90 ms, when the
engine raises its quality and makes its shadows anew. The memory of 1.5 GB is the page and the graphics process together, and WebGPU needs as much.

## How it was measured

- Windows 10, Ryzen 7 5800X (16 threads), GeForce RTX 5080, driver 32.0.16.2147. Chromium 148.0.7778.96 (the build of Playwright 1.60), `--headless=new --ignore-gpu-blocklist
  --enable-gpu`, 1280x720, the game with threads (`crossOriginIsolated`, four of them).
- Which way draws: every visit file holds `UNMASKED_RENDERER_WEBGL`, in all of them `ANGLE (NVIDIA, NVIDIA GeForce RTX 5080 (0x00002C02) Direct3D11 vs_5_0 ps_5_0, D3D11)`, and the
  programs the page linked (none on the WebGPU way). `?gpu=webgl2` takes the way. ANGLE's other back ends (OpenGL, Vulkan, Metal) were not measured: what is said about Direct3D below
  holds for Chrome and Edge on Windows only.
- [measure.mjs](start/measure.mjs) serves `build/web` as GitHub Pages does (gzip, ten minutes of cache) and visits it. A first visit begins with everything in the browser's profile
  removed but `Local State`; a second visit is a browser started anew on what the first one left. [spy.js](start/spy.js) runs in the page before the game: it wraps the context and
  notes every shader with its text, every program with the times of link, of `COMPLETION_STATUS_KHR` first true and of its first draw, every call of `wgsl_run`, `readPixels`,
  uploads, textures made and deleted, and the game's frames.
- Times are the page's own clock. "First picture" is the first `requestAnimationFrame` after `bones.frames` grew, "stands" is `bones.stands()`. Nothing is added to the pipeline to
  time it: no `finish`, no `readPixels`. What the screen shows comes a frame or two later and was not seen. A stop is a gap of more than 33 ms between two such pictures.
- With `--trace` the browser's own trace is taken too (`gpu`, `gpu.angle`): what ANGLE's workers and the main thread of the graphics process did. A mark of the page joins the clocks.
- [bench.mjs](start/bench.mjs) links one captured program at a time, with a changed comment so that no store answers, and times link to completion, then the first draw.
- By turns, three rounds each, under the measuring lock. The PC was shared: other agents could build on up to eight threads while I measured, so single values scatter more than
  the browser alone would. Ranges are given. Under 8 % counts as no difference.
- The spy costs nothing that shows: first picture 6840, 6792, 6667 ms with it and 6789, 6715, 6623 ms with the context left alone (`--mode=none`), by turns.

## 1. The start

### A first visit of `starter`, 6.85 s to the first picture

| ms after the navigation | what |
| --- | --- |
| 11 to 118 | files: `host.js` 46.6 KB sent, `game.threads.wasm` 2.30 MB, `webgl.js` 13.2 KB, `wgsl.wasm` 204 KB (0.54 MB unpacked). From this PC's own disk |
| 226 | the WebGL2 context |
| 271 to 933 | `bones_start`: 662 ms on the page's thread, of it 171 ms translating WGSL to GLSL (146 calls, 138 different, 2.1 MB in, 0.8 MB out) |
| 287 to 5300 | programs in the making: 80 before the first picture. The page never waits for them: `compileShader` 0 ms, `linkProgram` 1 ms, `LINK_STATUS` 0 ms |
| 1083 to 1889 | one frame of the game, 806 ms (it builds its world) |
| 974 to 5288 | the lit fragment shader of 41 KB, made twice from the same two texts: 4042 and 4244 ms |
| 5340 to 6740 | the page waits in `readPixels` (the light of the sky, 9x1 texels): 1398 ms. The graphics process compiles `screen` and four more anew, see below |
| 6853 | first picture |
| 7228, 7486 | the world stands, the cover is gone |
| 9204 | the last program is made |

`KHR_parallel_shader_compile` is there and is used: the page polls `COMPLETION_STATUS_KHR` every 4 ms (4718 polls in this visit) and asks for nothing else until it is true. What the
page's thread does wait for before the first picture: its own start (0.66 s), one long frame (0.8 s), and `readPixels` (1.4 s here, 3.8 to 4.2 s in `start_boat`).

The trace of such a visit: `D3DCompile` on ANGLE's 15 worker threads 188 times, 41.4 s in all (pixel shaders 36.4 s, vertex shaders 5.1 s). ANGLE's own translation from GLSL to HLSL
0.45 s. On the main thread of the graphics process 19 more `D3DCompile`, 1.43 s: the fragment shaders with two outputs once more at their first draw (`screen` 1107 ms, then 165, 93,
15), and twelve geometry shaders of 4 ms each for `flat` varyings.

### Six games, three rounds: unchanged

First picture in ms, middle value and range. "Waits" is what the page stood in `readPixels` before the picture.

| | first visit | second visit | programs, drawn with | translating | waits, first visit |
| --- | --- | --- | --- | --- | --- |
| `starter` | 7292 (6853 to 7945) | 2657 (1666 to 3037) | 80, 62 | 174 | 1659 |
| `start_third` | 5680 (5607 to 6239) | 3511 (3106 to 3541) | 70, 53 | 156 | 1653 |
| `start_first` | 7119 (6382 to 7312) | 2138 (1765 to 2800) | 70, 54 | 159 | 1625 |
| `start_boat` | 10523 (10149 to 10916) | 3416 (3266 to 3903) | 113, 85 | 243 | 4204 |
| `show_players` | 7897 (6643 to 8884) | 2895 (2798 to 3571) | 70, 55 | 193 | 1767 |
| `start_tiles` | 428 (371 to 440) | 310 (309 to 363) | 10, 8 | 17 | 2 |

The world stands 20 to 400 ms after the first picture and the cover is gone 250 ms later. `start_tiles` has no lit shader and nothing to win.

### The second visit

1.0 s when the browser has kept every program, 1.4 to 3.5 s when it has not. In 18 second visits of the unchanged `starter` the first picture came after 1037 to 3517 ms, and in
ten of the twelve I looked into, one to five of the large programs were made anew: `cube_face` (1.3 to 1.5 s), a lit one of 34 KB (1.2 to 1.4 s), one of 24 KB (0.8 s), `swirl`
(2.0 to 2.8 s), `weather_map` (1.3 s). Which ones changes from visit to visit. I did not find why: a first visit of 25 s instead of 11 did not help (1037, 2745, 1933 ms), nor did
`--gpu-program-cache-size-kb=65536` with `--gpu-disk-cache-size-kb=65536` (2720, 2575, 2640 ms). Programs never drawn with are never kept at all, since the browser keeps a program when
the page asks for its `LINK_STATUS`: 15 to 28 a game are compiled on every visit, beside the others.

### Over a slow line

10 Mbit/s and 0.1 s of delay, set in the browser, `starter`: first picture after 8788, 8734, 8724 ms, 1.9 s later than from the disk. `host.js` is there at 0.30 s, `webgl.js` at 0.46 s,
`wgsl.wasm` at 0.92 s, the game (2.30 MB) at 2.38 s. The three files of the WebGL2 way come one after the other, each asked for when the one before has run, but all are there long
before the game: the chain costs nothing. What costs is that the context stands idle from 0.47 s to 2.4 s, with 15 threads that could compile. The trial `early` uses that time.

## 2. The programs

| | programs | never drawn with | lit ones (KB of fragment text) | with several outputs | `flat` varyings | compute shaders that are drawn | GLSL, KB |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `starter` | 81 | 18 | 11 (40 40 33 33 31 30 26 26 26 24 23) | 5 | 24 | 30 | 804 |
| `start_third` | 71 | 17 | 8 (31 31 28 27 26 26 26 24) | 3 | 17 | 29 | 632 |
| `start_first` | 71 | 16 | 9 (40 31 28 28 27 26 26 26 24) | 3 | 17 | 29 | 660 |
| `start_boat` | 114 | 28 | 11 (35 34 33 33 31 31 30 27 26 26 24) | 20 | 22 | 55 | 1084 |
| `show_players` | 71 | 15 | 8 (40 40 31 27 26 26 26 24) | 3 | 18 | 29 | 628 |
| `start_tiles` | 11 | 2 | 0 | 0 | 4 | 1 | 47 |

Each of the 75 different programs of `starter` alone ([bench.mjs](start/bench.mjs), three rounds): 24.7 s together. The 19 never drawn with are 3.1 s of it. The slowest:

| link to completion, ms | first draw, ms | bytes, vertex + fragment | |
| --- | --- | --- | --- |
| 2244 (2222 to 2287; 3378 to 4400 on the busy PC) | 11 | 8345 + 40904 | the lit shader with skin, eyes, hair and hills (`vs_skin fs`). `starter` and `show_players` make it twice |
| 2254 | 1 | 123 + 2939 | `swirl`, the curl noise of `vfx`. Its particles are left out on WebGL2; the noise is made and drawn all the same |
| 1665 (1160 on the idle PC) | 1481 (1116) | 123 + 20468 | `screen`, the clouds marched on the screen: two outputs |
| 1635 | 8 | 9376 + 33808 | `far_vs far_fs` |
| 1563 | 1 | 4728 + 34155 | `vs fs`, lit |
| 1374 | 2 | 123 + 20702 | `cube_face`, the clouds on the cube of the sky |
| 1302 | 1 | 123 + 5001 | `weather_map` |
| 999, 579 | 10, 9 | 8345 + 31428, 8345 + 27123 | two more lit ones |

The first draw costs 1 to 12 ms, but for the five programs with several outputs: `screen` 1481, `light` 185 and 102, `resolve` 111, `bake` 20. ANGLE on Direct3D compiles a fragment
shader at link time for its first output alone, and again, on the main thread of the graphics process, when it is first drawn with into more. While that thread compiles, no
program sent after it is begun and none is told done.

Twins: `starter` makes four pairs of programs from the same two texts, among them the slowest one; `show_players` four, `start_third` four, `start_boat` five. They differ in what
is not the program's (culling, blending). ANGLE compiles each in full.

### Where ANGLE and HLSL lose the time: changed copies beside the originals

All with [bench.mjs](start/bench.mjs), the copy beside the original in the same run; ms from link to completion, middle of three.

**Loops with a fixed count** are written out turn by turn by the compiler of Direct3D. A copy in which every loop begins at its start plus a uniform that is always 0
([variants.mjs](start/variants.mjs), `zero`; the idea is Inigo Quilez's `ZERO` from Shadertoy):

| | as it is | `zero` |
| --- | --- | --- |
| `swirl` | 2782 | 72 |
| `weather_map` | 1402 | 148 |
| `volume` | 306 | 95 |
| `scattering` | 286 | 87 |
| `sky_view` | 207 | 133 |
| `shape_noise`, `fine_noise` | 153, 152 | 118, 125 |
| `screen` | 1688 | 1944 |
| `cube_face` | 1678 | 3310 (1342 to 4841) |
| lit, 34 KB | 1596 | 1732 |
| lit, 41 KB | 3460 to 16077 | 2704 to 5098 (the PC was busy in this run: no reading) |
| the seven that gain, together | 5288 | 778 |

It pays for noise in loops, eight to forty times; for the clouds and the light it does not. So the trial `zero1` changes only the compute shaders that are drawn: they run once.

**Reading single numbers from data textures** (`d_1` picks a component of a texel with an index from the data; ANGLE writes a `switch` for it). A copy that reads the whole texel and
picks with fixed indices (`pick`): no difference on any single program. (The sums of that run, 24.6 s against 31.5 s, differ by the scatter of the largest program alone.)

**The lit shader of 41 KB**, 2244 ms. A copy in which a part gives back a constant ([stub.mjs](start/stub.mjs)): not the same picture, but it shows the shares.

| copy | ms |
| --- | --- |
| as it is | 2244 (2240 to 2266) |
| light = sun on the bare surface, nothing else (`plain light`) | 423 |
| no lamps | 1256 |
| no lamps, no sun shadow | 822 |
| sun and sky only (no lamps, shadows, cloud shadow, occlusion) | 752 |
| no shadow of the lamps | 2056 |
| lamps without the layered surfaces (hair, skin, coat) | 1725 |
| no fog, no cloud shadow, no occlusion, no reflection: each | 2229, 2308, 2208, 2523 |

Copies that draw the same picture ([changed-lamp.mjs](start/changed-lamp.mjs)): the lamp with one way out instead of four `return`s 2164, the loop over the lamps without
`continue` 2226, both 2223: under 8 %. The eight taps of a lamp's shadow without the early way out after four: 3116, worse. The time follows how much text ends up inside the loop
over the lamps and inside the branches, not how it is written. Stubbing whole functions to zeros ([ablate.mjs](start/ablate.mjs)) misleads here: the compiler then drops all that
fed them.

**`screen`**, 1160 ms and 1116 ms more at the first draw: its cloud density is inside nearly everything. Without `f_cloud_at` 189 ms, without `f_layer_at` 729, without
`f_cloud_light` 697.

**Large arrays** were not a cost anywhere: the largest are two tables of 8 and 16 points.

## 3. Trials

`starter`, by turns, three rounds, first picture in ms. Each line was measured beside the one it is compared with.

| words | first visit | second visit | |
| --- | --- | --- | --- |
| none | 6567 to 7608 (fifteen visits) | 1037 to 3517 | |
| `zero1` | 6299, 6225, 6211 | 1731, 1686, 1692 | beside 6926, 6733, 6667: 8 % |
| `warm` | 5543, 5525, 5546 | 2150, 1903, 2551 | 18 %. The page's waits fall from 1460 to 85 ms |
| `zero1,warm` | 5055, 5907, 4913; 5212, 5177, 5108; 5173, 5033, 5116 | 1012 to 1968 | 25 % |
| `zero1,warm,order` | 4810, 5478, 4828 | 861, 894, 1430 | beside 5055, 5907, 4913: 5 %, no difference |
| `zero1,warm,twin` | 4610, 4687, 4597; 4779, 4697, 4679; 4640, 4669, 4550 | 949 to 2075 | 10 % more: 32 % in all |
| `zero1,warm,twin,plain` | 4114, 4135, 4069 | 1722, 1092, 990 | 12 % more: 40 % in all |
| `zero1,warm,resolve` | 5161, 4943, 5197 | 1959, 1448, 1692 | beside 5173, 5033, 5116: no difference |
| `zero1,warm,first` | 4975, 4923, 5012 | 1846, 1236, 991 | 3 %, no difference; two of the second visits stood still for 431 and 774 ms after the first picture |
| `zero1,warm,pbo,mute,memo` | 4893, 5172, 4957 | 2032, 1451, 757 | no difference; `readPixels` cost more, 311 to 344 ms against 86 to 114 |
| `zero1,warm,twin,early`, the list already there | 4219, 4261, 4271 | 797, 867, 884 | beside 4621, 4755, 4628, 4693 and 1004, 1669, 1490, 2184: 9 % of the first visit; the second visit is the same every time |

Over the slow line (10 Mbit/s, 0.1 s), first visits: none 8788, 8734, 8724; `zero1,warm,twin` 6549, 6519, 6525; with `early` and its list 5354, 5569, 5538 (16 % more, 37 % in all);
with `plain` too 5506, 5492, 5547.

Pictures a second by the page's own count, without the screen's beat (`--disable-gpu-vsync --disable-frame-rate-limit`), last 5 s of a visit, two rounds: none 446, 448 and 543, 524
(first and second visit); `first` 470, 473 and 524, 528; `zero` for every shader 429, 456 and 522, 554. No difference. This counts what the page hands over, not what the card
finished; `v09/gl-measure` has the frame times.

Other games, unchanged beside `zero1,warm,twin,plain`:

| | first visit, unchanged | with the four | | second visit, unchanged | with the four |
| --- | --- | --- | --- | --- | --- |
| `start_third` | 5458, 5551, 5590 | 4293, 4258, 4280 | 23 % | 2960, 2923, 2953 | 2141, 2464, 2190 |
| `start_boat` | 10055, 10098, 10269 | 7589, 7981, 8576 | 21 % | 3261, 3559, 3089 | 1762, 2168, 2356 |
| `show_players` | 6600, 6580, 6478 | 4164, 4187, 4145 | 36 % | 2746, 1918, 1030 | 1756, 1829, 1826 |

What the words do, and what is missing to make each whole:

- **`warm`**: as soon as a program with several outputs is linked, one triangle is drawn with it into as many pictures of 1x1. The second compile then runs while the workers still
  make the others, and not when the first picture is due. Missing: it asks the program for its uniforms on the page's thread, and in `start_boat` (20 such programs) the page waited
  0.7 to 2.4 s there instead of in `readPixels`; the draw should need nothing but the program. The state it leaves must be checked against every pass, and it needs a test.
- **`zero1`**: the changed loop start, as text, in `webgl.js`. Whole it belongs in `engine/wgsl/write.blood` (the `.For` case), for a list of shaders or for those that run once,
  with the uniform declared once as `u_first` is. Nobody has to set it: a uniform is 0 until set.
- **`twin`**: a second pipeline with the same two texts takes the first one's program. Missing: a look at everything `webgl.js` keeps per program and per pipeline, and a test with
  two pipelines that differ in culling and blending only.
- **`plain`**: a lit fragment shader is linked a second time with `f_bones_light` replaced by the sun on the bare surface, drawn with until the whole one is done, then swapped when
  the pipeline is next set. The stand-ins are done 1.1 to 1.4 s after they are begun, the whole ones after 3.0 to 3.9 s. The first picture still waits until 4.1 s, for `screen`:
  linked after 2.0 s, then 1.7 s more on the main thread of the graphics process, during which nothing else is begun. Missing: the plain light as WGSL in `gfx`, a decision how plain
  it may be, and the pop when the whole one arrives was not looked at. Five to nine programs more.
- **`order`**: `host.js` gives the WebGL2 way all programs as they come, sixteen and one more every 25 ms. With the word, what a picture waits for goes first, the longest first, and
  the rest waits. No difference on 16 threads.
- **`early`**: the two texts of each of the twelve programs that took longest are kept with the page (`localStorage` in the trial; 319 KB, 66 KB as gzip), and the next visit hands
  them to the driver as soon as there is a context, 0.6 s before the game asks on a fast line and 2 s before on a slow one. A pipeline that comes to the same two texts takes the
  program. For a first visit the list was left in place while the browser's stores were emptied (`--keep`), as if it had come with the game. Missing: where the list comes from on a
  real first visit (the build would have to run the game once, or `engine/wgsl` would have to write the texts when the game is built), the store of `engine/kept` in place of
  `localStorage`, and a rule for a list that no longer fits the game (a wasted compile, no fault). In second visits the world stood 0.4 s after the first picture instead of 0.25,
  with one stop of 0.2 s there.
- **`first`**: `WEBGL_provoking_vertex` with the first vertex, as WebGPU has it; ANGLE on Direct3D then needs no geometry shader for `flat` (24 programs of `starter` have such
  varyings, 15 are drawn with). Nothing won at the start, nothing in pictures a second, the picture equal by eye, and two of three second visits stood still for 0.4 and 0.8 s.
- **`resolve`**, **`memo`**, **`pbo`**, **`mute`**: see "What does not pay".

## 4. Stops while playing

Unchanged, 65 s each, `Enter` and then `W` held: every picture later than 33 ms after the first one, first and second visit ([timeline.mjs](start/timeline.mjs) `--stops` with
the trace).

| game, visit | after the first picture | stop | what happened meanwhile |
| --- | --- | --- | --- |
| `starter`, first | 0 s | 268 ms | the second frame: 8 programs drawn with for the first time, 208 textures made (183 MB), 20.6 MB sent, `getError` 92 ms and `checkFramebufferStatus` 19 ms on the page, 210 ms on the main thread of the graphics process |
| | 0.3 s, 1.1 s | 35, 34 ms | one texture of 2 MB; nothing of the page |
| | 2.1 to 2.4 s | 34, 71, 36 ms | the shadows of the sun are made anew, larger (64 MB), with 16 more targets; one program still in the making (298 ms) |
| `starter`, second | 0 s | 126 ms | the second frame as above, `getError` 37 ms |
| | 0.9 s | 72, 35 ms | 16 textures made anew, 104 MB |
| | 2.9 s | 47 ms | nothing of the page |
| `start_third`, first | 0 s | 53 ms | nothing of the page |
| | 0.9 s | 34 ms | the shadows made anew at 1536 (36 MB); a frame of the game of 30 ms, of it `readPixels` 26 ms |
| | 2.1 s | 66, 35 ms | the shadows made anew at 2048 (64 MB) |
| `start_third`, second | 0 s | 54 ms | nothing of the page |
| | 0.9 s | 67, 35 ms | the shadows made anew |
| `show_players`, first | 0.05 s | 34 ms | nothing of the page |
| | 0.9 s | 49, 40 ms | the shadows made anew at 1536 (36 MB), 16 textures, `checkFramebufferStatus` 42 ms |
| | 2.1 s | 89, 35 ms | the shadows made anew at 2048 (64 MB) |
| `show_players`, second | 0 s | 53 ms | one program still compiling |
| | 0.9 s | 71, 35 ms | the shadows made anew |

After 3 s nothing: in the other 55 to 60 s of walking no picture came later than 33 ms in any of the six visits (middle gap 17.3 ms, the 99th of a hundred 18.2). The stops
that remain have one cause: 0.9 s and 2.1 s after the first picture the engine raises its quality, and each time the cascades of the sun's shadow (`depth32f`, four layers, 1024,
then 1536, then 2048: 16, 36, 64 MB) and some 15 targets of the screen are deleted and made anew. The main thread of the graphics process is busy for 46 to 65 ms with that.

`readPixels` for the light of the sky takes 1.2 to 4 ms every 4 to 11 frames: 0.5 to 3.0 s of the page's thread in a minute (`starter` most), never a stop.

## 5. Memory

Windows' private bytes of the page's process and of the graphics process, the card's own count of dedicated memory for the graphics process, and what the spy counted
([mem.mjs](start/mem.mjs), [textures.mjs](start/textures.mjs)); one first visit each, 40 s.

| MB | page, most | graphics process, most | after 15 s | on the card | wasm memory | textures and renderbuffers made by the page |
| --- | --- | --- | --- | --- | --- | --- |
| `start_world`, WebGL2 | 279 | 1118 (at 6 s) | 724 | 405 | 65 | 242 |
| `start_world`, WebGPU | 301 | 1255 (at 2 s) | 1117 | 507 | | |
| `starter`, WebGL2 | 300 | 1251 (at 10 s) | 835 | 563 (679 at 8 s) | 92 | 394 |
| `starter`, WebGPU | 296 | 1308 (at 4 s) | 1256 | 527 | | |

- The 1.5 GB of the README are there: page and graphics process together reach 1.4 GB in `start_world` and 1.55 GB in `starter`. But the page itself never passes 0.3 GB, WebGPU
  reaches as much (1.56 and 1.6 GB) and stays there, while WebGL2 falls by 0.4 GB once the programs are made. What climbs in the first seconds is the graphics process while 15
  compilers work.
- Over time little grows after the start: the page of `start_world` from 261 MB at 10 s to 271 MB at 40 s, that of `starter` from 258 to 262; the graphics process and the card stay.
- What holds the card's memory in `starter` (394 MB): the materials and what is baked for them, `rgba8`, 210 MB (two arrays of 1024 with mips 53 MB, twelve squares of 1024 48 MB,
  two of 2048 32 MB, 32 of 512 32 MB, an array of 512 with 20 layers 27 MB); the sun's shadow 64 MB (and 36 + 16 MB more while it grows); the shadows of the lamps 25 MB; the four
  samples of the picture 42 MB; the targets of the screen in `rgba16f` about 60 MB. `start_world`: 242 MB, of it shadows 89, samples 42, `rgba8` 42.
- **Compressed textures.** `webgl.js` knows no compressed format; this Chrome offers `EXT_texture_compression_bptc`, `_rgtc`, `s3tc` and `s3tc_srgb`. Taking compressed bytes from
  the page would save next to nothing in these games: textures the page filled and never drew into are 6 MB in `starter` and 6 MB in `start_world`. The `rgba8` that weighs is made
  on the card (drawn into): 210 MB in `starter`, 42 MB in `start_world`, about 180 MB in `start_boat`. To pack that, `engine/press` would have to work without compute shaders: its
  encoder as a fragment shader writing one `rgba32ui` texel for each block of 4x4, read into a buffer of the card and handed to `compressedTexSubImage2D` from there, which WebGL2
  allows. At one byte a texel (BC7, ASTC 4x4) `starter` would hold about 150 MB less of 394, `start_world` about 30 of 242. Not tried: the encoder is a large shader, and what
  Direct3D needs to compile it is unknown.

## Proposals, by gain against work and risk

**1. Draw once with every program that has several outputs, as soon as it is linked (`warm`).**
Gain: first visit of `starter` 6.9 to 5.5 s alone (18 %); the largest single step in every 3D game, and more where there are many such programs (`start_boat` has 20 and waits 4.2 s).
For: every game with `sky` or `gfx`, in Chrome and Edge on Windows. Elsewhere one draw of a triangle for each such program. Work: small, in `webgl.js` only; the trial is 12 lines.
Risk: low; GL state left behind. Picture: none. Bytes: 0.6 KB. WebGPU and native: untouched. Test: a trace of a first visit holds no `D3DCompile` on `CrGpuMain` after the first
picture is due, and `readPixels` before the first picture stays under 100 ms ([timeline.mjs](start/timeline.mjs)).

**2. One program for pipelines with the same two texts (`twin`).**
Gain: 10 % of the first visit of `starter` (5.1 to 4.65 s) and one lit shader less to compile in `show_players`; 4 to 5 programs less in every 3D game. For: all, every browser
(less to compile anywhere). Work: small, `webgl.js`. Risk: low to medium, whatever is kept per program must be shared knowingly. Picture: none. Bytes: 0.3 KB. WebGPU and native:
untouched. Test: two pipelines that differ in culling only make one program, and the picture test of the starters stays within its 2.3 steps.

**3. Loops that the compiler of Direct3D cannot count, in the shaders that run once (`zero1`).**
Gain: 8 % of the first visit alone, and 4.5 s less to compile of 24.7 s: `swirl` 2.8 s to 0.07 s, `weather_map` 1.4 to 0.15, five more. Fewer busy threads matter more on a PC
with four. For: every game with `sky` or `vfx`, Windows. Work: small, in `engine/wgsl/write.blood`, with the tests of `wgsl_lab`. Risk: low; a loop that
is not written out may run slower, which is why only shaders that run once get it. Picture: none. Bytes: 40 a text. WebGPU and native: untouched, the GLSL is not theirs. Test:
[bench.mjs](start/bench.mjs) on the captured texts before and after; the pictures of `sky` equal.
Beside it: `swirl` need not be made at all on WebGL2 while the particles of `vfx` are left out.

**4. Begin the slowest programs with the context, from a list (`early`).**
Gain: with the list in place 9 % of a first visit on a fast line (4.65 to 4.25 s) and 16 % on a line of 10 Mbit/s (6.5 to 5.5 s), where the context otherwise waits two seconds for
the game; a second visit shows its first picture after 0.8 to 0.9 s every time, instead of 1.0 to 2.2 s as the browser happened to keep the programs. For: every 3D game, every
browser (compiling beside the download helps anywhere); the second visit needs nothing but the page's own store. Work: small for second visits (`webgl.js`, `engine/kept`); medium
for first visits, where the list has to come with the build. Risk: low; a list that no longer fits costs a compile nobody uses. Picture: none. Bytes: 66 KB of gzip for twelve
programs with a first-visit list, nothing sent without one. WebGPU and native: untouched. Test: the slowest program is begun before `bones_start`
([timeline.mjs](start/timeline.mjs) `--programs`), and five second visits in a row stay under 1 s.

**5. The quality steps without making the shadows anew.**
Gain: the stops of 66 to 89 ms at 0.9 s and 2.1 s after the first picture go, in every 3D game, also on second visits. Way: the cascades at their largest size from the start
and drawn into a part of them, or made once at the size the quality will reach. Work: small to medium, `gfx`. Risk: low; 64 MB from the first picture on instead of 16. Picture: none.
WebGPU and native: the same change would serve them; whether they stop there was not measured. Test: [timeline.mjs](start/timeline.mjs) `--stops` shows nothing after 0.5 s.

**6. `screen` with one output.**
The clouds marched on the screen write colour and depth at once, and so are compiled twice: 1.2 s at link, 1.1 to 1.7 s at the first draw, the second on the one thread that also
starts every other program. With the proposals above and the next one this is what the first picture waits for. Estimated, not measured: 4.1 s to about 3 s in `starter`. Ways: the
depth in its own pass with a short text, or both packed into one picture. For: every game with clouds, Windows. Work: medium, in `sky` (its twins). Risk: medium; a second pass costs
time in every frame, and that must be measured against it on every platform. Picture: must stay. WebGPU: untouched if only the twin changes. Test: `screen` has no first-draw time in
[bench.mjs](start/bench.mjs).
The same fault could be told to ANGLE (its default layout of outputs is the first output alone); that is the owner's to decide.

**7. A plain light for the first moments (`plain`).**
Gain: 12 % more in `starter` (4.65 to 4.1 s), none over the slow line, and it is the only way past the 2.2 to 4 s of the lit shader; with proposal 6 perhaps 2.5 to 3 s to the first
picture. For: every lit game, every browser (the lit shader is the largest everywhere). Work: medium to large: a plain light in `gfx`, the swap in `webgl.js`, perhaps the same for
WebGPU. Risk: medium. **The picture changes**: for one to three seconds, behind the fading cover, surfaces show sun and colour without shadows, lamps, light of the sky or
reflections, then the whole light arrives at once. Bytes: 1 KB, and 5 to 9 programs more. Test: first picture before the whole lit program is done; a picture taken after the swap
equals one without the word.

**8. Compressed textures made on the card without compute shaders.**
Gain: about 150 MB of 394 in `starter`, 130 in `start_boat`, 30 in `start_world` (estimated from the formats, see 5); nothing for the start. For: games with many materials; phones
most, which were not at hand. Work: large (`press`, `webgl.js`, formats, tests). Risk: high until the encoder's compile time on Direct3D is known. Picture: as `press` on WebGPU,
36 to 52 dB. Test: `press_test` on the WebGL2 way.

## What does not pay

- **Another order of compiling** (`order`): 5 %, no difference, with 16 threads. Not measured with four.
- **Leaving out what is never drawn with**: 15 to 28 programs a game, 3.1 s of compiling in `starter`, but beside the others on idle threads: holding them back (`order`) changed nothing.
- **Translating when the game is built, or keeping the GLSL between visits** (`engine/kept`): translating is 0.14 to 0.31 s of 5 to 10 s on a first visit and 0.1 to 0.2 s of a second
  one, inside the game's own start. Keeping would save a second visit about a tenth of a second and cost 0.8 MB in the store; building ahead would also save `wgsl.wasm` (204 KB sent),
  but the texts are put together while the game runs. Translating each text once (`memo`): 19 ms.
- **Compiling in a worker**: the compiling already is off the page's thread; the page's thread waits for none of it.
- **Smaller texts**: ANGLE reads all 0.8 MB of GLSL in 0.45 s. The time is in Direct3D and follows what is inlined, not the bytes.
- **Writing the lamp another way** (one way out, no `continue`): under 8 %. Fixed loops of eight taps: worse.
- **No picking of components from data textures** (`pick`): no difference.
- **`zero` for every shader**: `screen` 1688 to 1944 ms, `cube_face` worse or equal, the lit ones equal.
- **Asking for the state of every program so that the browser keeps it** (`resolve`): no difference on the first visit, none on the second.
- **`readPixels` into a buffer of the card** (`pbo`), **no `checkFramebufferStatus` and no `getError`** (`mute`): no difference at the start; `readPixels` took longer so.
- **Compressed formats for what the page sends**: 6 MB a game.
- **A larger store for the browser's programs**: not the page's to choose, and it did not help where I chose it.

## What I could not measure

- Any browser but Chromium 148 without a window, any system but this Windows PC: no Firefox, no Safari, no phone, no ANGLE on Metal, OpenGL or Vulkan. Proposals 1, 3 and 4 answer
  to Direct3D; whether they cost anything elsewhere is one draw and a few bytes, but it was not tried.
- A PC with four threads: `order` and the programs never drawn with may matter there.
- The graphics driver's own store of shaders lies outside the browser's profile and was not emptied: a PC that never saw these shaders may be slower than my first visits.
- Why a second visit makes one to five large programs anew.
- The picture while `plain` stands in, and its pop. Pictures under `twin`, `warm` and `zero1` were looked at, not compared by number.
- What the screen shows and when: only the page's own pictures were counted.
- Memory on anything but Windows; the README's 1.5 GB may have been another system's count.

## To repeat

```
tools/build-web.sh starter                      # and the other games
export CHROME=…/chrome.exe PROFILE=…/a-copy-of-a-profile-with-Local-State
node notes/next/webgl/start/measure.mjs starter --visits=first,second --rounds=3 --out=OUT
node notes/next/webgl/start/timeline.mjs OUT/base.starter.first.0.json --programs
node notes/next/webgl/start/measure.mjs starter --rounds=1 --trace --stay=65 --keys=Enter,KeyW --tag=stops --out=OUT
node notes/next/webgl/start/timeline.mjs OUT/stops.starter.first.0.json OUT/stops.starter.first.0.trace.json --stops
node notes/next/webgl/start/workers.mjs OUT/stops.starter.first.0.trace.json OUT/stops.starter.first.0.json
node notes/next/webgl/start/measure.mjs starter --over=DIR-WITH-webgl.js-AND-host.js --query=GL_TRY=zero1,warm,twin --tag=try --out=OUT
OVER=DIR OUT=OUT sh notes/next/webgl/start/turns.sh 3 first,second 11 starter none=- best=zero1,warm,twin   # by turns; anew.mjs, kinds.mjs, twins.mjs read the visits
node notes/next/webgl/start/list.mjs OUT/base.starter.first.0.json LIST.json   # the programs of a visit, for bench.mjs
node notes/next/webgl/start/bench.mjs LIST.json --rounds=3 --out=BENCH.json
node notes/next/webgl/start/variants.mjs LIST.json COPIES.json zero,pick       # stub.mjs, changed-lamp.mjs, ablate.mjs likewise
node notes/next/webgl/start/measure.mjs start_world --visits=first --rounds=1 --stay=40 --mem --tag=mem --out=OUT
node notes/next/webgl/start/mem.mjs OUT/mem.start_world.first.0.json; node notes/next/webgl/start/textures.mjs OUT/mem.start_world.first.0.json
```
