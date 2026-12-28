# WebGL2 on an Apple card: where it stands, and which proposals pay there

Piece `v09/gl-mac` of [webgl-0.9.md](../webgl-0.9.md), 28 December 2026. Research; one small trial is on the branch behind a word. Tools and raw rows: [mac/](mac/).
Mac mini, Apple M4 (10 graphics cores), macOS 26.2, one screen of 1920x1080 at 60 Hz. Bones at `12ba1e53c` (`join/0.9`), untouched games from `tools/build-web.sh`, quality High.
Chrome for Testing 160.0.8195.19 without a window: WebGL2 is `ANGLE (Apple, ANGLE Metal Renderer: Apple M4, Unspecified Version)`, WebGPU is Dawn on `apple metal-3`. Safari 26.2's engine: the system's WebKit in a window of our own (`Apple GPU`).

## In short

- **WebGL2 takes 1.6 to 4.1 times as long as our WebGPU for a picture in Chrome** (1.4 in `start_tiles`): the older numbers of an M4 hold. `start_third` 19.2 ms against 6.1 at 720p, 31.1 against 10.9 at 1080p.
- **It is not the page's thread** (0.8 to 4 ms of a picture of 12 to 31) **and mostly not the pixels**: at a sixteenth of the pixels WebGL2 still needs 7.4 to 15.6 ms where WebGPU needs 1.5 to 5.5. It is the passes: 146 to 233 a picture against 10 to 34, and **a pass costs about 40 µs on this card**, where gl-card measured 3 µs on an RTX 5090.
- **So the order of proposals is another one here.** Several layers a pass, third on the desktop cards, is first: 13 to 23 % alone. Shadow comparisons as `texture`, first there, are no difference here (0 to 3 %). gl-card's three at once: 19 to 27 %.
- **gl-start's words gain nothing on Metal** (2 to 7 % of a first visit, second visits 6 to 11 % slower). A first visit takes 4.8 to 8.4 s with WebGL2 and 4.6 to 9.4 s with WebGPU.
- **`invalidateFramebuffer` is a trap in Chrome on a Mac**: given before a draw it cost about 6 ms each time (160 a picture: 1,000 ms). After a pass it gains nothing (1 %).
- **In Safari's engine our WebGPU is no faster than WebGL2**, and in `start_blocks` and `start_boat` at 1080p clearly slower (24 against 40 and 12 against 30 pictures a second).
- **Open:** in `start_third` what grows with the pixels is still three times WebGPU's after all trials, and it is not the shadow look-ups.

## 1. Where it stands

Chrome, ms from picture to picture by the game's own count of pictures, the middle of the good rounds (lowest to highest); *small* is the same at a sixteenth of the pixels; *thread* the page's thread in a picture; *passes* a picture. Three rounds by turns were run; the number of good ones is in brackets where it is not three (see section 7).

| Game | Size | WebGPU | WebGL2 | times | small: WebGPU | WebGL2 | thread: WebGPU | WebGL2 | passes: WebGPU | WebGL2 |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `starter` | 1280x720 | 6.57 (6.55 to 6.60) [5] | 12.2 (12.2 to 12.3) [3] | 1.9 | 3.62 | 8.22 | 0.35 | 0.90 | 10 | 160 |
| `starter` | 1920x1080 | 10.8 (10.5 to 11.0) [4] | 17.3 (17.0 to 17.4) [5] | 1.6 | 3.80 | 8.62 | 1.56 | 1.25 | 21 | 166 |
| `start_third` | 1280x720 | 6.10 (6.09 to 6.13) [6] | 19.2 (19.2 to 19.5) [3] | 3.1 | 3.35 | 11.0 | 0.67 | 2.93 | 15 | 146 |
| `start_third` | 1920x1080 | 10.9 (10.9 to 11.2) [6] | 31.1 [1] | 2.9 | 3.70 | 12.2 | 1.94 | 3.69 | 30 | 155 |
| `start_first` | 1280x720 | 4.15 (4.14 to 4.16) | no good round | – | 2.38 | – | 0.28 | – | 17 | – |
| `start_first` | 1920x1080 | 6.35 (6.35 to 6.36) | 19.8 (19.8 to 20.0) | 3.1 | 2.62 | 9.29 | 0.34 | 2.48 | 17 | 158 |
| `start_blocks` | 1280x720 | 3.03 (3.02 to 3.03) | 12.4 (12.4 to 12.4) [2] | 4.1 | 1.53 | 7.67 | 0.18 | 0.83 | 17 | 154 |
| `start_blocks` | 1920x1080 | 5.40 (5.39 to 5.41) | 20.1 (20.1 to 20.3) | 3.7 | 1.54 | 8.06 | 0.23 | 1.28 | 17 | 153 |
| `start_boat` | 1280x720 | 10.9 (10.6 to 10.9) | 21.6 (21.4 to 21.6) [4] | 2.0 | 5.03 | 14.1 | 1.34 | 4.08 | 34 | 233 |
| `start_boat` | 1920x1080 | 15.4 (15.4 to 15.4) | 30.7 (30.7 to 30.7) [2] | 2.0 | 5.50 | 15.6 | 0.09 | 6.24 | 21 | 226 |
| `start_tiles` | 1280x720 | 0.95 (0.94 to 0.95) | 1.34 (1.17 to 1.35) | 1.4 | 0.90 | 1.28 | 0.09 | 0.10 | 4 | 11 |
| `start_tiles` | 1920x1080 | 1.00 (0.99 to 1.00) | 1.40 (1.40 to 1.42) | 1.4 | 0.91 | 1.36 | 0.09 | 0.10 | 4 | 11 |
| `show_players` | 1280x720 | 2.91 (2.91 to 2.94) | 11.3 (11.3 to 11.4) | 3.9 | 1.55 | 7.37 | 0.39 | 1.30 | 11 | 151 |
| `show_players` | 1920x1080 | 4.50 (4.48 to 4.52) | 17.0 (16.9 to 17.0) | 3.8 | 1.70 | 8.60 | 0.43 | 1.79 | 11 | 153 |

