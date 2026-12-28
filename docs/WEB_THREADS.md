# Threads in the browser

A browser has one thread for a page: its scripts, its layout, its input. Bones keeps off it in two ways. **The game runs in a worker of its own**
and draws from there, so the page answers while a world is built, and pictures come evenly while the page is busy. **Its parallel work runs on
helpers**, more workers beside it. Both come by themselves, in the same files; neither changes a bit of what the game computes or draws.

## The game's own worker
`boot` in `engine/rhi/web/host.js` first makes what only a page has (`face`): the canvas, input, gamepads, sound, the clipboard, the phone's
keyboard, storage, the lines of WebRTC. Then it starts a worker with the same file (`hire`, `serve`). The worker gets the graphics card and the game,
and the canvas is handed to it (`transferControlToOffscreen`). `play` is the game's loop, and the same code in both places.

| | |
| --- | --- |
| Input | goes to the worker as it happens, by the page's clock. Moves of the mouse are taken from `pointerrawupdate` where a browser has it: the others tell them once a picture, which comes too late for the frame of a worker. |
| Files | are fetched by the page and handed over, so a page that packs its files (`site/player.html`) sees every request. The page compiles the game's file while it comes, from the first moment on, and hands the finished module over: the worker starts and gets its graphics card meanwhile. |
| Sound | goes from the worker straight to the sound card's thread, past the page. |
| Saves | are all read before the game starts. A write is there for the game at once and on its way to the page's `localStorage` in the same moment. |
| Sockets | belong to the worker. Lines of WebRTC exist only on pages, so the page passes them on. |
| A hidden page | in a room goes on 20 times a second, as before: by the clock of a worker, and by what the others send, for Safari slows every clock of a hidden tab to four a second. |
| Goodbye | A page that closes waits for the game's last frame and until its sockets are shut, a sixth of a second at most. |
| `window.bones` | is on the page as ever: `frames`, `errors()`, `text()`, `busy()`, `threads()`, `picture()`, `perf()`, `link`, and `worker`, true here. `device` is only in the worker, as `bones.device` there: choose it in the console's list of contexts. |

**When the game stays on the page**, as before 0.5, with a line in the console that says why:

- Safari, and every browser on an iPhone or iPad, unless the address says `BONES_WORKER=1`: see below
- `BONES_WORKER=0` in the address, or `gpu=software`, or no graphics card
- a browser without WebGPU that is not of Chrome's kin, unless the address says `BONES_WORKER=1`: nobody has played WebGL2 in a worker of Firefox yet
- no `OffscreenCanvas`, neither WebGPU nor WebGL2 in workers or on such a canvas, no `requestAnimationFrame` in workers
- a page whose rules forbid workers from `blob:` addresses (`Content-Security-Policy: worker-src`), or a worker that does not answer in five seconds

The canvas can be handed over only once, so that comes last, when the worker has shown that it has everything.

The two headers below are **not** needed for it, and it pays without them too. Only the goodbye is better with them: the last message on a direct line
(WebRTC) and a save made in the very last frame need shared memory. Without it the others in the room notice a little later that somebody has left.

By their documentation these browsers can do it: Chrome and Edge 113 (Linux 144, Android 121), Safari 26, Firefox 141 on Windows and 145 on Macs with
Apple's chips. What each uses by itself:

| | The game runs | Tried |
| --- | --- | --- |
| Chrome, Edge | in a worker | Chromium on Linux and on a Mac; [both on Windows](perf/windows-browsers.md) |
| Firefox | in a worker | [on Windows](perf/windows-browsers.md); 150 on a Mac |
| Safari | on the page | [27.3 on a Mac](perf/safari-mac.md), on the first visit and with shared memory on the second; in its engine both ways |
| any browser on an iPhone or iPad, which all have Safari's engine | on the page | no |

**Why not in Safari.** It can do it, without errors and with the same picture. But WebKit gives a worker its frames by a timer and not by the screen: an empty worker gets 56 to 63 a second, by the work it
does, where the page gets 60.0. Safari 27.3's engine, M4 Max, 60 Hz, 2560x1440 at most, each way twice in turns, frames a second and how long a gap 19 of 20 pictures keep under:

