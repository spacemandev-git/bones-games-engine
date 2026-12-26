# rhi: the graphics card

The only package that talks to a graphics card. Games use it through `gfx`. Window, input, sound, files and sockets are in [plat](../plat/README.md), and `rhi.Plat` and `rhi.Net` are older names for what is there.
`host.blood` declares the calls. `native/gpu.c` answers them with wgpu-native, `web/host.js` with WebGPU, and there for `plat` too; a call added
to one is added to both. In a browser the game runs in a worker where that can be done ([how](../../docs/WEB_THREADS.md)): in `host.js` what touches
the document, the window or the canvas's element belongs into `face`, on the page; `play` runs in either place and reaches the page only through `page`,
whose stand-in in `serve` passes it on. `tools/fetch-native.sh` gets the libraries, `tools/test-host.sh` and `tools/test-web-host.mjs` test the two sides.

| System | GPU through | State |
| --- | --- | --- |
| macOS ARM64 | Metal | what Bones is made on |
| Linux ARM64 | Vulkan | runs; releases by `tools/pack.sh` start on glibc 2.31 and newer |
| Linux x86-64 | Vulkan | runs (`docs/LINUX.md`); a release by `tools/pack.sh` has not been tried there |
| Windows x64 | Vulkan | runs, tried on one PC (`docs/WINDOWS.md`); built on Linux |

wgpu-native 29.0.1.1 never names `CopyDst` in what a surface can do, though it works. Do not check for it.

## Browsers without WebGPU
`host.js` then fetches `webgl.js`, a device shaped like WebGPU's over WebGL2, and `wgsl.wasm`, which turns the shaders into its language
([wgsl](../wgsl/README.md)). Experimental. Nobody else loads them: 37 KB and 0.52 MB, together 211 KB with gzip. `?gpu=webgl2` in the address takes this way anywhere.
**Never make shaders from text that came from a player, a graft or a room.**

