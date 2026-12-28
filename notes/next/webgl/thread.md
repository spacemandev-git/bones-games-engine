# WebGL2: what the processor does between two pictures, and whether it can leave the page's thread

Research for 0.9, part `thread` of [webgl-0.9.md](../webgl-0.9.md). Branch `v09/gl-thread`. Three trials are on the branch as commits of their own, a
fourth (the worker) as well; none is for `main` as it stands. The tools and every raw row are in [thread/](thread/).

## In short

- **Where the time went.** Of the page thread's time for a picture, the game itself (wasm) took a quarter to a half. `webgl.js` took more than the game in
  `start_third` and `start_split` (41 % and 32 %), and 15 % to 25 % elsewhere. 8 % to 29 % was not work at all: the page stood and waited for the graphics
  process, in `readPixels` and `getError`. `host.js` took 4 % to 7 %.
- **Most calls changed nothing.** `webgl.js` asked its own filter for 16,063 calls a picture in `starter` and 58,976 in `start_third`; 3,342 and 9,042 reached
  the context, and of those 864 and 778 still changed nothing.
- **Three trials, all with the picture the same bit for bit:** bind only what changed (page thread −13 % to −30 % in five of seven starters), copies from a
  compute result stay on the card (no `readPixels` left in a picture; the time a picture holds the page −27 % to −40 % in three starters, its slowest
  twentieth halved or better), errors asked for before a picture and not after it (a `getError` 0.7 to 1.7 ms and not 1.7 to 7.6 ms in six of seven starters).
- **The worker works with WebGL2.** Six new lines in `host.js`: the picture is the same, the page's thread has 0.10 ms of work a picture instead of 1.78 ms,
  and a page that is held up 30 ms in every 50 no longer holds up the pictures (slowest twentieth of the gaps 17.1 ms and not 40.7 ms).
- **What limits the pictures a second without the screen's limit is the graphics process**, not the page: none of the trials changed that number. What
  would is fewer framebuffer switches for the layers of a compute shader (eight layers a draw: 0.36 µs and not 1.9 µs a layer there).
- **What does not pay:** vertex arrays kept, `WEBGL_multi_draw`, uploads through a pixel buffer, sorting by program, a reading back with `fenceSync`. Numbers below.

## How it was measured

SpaceSpark: Linux arm64, NVIDIA GB10, driver 580.178.04. Playwright's Chromium 151.0.7922.34 without a window (`--headless=new`, `launch(true)` of
`tools/browser.mjs`), 1280x720, quality High (`BONES_QUALITY=2`), `gpu=webgl2&BONES_WORKER=0`. The way that draws, read from the page in every run:
`ANGLE (NVIDIA Corporation, NVIDIA GB10/PCIe, OpenGL ES 3.2)`, ANGLE on OpenGL ES (`--use-angle=gl-egl`), with the graphics card and the passthrough
decoder. The builds have no helper threads (`BONES_THREADS=0`) but for the one test of them.

Another agent built and drew on the same machine all the time, and from the middle of the work several more built there: the processor was 50 % to 85 % busy
and the card up to 84 %. So every comparison is by turns (old, new, old, new …) under the measuring lock, on cores 5-9 and 15-19, three rounds at least, and
the lowest and highest round are in the raw rows. Single numbers of the graphics process at 60 pictures a second are of little worth here: its main thread
took 2.2 ms a picture in one round and 6 ms in the next for the same work. Under 8 % is no difference.

| Tool | What it says |
| --- | --- |
| `count.mjs` with `spy.js` | every call of a picture: asked of the filter, reaching the context, changing nothing; bytes sent and how many of them were the same as before; objects made; waits |
| `profile.mjs`, `sum.mjs` | V8's samples every 0.1 ms, divided into game (wasm), `host.js`, `webgl.js`, the browser's own calls (V8 names them: `readPixels`, `bindTexture` …) and the rest |
| `where.mjs` | without a profiler: processor time of the page's thread and of the graphics process's main thread for a picture (`/proc/…/schedstat`), how long a picture holds the page, gaps; old scripts against new by turns |
| `waits.mjs` | how long each call that waits for the graphics process holds the page |
| `calls.html`, `calls.mjs` | what one call of a kind costs: 20,000 of them in a picture, both sides |
| `trace.mjs` | Chrome's trace, summed by slice for the graphics process |
| `same.mjs` | the same held frame with the scripts of a commit and of the working tree, every pixel; with `--way=worker` page against worker |
| `classic.html` | the `WebGLRenderer` of three.js with N different things, for counting |