| | page | | worker | |
| --- | --- | --- | --- | --- |
| starter | 60 | 17 ms | 53 to 54 | 23 to 24 ms |
| show_players | 60 | 17 ms | 53 to 56 | 25 to 26 ms |
| show_worlds | 60 | 17 ms | 47 to 49 | 27 ms |
| dogfight | 53 to 54 | 29 to 30 ms | 45 to 46 | 26 to 27 ms |
| show_isle | 60 | 18 ms | 60 to 64 | 17 to 23 ms |
| show_sprites | 60 | 18 ms | 60 | 17 ms |

Letting the page tell the worker when to draw made the gaps longer. The price of the page: while it is held up, by a world that is built in one long frame or by its own scripts, no picture comes, where the worker
goes on. A game that suffers from that can put `BONES_WORKER=1` into its address. `host.js` knows the engine by `navigator.vendor`. The better sign, that a worker's frames do not fall on the beat of the page's (3 to 7
ms beside it in Safari, 0.1 in Chromium), needs a dozen frames, a fifth of a second at every start in every browser, and none come in a hidden tab.

**What it gives**: `docs/PERFORMANCE.md`. **What it costs**: the start of a worker, which hides beside the loading (at most 0.1 seconds left), and input that
reaches the picture up to one frame later, if the page is idle.

**A page of your own round the game** talks to it through `window.bones` and events on the canvas, as before. It cannot reach the game's memory or its
graphics card. Whoever needs that puts `BONES_WORKER=0` into the address. While the game starts and builds its
world, perhaps for seconds in one long frame, the page is free: show there that something is going on until `bones.stands()` is true (at the eighth picture, or at the second of a game that uses `Kit.loading`) and `bones.busy()` is false: while a game starts, that means nothing
is missing from its picture any more. `engine/rhi/web/index.html` does so, and waits for `busy` 1.5 seconds at most. What you show there must not repaint the page
all the time: at every repaint Firefox asks the worker for a copy of the canvas, and a game behind a `<progress>` without a value had not started after two minutes. A bar with a value, or a sentence, does no harm.

## Helpers
`par.chunks` runs on several threads in a browser too, with no change to the game and with the same bits. The game's own
thread does chunks as always, and up to three helpers (web workers) take some of them off it. One core is always left free.

`tools/build-web.sh GAME` makes two files. `game.wasm` runs in every browser, on one thread. `game.threads.wasm` is the same
game linked for shared memory, a few KB larger; a game without parallel work gets none. `host.js` loads one of the two, never
both. It takes the second when the page may share memory and there are three cores or more, and goes back to `game.wasm`
whenever something is in the way: workers forbidden, no helper within half a second, too little memory, a file missing. The
results are the same either way, so nobody is told but the console. `BONES_THREADS=n` in the address asks for n threads, 1 for
one; `bones.threads()` in the console says how many work. `BONES_THREADS=0 tools/build-web.sh GAME` leaves the second file out.

## What a host must send
Helpers need shared memory. Browsers share memory only on pages sent with these two headers:

    Cross-Origin-Opener-Policy: same-origin
    Cross-Origin-Embedder-Policy: require-corp

- **A server of your own**: send them with the page. Files from other addresses then need `Cross-Origin-Resource-Policy: cross-origin`.
- **GitHub Pages and others that let you set no headers**: nothing to do. `isolate.js`, a service worker beside the game, adds
  them to pages, and to nothing else. The first visit runs on one thread, later ones on several; the page never reloads itself.
  It needs https or localhost, and leaves a page alone that has a service worker already.
- **itch.io**: switch on "SharedArrayBuffer support" in the page's embed options. Without it the game runs on one thread.
  This has not been tried with a Bones game yet.