Rows of `starter` and `start_third` also hold the unchanged rounds of section 3, taken an hour later: they agree within 1 %.

- **The part that does not grow with the picture** is 7.4 to 15.6 ms with WebGL2 and 1.5 to 5.5 with WebGPU: 60 to 70 % of a WebGL2 picture at 720p. The browser's process for the card works 5.6 to 9.1 ms of processor time a picture with WebGL2 (1.7 to 6 with WebGPU), the page's process 1.7 to 8: no thread is full; the card and the handing over bound it.
- **The part that grows with the picture** is 4 to 8 ms at 720p and 9 to 19 at 1080p with WebGL2, against 1.4 to 5.9 and 2.8 to 9.9: 1.5 to 3 times as much. Largest in `start_third` (8.2 against 2.8 ms at 720p, 18.9 against 7.2 at 1080p).
- **The card's own clock says nothing here.** `EXT_disjoint_timer_query_webgl2` is there in Chrome, but one picture at a time it reads 27 to 100 ms where a picture takes 12 to 31: on a card that draws in tiles the stages overlap. All times here are from picture to picture; `done` in the rows (a picture alone, until its fence) is 25 to 54 ms with WebGL2 and 7 to 13 with WebGPU, so a WebGL2 picture is also two to three pictures late.

### What a pass costs ([mac/probe.html](mac/probe.html), no engine)

160 layers of 128x72 `rgba16f`, one triangle each, and the opaque pass as `webgl.js` makes it at 1920x1080; ms a picture until its fence, three rounds (they agree within 0.4).

| Way | Chrome 160 | Safari's engine (whole ms only) |
| --- | ---: | ---: |
| nothing | 0.6 | 0 to 1 |
| 160 draws into one target | 0.6 | 0 |
| a pass a layer, as `webgl.js` does | 7.0 | 7 |
| the same, cleared first | 7.2 | 7 |
| the same, given up first (`invalidateFramebuffer`) | **1,004** | 7 |
| eight layers a pass | 1.4 | 1 |
| eight layers a pass, given up first | 122 | 1 |
| opaque pass: four samples, then the two blits that join them | 2.6 | 2 |
| the same, samples given up after the blits | 3.0 | 2 |
| the same pass without the blits | 1.3 | 1 |
| one sample, straight into the textures | 1.3 | 1 |

A change of target is 40 µs in both browsers; eight layers a pass take a fifth. Clearing or giving up the target first saves nothing: these targets are small. In Chrome each `invalidateFramebuffer` before a draw costs 6 ms. Joining four samples by blits costs as much as the pass itself.

### Counted: what the tiles load and store ([mac/swaps.mjs](mac/swaps.mjs), `census`; 1920x1080)

| Game | passes | attachments loaded, not cleared | MB loaded | MB stored | of them samples | MB moved by blits | given up |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `starter` | 172 | 215 | 53 | 226 | 95 | 151 | 0 |
| `start_third` | 167 | 198 | 46 | 224 | 96 | 152 | 0 |
| `start_boat` | 249 | 345 | 261 | 440 | 191 | 231 | 0 |