A profiler makes both sides slower (the graphics process's main thread 3.8 ms a picture with it and 2.3 ms without, `starter`), so totals come from
`where.mjs` and shares from `profile.mjs`. Processor time does not see waiting: a page that stands in `readPixels` does not work. That is why the second
trial shows nothing in processor time and much in the time a picture holds the page.

## 1. Where the time goes

### The page's thread

µs for one picture at 60 a second, middle of three rounds, with the profiler (`sum.mjs --label=base`). The columns are middles each and do not add up exactly.

| Game | all | game (wasm) | `host.js` | `webgl.js` | browser's own calls | of them waiting | not in script |
| --- | --- | --- | --- | --- | --- | --- | --- |
| starter | 2,379 | 626 | 145 | 599 | 643 | 397 | 337 |
| start_third | 5,047 | 1,243 | 262 | 2,097 | 925 | 491 | 397 |
| start_first | 3,424 | 1,203 | 197 | 699 | 878 | 570 | 342 |
| start_blocks | 3,780 | 1,942 | 139 | 584 | 687 | 354 | 421 |
| start_top | 2,123 | 840 | 148 | 521 | 460 | 171 | 290 |
| start_race | 3,823 | 1,238 | 163 | 759 | 1,234 | 937 | 362 |
| start_split | 4,861 | 1,315 | 265 | 1,571 | 1,824 | 1,426 | 370 |

- **The game** is 25 % to 51 %. It was not this part's question.
- **`webgl.js`** is 15 % to 41 %. In `starter`: `ready` (all bindings before a draw) 173 µs, `frame` (which framebuffer) 72, finding the entry of a bind group
  37, `pass` 36, the loop over the uniform blocks 35, over the vertex buffers 30, the wrapper of the attribute pointers 24.
- **Waiting** is 8 % to 29 %: `readPixels` (294 µs a picture in `starter`, one in twelve pictures, so 3.5 ms each) and `getError` (133 µs, one in 25).
- **`host.js`** is 4 % to 7 %: `encode` 37 to 45 µs, the rest spread thin. The collector took 11 to 20 µs.
- **Not in script** (the browser's own work between and after the frame's callback) is 8 % to 14 %.

### The graphics process

Its main thread took 2.29 ms a picture for `starter` at 60 a second (the page 1.81 ms), without a profiler. Chrome's trace of that thread, µs a picture:
`CommandBufferService:PutChanged` 1,364 in 3.3 flushes (this is where the commands are read and given to the driver), `Graphics.Pipeline` 274, `MakeCurrent`
154 (twice), `FinishPaintCurrentFrame` 144. By command, with about 2 µs of tracing in each: `drawArraysInstanced` 5.97 µs 162 times, `drawElementsInstanced`
3.62 µs 116 times, `ClearBufferfv` 8.77 µs 18 times, `BlitFramebuffer` 14.8 µs 5 times, `BindFramebuffer` 2.21 µs 188 times, `BindTexture` 2.26 µs 152 times,
`ReadPixels` 389 µs each.

Of the 278 draws of `starter` 162 are not draws of the scene: they are the layers of compute shaders, which `webgl.js` draws one by one into a framebuffer
each (`light` 128 x 72 x 56 with two outputs, `sum` 128 x 72 x 56, `spread` 16 layers, the faces of the sky's cube). `start_third` and `start_blocks` have
`light` and `sum` with 80 x 45 x 48.

Without the screen's limit `starter` shows 230 pictures a second and `start_third` 116. The page's thread then has 1.07 ms and 2.94 ms of work a picture,
the graphics process's main thread 4.25 ms and 7.61 ms: that thread is full, and the page waits for it. **So more pictures a second can only come from less
work in the graphics process**; less work on the page gives the page's thread back to the game and the browser, and that is what a slow phone lacks.

I could not look into the graphics process function by function: `perf` is closed on this machine (`perf_event_paranoid` 4).

### Counted by picture, before the trials

| | starter | start_third | start_first | start_blocks | start_top | start_race | start_split | `kinds`, 4000 things |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| calls asked of the filter | 16,063 | 58,976 | 18,858 | 15,161 | 13,402 | 23,983 | 53,757 | 5,099 |
| reach the context | 3,342 | 9,042 | 3,647 | 3,394 | 2,507 | 4,127 | 9,338 | 699 |
| draws | 278 | 1,189 | 362 | 514 | 277 | 471 | 1,032 | 177 |
| `readPixels` | 0.08 | 0.08 | | | | 0.20 | 0.33 | |

`starter` in full: 44 programs, 49 real `useProgram`, 190 `bindFramebuffer`, 150 `bindTexture`, 105 `bindSampler`, 22 `bindBufferRange` that change
something, 0.08 framebuffers made and given back a picture (for the reading back), no other object made. Vertex arrays: one for everything, its pointers
set anew whenever a draw has another buffer, first instance or base vertex.

**Uploads.** `starter` sends 19.1 KB a picture with `bufferSubData` (12 KB of it uniforms) and 64 KB of data textures (storage buffers are textures of
2048 texels a row, and a row that was touched is sent whole, 32 KB). `start_third` and `start_first` send 192 KB of data textures, `start_blocks` 238 KB and
600.9 KB more with `texSubImage3D`, `start_split` 264 KB.

### Which calls change nothing

- **Four in five of what `webgl.js` asked.** It bound every block, texture, sampler and buffer again for every draw and let its filter (`quiet`) drop what
  was the same: 12,721 of 16,063 calls in `starter`, 49,934 of 58,976 in `start_third`. They do not reach the browser, but asking costs: this is most of
  the 599 and 2,097 µs of `webgl.js`.
- **Of what reached the context** 864 (26 %) changed nothing in `starter`: `depthRange` 308 of 308, `viewport` 284 of 308, `scissor` 134 of 143,
  `uniform3ui` 119 of 120. They are cheap: 20,000 such calls in a picture cost nothing that can be measured on either side.
- **Of the bytes** nine in ten were the same as the time before: 17.7 of 19.1 KB of `bufferSubData` and 57.9 of 64 KB of data textures in `starter`, 177 of
  192 KB in `start_third`, 191.5 of 192 KB in `start_first`, all 238 KB in `start_blocks`. The game writes them every frame; a row of 32 KB costs the page
  3.9 µs and the graphics process 8.8 µs, so all of it is under 0.1 ms a picture (see "What does not pay").

## 2. What a call costs

`calls.html`: 20,000 a picture and nothing else, without the screen's limit, three rounds by turns. A draw is one small triangle; the other rows say what
one more call before each draw adds. ns each: the page's thread, and the graphics process's main thread.

| | page | graphics process |
| --- | --- | --- |
| `drawElementsInstanced` | 66 | 101 |
| `drawArraysInstanced` | 57 | 88 |
| 20,000 draws in one `multiDrawElementsInstancedWEBGL` | 0.75 | 50 |
| the same `viewport`, `depthRange` or uniform again | 0 | 0 |
| the same program again | 6 | 25 |
| one attribute pointer | 49 | 38 |
| four attribute pointers | 208 | 177 |
| `bindVertexArray`, another one | 108 | 101 |
| `useProgram`, another one | 625 | 601 |
| `bindBufferRange`, another offset | 47 | 40 |
| `bindTexture`, another one | 109 | 104 |
| `bindFramebuffer`, another one | 1,871 | 1,850 |
| `bufferSubData`, 64 bytes | 275 | 942 |
| `bufferSubData`, 32 KB | 1,775 | 7,604 |
| `texSubImage2D`, a row of 32 KB | 3,900 | 8,784 |
| `texSubImage2D`, 16 texels | 350 | 1,352 |
| `texSubImage2D`, eight rows (256 KB) in one call | 12,000 | 53,662 |
| the same through a pixel buffer that is made anew (orphaned) | 53,000 | 78,997 |
| a compute layer: a framebuffer and a draw each | | 1,903 |
| a compute layer, eight a draw as eight outputs | | 356 |

A call that waits (`getError`, `readPixels` into memory) after 2,000 draws held the page 0.65 to 0.7 ms: until the graphics process has done all that was
asked before. In a game that is the picture so far: 1.7 to 7.6 ms (third trial). An empty picture costs the graphics process 0.11 ms.

Where the graphics process is the limit the page's numbers hold its waiting too (the command buffer is full): the rows of the layers have none for that reason.

**Which browsers have what** (looked up on 27 December 2026):

| | Chrome, Edge | Firefox | Safari |
| --- | --- | --- | --- |
| `WEBGL_multi_draw` | since 86; here | no (through 158) | since 15 |
| `WEBGL_draw_instanced_base_vertex_base_instance` | still a draft, only behind the flag "WebGL Draft Extensions"; not here, with `--enable-webgl-draft-extensions` neither | no | no |
| WebGL in a worker (`OffscreenCanvas`) | since 69 | since 105 | since 17 |

## 3. The trials

All four are on the branch, one commit each. "Same picture" is `same.mjs`: frame 60, held as `tools/test/webgl.mjs` holds it, the scripts before against
the scripts after, 921,600 pixels, none may differ.

### Trial 1: bind only what changed (`33c29cb61`)

A pass now knows which bind groups, which pipeline and which vertex buffers were set anew since the last draw and binds only those. `ARRAY_BUFFER` is
bound only when a pointer really changes. `viewport`, `scissor` and `depthRange` go through the filter. A framebuffer is found by its views and not by a
text made of them. The layers of a compute shader are drawn in one pass that is turned to the next layer.

| | calls asked, before | after | reach the context, before | after |
| --- | --- | --- | --- | --- |
| starter | 16,063 | 3,640 | 3,342 | 1,924 |
| start_third | 58,976 | 17,080 | 9,042 | 7,518 |

Page thread, ms of processor time a picture at 60 a second, middle of 3 rounds by turns (lowest to highest):

| | before | after | |
| --- | --- | --- | --- |
| starter | 1.90 (1.90 to 2.26) | 1.65 (1.59 to 1.69) | −13 % |
| start_third | 4.05 (4.02 to 4.18) | 2.85 (2.82 to 2.90) | −30 % |
| start_first | 2.85 (2.79 to 4.78) | 2.48 (2.47 to 2.79) | −13 % |
| start_blocks | 3.93 (3.91 to 4.03) | 3.71 (3.66 to 4.48) | −6 %, no difference |
| start_top | 1.97 (1.75 to 2.03) | 1.89 (1.80 to 1.95) | −4 %, no difference |
| start_race | 2.54 (2.41 to 2.70) | 2.18 (2.05 to 2.39) | −14 % |
| start_split | 3.65 (3.58 to 3.97) | 3.27 (2.71 to 3.54) | −10 % |

Without the screen's limit the page has 21 % to 28 % less work a picture (`starter` 1.07 to 0.84 ms, `start_third` 2.94 to 2.11, `start_split` 3.19 to 2.44),
and the pictures a second stay: `starter` 230 and 222, `start_third` 116 and 121, `start_split` 116 and 107. The graphics process is the limit there, and
calls that it was never sent do not make it faster.

Same picture: `starter`, `start_third`, `start_blocks`, `start_top`, `start_race`, `start_split`, `kinds` with 4000. **`start_first` does not show the same
picture twice** with the same scripts either (1 pixel of 921,600 against itself; 2 to 5 pixels, at most by 2, between old and new, near 987,297 to
1010,358): it is no test for this.

### Trial 2: a copy from a compute result to another buffer stays on the card (`faba76115`)

The light of the sky (nine texels, `gfx/sky`) and the measured brightness (`gfx/frame`) are worked out by a compute shader and copied into the frame's
uniforms with `copy_buffer`. With WebGPU that never leaves the card. `webgl.js` keeps buffers in memory, so each such copy read the texels back with
`readPixels`, and the page stood until the graphics process had done all that was asked before. Now the card copies the texels into a small buffer of its
own (`readPixels` into a `PIXEL_PACK_BUFFER`) and from there into the uniform buffer (`copyBufferSubData`). The memory is behind in those bytes, what is
sent from the memory leaves them out, and only if somebody needs them in the memory are they fetched, with the old wait. In the seven starters nobody does:
no `readPixels` into memory is left in a picture, and no framebuffer is made and given back for it.

How long a picture holds the page's thread, ms, at 60 a second, middle of 3 rounds by turns:

| | mean, before | after | slowest twentieth, before | after |
| --- | --- | --- | --- | --- |
| starter | 1.93 | 1.30 | 5.0 | 1.6 |
| start_race | 2.94 | 2.14 | 7.9 | 2.5 |
| start_split | 5.09 | 3.07 | 10.0 | 5.6 |
| start_first | 2.64 | 3.05 | 6.4 | 3.5 |

(`start_first` had one round at 54 pictures a second with a picture of 153 ms in it; its mean says nothing.) The slowest twentieth of the gaps between
pictures fell with it: 20.8 to 17.0 ms, 22.6 to 17.3, 24.8 to 20.2, 21.4 to 18.1. Processor time is the same, as it must be.

**A first form won nothing, and that is worth knowing:** it read the bytes for the memory after a `fenceSync`, the way that is advised for WebGL2. The
fence was signalled, and `getBufferSubData` still held the page 2.3 ms each time, as long as `readPixels` had. In this Chromium a reading back costs a
wait whenever it comes; the only cheap one is the one that is not made.

Same picture: the six starters and `kinds`.

**A fault met on the way, not mended:** `near` in `webgl.js` reads a row back from its first texel but stores it at the offset of the copy. If a compute
result is ever copied to a place that does not begin a row, the bytes read back are the wrong ones. No starter does that.

### Trial 3: errors are asked for before a picture, not after it (`2ed6e8eb0`)

`webgl.js` asks `getError` after every 32nd submit of the first 4000 (about the first minute). At the end of a picture the answer waits for the whole
picture. Asked before the next picture's first submit (after 4 ms without one; where pictures follow closer, after 64 more submits) the same errors are
found one picture later. One `getError`, ms, middle of 3 rounds by turns (`waits.mjs`):

| | before | after |
| --- | --- | --- |
| starter | 1.72 (1.46 to 3.60) | 0.74 (0.69 to 0.84) |
| start_split | 4.16 (3.40 to 4.68) | 0.88 (0.72 to 2.30) |
| start_race | 7.58 (1.39 to 17.45) | 0.66 (0.56 to 11.43) |
| start_third | 5.79 (5.16 to 7.25) | 0.96 (0.74 to 1.74) |
| start_first | 3.56 (1.72 to 3.61) | 1.66 (0.70 to 87.55) |
| start_blocks | 2.31 (2.00 to 2.62) | 1.36 (1.17 to 1.50) |
| start_top | 0.76 (0.73 to 0.91) | 0.69 (0.42 to 3.16) |

0.7 ms is what any question to the graphics process costs here when it has nothing else to do. Same picture: `starter`, `start_split`, `start_race`.

### The page's thread after the three trials

µs for one picture at 60 a second, middle of three rounds with the profiler, before (`base`) and with all three (`after2`); in brackets the lowest and highest round after.

| Game | `webgl.js`, before | after | waiting, before | after |
| --- | --- | --- | --- | --- |
| starter | 599 | 417 (372 to 453) | 397 | 125 (109 to 145) |
| start_third | 2,097 | 1,058 (817 to 1,770) | 491 | 88 (62 to 180) |
| start_first | 699 | 537 (520 to 678) | 570 | 91 (67 to 141) |
| start_blocks | 584 | 439 (420 to 862) | 354 | 126 (87 to 378) |
| start_top | 521 | 393 (363 to 404) | 171 | 317 (274 to 376) |
| start_race | 759 | 532 (490 to 593) | 937 | 87 (67 to 541) |
| start_split | 1,571 | 1,172 (881 to 1,303) | 1,426 | 317 (229 to 7,811) |

`webgl.js` has a quarter to a half less to do, and the waiting is a fifth to a tenth of what it was, but for `start_top`, which never read anything
back: its waiting is `getError` alone, and `waits.mjs` says that it did not grow (0.76 to 0.69 ms each). The other columns of this run say nothing: the
machine was 85 % busy with other agents' builds, the game's own time rose by a tenth to a half in the same rounds, and the whole of a picture with it
(`starter` 2,379 to 2,073 µs, `start_third` 5,047 to 4,348, `start_race` 3,823 to 3,251; `start_blocks` 3,780 to 5,118). The tables of the trials, taken by
turns, are the ones to trust.

What is left in `webgl.js` after the trials, `starter`: `ready` 121 µs, `frame` 43, the indirect draws 21, `indexed` 16, writing a pass down and playing
it 15 and 24, `up` 13.

## 4. A worker with OffscreenCanvas

**Why `gpu=webgl2` switches the worker off today:** nothing stands in the way but two lines. `hire` in `host.js` returns at once for `gpu=webgl2`,
`gpu=software` and a browser without `navigator.gpu`, and `stage` in the worker throws without a WebGPU device. `docs/WEB_THREADS.md` gives no reason; the
worker was made for WebGPU in 0.5 and the other way was left on the page. `webgl.js` itself asks nothing of a page: its only uses of the canvas are
`getContext('webgl2')` and the event `webglcontextlost`, and both are there on an `OffscreenCanvas`.

**The trial (`3dc2b692f`), six lines added and three taken out:** with `BONES_WORKER=1` in the address the worker is tried without WebGPU too; `stage` then asks an
`OffscreenCanvas` for WebGL2 and tells the page its largest texture. Without `BONES_WORKER=1` everything is as before.

- **Same picture, page against worker** (`same.mjs --way=worker`): `starter`, `start_third`, `start_top`, `start_blocks`, `start_race`. `start_split` was the
  same in 5 of 7 comparisons and differed in 144,011 pixels in the first 2, both times in the same number; with WebGPU page and worker agreed in 4 of 4. I
  did not find out why, and it must be found before this is joined.
- **Processor time of the page's thread, ms a picture** (`where.mjs --way=worker`, 3 rounds): `starter` 0.10 (0.09 to 0.13) in a worker against 1.78 (1.72 to
  1.93) on the page, `start_third` 0.17 against 2.98 to 3.83. The worker's thread has 1.66 to 1.83 ms and 2.86 to 2.97 ms: the same work, on another thread.
- **Smoothness, keys and stops** (`tools/bench-worker.mjs starter "gpu=webgl2&BONES_QUALITY=2"`, 960x540, 3 rounds of 4 s):

| | gaps, middle | slowest twentieth | worst | key to picture, middle | slowest twentieth | page stood still at the start |
| --- | --- | --- | --- | --- | --- | --- |
| page, nothing else | 16.7 | 17.5 | 30.4 | 10.7 | 17.8 | 768 ms |
| worker, nothing else | 16.7 | 17.2 | 29.4 | 8.9 | 17.0 | 109 ms |
| page, held up 30 ms in every 50 | 6.8 | 40.7 | 46.0 | 7.0 | 37.4 | |
| worker, held up 30 ms in every 50 | 16.7 | 17.1 | 21.2 | 10.1 | 25.2 | |

  The start took as long (958 and 973 ms to the first picture). So a worker gives WebGL2 what it gives WebGPU: nothing when the page is idle, even
  pictures when the page is not, and a page that answers while the game starts.

**Which browsers without WebGPU would have it** (from what I know of them; only the row "WebGL in a worker" above was looked up anew). Chrome and Edge where WebGPU is off: Linux outside the machines that Chrome has let in, Android before 12
and cards on Chrome's blocklist, and the way without a graphics card. Firefox on Linux and Android, where it has no WebGPU yet (it has on Windows since
141 and on Macs with Apple's chips since 145), and it has WebGL in workers since 105. Safari 17 and 18 have WebGL in workers and no WebGPU, but `hire`
keeps the game on the page there in any case, because WebKit gives a worker its frames by a timer.

**Not measured: Firefox.** Playwright's Firefox 150 without a window gets no WebGL2 on this machine (`This game needs WebGPU`), on the page as little as in
a worker. Firefox is the browser this matters most for, so the worker must be played there in a window (SpaceTower or the Mac Mini) before it is switched on.

### Helper threads with WebGL2

They need nothing: `helpers` in `host.js` does not ask which way draws. A build with `game.threads.wasm` on a page that may share memory gets its four threads through WebGL2
too, on the page (`bones.threads()` 4, three workers) and in the worker (four workers), without an error, and page and worker show the same picture bit for
bit. In `starter` they change nothing that can be measured: 1.84 ms of the page's thread a picture with four threads and 1.81 with one (middle of three
by turns); it has 0.6 ms of its own work a picture. A game with much work for helpers was not tried.

