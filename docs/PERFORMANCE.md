# Performance, above all in the browser

The goal of 0.5: every demo of the site opened in Chrome on a MacBook with an M4 is smooth from its first second, looks better as the
machine allows, and a tool says where the time went when it is not.

## Targets
| | |
| --- | --- |
| First picture on a warm cache | under 2 s for the starter, under 4 s for the largest demo |
| Frames after the first picture | 95 % within 16.7 ms at 60 Hz on an M4 at the size of its screen (up to 3024x1964 pixels), worst pause under 50 ms |
| Page thread | under 4 ms of a frame |
| Climbing | no pause over 33 ms when the quality changes |

## Words that everything shares
**Quality** is `app.Quality` (`engine/app/quality.blood`): `tier` 0 low, 1 medium, 2 high, 3 ultra, and `scale`, the share of the pixels. It begins low
in a browser and climbs. `BONES_QUALITY=0..3` holds a tier, `auto` lets it look for one. No game measures by itself; `market` still has three qualities of its own, chosen on its settings page.

[What the tiers cost, and how it gets on](#quality).

**Measurements** in a browser come from `window.bones.perf()`, there when the address has `BONES_PROFILE=1` (without it nothing is measured and nothing
costs time). It gives what gathered since the last call:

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

- `host` (sound, input, files, objects made: the rest of the host) and `page`, the whole time of the page thread: the sum of `game`, `encode`, `upload`, `submit`, `present` and `host`;
- `pictures`, how many it showed (none while the game loads ahead of its picture), and `loading`, true until the start is over; `late` counts the submits that wait for pipelines;
- `calls.groupsMade`, `viewsMade`, `shadersMade`, and `wasm`, the bytes of the game's memory; `heap` is JavaScript's, and 0 where the browser does not tell;
- `zones: [[name, at, ms, depth]]`, what the game itself timed with `agent.zone_start` and `zone_end`; every game on `engine/kit` does;
- `spans: {slot: [at, ms]}`, when each pass ran, in the page's time. The GPU's clock has no known zero: it is laid so that no work begins before it was submitted.

`quality` is null in a game without `app.Quality`. `gpu` is null and `passes` empty where the browser gives no timestamps (Safari, WebGL2). A frame whose GPU times are on their way comes with the next call.

## How to find what is slow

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

Read it from the end. *Held up by* is one of
- **the GPU**: pictures are late and it needs most of the frame. The line names the dearest pass. Browsers may go on asking for frames while the GPU falls behind, so look at *picture done after* too:
  over a tenth of a second is a queue;
- **the page thread**: the game, or the host writing commands, uploading, submitting. Zones say which part of the game (`agent.zone_start`; `engine/kit` has five);
- **loading**: it is smooth, but the first picture came late (over 4 s, on a first visit 10);
- **pacing**: the usual frame is fast enough and some are not. The pauses say what ran in them;
- **nothing**.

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

**What it can be trusted with.** `tools/test.sh web-profile` slows a game on purpose, on the page thread, on the GPU, with uploads and with one pause, and the tool must name each. The parts of a frame add up to `page`
because every moment is booked to one of them; Chrome's own tracing counted 0.1 ms a frame more in our runs of `render_demo` (the last line of a run with `--trace`). A pass that waits for another on the GPU counts its waiting.

**What it costs.** Without `BONES_PROFILE` `perf.js` is not fetched; the host has one empty check at each step of the start and each `mark`. With it: the hooks took about 0.3 ms of the page thread in each frame of
`render_demo` (308 draws): 0.71 ms without them, 1.06 with them, the medians of six runs each by Chrome's own count (`Performance.getMetrics`, 60 pictures a second, Linux, 24 cores that others used too; single runs lay between
0.5 and 1.0, and 0.9 and 1.7). The panel writes itself four times a second, says what that takes (0.5 to 2 ms), and was lost in the noise of the same runs. On the GPU: one small copy a frame, and the timers that the game writes in any case.

## Quality
How it decides is in [app](../engine/app/README.md#quality). What the tiers cost on an NVIDIA GB10, natively, held one after the other: the least milliseconds of a whole picture on the graphics card,
of 90 to 150 pictures, on a machine that other programs used too.

| | Low | Medium | High | Ultra |
| --- | --- | --- | --- | --- |
| `starter`, 1920x1080 | 2.0 | 3.1 | 3.4 | 4.3 |
| `voyage` at sea, 1920x1080 | 3.0 | 4.0 | 4.7 | 4.9 |
| `show_sprites`, 3840x2160 | 0.18 | 0.18 | 0.60 | 0.60 |

Two things cost more than the smaller picture saved, so no tier has them by itself:
- **Antialiasing over time** works at the size of the screen: 0.7 ms at 1080p, whatever the scale. Switched on in the middle of a game it also makes every pipeline a second time; Chromium showed nothing for 6.9 s.
- **Enlarging along edges** reads sixteen pixels for each one: 0.8 ms. `Post.quick` takes 0.03, and pictures of two games side by side showed no loss.

To see for yourself: `BONES_QUALITY=0 BONES_TIMES=1 BONES_HEADLESS=1 BONES_SIZE=1920x1080 BONES_FRAMES=120 build/GAME`, and in Chromium `tools/build-web.sh GAME`, then `node tools/quality-trial.mjs GAME`.
**Watch the column `machine`**: where all processors are busy, the page waits for the browser's own graphics process, and the trial says more about the other programs than about the game.