Counted from the calls, not timed. Nothing is ever given up, and nearly every pass loads what it draws into. Yet the trial that gives up what the engine marks as not stored gained 1 % (section 3): what is marked is little, and the samples must stay for the late pass.

### Safari's engine

At the screen's pace (WebKit draws no faster), so only rates under 60 tell; pictures a second, three rounds (they agree within 2).

| Game | 1280x720: WebGPU | WebGL2 | 1920x1080: WebGPU | WebGL2 |
| --- | ---: | ---: | ---: | ---: |
| `starter` | 60 | 60 | 46 | 48 |
| `start_third` | 55 | 44 | 33 | 29 |
| `start_blocks` | 48 | 59 | 24 | 40 |
| `start_boat` | 21 | 40 | 12 | 30 |

WebGL2 in WebKit is about as fast as in Chrome (`start_third` at 1080p 34 ms against 31; `start_boat` 34 against 31). Our WebGPU in WebKit is two to four times slower than in Chrome, so that WebGL2 is the faster way in two of four games. The page's thread with WebGL2: 0.9 to 3.5 ms a picture, its slowest twentieth 5 to 11 ms.
What this is worth: it is the engine and the card's layer of Safari 26.2, but in a `WKWebView` of a small program, not in Safari. `safaridriver` was not enabled and was left so.

## 2. First and second visit

Seconds until the world stands (`bones.stands()`), 1280x720, at the screen's pace, every store of shaders emptied before a first visit; middle (lowest to highest), three rounds for `starter`, two for the others. WebGPU in its worker, as players get it.

| Game | first: WebGPU | WebGL2 | second: WebGPU | WebGL2 |
| --- | ---: | ---: | ---: | ---: |
| `starter` | 9.4 (9.4 to 9.7) | 6.4 (6.2 to 6.5) | 0.65 | 0.91 (0.88 to 0.92) |
| `start_third` | 4.6 | 4.8 (4.6 to 5.0) | 0.73 | 0.79 (0.67 to 0.90) |
| `start_boat` | 9.1 | 8.4 | 0.76 | 1.13 |

On a Mac the first visit is not WebGL2's weakness: it starts as fast as WebGPU or faster, where Windows needs 2 to 4 times as long. The last program of WebGL2 is made 2.3 to 4.4 s after the start, WebGPU's last pipeline after 7 to 12 s. No stop of more than 50 ms was seen after the game was ready. Without the screen's pace a first visit took 19 s (WebGL2) and 26 s (WebGPU on the page), one visit each: the page then takes the processor from the compilers.

## 3. The trials that exist, on this card

Chrome, ms from picture to picture, by turns with the unchanged page in the same rounds; in brackets the good rounds of three. Under 8 % is no difference.

| Trial | `starter` 720p | `start_third` 720p | `start_boat` 720p | `starter` 1080p | `start_third` 1080p | Picture here |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| unchanged | 12.3 [2] | 19.4 [2] | 21.4 [1] | 17.1 [2] | 31.1 (baseline, [1]) | |
| gl-card: shadow comparisons as `texture` | 12.3 [1], 0 % | 18.8 [2], -3 % | | | 29.6 [2], -5 % | the same: 0 of 921,600 pixels in both games |
| gl-card: several layers a pass (`BONES_LAYERS=1`) | 9.38 [2], **-23 %** | 16.9 [3], **-13 %** | | | | not to the bit: 89 pixels differ, 1 by more than 3 (`starter`); 24,443 differ, 110 by more than 3, at most by 30 (`start_third`) |
| gl-card: exposure in short steps | no good round | 18.8 [1], -3 % | | | | as gl-card found: 24,873 and 26,587 pixels differ, 96 and 106 by more than 3 |
| gl-card: the three at once | 8.91 [2], **-27 %** | 15.7 [1], **-19 %** | 16.5 [2], **-23 %** | 13.6 [3], **-20 %** | 26.8 [3], -14 % | 78 to 140 pixels by more than 3 |
| gl-thread: bind what changed, copies on the card, errors before a picture | 12.1 [1], -1 % | no good round | | | | the same: 0 pixels in both games |
| ours: what a pass does not store is given up (`GL_MAC=drop`) | 12.1 [2], -1 % | 19.3 [2], -1 % | | | | the same: 0 pixels |
| the three and `drop` | 8.83 [1] | 15.9 [1] | 16.5 [3] | 13.6 [2] | 26.3 [2] | |
| WebGPU beside them | 6.57 | 6.10 | 10.9 | 10.9 | 11.1 | |