| | |
| --- | --- |
| Works, and looks the same: at most 1 step of 255 apart in the pictures compared | `sprite`, `ui`, `puppet`, and what a `kit` game draws without a 3D scene: [`sprite_demo`](https://github.com/spacemandev-git/bones-games-engine/tree/v0.4.0/games/sprite_demo) and [`puppet_demo`](https://github.com/spacemandev-git/bones-games-engine/tree/v0.4.0/games/puppet_demo) of v0.4.0, `start_tiles`, every widget of `ui_demo` |
| Works, and looks nearly the same: 0.4 to 2 steps of 255 apart on average in the eight compared | `gfx`, `sky`, `cast`, `water`, `terrain`, trees and bushes of `foliage`, voxels (`blocks`), clusters of triangles (`vgeo`) and materials from recipes (`mat`). Every starter: `starter`, `start_third`, `start_click`, `start_top`, `start_first`, `start_side`, `start_coop`, `start_split`, `start_party`, `start_world`, `start_race`, `start_boat`, `start_flight`, `start_blocks`; and `show_isle`, `show_worlds`, `show_players`, `show_sprites`, `dogfight` |
| Left out by itself, with one line in the log that begins "without WebGPU" | grass and flowers of `foliage` (the ground keeps their colour), particles of `vfx` (their lights stay), spray of `water`, liquids, smoke, fire and hair of `fluid`, bounced light (`gi`) |
| Says that it needs WebGPU | a game with compute shaders of its own whose result is drawn |
| Tried in | Chromium 1248 on Linux, x86-64, NVIDIA, with keys, fingers and sound; Chromium 148 and the WebKit of Safari 27.3 on macOS, Apple GPU, the latter with keys, made-up fingers and sound; Safari in the simulator of iOS 27.2, without sound. In 3D: all eight starters above in Chromium, all but `start_coop` and `start_split` in both Safaris, `start_world` there before it had its meadow. Of the games with forests, seas and voxels, new in 0.6.0: all in Chromium, `start_race`, `start_boat` and `start_blocks` in the WebKit of Safari, both on macOS. **Not yet in Firefox or on a real phone** |

- **Also missing in 3D**: soft edges of the four samples in very bright places, some
  steps of fog and clouds. Lamps, shadows, clouds, fog, exposure and bloom are there.
- `caps().compute` is false there. A game with compute work of its own asks for it, and does without. An engine package that leaves something out says so with `rhi.without("…")`.
- **No graphics card at all**: the browser then draws with the processor. `webgl.js` measures it: 5 ms for a small test picture are the limit, where a graphics card of an M4 needs 0.5 and its processor 13. A fast processor comes near the limit: a Core Ultra 9 285K takes 9 to 10 ms, once 5.3 in 35 starts, and below the limit it would be taken for a slow card and draw everything in full until `app.Quality` goes down. `caps().software`
  tells it, `const SOFTWARE` in a shader too, and light, shadows, clouds, water and distant models get plainer; `app.Quality` goes below Low. `?gpu=software` takes that way anywhere, `BONES_GPU=software` natively, and `BONES_GPU=webgl2` takes the
  one without compute shaders. What it costs: [web.md](../../skills/bones/references/web.md#browsers-without-webgpu).
- The memory of the page may climb to 1.5 GB in the first seconds of `start_world`: much for a phone.
- Only those compute shaders run in which each invocation writes one texel, the one with its own number: they are drawn. The others count as **owed**, below.
  `gfx` and `sky` have a second text for each of theirs that does more (`twins.blood`). `const WEBGL2` in a shader with `gfx.PRELUDE` is true there.
- Asking for other compute work is no fault: what it would have written counts as owed. The first draw that reads such a thing, or whose shader cannot be translated,
  ends the game with a sentence for the player, "This game needs WebGPU, …", and names shader, line and reason on the console. A buffer with `BUF_STORAGE` and
  `BUF_INDIRECT` ends it when it is made, before the first picture. It never shows a black picture instead.
- Shaders are translated when their pipeline is made, a few milliseconds each. Compressed textures, storage buffers bound from their middle and GPU times are missing.
- A browser that has `navigator.gpu` but no adapter is asked ten times, 2.3 seconds in all; the two files are fetched after the second refusal.
- `node tools/test/webgl.mjs GAME` compares the same frame of a build both ways: slowly at first, so that both build the world in the same frame of the game, or waves and
  clouds would be moments apart. `tools/test-web-host.mjs "without WebGPU"` tests the way itself, and
  `tools/test.sh webgl` starts every starter and show game this way, on the graphics card and without one: each has to show a picture. `node tools/web-paths.mjs GAME` measures all three ways.

Speed at 1920x1080: medians of three runs, both ways in turn, in Chromium on Linux, x86-64, 24 cores, NVIDIA. **The machine was busy with other work** (load 25 to 55),
so compare the two ways, not these numbers with another machine's.

| | WebGPU: frames per second | WebGL2 | WebGPU: seconds until the world stands | WebGL2 |
| --- | --- | --- | --- | --- |
| `start_third` | 60 | 49 (41 to 59) | 4.0 | 3.6 |
| `start_click` | 60 | 57 (39 to 60) | 5.1 | 3.8 |
| `start_top` | 60 | 60 | 4.9 | 2.9 |
| `start_first` | 60 | 59 (54 to 60) | 3.5 | 3.5 |
| `start_side` | 60 | 59 (56 to 60) | 4.3 | 5.0 |
| `start_world` | 60 (37 to 60) | 59 (55 to 59) | 3.4 | 3.9 |

- Measured before `start_world` had its meadow. Frames were counted behind the title, once the world stood. The screen allows 60, so a WebGPU game may have more to spare than the table shows.
- Single starts took 2 to 10 seconds in both ways, without the download and with shaders that the driver knew: too far apart to call one of them faster. The first start
  ever compiles them all: 33 seconds once in `start_coop` over WebGL2, 39 once in `start_side` over WebGPU, on that machine under more load (70 to 80).

## Compressed textures
`Format.BC1` to `BC7`, `ASTC4`, `ASTC6`, `ASTC8`, `ETC2_*` and `EAC_*`, plain and `_SRGB`, are optional: `caps().bc`, `.astc` and `.etc2` say which a card has, and
`caps().holds(format)` asks for one. Desktops have BC, Apple devices ASTC (new Macs both), phones ASTC and ETC2. `write_blocks` uploads them. Sides must be multiples of the block, 4, 6 or 8;
a copy between textures takes whole blocks even where a mip is smaller. They cannot be drawn into. [press](../press/README.md) makes and loads them.

## What a browser is sent

Natively a command costs next to nothing. In Chrome each one is written down by the page, sent to another process, checked there and handed to the graphics card, so a
frame is kept small. What a thing costs in that process, measured with Chromium 148 on Linux (RTX 5090, one fast core):

| | µs |
| --- | --- |
| an indirect dispatch: Chrome checks its numbers with a pass and a buffer of its own | 85 to 190, and 4 (RTX 5090) to 14 (Intel Arrow Lake) of the graphics card's time |
| a submit | 26 |
| a render pass, a compute pass | 3, 2 |
| a draw with its bind group and buffers | 0.3 |
| making a render bundle; then each of its uses, a draw | 35; 0.1 |
| a small `write_buffer` | under 1 |
| a workgroup that finds nothing to do, on the graphics card | 0.0004 (RTX 5090) to 0.009 (Intel) |

So:

- **A dispatch whose size the GPU counts** is only worth it when more than about 1,000 workgroups would find nothing. Else dispatch the most there can be, and let the shader return at once behind the end, as `vfx` does in its sort.
- **`Cmd`** leaves out a bind group that is bound already. Pipelines and vertex buffers are set twice too seldom to look for.
- **Passes that repeat** word for word become render bundles, in `host.js` (`body`, `packs`): one is recorded when the calls of a pass that came again add up to 400, and dropped when any handle is given back or 256 submits went by without it. What the shaders read may change all the while. Passes with a viewport or a scissor, and those under 12 calls, stay as they are. `BONES_BUNDLES=0` switches it off, to compare. Safari has none, for nobody has tried it there, nor has WebGL2.
- **The submits of a frame** wait in `sheaf` and go together, with the reading of the timers, but never past a write, a destroyed buffer or texture, or a wait for the graphics card. `Frame.begin` sends its own first, and each of several views its own, for they write the same buffers.
- **What the last passes of a frame read** goes through a `Relay`: a write into a buffer that the frame before still reads keeps an Apple GPU from beginning the next frame meanwhile.
- **The GPU timers** (`timing`) rest between readings in a browser, up to about a second while a frame costs the same: a frame with timers does not overlap with the one before it, 0.5 ms of 4.6 in `show_isle` on an M4.
- **The canvas** is `SCREEN` itself in every frame that clears `SCREEN` before anything else (`touch` in `host.js`). Drawing into a texture and copying it takes an RTX 5090 0.009 ms more at 1920x1080 and 0.022 at 3840x2160. What comes from that pass on is held back until `present`, for a frame may stay unseen (`App.veiled`) or need a pipeline that is still being made, and then the last picture must stay in the canvas. The copy stays for a game that reads the last picture or draws over it, for tools (`BONES_HEADLESS`, `BONES_FRAMES`, `BONES_LINK`) and with WebGL2. `bones.picture()` waits for a frame that is copied.
  The canvas has the format the browser prefers, or Chrome copies every picture once more. Where that is RGBA (Linux, Android) all `BGRA8` textures are RGBA on the card, and `write_texture` and the copies from and to buffers turn the colours round, so a game notices nothing.
- **Passes that follow each other on one picture**, without clearing it and without depth, go on as one (`follows` in `host.js`): the interface after the last pass of the scene, for one. Not while passes are measured (`BONES_PROFILE`), and not where one keeps to a part of the picture or writes into a buffer.
- **The page's side of a game in a worker** is told of the canvas's size and of gamepads by the browser and does nothing in a quiet picture: 0.02 instead of 0.22 ms on its own thread and none instead of 0.13 on the browser's for it (`show_sprites`, 640x360, Linux, five runs). While there is a gamepad it is read in every picture. The browser goes on looking for new ones, 0.13 ms on a thread of its own.
- **Sound** is counted by the worklet in shared memory, or told every four blocks where the page has none. Worker and sound thread together take 0.35 ms a picture so, 0.43 with a message every four blocks and 0.48 with one for each.
- **Frames on their way**: three at most once the first of them is 40 ms old (`crowded`). The page never waits for the graphics card, it skips a turn. Whoever plays with others keeps up 20 frames a second all the same.

Before and after 0.5, at 1080p in the film of each demo, a frame: commands are pipelines, bind groups, vertex and index buffers and draws. The milliseconds are what Chrome's GPU process takes to read them
(`HandleDawnCommands`), the frames a second those of a browser that waits for no screen. Best of three to six rounds, old and new in turn, on a machine that others used too: differences under a tenth mean nothing.

| | commands | bundles | submits | ms to read | frames a second |
| --- | --- | --- | --- | --- | --- |
| village | 8,746 → 2,152 | 8 | 3.0 → 2.0 | 3.6 → 1.1 | 159 → 153 |
| rally | 3,417 → 1,799 | 2 | 3.0 → 2.0 | 3.2 → 0.8 | 255 → 457 |
| voyage | 2,226 → 681 | 4 | 3.0 → 2.0 | 3.3 → 0.9 | 234 → 421 |
| flight | 1,068 → 508 | 3 | 3.0 → 3.0 | 4.9 → 1.3 | 134 → 360 |
| show_cast | 3,160 → 222 | 9 | 3.4 → 2.0 | 2.6 → 1.0 | 289 → 352 |
| start_split | 4,920 → 895 | 10 | 7.3 → 3.8 | 6.2 → 0.5 | 110 → 330 |
| start_side | 2,454 → 185 | 9 | 3.9 → 2.0 | 3.3 → 0.3 | 235 → 532 |
| low_tide | 886 → 242 | 3 | 3.0 → 2.0 | 2.8 → 0.3 | 250 → 544 |
| show_beacons | 1,153 → 527 | 7 | 3.1 → 2.0 | 2.9 → 0.9 | 222 → 440 |
| show_neon | 1,128 → 211 | 6 | 3.0 → 2.0 | 5.0 → 0.6 | 124 → 232 |
| show_ruins | 1,310 → 461 | 6 | 3.3 → 2.6 | 1.6 → 0.4 | 292 → 294 |
| show_jungle | 2,160 → 161 | 4 | 4.0 → 2.0 | 1.0 → 0.4 | 274 → 273 |
| meadow | 634 → 305 | 4 | 3.0 → 2.0 | 0.9 → 0.5 | 419 → 389 |
| show_isle | 449 → 279 | 2 | 3.6 → 2.0 | 0.6 → 0.5 | 647 → 723 |
| start_tiles | 35 → 35 | 0 | 2.8 → 1.0 | 0.5 → 0.2 | 718 → 686 |
| puppet_demo | 34 → 34 | 0 | 2.9 → 1.0 | 0.4 → 0.35 | 718 → 741 |

Where the frame rate stays, the graphics card itself is the limit (village, ruins, jungle, meadow). `show_isle` at 2560x1440 on the graphics card inside an Intel Arrow Lake processor, which cannot keep up: 87 to 135 frames
were on their way and a picture came 1.5 to 3.8 s late; now three, and 0.06 to 0.18 s, with the card as busy as before.

An engine that does not hold back is still called 60 times a second, but fewer of its pictures arrive. `show_sprites` on a machine with 50 to 90 programs at work, five runs by turns: 40 new pictures a second reach the screen with the hold-back and
42 without, one in twenty more than 0.06 s after its submit with it and 0.25 s without. The same game in three.js, which has none: 27, and 0.9 s, at 60 calls a second. Count what `onSubmittedWorkDone` finishes, not the calls of `requestAnimationFrame`.

It holds in the worker and on the page alike. With a pass that takes the graphics card 60 ms (`tools/test/profile-web.mjs`), a picture was done 7 to 10.8 s after its frame began, and is now after 0.21 s, at the same 16.5 frames a second.

Large writes are not joined either: [that costs more than it saves](../../docs/PERFORMANCE.md#several-large-writes-in-a-frame) as long as frames are held back.

Tried and dropped, for it gained nothing one could measure: gathering small writes into one or into mapped staging buffers (copies cost more than writes), comparing what is uploaded with the frame before
(interface and materials, 5 to 30 KB), leaving out equal pipelines and vertex buffers, fewer timestamps. No game makes bind groups or buffers in a frame once it is loaded, apart from a handful in `show_ruins`.

## When pipelines are compiled
Games call `rhi.pipeline` and `rhi.compute` and get a handle at once; no call says when the compiler runs. Each host decides that alone:

| | made | compiled | meanwhile |
| --- | --- | --- | --- |
| native | description checked | at once; with `BONES_LAZY=1`, which the tools set, when a pass first uses it (`pipe_of` in `gpu.c`) | that frame waits |
| browser | by the browser, side by side in the background; at once when its layout comes from the shader | before the first submit that uses it; WebKit again at the first draw | that submit waits and all that follows it (`late` in `host.js`); the old picture stays and no frame starts until the GPU is done (`settle`) |

The two are the same idea at the same places, where a handle is made and where a pass uses it (`PipeRec` and `pipe_of` in `gpu.c`, `pipeline` and `case 2` of `encode`
in `host.js`), but answer different needs: tools that draw one thing want nothing compiled that is not used, a visitor wants everything soon. So `BONES_LAZY` does
nothing in a browser, and natively nothing is compiled in the background. In a browser a tool's `link.hold` stops the frames too, apart from `settle`.

## What a browser gets of a shader
Nearly every shader begins with the 64 KB of `gfx.PRELUDE`, and a pipeline reaches a few of them. So `host.js` hands the browser, for each pipeline, only the functions, types and bindings that its entry points reach
(`reached`), without comments: dogfight hands over 1.25 MB and not 2.55. Finding out takes 4 to 20 ms for all shaders of a game. Every line and column stays where it was, so messages name your own.
What no entry point reaches is not looked at in a browser, so a mistake there shows natively and in `rhi.try_shader`, which hands over the whole text. A text with brackets that do not close, or with two things of one name, goes out whole.

Equal shaders, layouts and pipelines are made once, however often a game asks: two `vfx.Vfx` share their two dozen pipelines. Each id still wants its own `destroy`.

## A page of your own
`index.html` asks for the game's file beside `host.js` and leaves the answer in `window.bonesGame = { url, stop, got }`; `boot` takes it when `url` is the file it wants, and else asks for its own. A page without it works as before, one trip to
the server later. Two things keep Chrome from ever storing the compiled game for the next visit (tried with 148): a `<link rel=preload>` for the file, and handing the game an answer made anew, such as `new Response(r.body)`. To count bytes for a
loading bar read `r.clone()` and hand on `r` itself, as `tools/pack.html` does.

## Parts of a shader for later
A branch that is never taken still slows a large shader: the compiler plans its registers for the whole. What stands between a line `//#more` and a line `//#end` is therefore left out (blank lines take its place) until somebody calls `rhi.more()`, once and for all. Parts with names of their own, `//#NAME` to `//#end`, wait for `rhi.part("NAME")` in the same way. Each of these marks stands alone on its line, and a name needs its `//#end` before the next name; any other comment, `//#region` or `//#ffcc00`, is only a comment. From then on new shaders have everything, and each older pipeline is made again when it is next used. `gfx` does this for lights with a shape and decals, and with `//#gi` for bounce light: without a volume that part alone made the lit pixels of `show_beacons` cost 10.4 instead of 6.7 ms in Chrome on an M4.

A shader with a line `//#later` holds what a picture can do without for a moment: an explosion's flash, glass, the leaves of plants, the sea from below. With names after it, `//#later star bolt`, that goes for these entry points only (for a pipeline with a fragment shader, that one's). In Chrome no picture waits for such a pipeline. It is made after those that a picture cannot do without, and until all marked ones of its shader are there, what is drawn with them is left out: plants fill the depth with one pipeline and are lit with another, and half of that would be a hole. `//#later` begins no part and needs no `//#end`; one shader can have both. So never mark what is drawn once and then kept, a picture in an atlas or a cached shadow. A submit that holds nothing but compute work with marked pipelines goes apart: it is sent when they are ready, and what comes after it does not wait. What it reads must not be written again meanwhile, and what it fills is empty until then. While a game starts, `bones.busy()` is true as long as a picture still lacks something, so a page around the game can keep its cover until the whole one stands. Safari and Firefox stand still or wait while they compile, so there, natively and with `BONES_WHOLE=1` in the address, for pictures to compare, everything is drawn from the start.

In Chrome the pipelines come in this order: what a submit cannot do without, at once; what it can; the others, when the first picture stands; and the marked ones that nothing asked for, when the game runs. A game that builds its world in one long frame gets the others during it. The page remembers which pipelines the first picture needed (`~drawn` in the storage of the game), and on the next visit it makes those as soon as the game names them and the others only when the picture stands. A list that no longer fits changes the order and nothing else.

## Windows
[docs/WINDOWS.md](../../docs/WINDOWS.md) tells how a game is built for Windows, what a player needs, and what was tried. For work on this package:

- wgpu-native is linked in, SDL is `SDL3.dll`, and `windows: Link` in `package.blood` names the libraries. The development link (`link.c`) is off there.
- Vulkan only (`bones_gpu_instance` in `gpu.c`): Direct3D 12 refuses some of the engine's compute shaders. `BONES_BACKEND=dx12` asks for it, and gets Vulkan where two shaders of that kind are refused (docs/WINDOWS.md).
- Blood gives every program a manifest that makes UTF-8 the code page, so names of files need no wide characters. Paths come with `/` and with `\`.
- Not done: building on Windows itself (Visual Studio Build Tools, clang, and Git Bash for `tools/*.sh`), and `blood test engine/net` there.