One price is known from the code: `webgl.js` may not hand shared memory to WebGL (`own`), so every texture that the game writes is copied once more when
the game has threads; buffers are copied into `webgl.js`' own memory in both cases.

## 5. The same scene in three.js

Counted with the same spy. three.js r188 from the clone of versus, 4000 different things with a sun and a shadow.

| | calls a picture | draws | calls a draw |
| --- | --- | --- | --- |
| Bones, `kinds` (twin of versus) | 699 reach the context (5,099 asked before trial 1) | 177 | 3.9 |
| three.js `WebGPURenderer` on its WebGL2 way, `way=plain` (twin) | 21,555 | 6,099 | 3.5 |
| the same, `way=batch` (`BatchedMesh`) | 161 | 9.5, of them 3.75 `multiDrawElementsWEBGL` | |
| three.js `WebGLRenderer`, a mesh and a material each (`classic.html`, not a twin: one shadow map, no sky) | 39,823 | 7,740 | 5.1 |
| the same, one material for all | 26,990 | 7,741 | 3.5 |
| the same, `BatchedMesh` | 54 | 3, of them 2 `multiDrawElementsWEBGL` | |

- **For many different things Bones needs far fewer calls** than three.js drawn plainly (699 against 21,555 and 39,823), because gfx already puts things
  into instanced draws whose data lie in a texture. three.js reaches that only with `BatchedMesh`, and then with fewer calls still (54 and 161): one
  `multiDrawElementsWEBGL` for all 4000, their matrices in one texture of 32 to 60 KB sent anew each picture.