- **Layers**: passes fall from 160 to 54 in `starter` and from 233 to 100 in `start_boat`; at a sixteenth of the pixels `starter` falls from 8.25 to 4.87 ms and with the three at once to 4.28, where WebGPU has 3.63. The part that does not grow with the picture is then nearly WebGPU's in `starter`; in `start_third` 7.4 against 3.3 and in `start_boat` 8.7 against 5.1 are left.
- **`texture`** is no difference on this card. It costs nothing and keeps the picture, so nothing speaks against it; it is only not what an Apple card waits for.
- **gl-thread's trials** change no picture time, as on its own card. At the screen's pace (three rounds, all good) the page's thread falls from 1.83 to 1.35 ms a picture in `starter` (-26 %) and from 3.26 to 2.49 in `start_third` (-24 %).
- **gl-thread's worker with WebGL2** (`BONES_WORKER=1`) starts and draws in Chrome on the Mac, 60 pictures a second in `starter`; processor time of the page's process 2.95 ms a picture on the page and 2.25 in the worker. Its picture against the page's was not compared here.
- **gl-start's words**, first visit of `starter`, seconds until the world stands: none 6.4 (6.2 to 6.5); `zero1` 6.2; `warm` 6.1; `twin` 6.2; the three 6.0 (5.9 to 6.0), -7 %; with `early` 6.3. Second visits: 0.91 without, 0.97 to 1.01 with any of them (up to 1.25). The three in `start_third` 4.7 against 4.8, in `start_boat` 8.4 against 8.4 (second visit 1.32 against 1.13). **Nothing to gain on Metal, a little to lose on second visits.** They answer to Direct3D's compiler and must stay behind a test for it.

## 4. Proposals for Apple, in order

| | What | Gain here | Work | Risk | Picture |
| --- | --- | --- | --- | --- | --- |
| 1 | **Several layers a pass** (gl-card 3, gl-thread 5) | measured: 13 to 23 % alone; with exposure and `texture` 19 to 27 % at 720p, 14 to 20 % at 1080p | three to five days, as gl-card says | middle. New here: the picture is not the same to the bit on this card (110 pixels of 921,600 by more than 3 in `start_third`), within the limit of `tools/test/webgl.mjs`; look at it before it is joined | last bits |
| 2 | **Fewer passes for what layers do not reach**: the sea's flat pictures (`start_boat` keeps 100 passes), bloom's ten, the sky's capture, `resolve` (gl-card 6), the copy of cloud layers and the turn to the screen (gl-card 8) | estimated from the probe: 40 µs a pass, 55 to 100 passes left where WebGPU has 10 to 34: 1 to 3 ms of 9 to 16 | a day or two each | low to middle | the same |
| 3 | **Find what the lit pixel costs in `start_third`** | not a gain yet: 8.3 ms grow with the pixels at 720p against WebGPU's 2.8, after all trials; if it came down to WebGPU's, 15.7 would be about 10 | a day of gl-card's changed copies on this card | none | – |
| 4 | **Exposure in short steps** (gl-card 2) | measured alone: 3 % (one round); part of the three at once | one day | low | last bits, as on the other cards |
| 5 | **No blits to join samples**: the lit pixel weighed in the pass (gl-card 6), or one sample where the quality steps allow | probe: the two blits are 1.3 of 2.6 ms of an opaque pass at 1080p; counted 151 MB moved a picture | two days | low to middle | finer bright edges |
| 6 | **Bind only what changed** (gl-thread 1, 2, 4) | no picture time; the page's thread -24 to -26 % at the screen's pace | half a day | middle | the same (0 pixels) |
| 7 | **Shadow comparisons as `texture`** (gl-card 1) | 0 to 5 %: no difference | half a day | low | the same (0 pixels) |

## 5. What does not pay on Apple

| Idea | Measured | Why |
| --- | --- | --- |
| gl-start's `zero1`, `warm`, `twin`, `early` | first visit -2 to -7 %, second +6 to +11 % | Metal compiles these shaders in time; a first visit with WebGL2 is as fast as with WebGPU |
| `invalidateFramebuffer` before a drawn compute shader paints its target (`GL_MAC=fresh`, on the branch) | probe: 6 ms each in Chrome, 1,004 ms for 160; nothing in Safari's engine | Chrome's way through Metal waits there; never call it before a draw on a Mac |
| `invalidateFramebuffer` for what a pass does not store (`GL_MAC=drop`) | -1 % in both games; probe: samples given up after the blits 3.0 against 2.6 ms | little is marked, and the call itself costs |
| Clearing a small target before it is painted over | probe: 7.2 against 7.0 ms | the pass costs, not what it loads |
| `WEBGL_multisampled_render_to_texture` | not there in Chrome 160 on a Mac, nor `WEBGL_draw_instanced_base_vertex_base_instance` | |
| Work on the page's thread, to gain pictures a second | thread 0.8 to 4 ms of 12 to 31 | it does not bound a picture on an M4; it may on an iPhone |

