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

## What was measured before 0.5
24 December 2026. Mac mini, Apple M4 (10 processor cores, 10 graphics cores, 24 GB), macOS 26.2, Chrome for Testing 160.0.8195.19 in a real window on a 60 Hz
screen of 1920x1080. The page saw a MacBook: 1512x982 at `devicePixelRatio` 2, so a demo's canvas had 3024x1704 pixels. The server sent no headers for shared
memory, as GitHub's pages do: a first visit has one thread, later ones up to four. Not measured: a real MacBook, a 120 Hz screen, heat, battery, a slow line.

    tools/build-site.sh OUT
    node tools/test/site-lag.mjs OUT voyage visits=2 out=build/lag.jsonl         as it is; `head -12 tools/test/site-lag.mjs` tells the rest
    node tools/test/site-lag.mjs OUT voyage pixels=0                             without the page's cap on pixels, as before 0.5; also pixels=N, dpr=1, off=2,16,18 (passes)
    node tools/test/site-lag.mjs OUT voyage uncapped=1 serial=1 hold=1           what the graphics card needs for a frame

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