- **By draw three.js needs fewer calls than Bones did** in a game: 3.5 to 5.1, against 7.6 reaching the context in `start_third` before trial 1 and 6.3
  after it. Its draw is `bindVertexArray`, one or two matrices as uniforms, `drawElements`; a material's uniforms only when the material changes (1 call
  in 4000 draws with one material). It keeps a vertex array for each pair of geometry and program (source: `WebGLBindingStates` of three.js; the idea
  only). Bones sets 2.3 pointers and 1.1 `bindBuffer` a draw in `start_third`, because a first instance and a base vertex are told by moving the pointers.
- **Its `WebGLRenderer` asked 3,740 `uniformMatrix4fv` a picture that changed nothing** (9 % of its calls): it has no filter for matrices.

## 6. Proposals, in order

For every one: `game.wasm` does not grow (all of it is in `webgl.js` and `host.js`), no picture changes, and WebGPU and native cannot suffer, because they
do not load `webgl.js`; the worker's lines in `host.js` are passed only without WebGPU and with `BONES_WORKER=1`. `webgl.js` is 41.9 KB on `main` and 48.6 KB
with the three trials, comments included (14.7 and 16.9 KB zipped).

| | What | Gain | For | Work | Risk | Test |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | **Bind only what changed** (trial 1, +2.9 KB) | measured: page thread −13 % to −30 % in five of seven starters, most where there are many draws; no more pictures a second | every game, every browser on the WebGL2 way | half a day: read it once more, the suites `webgl` and `ways` | middle: it is the heart of `webgl.js`; a state that the shadow does not know (after a lost context, a `fit` blit, an indirect draw) would show a wrong picture, not an error | `same.mjs` on every starter and demo; `count.mjs`: `starter` under 2,000 calls |
| 2 | **Copies from a compute result stay on the card** (trial 2, +3.1 KB) | measured: the time a picture holds the page −27 % to −40 % in three starters, its slowest twentieth from 5.0, 7.9, 10.0 to 1.6, 2.5, 5.6 ms | every game with a sky or measured brightness: all of gfx | half a day; mend `near` with it | small: bytes that the memory lacks are fetched as before when asked for | `count.mjs`: no `readPixels` in a picture; `same.mjs` |
| 3 | **The worker for WebGL2** (trial, 6 lines) | measured in Chromium: page thread 1.78 to 0.10 ms a picture; with a busy page the slowest twentieth of the gaps 40.7 to 17.1 ms; the page stands 109 and not 768 ms at the start | Chrome and Edge without WebGPU, Firefox on Linux and Android; not Safari | 2 to 3 days: Firefox in a window, `start_split`, lost context in a worker, the suites `ways` and `webgl` with `--ways` through WebGL2, the docs | middle: Firefox unmeasured; one picture differed twice | `same.mjs --way=worker` twenty times a game; `tools/bench-worker.mjs GAME "gpu=webgl2"` |
| 4 | **Errors before a picture** (trial 3, +0.6 KB) | measured: a `getError` 0.7 to 1.7 ms and not 1.7 to 7.6 ms, about once in 25 pictures of the first minute; nothing in `start_top` | every game | an hour | small: an error is told one picture later | `waits.mjs` |
| 5 | **Eight compute layers a draw** (several outputs of one fragment shader, each a layer) | estimated from `calls.html`: a layer 0.36 and not 1.9 µs in the graphics process; from the trace, where a layer's draw and framebuffer cost about 6 µs with the real shaders, 0.2 to 0.6 ms of the graphics process's 2.3 ms in `starter` (128 layers and more a picture), and it is the only proposal here that can raise the pictures a second | every game with the light of gfx | 3 to 4 days: the translation of compute shaders must write the body eight times, `work` in `webgl.js` | middle: WebGL2 promises only four outputs; long shaders compile longer; phones with tiles may dislike eight targets | `same.mjs`; `where.mjs --free`: pictures a second |
| 6 | **`chrome()` asked once** | `navigator.userAgentData` is read every picture in `host.js`: 17 µs of 1,800 | every game, WebGPU too | minutes | none | `profile.mjs` |

