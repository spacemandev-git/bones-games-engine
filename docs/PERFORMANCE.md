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
in a browser and climbs. `BONES_QUALITY=0..3` holds a tier, `auto` lets it look for one. No game has a governor of its own.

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