## 6. What is not measured

- **An iPhone or an iPad**, and any Apple chip but the M4. The share of a pass and of the pixels will be other on a phone's card; the direction (passes first) follows from tiles, the size does not.
- **Safari itself**: the engine in a window of our own, at the screen's pace, without a clock of the card. Whether our WebGPU is as slow in Safari as in that window is the first thing to look at, for it changes which way Safari should take.
- **What the lit pixel costs in `start_third`** (proposal 3): not looked for.
- **WebGPU in its worker without the screen's pace**: in Chrome on this Mac the game then never starts (the page's frame loop takes everything). WebGPU is measured on the page's thread here, which for the time of a picture is the same.
- **The picture of gl-thread's worker**, `start_split`, `start_world`, `start_race`, quality Ultra, sizes above 1920x1080.
- **Each trial of the three alone at 1080p**, and exposure alone in `starter`.
- **Whether the trial rows of three pages are a hair off**: the pages made for gl-thread's, gl-start's and our own trial lack the game's fonts (a fault of the script that made them, found at the end), so their words are drawn in another face: 2,867 pixels in `start_third`, none in `starter`. Pictures were compared between pages made alike; times cannot have moved by what a few letters cost.

## 7. How it was measured, and what is weak

- The ruler of versus (`tools/spy.js`): at most three pictures on their way, no beat of the screen, the middle of 3 s, 6 s after Enter (4 s in the trial rounds). **The time of a picture is the game's own count of pictures** (`own` in the rows), for at 1080p the WebGPU host lets every second callback pass and the spy's count is then half the truth (21.5 ms where the game draws every 10.8).
- **Many turns never began.** 13 of 84 baseline turns and 46 of 102 trial turns were not ready within 90 and 60 s, nearly all with WebGL2 and only without the screen's pace; at the screen's pace none of 96. They are in the rows with `wrong` and count nowhere. The good rounds of a cell agree within 1 %, so the numbers stand, but many cells have one or two rounds where the brief asks for three. Why the page stalls was not found; it is a fault of this way of measuring on a Mac, not seen in any game at the screen's pace.
- Under the machine's measuring lock, one job at a time. Agents of another project were on the machine from 07:46 to 07:54 and from 08:26 to 08:30 UTC: the good rows of those minutes agree with their other rounds within 1 % (`starter` drop 12.10 against 12.19, `start_third` layers 16.96 against 16.89 and 16.89).
- First visits: a copy of Chrome under a name of its own, whose store of compiled shaders (the system keeps it by the program's name) is emptied before each first visit, and a new profile.
- Pictures: frame 60 held as gl-thread holds it, 1280x720, every pixel; an unchanged page against itself gave 0 pixels, four times.

## 8. On the branch

- `engine/rhi/web/webgl.js`: the trial `GL_MAC=fresh,drop`, off without the word. To measure, not to be joined; `fresh` is the trap of section 5.
- [mac/](mac/): `mac.mjs` (turns and visits), `safari.mjs` with `wk.swift` and `wk-turn.js` (Safari's engine), `probe.html` with `probe.mjs`, `same.mjs` (pictures), `swaps.mjs` (`texture`, the census), `table.mjs`; rows in `mac/rows/`.

```
# VERSUS = versus at v09/gl-measure with npm ci; CHROME = a Chrome for Testing; SITES = a folder with base/GAME (a copy of build/web/GAME)
node notes/next/webgl/mac/mac.mjs run --games starter,start_third --sizes 1280x720,1920x1080 --columns onpage,webgl2 --rounds 3 --file base
node notes/next/webgl/mac/mac.mjs visits --games starter --columns "webgpu,webgl2=base:gpu=webgl2:firstAt" --rounds 3 --file visits
node notes/next/webgl/mac/table.mjs notes/next/webgl/mac/rows/trials.jsonl --base webgl2   # gunzip the rows first
node notes/next/webgl/mac/probe.mjs; swiftc -O -o wk notes/next/webgl/mac/wk.swift && WK=$PWD/wk node notes/next/webgl/mac/safari.mjs probe
```