The first, second and fourth can go in as they are after a reading. Their sum on the page's thread is in the table above.

## 7. What does not pay

| Idea | Why not |
| --- | --- |
| **Vertex arrays kept**, one for each pair of pipeline and buffers | a switch costs 108 ns on the page and 101 in the graphics process, as much as two pointers; `start_third` has 2.3 pointers and 1.1 `bindBuffer` a draw after trial 1. That is about 60 µs of 2,850 on the page (2 %) and 40 µs in the graphics process, for a store of vertex arrays that grows with every first instance |
| **`WEBGL_multi_draw`** | saves 65 ns on the page and 50 ns in the graphics process for each draw folded in. Bones' draws differ in base vertex and first instance, which this extension cannot say (the one that can is a draft behind a flag, nowhere shipped), so the index data would have to hold whole numbers and the instance's number come from `gl_DrawID`. If every draw of `start_third` could be folded: 0.2 ms of 2.85 on the page (7 %), and a second way for Firefox, which does not have it. three.js wins with it because its plain way has thousands of draws |
| **Base instance and offsets in a data texture** | the first is that same draft extension. The second Bones does already: 1,146 `uniform1ui` a picture in `start_third` are the instance's first number, and a uniform set before a draw costs nothing that `calls.html` can measure |
| **One large buffer for small uniform data** | Bones has it: 12 to 19 KB a picture go in 8 `bufferSubData`, and blocks are told by `bindBufferRange` with an offset (47 and 40 ns) |
| **Uploads through a pixel buffer, orphaned** | measured worse: 256 KB cost the page 53 µs and the graphics process 79 µs, against 12 and 54 µs straight |
| **Sending only the texels that changed** | a row of 32 KB costs 3.9 and 8.8 µs, 16 texels 0.35 and 1.35 µs. `start_third` sends six rows a picture: 25 µs of 2,850 on the page and 53 µs in the graphics process, under 2 %. Nine tenths of those bytes are the same as before, so the better cure is in the game: not to write what did not change |
| **Sorting by program** | `starter` has 49 real switches a picture and `start_third` 149, 0.6 µs each on either side: 30 and 90 µs, 2 % to 3 %, if sorting took them all, and the order of gfx's passes means something |
| **Reading back after a `fenceSync`** | measured in trial 2: `getBufferSubData` waits 2.3 ms all the same |
| **`host.js` without its second list** | every call of a pass is written down by `webgl.js` (`rec`) and played at `submit`, after `host.js` has read it from the game's words: 15 µs to write, about 25 to play, 11 to 20 for the collector, 2 % to 3 % of a picture. Bundles are not used on this way, and held-back passes cost nothing once the pipelines are there |