- **In a frame of your own page**: the page around it must be isolated as well.
- **In a frame of another site**, such as a portal for games: nothing to do in Chrome and Edge, from version 137 on a desktop and 146 on
  Android. There `isolate.js` sends another header instead, `Document-Isolation-Policy: isolate-and-credentialless`, which isolates the game's page alone,
  whatever the site around it sends. Again from the second visit on. A server of your own can send that header itself, and then the first visit has
  threads too. In Firefox and Safari such a game stays on one thread. So it does where the portal's frame has a `sandbox` without
  `allow-same-origin`, and where the browser forbids storage in frames of other sites. Files and scripts from other addresses, such as the portal's own
  script, still load, but are asked for without cookies. Tried in Chromium 151 on Linux with a page of ours around the game; not yet on a real portal.

## What it gives
The scenes of the page as a visitor meets them, from the press of Play until the last heavy stretch of loading is over. Chromium, 1280x800,
the middle of 3 visits, each round with a new profile and an empty shader cache, on a 24-core machine with other work on it. Games named here that are not in `games/` are in [v0.4.0](https://github.com/spacemandev-git/bones-games-engine/tree/v0.4.0/games).

| | v0.1.0, first visit | now, first visit | v0.1.0, second visit | now, second visit, 1 thread | now, second visit, 4 threads |
| --- | --- | --- | --- | --- | --- |
| meadow | 10.0 s | 5.7 s | 9.6 s | 5.8 s | 3.6 s |
| show_jungle | 6.7 s | 3.4 s | 6.1 s | 2.4 s | 2.4 s |
| show_beacons | 5.1 s | 4.5 s | 3.7 s | 3.3 s | 3.1 s |
| show_ruins | 4.0 s | 3.6 s | 3.3 s | 2.4 s | 2.5 s |
| starter | 2.3 s | 2.1 s | 2.3 s | 1.8 s | 2.0 s |
| show_neon | 1.8 s | 1.5 s | 1.4 s | 0.8 s | no threads |
| show_cast | 1.5 s | 1.4 s | 1.2 s | 1.1 s | no threads |
| show_isle | 0.9 s | 0.8 s | 0.8 s | 0.6 s | no threads |

(starter's first visits: the middle of 9.) Most of the gain since v0.1.0 is quicker loading, which helps
one thread as well. Threads cut the game's own code while loading by 30 to 40 % in the meadow and the Jungle and by 6 to 24 % in the
others, but only the meadow is ready clearly sooner: the rest waits for the graphics card. They do nothing for the frames of these games,
whose script takes a millisecond or a few. On a machine with no core to spare, threads can be a little slower than one.

Heavy simulation gains: in `node tools/test-threads.mjs --time` cloth takes 110 ms
instead of 252 on four threads, and the arena scenario 97 instead of 280.

Scenes that are heavy in every frame gain most. `tools/bench-threads.mjs`, Chromium, 960x540, an M4 Mac with 10 cores and other work on it,
the middle of three rounds taken in turns. "Code" is the median time of the game's own code in a frame:

| | fps, 1 thread | 2 | 4 | code, 1 thread | 2 | 4 |
| --- | --- | --- | --- | --- | --- | --- |
| nav_demo, 25,000 walkers | 18 | 56 | 60 | 53.3 ms | 11.5 ms | 7.7 ms |
| phys_demo, heap of 6,000 | 10 | 19 | 48 | 95.4 ms | 50.1 ms | 13.8 ms |
| phys_demo, heap of 3,000 | 55 | 59 | 60 | 12.6 ms | 8.7 ms | 7.0 ms |
| nav_demo, 10,000 walkers | 59 | 55 | 60 | 6.5 ms | 4.0 ms | 2.8 ms |
| anim_demo, 4,000 dancers | 56 | 56 | 56 | 3.0 ms | 3.0 ms | 3.8 ms |
| cloth_demo, curtain | 60 | 56 | 54 | 4.3 ms | 3.8 ms | 3.6 ms |

The first two rows gain more than the work itself does, which is about two to two and a half times as fast: a game that falls behind does up
to three ticks in one frame to catch up, and so falls behind further. With threads it no longer does. A few fps up or down at 60 are chance.

How much, depends on the machine. On a 24-core Linux PC the walkers do the same (18 to 60 fps, 55.4 to 9.9 ms), but the heap of 6,000 goes only
from 10 to 14 fps (103.8 to 70.5 ms): four threads are 1.5 times as fast there, too little to catch up while the bodies fall.

## Jobs too small to share
Waking a helper costs some microseconds. A place in the code whose work took under 0.03 ms the last time, or was all in one piece, is begun alone, and
helpers are asked once it takes longer. While helpers wait awake, because another job came soon after this one the last time, 0.01 ms is enough: then they come
within a microsecond. What counts is the work of all together, not how soon it was done. A place where the page was slower with helpers four times running goes on alone for
100 turns, unless a turn takes over 4 ms. Both only move work about; they cannot change a result.

`par.crew` is one long job whose hands share it out themselves, as the solver of `phys` does. None of this counts there: the first hand may do all of it, so by the time
that says anything there is nothing left to share. Helpers are asked at once, and whoever calls it knows that the job is worth it (`par.hands` says how many threads would come).
In such a job a thread waits for the others at the end of every pass. It must not give up too soon: on processors whose cores lie in two groups, each with a cache of its own, what
another thread wrote last comes slowly, and until 0.8 helpers of the solver often went home for the rest of the tick after some hundredths of a millisecond (`PATIENCE` in `engine/phys/passes.blood`).
Which cores the threads got decided that, so the same page was fast on one visit and slow on the next.

## What is patched, and why
Blood 0.0.26 has atomics and thread-local state, but cannot build wasm for shared memory. Three things are missing and a fourth is slow, and the link step
supplies them (`tools/wasm-ld-threads.sh`, `tools/wasm/`), without touching the compiler:

1. **Atomics in the list of features.** Every function in Blood's bitcode carries `"target-features"="…,+mutable-globals,…"`, without
   `+atomics`, so LLVM turns atomic operations into plain ones and the linker refuses shared memory. `threads.mjs before` changes that
   list in copies of the bitcode, to text of the same length.
2. **A lock round the allocator**, which for wasm expects one thread. `threads.c` wraps it with the linker's `--wrap`.
3. **A way to hand a job to other threads.** `std.tasks.PoolTasks` compiles for wasm since Blood 0.0.20, but has a width of 1 there and
   starts no thread. `par.team` does one chunk per call, and there is one for each type of the items; `par.member` does one hand of a crew, and `par.here` says how many there are;
   `threads.mjs after` finds them all by name in the linked file, and with them `asset.team`, which has the shape of `par.team` and decodes the pictures of `asset.Store`:
   `asset` cannot name `par`, for then it would need the capability for threads, and with it every game that names `asset`. Each then leaves its arguments on the stack and calls `bones_team` of
   `threads.c` with its number, by which the threads find the way back to it (`bones_step`).
4. **Words that have one owner at a time.** The solver's threads share speeds and pushes as `Atomic<u64>`, read and written `.Relaxed`. WebAssembly has no such thing: every atomic access there is in order
   with all others, and one thread needed up to half as long again in this build as in `game.wasm`. In functions of `phys`, and only there, `threads.mjs after` makes 64-bit atomic loads and stores plain ones.
   Why nobody else touches such a word at that moment stands at the top of `engine/phys/passes.blood`, and a test there proves it on the solver's own plan. The counters that hand the words on have 32 bits and stay atomic.

**A fault of Safari** (WebKit 26.2 on macOS 26.2; not in the WebKit 26.4 of Playwright, nor in Firefox 150): when one thread makes shared memory larger, `memory.copy` and
`memory.fill` in the others go on with the old size and trap with "Out of bounds memory access" beyond it. Plain reads and writes are right. Every helper tries for
it at its birth, with a small memory of its own (`HELPER` in `host.js`). All this ends by itself when the browser is mended. The worker is not touched by it.
- **On a Mac** the game keeps its threads: it gets all its memory at the start, 1 GB, or half or a quarter of it where the browser refuses so much, and none of it is ever made larger. Room in the machine is
  taken only where the game writes: `start_world` held 616 MB with 256 MB set aside and 614 with 1 GB (one visit each; 497 on one thread).
- **Such a memory can be full**, where another would grow. When no tenth of it is free in one piece the console says `nine tenths of the memory are full`. A game that stops on it, for whatever reason, makes
  the page load itself anew, once for each tab and address, and then runs on one thread, whose memory grows up to 4 GB. What it has not saved is gone, as it was before. A fault of the game's own stops it again, and then the
  page says so as everywhere. Where a tool counts frames nothing is loaded anew, and the message says that the memory may be full.
- **On an iPhone or iPad**, and in a worker (`BONES_WORKER=1`), the game runs on one thread and the console says `threads here lose the size of shared memory`. Nobody could try the other way there.

Each step refuses anything it does not know exactly: an object that is no bitcode, another list of features, `par.team` missing or with
arguments of another kind. Then the build says so in one line, `GAME runs on one thread in browsers: threads: …`, and ships `game.wasm` alone.
Expect that after an update of Blood, and run `node tools/test-threads.mjs`.

**What to ask for in Blood:** one switch, for instance `BLOOD_CPU=-matomics`, that adds `+atomics` to the features of every function for
wasm32. It makes step 1 unnecessary, and that is the only fragile one. Today the switch is taken without a word and does nothing:

    namespace add
    @export("add")
    pub fn add(n: u64) -> u64 { let a = std.sync.Atomic.new(n)
        let _ = a.fetch_add(1, .AcqRel)
        a.load(.Acquire) }

    BLOOD_CPU=-matomics blood build add --target wasm32-unknown-unknown --emit cdylib    (linked with --shared-memory --import-memory)
    wasm-ld: error: --shared-memory is disallowed by ….lto.o because it was not compiled with 'atomics' or 'bulk-memory' features.

With a lock in the wasm allocator and a task service that takes a function to run on the other threads, steps 2 and 3 would go too.

## Waiting on the game's thread
A page may not sleep, so the game waits awake, in two places, and does the same in its worker. **The allocator's lock** is held for some tens of nanoseconds: threads keep freed
blocks of their own and seldom come for it, `calloc` clears outside it, and only a large `realloc` copies inside. **The end of a job**: when no
chunk is left the page waits for helpers to finish their last. If the system takes the core from a helper at that moment, the page waits until
it is given back; no program in a browser can prevent that. It is made rare by leaving a core free and by the rule above that
sends slow places back to one thread. A helper that traps stops the game with the usual message, as the page itself would have,
and the console says `[bones] a helper stopped:` with the reason and the place.

## Tests
- `node tools/test-threads.mjs`: the 34 scenarios of `games/same` on 1, 2, 4 and 8 threads against one, tick by tick; a helper that traps; refusals of the link step;
  `threads.o` against `threads.c`. With `tools/same.sh`, which compares native and wasm, that makes native = wasm = wasm with threads.
- `node tools/test-web-threads.mjs`: every way back to one thread in Chromium, and the hashes in Chromium, Firefox and WebKit where
  Playwright has them. Tried: Chromium, Firefox 150 and WebKit 26.4 on Linux and on a Mac.
  The WebKit of macOS 26.2 was tried by hand with voyage. The five demos of the page were tried in Safari 27.3 itself. Not tried: a phone.
  Also every way back from the worker to the page.
- `node tools/test-web-host.mjs [PART] [page|worker|rest]`: what a browser gives a game, each case on the page and in a worker.
- `node tools/test/webgl.mjs GAME 120 --ways`: the same frame on the page and in a worker, pixel by pixel. `node tools/test/ways.mjs`: plays the demos in both.
- `swift tools/test/safari.swift build/web/GAME --visits=2 --plain`: in Safari's engine, on the page; with `--query=BONES_WORKER=1` in a worker.
- `node tools/bench-worker.mjs GAME`: gaps between pictures, input to picture and the start, in both.