## 8. What I could not measure, and faults

- **Only one machine, one browser, one way to the card:** Chromium on Linux through ANGLE on OpenGL ES with an NVIDIA card. On Windows ANGLE draws through
  Direct3D 11 and on a Mac through Metal, where a call, a switch of framebuffers and a reading back may cost quite other sums. Phones not at all.
- **Firefox and Safari:** not here (see the worker).
- **Inside the graphics process:** no `perf`; its share by function is from Chrome's trace, which adds 2 µs to each command.
- **A quiet machine:** see "How it was measured". The gains of trial 2 and 3 are waits, and waits grow with whatever else uses the card.
- **`start_blocks`' 600.9 KB a picture through `texSubImage3D`:** counted, not followed. By the table about 28 µs on the page and 126 µs in the graphics process.
- **`tools/test/webgl.mjs starter` fails here** with the scripts of `main` as with mine, in the same 573,962 pixels: WebGPU draws the grass, WebGL2 cannot
  (how much is drawn is worked out by a compute shader). Not a fault of the trials; `same.mjs` is the test that says whether the WebGL2 way changed.
- **My fault, mended:** to try Firefox I ran `npx playwright-core install firefox`. The repository's Playwright names Chromium revision 1223, so it removed
  `chromium-1234` and `chromium_headless_shell-1234`, which the tools use, from the machine's shared store as unused; for about four minutes no tool on SpaceSpark found a
  Chromium. I fetched the same revision again from Playwright's store (Chromium 151.0.7922.34, as before) and checked that it draws the same picture.
  **Any `playwright install` on this machine will do the same again**, because no installation names revision 1234.

## 9. Files

`thread/`: `spy.js`, `lab.mjs`, `count.mjs`, `profile.mjs`, `sum.mjs`, `where.mjs`, `waits.mjs`, `calls.html`, `calls.mjs`, `trace.mjs`, `same.mjs`,
`classic.html`; raw rows in `thread/results/` (`count`, `profile`, `where`, `waits`, `calls`). Each tool says in its first lines how it is called. They
play `build/web/GAME` with the `host.js` and `webgl.js` of the working tree or of a commit, so a game is built once. The twins of versus are counted with
`VERSUS=…/dist` and three.js with `THREE=…/node_modules/three` in the environment.
