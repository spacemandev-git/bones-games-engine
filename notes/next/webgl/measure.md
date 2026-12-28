# Where the WebGL2 way stands: measured

Measured on 27 and 28 December 2026 on the gaming PC (Ryzen 7 5800X, RTX 5080, driver 621.47, Windows 10), Bones at `60f5df6d7` (the base of 0.9; rows that say `4caacd93f` are the same engine with this page added), untouched games built with `tools/build-web.sh`. Every measuring program is in versus.git, branch `v09/gl-measure`, folder `gl/`; `node gl/all.mjs` makes every table of this page again.

## In short

Chrome 161, 1920x1080, High, three rounds: ms from picture to picture, ms of the drawing thread in a picture, and seconds until a first visit is ready. Edge 159 says the same within 6 %. Firefox cannot say it (section 1).

| Game | WebGPU | WebGL2 | WebGL2 takes | thread, WebGPU | thread, WebGL2 | ready, WebGPU | ready, WebGL2 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
<!-- short -->
| `start_tiles` | 0.45 | 0.38 | 0.85 | 0.18 | 0.20 | 0.8 s | 1.0 s |
| `starter` | 1.86 | 1.83 | 0.98 | 0.44 | 1.04 | 3.3 s | 11.0 s |
| `start_blocks` | 1.43 | 1.78 | **1.24** | 0.33 | 0.70 | 2.1 s | 6.1 s |
| `start_first` | 1.52 | 1.91 | **1.25** | 0.42 | 1.12 | 3.0 s | 9.6 s |
| `start_third` | 2.24 | 3.41 | **1.52** | 0.82 | 2.93 | 3.1 s | 8.7 s |
| `start_world` | 2.14 | 3.20 | **1.49** | 1.05 | 2.70 | 2.6 s | 5.9 s |
| `start_boat` | 2.59 | 3.16 | **1.22** | 0.56 | 1.14 | 5.0 s | 11.9 s |
| `start_race` | 1.96 | 2.65 | **1.35** | 0.57 | 2.05 | 3.9 s | 10.6 s |
| `show_players` | 1.25 | 1.78 | **1.43** | 0.59 | 1.28 | 3.0 s | 9.8 s |
| `show_worlds` | 2.27 | 3.14 | **1.38** | 0.69 | 1.34 | 1.0 s | 3.1 s |
| `show_sprites` | 0.45 | 0.38 | 0.85 | 0.13 | 0.14 | 0.9 s | 1.1 s |
<!-- short end -->

**The five largest gaps** (section 4 has the numbers and where each was seen):

1. **The start.** A first visit of a game with a world is ready after 3 to 12 s in WebGL2 (18 s at Ultra) where WebGPU needs 1 to 5 s: 2.3 to 3.3 times as long. In Firefox 18 to 35 s.
2. **The page's thread.** 2 to 3.4 times WebGPU's time on the same thread: 3,400 to 9,100 calls into WebGL2 a picture, 8 to 12 for every draw, and more time in the engine's own `webgl.js` than inside the calls. It bounds the picture in four of the eleven games.
3. **The card's time.** The card's own clock says 1.3 to 2.4 times as long for the same picture. Pass by pass: one pass that works out the exposure in a single texel takes 0.23 or 0.62 ms in every 3D game, the copy onto the canvas 0.2 ms in every picture, the passes that stand for compute up to four times what the compute takes, and the scene pass itself up to twice.
4. **Reading back with `readPixels`.** It halts the page's thread until the card has caught up: in `start_race` 52 times a second for 2.9 ms each.
5. **Three small scenes where three.js' WebGL2 is quicker than ours:** glass (we take 1.6 times its time), and by about a tenth a still world of 40,000 things and a thousand skinned people.

**Proposed goal for 0.9**, each line proven by `node gl/all.mjs` on this machine in Chrome at 1920x1080, High, three rounds:

- WebGL2 within **1.15 times** WebGPU's time from picture to picture in all eleven games (today up to 1.52), and its drawing thread within **1.5 times** WebGPU's on the same thread (today 1.9 to 3.4).
- A first visit ready within **1.5 times** WebGPU's time and under **6 s** in every game (today up to 3.3 times and 12 s; 18 s at Ultra).
- **No slower than three.js' quickest WebGL2 way in all eight small scenes** (today in five of eight).

## How it was measured

- Every page is looked at from outside by `tools/spy.js` of versus (it wraps `requestAnimationFrame`, the queue of WebGPU and the context of WebGL2; the game is not changed). Window 1920x1080, without a window on the screen (`--headless=new`, which draws with the real card), without the beat of the screen (`--disable-gpu-vsync --disable-frame-rate-limit`).
- **frame** is the time from picture to picture while at most three pictures are on their way to the card: the card is never idle and no queue grows, so it is what the slower of thread and card needs. The middle of windows of a quarter second over 3 s, 6 s after the game is ready and Enter is pressed. **worst** is the longest time in those 3 s in which no picture began.
- **thread** is the time of the drawing thread in one picture (its callback). **card** is the card's own clock for one picture, one picture at a time: timestamps in WebGPU, `EXT_disjoint_timer_query_webgl2` in WebGL2 (Chrome and Edge have it here; Firefox does not). **pixels** is what a picture loses when the window has a sixteenth of the pixels. **page+gpu** is processor time a picture in the page's process (all its threads) and in the browser's process for the card.
- Which way draws is said by the browser in every row: WebGL2 through `ANGLE (NVIDIA, NVIDIA GeForce RTX 5080 (0x00002C02) Direct3D11 vs_5_0 ps_5_0, D3D11)`, WebGPU on the adapter `nvidia blackwell`. A turn that draws with another way than asked is thrown away.
- Turns go by rounds, every way once in a round, in a fresh copy of the template profile; the machine's measuring lock is held meanwhile. Under 8 % is no difference.
- WebGPU runs in a worker (the default), WebGL2 always on the page's thread. Without WebGPU these parts are left out (the page says so): the grass of `foliage`, the particles of `vfx`, spray, fluid and `gi`. So a WebGL2 picture may hold less than the WebGPU one beside it. By what the pages say: particles are missing in all eleven, **grass in `starter`, `start_boat` and `start_race`, spray in `start_boat`**. Those three draw less in WebGL2, and their rows flatter it.
- Three faults of the measuring were found on the way and mended; the last section tells them, because each would have changed a conclusion.

## 1. Bones' WebGPU beside its WebGL2

<!-- table: games --file games-chrome --ways webgpu,webgl2 -->
### Chrome 161.0.8219.4

WebGL2 draws through `ANGLE (NVIDIA, NVIDIA GeForce RTX 5080 (0x00002C02) Direct3D11 vs_5_0 ps_5_0, D3D11)`; WebGPU on `nvidia blackwell`. Bones 60f5df6d7, 1920x1080, NVIDIA GeForce RTX 5080, driver 621.47, Windows 10.0.19045. 4 rounds by turns. 40 turns are marked as disturbed (each row says by what): they stay in the file and count here only where the same turn has not been measured again (0 cells).

**High.** Milliseconds from picture to picture, the middle of the rounds (lowest to highest); *worst* is the longest time without a new picture in 3 s, the middle of the rounds.

| Game | WebGPU | worst | WebGL2 | worst | WebGL2 takes | pictures a second, WebGPU / WebGL2 |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| `start_tiles` | 0.45 (0.45 to 0.45) | 7.8 | 0.38 (0.38 to 0.40) | 6.7 | 0.85 times | 2240 / 2625 |
| `starter` | 1.86 (1.85 to 1.87) | 6.5 | 1.83 (1.83 to 1.83) | 6.7 | 0.98 times | 538 / 546 |
| `start_blocks` | 1.43 (1.41 to 1.44) | 6.0 | 1.78 (1.76 to 1.80) | 10.1 | **1.24 times** | 699 / 562 |
| `start_first` | 1.52 (1.51 to 1.52) | 7.7 | 1.91 (1.84 to 1.94) | 6.4 | **1.25 times** | 659 / 525 |
| `start_third` | 2.24 (2.23 to 2.26) | 13.0 | 3.41 (3.37 to 3.42) | 7.0 | **1.52 times** | 446 / 293 |
| `start_world` | 2.14 (2.11 to 2.15) | 10.8 | 3.20 (3.14 to 3.26) | 6.1 | **1.49 times** | 467 / 313 |
| `start_boat` | 2.59 (2.57 to 2.63) | 13.9 | 3.16 (3.13 to 3.17) | 8.4 | **1.22 times** | 386 / 317 |
| `start_race` | 1.96 (1.96 to 1.97) | 17.6 | 2.65 (2.60 to 2.66) | 8.6 | **1.35 times** | 509 / 377 |
| `show_players` | 1.25 (1.24 to 1.25) | 8.3 | 1.78 (1.77 to 1.81) | 5.1 | **1.43 times** | 803 / 562 |
| `show_worlds` | 2.27 (2.25 to 2.28) | 22.1 | 3.14 (3.14 to 3.15) | 8.1 | **1.38 times** | 440 / 318 |
| `show_sprites` | 0.45 (0.45 to 0.45) | 8.8 | 0.38 (0.37 to 0.38) | 6.0 | 0.85 times | 2232 / 2618 |

Where the time goes, High: ms of the drawing thread in a picture (*thread*), ms by the card's own clock for one picture (*card*), what the picture loses at a sixteenth of the pixels (*pixels*), processor ms a picture in the page's process and in the browser's process for the card (*page+gpu*), and draws a picture.

| Game | WebGPU: thread | card | pixels | page+gpu | draws | WebGL2: thread | card | pixels | page+gpu | draws |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `start_tiles` | 0.18 | 0.10 | 0.00 | 0.40+0.85 | 5 | 0.20 | 0.28 | 0.00 | 0.54+0.73 | 12 |
| `starter` | 0.44 | 1.46 | 0.90 | 0.73+2.26 | 174 | 1.04 | 2.03 | 0.41 | 1.83+2.42 | 277 |
| `start_blocks` | 0.33 | 0.84 | 0.56 | 0.80+2.04 | 376 | 0.70 | 1.71 | 0.25 | 1.98+2.82 | 512 |
| `start_first` | 0.42 | 0.91 | 0.65 | 0.78+2.02 | 222 | 1.12 | 1.94 | 0.29 | 1.92+2.68 | 359 |
| `start_third` | 0.82 | 1.75 | 1.08 | 1.26+2.32 | 1043 | 2.93 | 3.81 | 0.14 | 3.50+4.30 | 1197 |
| `start_world` | 1.05 | 1.50 | 0.80 | 2.00+2.39 | 764 | 2.70 | 3.13 | 0.20 | 3.39+3.90 | 875 |
| `start_boat` | 0.56 | 2.06 | 1.18 | 1.65+3.12 | 117 | 1.14 | 2.65 | 0.92 | 2.09+3.94 | 296 |
| `start_race` | 0.57 | 1.23 | 0.91 | 1.41+2.51 | 305 | 2.05 | 2.08 | 0.09 | 2.76+11.33 | 415 |
| `show_players` | 0.59 | 0.68 | 0.38 | 1.07+1.77 | 160 | 1.28 | 1.65 | 0.09 | 1.84+2.37 | 318 |
| `show_worlds` | 0.69 | 1.88 | 1.17 | 2.20+2.44 | 388 | 1.34 | 3.05 | 1.21 | 3.63+2.87 | 550 |
| `show_sprites` | 0.13 | 0.08 | 0.00 | 0.34+0.90 | 5 | 0.14 | 0.28 | 0.01 | 0.54+0.75 | 12 |

**Ultra.** Milliseconds from picture to picture, the middle of the rounds (lowest to highest); *worst* is the longest time without a new picture in 3 s, the middle of the rounds.

| Game | WebGPU | worst | WebGL2 | worst | WebGL2 takes | pictures a second, WebGPU / WebGL2 |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| `start_tiles` | 0.44 (0.44 to 0.45) | 7.3 | 0.38 (0.38 to 0.39) | 6.8 | 0.87 times | 2255 / 2604 |
| `starter` | 2.27 (2.24 to 2.31) | 7.2 | 2.25 (2.23 to 2.26) | 8.3 | 0.99 times | 440 / 445 |
| `start_blocks` | 1.61 (1.61 to 1.62) | 6.0 | 1.86 (1.84 to 1.87) | 9.0 | **1.15 times** | 620 / 538 |
| `start_first` | 1.62 (1.62 to 1.63) | 6.5 | 1.96 (1.92 to 1.97) | 7.3 | **1.21 times** | 618 / 511 |
| `start_third` | 2.39 (2.39 to 2.40) | 8.1 | 3.43 (3.40 to 3.46) | 7.2 | **1.43 times** | 418 / 291 |
| `start_world` | 2.21 (2.20 to 2.22) | 8.5 | 3.25 (3.21 to 3.25) | 6.5 | **1.47 times** | 453 / 307 |
| `start_boat` | 2.78 (2.76 to 2.83) | 12.1 | 3.30 (3.21 to 3.32) | 11.7 | **1.19 times** | 360 / 303 |
| `start_race` | 2.29 (2.28 to 2.30) | 14.4 | 2.55 (2.53 to 2.72) | 7.5 | **1.11 times** | 436 / 392 |
| `show_players` | 1.36 (1.34 to 1.36) | 10.0 | 1.86 (1.84 to 1.87) | 5.5 | **1.37 times** | 737 / 537 |
| `show_worlds` | 2.28 (2.27 to 2.28) | 34.0 | 3.16 (3.14 to 3.16) | 8.1 | **1.39 times** | 439 / 316 |
| `show_sprites` | 0.44 (0.43 to 0.44) | 7.5 | 0.38 (0.37 to 0.38) | 6.0 | 0.87 times | 2294 / 2646 |

Where the time goes, Ultra: ms of the drawing thread in a picture (*thread*), ms by the card's own clock for one picture (*card*), what the picture loses at a sixteenth of the pixels (*pixels*), processor ms a picture in the page's process and in the browser's process for the card (*page+gpu*), and draws a picture.

| Game | WebGPU: thread | card | pixels | page+gpu | draws | WebGL2: thread | card | pixels | page+gpu | draws |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `start_tiles` | 0.19 | 0.10 | 0.00 | 0.40+0.80 | 5 | 0.18 | 0.28 | 0.00 | 0.55+0.74 | 12 |
| `starter` | 0.42 | 1.84 | 1.04 | 0.77+3.17 | 174 | 1.11 | 2.06 | 0.80 | 2.20+2.63 | 286 |
| `start_blocks` | 0.33 | 0.94 | 0.73 | 0.84+1.79 | 402 | 0.72 | 1.83 | 0.34 | 2.05+2.90 | 542 |
| `start_first` | 0.46 | 1.15 | 0.64 | 0.79+1.91 | 222 | 1.12 | 2.06 | 0.21 | 1.97+2.69 | 359 |
| `start_third` | 0.83 | 1.89 | 0.93 | 1.28+2.23 | 1086 | 2.97 | 3.73 | 0.05 | 3.54+4.36 | 1211 |
| `start_world` | 1.08 | 1.54 | 0.85 | 2.02+2.43 | 785 | 2.75 | 3.14 | 0.18 | 3.42+4.00 | 895 |
| `start_boat` | 0.64 | 2.24 | 1.16 | 1.77+3.00 | 118 | 1.18 | 2.82 | 0.95 | 2.18+4.45 | 296 |
| `start_race` | 0.59 | 1.69 | 0.97 | 1.47+3.14 | 305 | 2.02 | 2.48 | 0.00 | 2.50+2.77 | 411 |
| `show_players` | 0.60 | 0.75 | 0.50 | 1.12+1.80 | 180 | 1.32 | 1.72 | 0.11 | 1.88+2.48 | 338 |
| `show_worlds` | 0.66 | 1.66 | 1.15 | 1.06+2.39 | 391 | 1.36 | 3.05 | 1.22 | 3.63+2.92 | 550 |
| `show_sprites` | 0.13 | 0.08 | 0.00 | 0.34+0.84 | 5 | 0.13 | 0.28 | 0.01 | 0.53+0.75 | 12 |

**The start.** Seconds from opening the page until the game says it is ready, in a profile that has never seen it; the middle of all turns (lowest to highest).

| Game | WebGPU, High | WebGL2, High | WebGPU, Ultra | WebGL2, Ultra | WebGL2 takes (High) |
| --- | ---: | ---: | ---: | ---: | ---: |
| `start_tiles` | 0.8 (0.8 to 0.9) | 1.0 (1.0 to 1.1) | 0.8 (0.8 to 0.8) | 1.1 (1.1 to 1.1) | **1.3 times** |
| `starter` | 3.3 (3.1 to 3.5) | 11.0 (10.5 to 11.6) | 3.6 (3.5 to 3.8) | 11.9 (7.9 to 12.1) | **3.3 times** |
| `start_blocks` | 2.1 (2.1 to 2.1) | 6.1 (5.9 to 9.5) | 2.1 (2.1 to 2.1) | 6.2 (6.2 to 8.9) | **2.9 times** |
| `start_first` | 3.0 (3.0 to 3.0) | 9.6 (9.1 to 9.7) | 3.0 (3.0 to 3.0) | 9.7 (8.8 to 10.0) | **3.2 times** |
| `start_third` | 3.1 (2.9 to 3.1) | 8.7 (8.4 to 9.2) | 3.0 (3.0 to 3.0) | 7.9 (6.0 to 8.4) | **2.8 times** |
| `start_world` | 2.6 (2.6 to 2.9) | 5.9 (5.8 to 6.0) | 2.6 (2.6 to 2.6) | 8.6 (6.2 to 8.6) | **2.3 times** |
| `start_boat` | 5.0 (4.9 to 5.1) | 11.9 (11.9 to 12.2) | 5.1 (5.0 to 5.2) | 18.5 (18.4 to 18.8) | **2.4 times** |
| `start_race` | 3.9 (3.9 to 4.1) | 10.6 (10.3 to 17.3) | 4.0 (4.0 to 4.3) | 10.5 (10.4 to 17.8) | **2.7 times** |
| `show_players` | 3.0 (2.7 to 3.3) | 9.8 (9.6 to 9.9) | 2.7 (2.6 to 4.0) | 9.7 (9.4 to 9.8) | **3.2 times** |
| `show_worlds` | 1.0 (1.0 to 1.9) | 3.1 (3.1 to 3.2) | 1.9 (0.9 to 1.9) | 3.1 (3.1 to 3.1) | **2.9 times** |
| `show_sprites` | 0.9 (0.9 to 0.9) | 1.1 (1.0 to 1.1) | 0.8 (0.8 to 0.8) | 1.1 (1.1 to 1.1) | **1.2 times** |
<!-- end -->

<!-- table: games --file games-edge -->
### Edge 159.0.4402.78

WebGL2 draws through `ANGLE (NVIDIA, NVIDIA GeForce RTX 5080 (0x00002C02) Direct3D11 vs_5_0 ps_5_0, D3D11)`; WebGPU on `nvidia blackwell`. Bones 4caacd93f, 1920x1080, NVIDIA GeForce RTX 5080, driver 621.47, Windows 10.0.19045. 3 rounds by turns.

**High.** Milliseconds from picture to picture, the middle of the rounds (lowest to highest); *worst* is the longest time without a new picture in 3 s, the middle of the rounds.

| Game | WebGPU | worst | WebGL2 | worst | WebGL2 takes | pictures a second, WebGPU / WebGL2 |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| `start_tiles` | 0.45 (0.44 to 0.46) | 7.6 | 0.37 (0.37 to 0.38) | 7.1 | 0.83 times | 2232 / 2695 |
| `starter` | 1.88 (1.87 to 1.91) | 7.3 | 1.82 (1.81 to 1.84) | 6.0 | 0.97 times | 532 / 551 |
| `start_blocks` | 1.44 (1.44 to 1.46) | 6.8 | 1.73 (1.72 to 1.76) | 10.6 | **1.20 times** | 695 / 578 |
| `start_first` | 1.51 (1.50 to 1.52) | 8.3 | 1.79 (1.79 to 1.81) | 7.7 | **1.19 times** | 664 / 559 |
| `start_third` | 2.25 (2.24 to 2.25) | 7.7 | 3.40 (3.32 to 3.46) | 6.5 | **1.52 times** | 445 / 294 |
| `start_world` | 2.16 (2.14 to 2.16) | 14.6 | 3.29 (3.23 to 3.33) | 6.5 | **1.52 times** | 463 / 304 |
| `start_boat` | 2.60 (2.58 to 2.62) | 8.9 | 3.10 (2.99 to 3.12) | 8.2 | **1.19 times** | 384 / 323 |
| `start_race` | 1.99 (1.99 to 1.99) | 15.7 | 2.60 (2.55 to 2.65) | 7.3 | **1.31 times** | 504 / 385 |
| `show_players` | 1.24 (1.24 to 1.25) | 7.8 | 1.76 (1.76 to 1.79) | 4.7 | **1.42 times** | 805 / 569 |
| `show_worlds` | 2.29 (2.27 to 2.32) | 7.9 | 3.15 (3.13 to 3.16) | 7.6 | **1.38 times** | 437 / 317 |
| `show_sprites` | 0.45 (0.45 to 0.45) | 8.2 | 0.36 (0.36 to 0.36) | 5.8 | 0.79 times | 2212 / 2786 |

Where the time goes, High: ms of the drawing thread in a picture (*thread*), ms by the card's own clock for one picture (*card*), what the picture loses at a sixteenth of the pixels (*pixels*), processor ms a picture in the page's process and in the browser's process for the card (*page+gpu*), and draws a picture.

| Game | WebGPU: thread | card | pixels | page+gpu | draws | WebGL2: thread | card | pixels | page+gpu | draws |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `start_tiles` | 0.20 | 0.10 | – | 0.42+0.84 | 5 | 0.20 | 0.27 | – | 0.52+0.71 | 12 |
| `starter` | 0.47 | 1.46 | – | 0.78+2.36 | 173 | 1.07 | 1.64 | – | 1.79+2.29 | 276 |
| `start_blocks` | 0.36 | 0.84 | – | 0.86+2.05 | 375 | 0.74 | 1.74 | – | 1.95+2.55 | 511 |
| `start_first` | 0.47 | 0.90 | – | 0.85+2.06 | 223 | 1.17 | 1.95 | – | 1.84+2.44 | 359 |
| `start_third` | 0.86 | 1.76 | – | 1.27+2.31 | 1042 | 2.94 | 3.58 | – | 3.50+3.77 | 1175 |
| `start_world` | 1.11 | 1.49 | – | 2.09+2.49 | 757 | 2.87 | 3.06 | – | 3.48+3.47 | 876 |
| `start_boat` | 0.61 | 2.07 | – | 1.63+3.21 | 117 | 1.16 | 2.67 | – | 2.08+3.70 | 296 |
| `start_race` | 0.64 | 1.25 | – | 1.46+2.70 | 303 | 2.10 | 2.08 | – | 2.69+8.12 | 414 |
| `show_players` | 0.64 | 0.68 | – | 1.16+1.73 | 159 | 1.34 | 1.67 | – | 1.81+2.16 | 318 |
| `show_worlds` | 0.77 | 1.88 | – | 2.25+2.50 | 391 | 1.39 | 3.05 | – | 3.63+2.65 | 550 |
| `show_sprites` | 0.13 | 0.08 | – | 0.35+0.87 | 5 | 0.14 | 0.27 | – | 0.51+0.70 | 12 |

**Ultra.** Milliseconds from picture to picture, the middle of the rounds (lowest to highest); *worst* is the longest time without a new picture in 3 s, the middle of the rounds.

| Game | WebGPU | worst | WebGL2 | worst | WebGL2 takes | pictures a second, WebGPU / WebGL2 |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| `start_tiles` | 0.45 (0.45 to 0.45) | 8.1 | 0.38 (0.37 to 0.39) | 7.0 | 0.84 times | 2227 / 2646 |
| `starter` | 2.32 (2.30 to 2.32) | 7.4 | 2.25 (2.25 to 2.25) | 8.0 | 0.97 times | 431 / 445 |
| `start_blocks` | 1.63 (1.63 to 1.64) | 6.9 | 1.82 (1.80 to 1.82) | 9.6 | **1.12 times** | 614 / 550 |
| `start_first` | 1.63 (1.63 to 1.63) | 7.6 | 1.85 (1.84 to 1.86) | 7.4 | **1.14 times** | 615 / 541 |
| `start_third` | 2.41 (2.41 to 2.43) | 7.9 | 3.48 (3.46 to 3.58) | 7.2 | **1.44 times** | 415 / 288 |
| `start_world` | 2.23 (2.20 to 2.23) | 8.8 | 3.31 (3.24 to 3.34) | 6.1 | **1.48 times** | 448 / 302 |
| `start_boat` | 2.84 (2.82 to 2.85) | 9.4 | 3.26 (3.25 to 3.27) | 8.7 | **1.15 times** | 352 / 307 |
| `start_race` | 2.29 (2.28 to 2.30) | 13.6 | 2.60 (2.56 to 2.83) | 7.2 | **1.13 times** | 436 / 384 |
| `show_players` | 1.36 (1.35 to 1.38) | 8.3 | 1.81 (1.80 to 1.83) | 4.8 | **1.33 times** | 734 / 552 |
| `show_worlds` | 2.30 (2.26 to 2.32) | 7.8 | 3.15 (3.14 to 3.17) | 9.4 | **1.37 times** | 434 / 318 |
| `show_sprites` | 0.44 (0.44 to 0.45) | 7.9 | 0.36 (0.36 to 0.36) | 6.0 | 0.82 times | 2283 / 2793 |

Where the time goes, Ultra: ms of the drawing thread in a picture (*thread*), ms by the card's own clock for one picture (*card*), what the picture loses at a sixteenth of the pixels (*pixels*), processor ms a picture in the page's process and in the browser's process for the card (*page+gpu*), and draws a picture.

| Game | WebGPU: thread | card | pixels | page+gpu | draws | WebGL2: thread | card | pixels | page+gpu | draws |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `start_tiles` | 0.20 | 0.10 | – | 0.41+0.81 | 5 | 0.20 | 0.27 | – | 0.54+0.71 | 12 |
| `starter` | 0.47 | 1.84 | – | 0.78+3.16 | 174 | 1.13 | 2.04 | – | 2.19+2.44 | 286 |
| `start_blocks` | 0.35 | 0.94 | – | 0.91+2.06 | 403 | 0.76 | 1.82 | – | 2.02+2.63 | 542 |
| `start_first` | 0.47 | 1.15 | – | 0.84+2.05 | 222 | 1.20 | 2.05 | – | 1.91+2.55 | 359 |
| `start_third` | 0.89 | 1.90 | – | 1.29+2.25 | 1087 | 3.07 | 3.64 | – | 3.62+3.88 | 1212 |
| `start_world` | 1.11 | 1.54 | – | 2.03+2.52 | 777 | 2.87 | 3.14 | – | 3.53+3.62 | 897 |
| `start_boat` | 0.66 | 2.25 | – | 1.71+2.99 | 118 | 1.24 | 2.83 | – | 2.22+4.29 | 297 |
| `start_race` | 0.65 | 1.70 | – | 1.50+3.12 | 305 | 2.13 | 2.50 | – | 2.64+4.39 | 411 |
| `show_players` | 0.65 | 0.75 | – | 1.19+1.84 | 180 | 1.39 | 1.73 | – | 1.86+2.22 | 338 |
| `show_worlds` | 0.77 | 1.88 | – | 2.28+2.52 | 390 | 1.38 | 3.05 | – | 3.55+2.63 | 550 |
| `show_sprites` | 0.13 | 0.08 | – | 0.34+0.87 | 5 | 0.14 | 0.27 | – | 0.51+0.69 | 12 |

**The start.** Seconds from opening the page until the game says it is ready, in a profile that has never seen it; the middle of all turns (lowest to highest).

| Game | WebGPU, High | WebGL2, High | WebGPU, Ultra | WebGL2, Ultra | WebGL2 takes (High) |
| --- | ---: | ---: | ---: | ---: | ---: |
| `start_tiles` | 1.0 (1.0 to 1.0) | 1.1 (1.1 to 1.2) | 1.0 (1.0 to 1.1) | 1.2 (1.1 to 1.2) | **1.1 times** |
| `starter` | 4.1 (4.0 to 4.1) | 12.6 (8.1 to 13.2) | 4.1 (4.0 to 4.2) | 12.6 (12.6 to 12.7) | **3.1 times** |
| `start_blocks` | 2.8 (2.8 to 2.9) | 9.7 (6.2 to 10.9) | 2.8 (2.8 to 2.9) | 10.4 (6.0 to 10.9) | **3.4 times** |
| `start_first` | 4.9 (4.9 to 4.9) | 10.3 (10.2 to 11.0) | 3.7 (3.7 to 4.2) | 10.9 (6.9 to 11.2) | **2.1 times** |
| `start_third` | 4.0 (3.5 to 4.0) | 9.7 (6.1 to 9.9) | 3.5 (3.4 to 3.5) | 10.5 (9.1 to 10.7) | **2.4 times** |
| `start_world` | 3.3 (3.2 to 3.3) | 9.7 (5.9 to 9.8) | 3.3 (3.3 to 3.3) | 9.6 (5.8 to 9.8) | **2.9 times** |
| `start_boat` | 5.8 (5.7 to 6.0) | 12.6 (11.5 to 22.0) | 5.7 (5.5 to 5.8) | 22.7 (22.4 to 22.8) | **2.1 times** |
| `start_race` | 4.6 (4.6 to 4.7) | 20.8 (10.6 to 20.8) | 4.7 (4.6 to 4.8) | 10.4 (10.3 to 10.5) | **4.5 times** |
| `show_players` | 3.4 (3.3 to 3.5) | 11.2 (10.8 to 11.5) | 3.4 (3.3 to 3.5) | 7.9 (7.6 to 10.8) | **3.3 times** |
| `show_worlds` | 1.1 (1.1 to 1.2) | 3.2 (3.1 to 3.2) | 1.1 (1.1 to 1.5) | 3.2 (3.2 to 3.2) | **2.8 times** |
| `show_sprites` | 1.0 (1.0 to 1.1) | 1.2 (1.1 to 1.2) | 1.0 (1.0 to 1.1) | 1.2 (1.2 to 1.2) | **1.2 times** |
<!-- end -->

Edge is the same engine as Chrome two versions back and says the same: no game's time from picture to picture differs by more than 6 % from Chrome's, in either way, at either quality. Its start is a little slower in both ways (WebGPU 1.1 to 5.8 s, WebGL2 3.2 to 20.8 s at High).

### Firefox

<!-- table: games --file games-firefox -->
### Firefox 162.0.1

WebGL2 draws through `ANGLE (NVIDIA, NVIDIA GeForce RTX 5080 (0x00002C02) Direct3D11 vs_5_0 ps_5_0, D3D11-32.0.16.2147)`; WebGPU is not there. Bones 4caacd93f, 1920x1080, NVIDIA GeForce RTX 5080, driver 621.47, Windows 10.0.19045. 3 rounds by turns. 22 turns are marked as disturbed (each row says by what): they stay in the file and count here only where the same turn has not been measured again (0 cells).

At the page's own pace: seconds until ready, pictures a second as the page drew them (bounded by how the browser composes, not by the card), ms of the drawing thread in a picture (middle, and the worst of 3 s), processor ms a picture in the page's process.

| Game | High: ready | pictures/s | thread | worst | page | Ultra: ready | pictures/s | thread | worst | page |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `start_tiles` | 1.4 | 108 | 0.76 (0.72 to 0.82) | 7.5 | 15.82 | 1.4 | 110 | 0.70 (0.68 to 0.78) | 7.6 | 16.16 |
| `starter` | 25.0 | 91 | 2.30 (2.24 to 2.42) | 9.7 | 15.81 | 25.0 | 92 | 2.42 (2.42 to 2.44) | 10.7 | 15.72 |
| `start_blocks` | 21.4 | 92 | 1.84 (1.84 to 1.94) | 12.0 | 15.38 | 21.4 | 88 | 1.90 (1.84 to 1.90) | 12.2 | 16.68 |
| `start_first` | 21.8 | 95 | 2.56 (2.52 to 2.56) | 9.4 | 15.72 | 21.9 | 96 | 2.58 (2.56 to 2.59) | 9.8 | 15.84 |
| `start_third` | 20.1 | 75 | 5.95 (5.92 to 6.09) | 11.9 | 17.70 | 20.1 | 72 | 6.14 (6.06 to 6.58) | 11.2 | 18.77 |
| `start_world` | 20.1 | 60 | 7.57 (7.50 to 10.45) | 30.4 | 21.31 | 20.1 | 63 | 7.86 (7.03 to 9.78) | 28.8 | 21.34 |
| `start_boat` | 35.1 | 75 | 3.32 (3.28 to 4.02) | 11.0 | 17.90 | 35.3 | 80 | 3.66 (3.61 to 4.30) | 12.6 | 16.73 |
| `start_race` | 28.9 | 83 | 3.72 (3.61 to 4.30) | 11.7 | 16.64 | 29.1 | 76 | 3.84 (3.82 to 4.24) | 13.0 | 18.66 |
| `show_players` | 21.7 | 95 | 3.30 (3.20 to 3.89) | 9.4 | 15.99 | 21.8 | 95 | 3.24 (3.14 to 4.11) | 10.5 | 15.78 |
| `show_worlds` | 17.6 | 81 | 3.00 (2.97 to 3.06) | 9.8 | 19.22 | 17.8 | 80 | 2.98 (2.96 to 3.01) | 9.7 | 19.53 |
| `show_sprites` | 1.4 | 105 | 0.73 (0.72 to 0.74) | 5.9 | 16.25 | 1.4 | 103 | 0.76 (0.69 to 0.76) | 5.8 | 16.84 |
<!-- end -->

**What Firefox's WebGL2 goes through:** the same as Chrome's, ANGLE on Direct3D 11 (its own build of it: the browser adds `D3D11-32.0.16.2147`, the driver's version, to the name). What differs is around it. Playwright's Firefox 162.0.1 without a window

- has **no WebGPU** (the page is told "WebGPU is disabled"), so nothing stands beside WebGL2 there; with a window on a hidden desktop it gave no WebGL either, and a window on the user's screen is not allowed here;
- has no `EXT_disjoint_timer_query_webgl2`, no `WEBGL_multi_draw`, no `KHR_parallel_shader_compile`: the card's clock cannot be read, and two of the ways to a faster WebGL2 do not exist there;
- starts no process for the card: the calls are carried out in its main process, which uses 7 to 13 ms of processor a picture, and the picture is put together on the processor. So it shows 60 to 110 pictures a second whatever the game, and **its time from picture to picture says nothing about Bones**.

What can be read there: **the thread needs 1.8 to 3 times Chrome's time for the same WebGL2 picture** in the 3D games (`start_world` 7.6 ms against 2.7, `start_third` 6.0 against 2.9) and 4 to 5.5 times in the two 2D games, and **the start takes 18 to 35 s** in a game with a world (`start_boat` 35 s, `start_race` 29 s). Every call costs more in Firefox, so the count of calls (below) weighs double there. `start_third` and `start_world` were ready after 20.0 or 20.1 s in every one of their turns, at both qualities, and every other game repeats its own time to a few tenths: that looks like waits which a clock ends, not work which ends when it is done. It was not looked into.

### Thread and card apart

<!-- table: split --file games-chrome -->
Chrome 161.0.8219.4, High; rounds: WebGPU 4, WebGPU on the page 3, WebGL2 3. Milliseconds a picture: from picture to picture (*frame*), of the drawing thread (*thread*), by the card's own clock (*card*), and of processor in the page's process and the browser's process for the card (*page+gpu*).

| Game | WebGPU: frame | thread | card | page+gpu | WebGPU on the page: frame | thread | card | page+gpu | WebGL2: frame | thread | card | page+gpu | thread, WebGL2 beside WebGPU on the page |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `start_tiles` | 0.45 | 0.18 | 0.10 | 0.40+0.85 | 0.40 | 0.18 | 0.10 | 0.49+0.82 | 0.38 | 0.20 | 0.28 | 0.54+0.73 | 1.1 times |
| `starter` | 1.86 | 0.44 | 1.46 | 0.73+2.26 | 1.81 | 0.46 | 1.45 | 0.87+2.00 | 1.83 | 1.04 | 2.03 | 1.83+2.42 | 2.3 times |
| `start_blocks` | 1.43 | 0.33 | 0.84 | 0.80+2.04 | 1.37 | 0.33 | 0.84 | 0.93+1.62 | 1.78 | 0.70 | 1.71 | 1.98+2.82 | 2.2 times |
| `start_first` | 1.52 | 0.42 | 0.91 | 0.78+2.02 | 1.47 | 0.45 | 0.91 | 0.90+1.73 | 1.91 | 1.12 | 1.94 | 1.92+2.68 | 2.5 times |
| `start_third` | 2.24 | 0.82 | 1.75 | 1.26+2.32 | 2.18 | 0.87 | 1.74 | 1.40+2.56 | 3.41 | 2.93 | 3.81 | 3.50+4.30 | 3.4 times |
| `start_world` | 2.14 | 1.05 | 1.50 | 2.00+2.39 | 2.01 | 1.10 | 1.49 | 2.17+2.44 | 3.20 | 2.70 | 3.13 | 3.39+3.90 | 2.5 times |
| `start_boat` | 2.59 | 0.56 | 2.06 | 1.65+3.12 | 2.58 | 0.61 | 2.07 | 1.74+3.13 | 3.16 | 1.14 | 2.65 | 2.09+3.94 | 1.9 times |
| `start_race` | 1.96 | 0.57 | 1.23 | 1.41+2.51 | 1.94 | 0.61 | 1.24 | 1.49+2.74 | 2.65 | 2.05 | 2.08 | 2.76+11.33 | 3.3 times |
| `show_players` | 1.25 | 0.59 | 0.68 | 1.07+1.77 | 1.16 | 0.59 | 0.68 | 1.21+1.68 | 1.78 | 1.28 | 1.65 | 1.84+2.37 | 2.2 times |
| `show_worlds` | 2.27 | 0.69 | 1.88 | 2.20+2.44 | 2.21 | 0.70 | 1.89 | 1.16+2.59 | 3.14 | 1.34 | 3.05 | 3.63+2.87 | 1.9 times |
| `show_sprites` | 0.45 | 0.13 | 0.08 | 0.34+0.90 | 0.37 | 0.13 | 0.08 | 0.44+0.71 | 0.38 | 0.14 | 0.28 | 0.54+0.75 | 1.1 times |
<!-- end -->

**The worker is not what makes WebGPU's thread quick.** WebGPU on the page's own thread needs the same thread time as in its worker (within 9 % in every game), and its pictures come no slower (the two 2D games are 11 and 18 % quicker on the page). The whole difference of the thread is the way to the API.

Where the page's thread spends a WebGL2 picture, by Chrome's own profiler:

<!-- run: gl/profiles.mjs -->
Chrome's own profiler, every 100 µs, over 3 s at the pace of the tables (161.0.8219.4); ms a picture on the page's thread. *the game* is its WebAssembly, *host* the engine's JavaScript between game and API (host.js), *webgl.js* the engine's own way from WebGPU's words to WebGL2's, *calls* the time inside the browser's functions of the API, *rest* is the browser between tasks, the measuring, and collecting garbage. In a turn that the card bounds (show_worlds) the rest also holds the measuring's waiting for the card. The profiler slows a picture by 2 to 7 %.

| Game | way | the game | host | webgl.js | calls | rest | all | calls into WebGL2 a picture |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `copies` | bones-gl | 0.02 | 0.02 | 0.03 | 0.06 | 0.39 | 0.52 | 275 |
| `crowd` | bones-gl | 0.31 | 0.03 | 0.02 | 0.10 | 0.81 | 1.27 | 529 |
| `glass` | classic | 0.00 | 0.00 | 0.00 | 0.40 | 2.22 | 2.62 | 6225 |
| `glass` | bones-gl | 0.06 | 0.08 | 2.34 | 0.96 | 0.74 | 4.17 | 9455 |
| `show_worlds` | WebGL2 | 0.32 | 0.10 | 0.67 | 0.39 | 1.46 | 2.94 | 4712 |
| `start_first` | WebGL2 | 0.14 | 0.05 | 0.61 | 0.58 | 0.53 | 1.92 | 3728 |
| `start_race` | WebGL2 | 1.07 | 0.07 | 0.67 | 0.53 | 0.45 | 2.78 | 4099 |
| `start_third` | WebGL2 | 0.64 | 0.11 | 1.78 | 0.82 | 0.51 | 3.86 | 9078 |
| `start_third` | WebGPU on the page | 0.59 | 0.08 | 0.00 | 0.06 | 0.32 | 1.05 | – |
| `start_world` | WebGL2 | 0.86 | 0.10 | 1.45 | 0.75 | 0.46 | 3.62 | 7934 |
| `starter` | WebGL2 | 0.22 | 0.05 | 0.54 | 0.48 | 0.48 | 1.77 | 3423 |
| `starter` | WebGPU on the page | 0.12 | 0.04 | 0.00 | 0.06 | 0.19 | 0.41 | – |
| `still` | classic+frozen | 0.00 | 0.00 | 0.00 | 0.06 | 0.44 | 0.50 | 399 |
| `still` | bones-gl | 0.11 | 0.04 | 0.03 | 0.04 | 0.26 | 0.48 | 432 |

The calls into WebGL2 that a picture makes most, and the functions of webgl.js with the most time of their own (ms a picture, with the line in engine/rhi/web/webgl.js):

| Game | calls a picture | most time in webgl.js |
| --- | --- | --- |
| `copies` | getSyncParameter 57, isContextLost 56, vertexAttribPointer 24, bindBuffer 19, bindTexture 16, activeTexture 15, bindFramebuffer 11, drawElementsInstanced 7, bindSampler 6 | ready:152 0.01, gl.<computed>:26 0.00, (anonymous):165 0.00, frame:101 0.00, (anonymous):177 0.00 |
| `crowd` | getSyncParameter 137, isContextLost 136, vertexAttribPointer 38, bindBuffer 36, bindTexture 23, bindSampler 22, activeTexture 20, drawElementsInstanced 12, bindFramebuffer 12 | ready:152 0.01, gl.<computed>:26 0.00, (anonymous):165 0.00 |
| `glass` | uniformMatrix4fv 2670, drawElements 926, uniformMatrix3fv 923, uniform3f 820, uniform2fv 811, getSyncParameter 14, isContextLost 13, useProgram 10, bindVertexArray 10 |  |
| `glass` | vertexAttribPointer 3260, bindBuffer 3254, drawElementsInstanced 927, uniform1ui 891, bindTexture 828, getSyncParameter 91, isContextLost 90, activeTexture 19, bindSampler 14 | ready:152 0.78, gl.<computed>:26 0.29, found:157 0.25, fit:110 0.22, (anonymous):165 0.15 |
| `show_worlds` | bindBuffer 705, vertexAttribPointer 490, drawElementsInstanced 399, viewport 327, depthRange 327, bindFramebuffer 326, uniform1ui 294, getSyncParameter 246, isContextLost 245 | ready:152 0.15, gl.<computed>:26 0.07, frame:101 0.07, (anonymous):165 0.06, found:157 0.04 |
| `start_first` | vertexAttribPointer 603, bindBuffer 533, uniform1ui 321, viewport 282, depthRange 282, drawElementsInstanced 205, bindFramebuffer 183, drawArraysInstanced 156, disable 147 | ready:152 0.17, gl.<computed>:26 0.08, (anonymous):165 0.05, found:157 0.03, frame:101 0.03 |
| `start_race` | bindBuffer 690, vertexAttribPointer 619, uniform1ui 371, drawElementsInstanced 308, viewport 289, depthRange 289, bindFramebuffer 180, disable 160, enable 160 | ready:152 0.19, gl.<computed>:26 0.06, (anonymous):165 0.05, found:157 0.04, frame:101 0.04 |
| `start_third` | vertexAttribPointer 2679, bindBuffer 1884, uniform1ui 1153, drawElementsInstanced 1038, viewport 280, depthRange 280, bindFramebuffer 178, disable 175, enable 175 | ready:152 0.53, gl.<computed>:26 0.30, (anonymous):165 0.19, found:157 0.09, (anonymous):177 0.08 |
| `start_world` | vertexAttribPointer 2391, bindBuffer 1654, uniform1ui 828, drawElementsInstanced 734, viewport 283, depthRange 283, vertexAttribIPointer 239, bindFramebuffer 179, bindTexture 153 | ready:152 0.39, gl.<computed>:26 0.27, (anonymous):165 0.16, found:157 0.08, (anonymous):177 0.08 |
| `starter` | bindBuffer 475, vertexAttribPointer 316, viewport 309, depthRange 309, bindFramebuffer 190, uniform1ui 187, drawArraysInstanced 162, disable 153, enable 153 | ready:152 0.16, (anonymous):180 0.05, frame:101 0.05, pass:146 0.03, gl.<computed>:26 0.03 |
| `still` | bindVertexArray 111, drawElementsInstanced 107, uniformMatrix4fv 33, getSyncParameter 28, isContextLost 27, uniform3f 24, uniform2fv 17, uniform1f 16, useProgram 9 |  |
| `still` | vertexAttribPointer 104, bindBuffer 78, drawElementsInstanced 40, uniform1ui 38, bindTexture 32, getSyncParameter 26, isContextLost 25, bindFramebuffer 11, activeTexture 9 | ready:152 0.01, gl.<computed>:26 0.00, (anonymous):165 0.00, found:157 0.00, beginRenderPass:177 0.00 |
<!-- end -->

Where the card spends a picture, pass by pass:

<!-- run: gl/passtable.mjs -->
The card's time of one picture by its passes, ms: a clock of the card round every pass (`node gl/passes.mjs`; in WebGL2 a query round everything between two changes of the framebuffer, which itself costs a little, so the sum can exceed the one clock round the whole picture that the tables use). *scene* is every pass at the size of the window, *shadow maps* the square passes of 512 and more, *one texel* a pass that draws at 1x1, *copies* passes that only copy a picture, *rest* all the small passes, and in WebGPU its compute passes. 
| Picture | way | passes | all | scene | shadow maps | one texel | copies | rest (passes) | 
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `start_third` | WebGPU | 20 | 1.74 | 1.18 | 0.19 | – | – | 0.37 (7) |
|  | WebGL2 | 171 | 4.22 | 2.03 | 0.46 | 0.23 | 0.24 | 1.25 (150) |
| copies (Bones) | WebGPU | 4 | 1.42 | 1.42 | – | – | – | – (0) |
|  | WebGL2 | 9 | 2.46 | 2.41 | 0.01 | – | 0.03 | – (3) |
| crowd (Bones) | WebGPU | 5 | 0.68 | 0.41 | 0.26 | – | – | – (0) |
|  | WebGL2 | 10 | 1.35 | 0.88 | 0.31 | – | 0.16 | – (3) |
| crowd (three.js, classic+baked+frozen) | WebGL2 | 4 | 1.24 | 0.64 | 0.59 | – | – | – (0) |
| glass (Bones) | WebGL2 | 9 | 1.83 | 1.58 | 0.08 | – | 0.18 | – (3) |
| glass (three.js, classic) | WebGL2 | 4 | 1.06 | 0.97 | 0.09 | – | – | – (0) |
| `show_players` | WebGPU | 15 | 0.68 | 0.43 | – | – | – | 0.24 (8) |
|  | WebGL2 | 157 | 2.79 | 1.23 | 0.10 | 0.62 | 0.23 | 0.62 (143) |
| `show_worlds` | WebGPU | 31 | 1.83 | 1.31 | 0.03 | – | – | 0.48 (16) |
|  | WebGL2 | 290 | 3.72 | 1.23 | 0.06 | 0.23 | 0.31 | 1.89 (237) |
| `starter` | WebGPU | 21 | 1.44 | 0.78 | 0.21 | – | – | 0.45 (12) |
|  | WebGL2 | 175 | 2.00 | 0.60 | 0.20 | 0.63 | 0.23 | 0.33 (160) |
| `start_boat` | WebGPU | 30 | 2.07 | 1.33 | 0.07 | – | – | 0.67 (19) |
|  | WebGL2 | 245 | 2.75 | 1.10 | 0.22 | 0.63 | 0.24 | 0.55 (211) |
| `start_race` | WebGPU | 21 | 1.48 | 0.80 | 0.21 | – | – | 0.48 (12) |
|  | WebGL2 | 160 | 2.62 | 0.93 | 0.24 | 0.62 | 0.24 | 0.60 (143) |
| `start_world` | WebGPU | 31 | 1.49 | 0.92 | 0.10 | – | – | 0.47 (16) |
|  | WebGL2 | 164 | 3.43 | 1.57 | 0.50 | 0.62 | 0.31 | 0.43 (144) |
| still (Bones) | WebGPU | 4 | 0.32 | 0.28 | 0.04 | – | – | – (0) |
|  | WebGL2 | 9 | 1.45 | 1.22 | 0.06 | – | 0.18 | – (3) |
| still (three.js, classic+frozen) | WebGL2 | 3 | 0.97 | 0.86 | 0.11 | – | – | – (0) |
<!-- end -->

What the one texel is: `expose` of `engine/gfx/twins.blood`. Without compute shaders only such work runs in which every invocation writes one texel, so the exposure's histogram, which in WebGPU many invocations fill together, is here one pixel shader that reads the picture at 64 by 36 places into 128 bins by itself.

- **The thread needs 1.9 to 3.4 times as long in WebGL2** as WebGPU on the same thread. In `start_third`, `start_world`, `start_race` and `show_players` the thread is what bounds the picture (thread 2.9 ms of a picture of 3.4 in `start_third`).
- **Most of it is the engine's own JavaScript, not the browser.** In `start_third` 1.78 ms a picture is spent in `webgl.js` itself and 0.82 ms inside the browser's WebGL2 functions; with WebGPU on the page the calls take 0.06 ms. The game's own work is the same in both (0.64 and 0.59 ms).
- **8 to 12 calls into WebGL2 for every draw.** `start_third` makes 9,078 calls for 1,038 draws: for each draw 2.6 `vertexAttribPointer`, 1.8 `bindBuffer` and 1.1 `uniform1ui`. There are no vertex array objects: one is bound for good and every draw describes its buffers anew (`ready`, line 152, is the function with the most time of its own in every game).
- **The card's own clock says 1.3 to 2.4 times as long** in the 3D games though the pixels cost no more: at a sixteenth of the pixels WebGL2 loses less of its time than WebGPU does. A WebGL2 picture has 150 to 290 passes where WebGPU has 15 to 31: what WebGPU computes is played in WebGL2 as pictures, one for each layer, and each brings its own `bindFramebuffer`, `viewport` and `depthRange` (180 to 330 of each a picture). The table of passes above says which of them the card feels: one texel for the exposure, the copy onto the canvas, and in some games the passes that stand for compute (gap 3 in section 4 has the numbers).
- **Reading back halts the thread.** Chrome's trace of `start_race` in WebGL2 (`node gl/trace.mjs games start_race webgl2 --sum 1`) shows `readPixels` 52 times a second, each waiting 2.9 ms for the card: 150 ms of every second of the page's thread, 0.42 ms a picture of its 2.03. The browser's process for the card uses 10 ms of processor a picture in that game, where every other game has 2.4 to 4.3; Chrome's own threads there account for 2 ms of it, the rest is in threads it does not trace (the driver's).
- **The start takes 2.3 to 3.3 times as long in WebGL2** in every game with a world: 6 to 12 s where WebGPU needs 2 to 5 s (`show_worlds` 3.1 against 1.0 s), and single turns up to 17 s (`start_race`), at Ultra 18.5 s (`start_boat`). WebGL2's start scatters from turn to turn (`start_blocks` 5.9 to 9.5 s), WebGPU's does not. Every turn here is a first visit, with empty stores of compiled shaders, so this is what a new player waits. (v09/gl-start looks into why.)
- Nothing is lost in `start_tiles`, `show_sprites` and `starter`: the 2D games are 15 % quicker in WebGL2, and `starter` is bound by its pixels in both (and draws no grass in WebGL2).

## 2. Beside three.js in WebGL2

Eight small scenes whose twins exist in versus (`stress/`): Bones on WebGPU (`bones`) and on WebGL2 (`bones-gl`); three.js r188 with its `WebGPURenderer` on WebGPU (`three`) and on its WebGL2 backend (`three-gl`, `forceWebGL`), and with its classic `WebGLRenderer` (`classic`, the scenes are in `gl/classic/`). three.js has every quick way it offers, each in a row of its own so that its best one is in the table: `BatchedMesh` for many kinds (`+batch`), its people's bones baked into a texture (`+baked`), no sorting where nothing blends (`+direct`), fixed pipelines (`+fixed`), frozen matrices of what never moves (`+frozen`). The first calm round measured all of them; the later rounds measure Bones and three.js' quickest WebGL2 ways. The scenes for the task's words: copies (instanced copies), kinds, still and moving (many different things), crowd (skinned people), lights (lamps), glass, sprites; shadows are in copies, crowd and still, and apart below.

<!-- table: stress --file stress -->
### Chrome 161.0.8219.4

WebGL2 through `ANGLE (NVIDIA, NVIDIA GeForce RTX 5080 (0x00002C02) Direct3D11 vs_5_0 ps_5_0, D3D11)`. Bones 60f5df6d7, three.js 0.188.0, 1920x1080. Milliseconds from picture to picture (lowest to highest of the rounds); thread, and card by its own clock; draws a picture. 48 turns are marked as disturbed (each row says by what): they stay in the file and count here only where the same turn has not been measured again (0 cells).

**copies**, 100000

| Who draws | frame | thread | card | pixels | page+gpu | draws | beside Bones on WebGL2 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| bones | 1.89 (1.83 to 1.89) | 0.57 | 1.43 | 0.81 | 0.92+0.94 | 9 | 0.74 of its time |
| bones-gl | 2.56 (2.54 to 2.63) | 0.52 | 2.92 | 0.90 | 2.94+1.08 | 9 |  |
| three | 7.92 | 0.27 | 7.75 | 0.69 | 0.89+5.76 | 10 | 3.10 of its time |
| three-gl | 7.33 | 0.17 | 7.83 | 0.62 | 7.85+1.86 | 10 | 2.87 of its time |
| three-gl+direct+fixed+frozen | 6.72 (6.71 to 6.73) | 0.14 | 7.01 | 0.25 | 7.21+1.39 | 9 | 2.63 of its time |
| classic | 8.01 | 0.08 | 8.39 | 0.58 | 8.54+1.34 | 9 | 3.13 of its time |
| classic+frozen | 7.99 (7.98 to 7.99) | 0.09 | 8.27 | 0.51 | 8.48+1.39 | 8 | 3.12 of its time |

**kinds**, 4000

| Who draws | frame | thread | card | pixels | page+gpu | draws | beside Bones on WebGL2 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| bones | 0.73 (0.73 to 0.73) | 0.42 | 0.36 | 0.18 | 0.63+1.02 | 168 | 0.86 of its time |
| bones-gl | 0.84 (0.84 to 0.84) | 0.56 | 0.83 | 0.16 | 1.06+1.05 | 168 |  |
| three+batch | 1.64 | 1.38 | 0.41 | 0.00 | 1.72+2.83 | 6097 | 1.94 of its time |
| three-gl+batch | 1.49 | 1.14 | 1.17 | 0.03 | 1.78+3.05 | 10 | 1.76 of its time |
| three-gl+batch+direct+frozen | 1.46 (1.46 to 1.47) | 1.09 | 1.19 | 0.02 | 1.73+2.95 | 9 | 1.73 of its time |
| classic+batch | 1.52 | 0.81 | 1.20 | 0.02 | 1.88+3.13 | 8 | 1.80 of its time |
| classic+batch+frozen | 1.51 (1.51 to 1.52) | 0.82 | 1.20 | 0.02 | 1.85+3.09 | 9 | 1.79 of its time |

**crowd**, 1000

| Who draws | frame | thread | card | pixels | page+gpu | draws | beside Bones on WebGL2 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| bones | 1.07 (1.06 to 1.07) | 0.48 | 0.67 | 0.39 | 0.95+1.33 | 15 | 0.77 of its time |
| bones-gl | 1.39 (1.39 to 1.39) | 0.48 | 1.51 | 0.42 | 1.94+0.99 | 15 |  |
| three+baked | 1.30 | 0.21 | 0.90 | 0.24 | 0.66+1.52 | 10 | 0.94 of its time |
| three-gl+baked | 1.56 | 0.14 | 1.55 | 0.31 | 1.87+1.16 | 10 | 1.12 of its time |
| three-gl+baked+direct+frozen | 1.32 (1.32 to 1.35) | 0.12 | 1.35 | 0.11 | 1.63+0.93 | 9 | 0.95 of its time |
| classic+baked | 1.24 | 0.06 | 1.23 | 0.22 | 1.55+0.91 | 9 | 0.89 of its time |
| classic+baked+frozen | 1.23 (1.23 to 1.24) | 0.06 | 1.22 | 0.21 | 1.53+0.89 | 9 | 0.89 of its time |

**lights**, 500

| Who draws | frame | thread | card | pixels | page+gpu | draws | beside Bones on WebGL2 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| bones | 1.57 (1.56 to 1.57) | 0.30 | 1.01 | 0.73 | 0.58+1.28 | 24 | 0.85 of its time |
| bones-gl | 1.85 (1.85 to 1.89) | 0.28 | 2.11 | 0.57 | 2.17+1.04 | 23 |  |
| three | 2.11 | 0.60 | 1.30 | 1.22 | 1.14+1.66 | 12 | 1.14 of its time |
| three-gl | 5.45 | 0.52 | 5.48 | 1.56 | 6.17+1.47 | 13 | 2.94 of its time |
| three-gl+direct+fixed+frozen | 5.14 (5.11 to 5.16) | 0.47 | 5.18 | 1.42 | 5.81+1.36 | 12 | 2.78 of its time |

**glass**, 400

| Who draws | frame | thread | card | pixels | page+gpu | draws | beside Bones on WebGL2 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| bones | 1.87 (1.87 to 1.88) | 0.38 | 1.46 | 1.20 | 0.65+1.64 | 374 | 0.93 of its time |
| bones-gl | 2.00 (2.00 to 2.04) | 1.38 | 1.90 | 0.03 | 2.28+3.84 | 374 |  |
| three | 2.10 | 1.01 | 1.56 | 0.94 | 1.49+2.39 | 377 | 1.05 of its time |
| three-gl | 1.25 | 1.10 | 1.41 | 0.00 | 1.49+1.79 | 376 | 0.63 of its time |
| three-gl+fixed+frozen | 1.23 (1.22 to 1.24) | 1.03 | 1.43 | 0.03 | 1.46+1.74 | 376 | 0.61 of its time |
| classic | 1.25 | 0.98 | 1.32 | 0.07 | 1.44+1.31 | 375 | 0.62 of its time |
| classic+frozen | 1.25 (1.24 to 1.25) | 0.95 | 1.33 | 0.09 | 1.45+1.30 | 375 | 0.62 of its time |

**sprites**, 50000

| Who draws | frame | thread | card | pixels | page+gpu | draws | beside Bones on WebGL2 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| bones | 0.95 (0.94 to 0.96) | 0.80 | 0.24 | 0.01 | 2.36+0.77 | 3 | 1.20 of its time |
| bones-gl | 0.80 (0.78 to 0.80) | 0.63 | 0.46 | 0.00 | 2.30+0.70 | 3 |  |
| three | 2.36 | 2.17 | 0.34 | 0.00 | 2.54+0.92 | 2 | 2.97 of its time |
| three-gl | 2.07 (2.07 to 2.09) | 1.86 | 0.55 | 0.00 | 2.31+0.90 | 2 | 2.60 of its time |
| classic | 2.05 (2.03 to 2.05) | 1.85 | 0.23 | 0.00 | 2.27+0.86 | 1 | 2.58 of its time |

**still**, 40000

| Who draws | frame | thread | card | pixels | page+gpu | draws | beside Bones on WebGL2 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| bones | 0.70 (0.69 to 0.70) | 0.45 | 0.41 | 0.04 | 0.68+0.99 | 77 | 0.58 of its time |
| bones-gl | 1.19 (1.15 to 1.20) | 0.55 | 1.49 | 0.21 | 1.44+1.14 | 77 |  |
| three | 1.76 (1.74 to 1.77) | 1.63 | 0.60 | 0.00 | 2.06+1.74 | 696 | 1.47 of its time |
| three-gl | 1.84 | 1.70 | 1.25 | 0.00 | 2.11+2.03 | 704 | 1.54 of its time |
| three-gl+direct+fixed+frozen | 1.68 (1.67 to 1.69) | 1.55 | 1.05 | 0.00 | 1.92+1.96 | 731 | 1.41 of its time |
| classic | 1.08 | 0.93 | 1.01 | 0.00 | 1.28+1.49 | 699 | 0.90 of its time |
| classic+frozen | 1.03 (1.00 to 1.06) | 0.89 | 0.98 | 0.00 | 1.24+1.47 | 699 | 0.87 of its time |

**moving**, 20000

| Who draws | frame | thread | card | pixels | page+gpu | draws | beside Bones on WebGL2 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| bones | 1.69 (1.66 to 1.73) | 1.51 | 0.85 | 0.02 | 4.14+0.99 | 9 | 0.97 of its time |
| bones-gl | 1.73 (1.70 to 1.79) | 1.31 | 1.94 | 0.23 | 4.36+1.14 | 9 |  |
| three | 3.62 (3.59 to 3.65) | 3.41 | 1.92 | 0.00 | 3.90+1.35 | 9 | 2.09 of its time |
| three-gl | 3.04 | 2.83 | 2.04 | 0.00 | 3.34+1.07 | 9 | 1.76 of its time |
| three-gl+direct+frozen | 3.01 (2.97 to 3.02) | 2.88 | 1.79 | 0.00 | 3.29+1.02 | 8 | 1.73 of its time |
| classic | 2.94 | 2.73 | 2.13 | 0.00 | 3.22+1.04 | 8 | 1.69 of its time |
| classic+frozen | 2.94 (2.93 to 2.95) | 2.75 | 2.13 | 0.00 | 3.21+1.02 | 8 | 1.70 of its time |
<!-- end -->

**Bones' WebGL2 beside three.js' quickest WebGL2 way** (the middle of three rounds; which of three.js' ways is quickest differs by scene):

| Scene | Bones, WebGPU | Bones, WebGL2 | three.js' quickest WebGL2 way | Bones' WebGL2 takes |
| --- | ---: | ---: | --- | ---: |
| copies, 100,000 | 1.89 | 2.56 | 6.72, `WebGPURenderer` on WebGL2, direct, fixed, frozen | **0.38 times** |
| lights, 500 lamps | 1.57 | 1.85 | 5.14, `WebGPURenderer` on WebGL2 (the classic one cannot: 500 lamps are more uniforms than a shader may have) | **0.36 times** |
| sprites, 50,000 | 0.95 | 0.80 | 2.05, classic | **0.39 times** |
| kinds, 4,000 | 0.73 | 0.84 | 1.46, `WebGPURenderer` on WebGL2 with `BatchedMesh` | **0.58 times** |
| moving, 20,000 | 1.69 | 1.73 | 2.94, classic | **0.59 times** |
| crowd, 1,000 people | 1.07 | 1.39 | 1.23, classic, bones baked | 1.12 times (slower) |
| still, 40,000 | 0.70 | 1.19 | 1.03, classic, frozen | 1.15 times (slower) |
| glass, 400 panes | 1.87 | 2.00 | 1.23, either renderer | **1.63 times (slower)** |

- **In five of eight scenes Bones' WebGL2 is far ahead of three.js'** (1.7 to 2.8 times as quick), and in sprites it is quicker than Bones' own WebGPU.
- **Glass is the one clear loss**, and it is the calls: 375 draws that cannot be gathered, where each draw costs Bones 3.7 µs on the page's thread and three.js 2.5 to 2.7. The profiler on the same scene with 925 panes: Bones makes 10.2 calls into WebGL2 a draw, of them 3.5 `vertexAttribPointer` and 3.5 `bindBuffer`, and spends 0.96 ms a picture inside the calls and 2.3 ms in `webgl.js` itself; three.js' classic renderer makes 6.7 calls a draw, none of them for a buffer (it binds a vertex array object 9.5 times in the whole picture), and spends 0.40 ms inside the calls and 1.8 ms in its own code. Chrome's trace of that scene: the main thread of the browser's process for the card works 955 ms of a second for Bones (4.4 ms a picture) and 393 ms for three.js (1.0 ms a picture); for Bones it is that thread which bounds the picture. On WebGPU the same scene costs Bones 0.38 ms of thread.
- **Still and crowd are lost on the card, not the thread**: Bones' thread is the quicker one in still (0.55 against 0.89 ms), but its picture needs 1.5 ms of the card where three.js' classic renderer needs 1.0 (still) and 1.2 (crowd). Bones' own WebGPU needs 0.4 and 0.7 ms for the same pictures. Pass by pass (the table of passes in section 1): it is the scene pass itself. In still it takes the card 1.22 ms in Bones' WebGL2, 0.86 ms in three.js' classic renderer and 0.28 ms in Bones' WebGPU; in copies 2.41 ms against WebGPU's 1.42; in crowd 0.88 against 0.41 (three.js 0.64, and 0.59 more for its shadow maps where Bones needs 0.31). So with very many things Bones' WebGPU does not send to the card what its WebGL2 sends (what is left out is decided by compute, which WebGL2 has not), and Bones' WebGL2 then adds a copy onto the canvas of 0.2 ms that three.js does not make.
- Between three.js' own two renderers on WebGL2 there is no clear winner: the classic one is quicker in still (1.03 against 1.68) and crowd (1.23 against 1.34), the new one in copies (6.72 against 7.99); in the rest they are within 8 %.

**Shadows.** The same three scenes with `CAST=0`: after the first pictures no shadow map of the sun is drawn any more, while every pixel still reads them. What a picture loses against the table above is what drawing the maps costs. One round.

| Scene | who | with | maps not drawn | drawing the maps costs |
| --- | --- | ---: | ---: | ---: |
| copies | Bones, WebGPU | 1.89 | 1.82 | nothing (under 8 %) |
| | Bones, WebGL2 | 2.56 | 2.64 | nothing |
| | three.js, `WebGPURenderer` on WebGL2 | 7.33 | 2.90 | 4.4 ms |
| | three.js, classic, frozen | 7.99 | 3.49 | 4.5 ms |
| crowd | Bones, WebGPU | 1.07 | 0.75 | 0.3 ms |
| | Bones, WebGL2 | 1.39 | 1.14 | 0.25 ms |
| | three.js, `WebGPURenderer` on WebGL2, baked | 1.56 | 0.81 | 0.75 ms |
| | three.js, classic, baked, frozen | 1.23 | 0.69 | 0.55 ms |
| still | Bones, WebGPU | 0.70 | 0.63 | 0.06 ms |
| | Bones, WebGL2 | 1.19 | 1.09 | 0.1 ms |
| | three.js, `WebGPURenderer` on WebGL2 | 1.84 | 0.98 | 0.9 ms |
| | three.js, classic, frozen | 1.03 | 0.64 | 0.4 ms |

- **Bones' shadows cost next to nothing on either API**: a map that would show the same again is not drawn again (`docs/GUIDES.md`). three.js' cost 0.4 to 4.5 ms a picture: its twins draw the two near maps in every picture and the two far ones by turns, as `stress/NOTES.md` set it. Bones' lead over three.js' WebGL2 in copies is its shadows: with no map drawn three.js is at 2.90 ms beside Bones' 2.64. Whether three.js could be told by hand to leave maps undrawn in these scenes was not tried; its rows here show what it would gain if it could.
- **Take the shadows away and three.js' WebGL2 is well ahead in crowd and still**: 0.69 against 1.14 ms, and 0.64 against 1.09 (Bones takes 1.65 and 1.7 times its time). What is left of Bones' WebGL2 picture then is time on the card that three.js does not spend and Bones' own WebGPU does not spend either: by the card's clock 1.24 against 0.54 ms in crowd (WebGPU 0.40), 1.58 against 0.80 in still (WebGPU 0.38), 3.01 against 2.76 in copies (WebGPU 1.43). So about a millisecond of every WebGL2 picture of Bones goes to the card for something other than the scene and its shadows. Which passes take it was not measured; it needs a clock around each pass.

The full rows of the scenes with shadow maps not drawn:

<!-- table: stress --file stress-cast -->
### Chrome 161.0.8219.4

WebGL2 through `ANGLE (NVIDIA, NVIDIA GeForce RTX 5080 (0x00002C02) Direct3D11 vs_5_0 ps_5_0, D3D11)`. Bones 60f5df6d7, three.js 0.188.0, 1920x1080. Milliseconds from picture to picture (lowest to highest of the rounds); thread, and card by its own clock; draws a picture.

**copies**, 100000

| Who draws | frame | thread | card | pixels | page+gpu | draws | beside Bones on WebGL2 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| bones | 1.82 | 0.45 | 1.43 | 0.78 | 0.76+0.91 | 7 | 0.69 of its time |
| bones-gl | 2.64 | 0.38 | 3.01 | 0.97 | 3.02+0.99 | 7 |  |
| three-gl | 2.90 | 0.10 | 2.76 | 0.78 | 3.25+1.06 | 4 | 1.10 of its time |
| classic+frozen | 3.49 | 0.04 | 3.38 | 0.71 | 3.83+1.05 | 3 | 1.32 of its time |

**crowd**, 1000

| Who draws | frame | thread | card | pixels | page+gpu | draws | beside Bones on WebGL2 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| bones | 0.75 | 0.45 | 0.40 | 0.15 | 0.86+0.95 | 5 | 0.66 of its time |
| bones-gl | 1.14 | 0.43 | 1.24 | 0.40 | 1.59+0.86 | 5 |  |
| three-gl+baked | 0.81 | 0.09 | 0.74 | 0.31 | 1.07+0.78 | 4 | 0.71 of its time |
| classic+baked+frozen | 0.69 | 0.04 | 0.54 | 0.20 | 0.92+0.72 | 3 | 0.60 of its time |

**still**, 40000

| Who draws | frame | thread | card | pixels | page+gpu | draws | beside Bones on WebGL2 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| bones | 0.63 | 0.28 | 0.38 | 0.11 | 0.52+0.99 | 49 | 0.58 of its time |
| bones-gl | 1.09 | 0.33 | 1.58 | 0.17 | 1.38+0.98 | 49 |  |
| three-gl | 0.98 | 0.81 | 0.78 | 0.00 | 1.19+1.31 | 496 | 0.90 of its time |
| classic+frozen | 0.64 | 0.46 | 0.80 | 0.00 | 0.83+1.07 | 496 | 0.59 of its time |
<!-- end -->

**Dogfight's three.js side was never ready with WebGL because it is written not to be.** Its `main.js` shows "This game needs a browser with WebGPU." when asked for `renderer=webgl` and then waits forever: the twin has about a hundred compute pipelines, which three.js does not have on WebGL2 (`demos/dogfight/NOTES.md` in versus). There is no three.js WebGL dogfight to compare with; it is left.

## 3. Who has no WebGPU

All three sources were read on 27 December 2026.

**Web3D Survey** (web3dsurvey.com, reports of real browsers that visited pages carrying its script; as shown that day): WebGPU with a working adapter in **79.88 %** of reports, WebGL2 in **97.72 %**.

| Has WebGPU | by system | | by browser | |
| --- | --- | ---: | --- | ---: |
| | Windows | 83.86 % | Chrome | 78.55 % |
| | Android | 75.52 % | Edge | 93.28 % |
| | iOS | 88.38 % | Safari | 82.56 % |
| | macOS | 90.70 % | Firefox | 65.85 % |
| | Linux | 15.09 % | Samsung Internet | 76.66 % |
| | ChromeOS | 93.77 % | Opera | 89.14 % |

WebGL2 by system: Android 99.2 %, Windows 99.02 %, iOS 98.4 %, macOS 96.26 %, Linux 88.65 %. In 8.36 % of the reports WebGL2 "may run with reduced performance" (no card behind it). What a faster WebGL2 way could lean on, as a share of the WebGL2 reports: `WEBGL_multi_draw` 93.49 %, `EXT_color_buffer_half_float` 92.87 %, S3TC textures 86.66 %, `KHR_parallel_shader_compile` 73.35 %, `EXT_disjoint_timer_query_webgl2` 60.91 %, ASTC 49.06 %, ETC 48.65 %.

**caniuse** (its data file last changed 15 December 2026): WebGPU full in 86.74 % of use, in part in 3.25 %; WebGL2 in 97.26 %. In part: Firefox (Windows, and macOS 26 on Apple's chips; not Linux, not Android), Safari only from macOS and iOS 26. Firefox for Android: no. It lists Samsung Internet as without, which the survey's 76.66 % contradicts; the survey counts what really ran.

**StatCounter**, November 2026, all devices, the world: Chrome 69.6 %, Safari 16.24 %, Edge 5.02 %, Firefox 2.48 %, Samsung Internet 2.01 %, Opera 1.8 %. Systems: Android 45.15 %, Windows 27.98 %, iOS 17.97 %, macOS 5.93 %, Linux 2.26 %, ChromeOS 0.66 %. Of iOS 74.7 % is version 26 or newer; of Android 87.7 % is version 12 or newer.

**Put together** (system's share of page views times the survey's lack of WebGPU there; a rough figure, since the survey's visitors are not the world's): **about one page view in five has no WebGPU**, and WebGL2 would reach nearly all of them.

| Without WebGPU | of all page views | of those without | what their WebGL2 goes through |
| --- | ---: | ---: | --- |
| Android | 11.1 % | 55 % | the phone's own OpenGL ES or Vulkan (ANGLE in Chrome), on Mali, Adreno, PowerVR |
| Windows | 4.5 % | 22 % | ANGLE on Direct3D 11, as measured here: old cards, blocked drivers, Firefox before 141 |
| iOS | 2.1 % | 10 % | ANGLE on Metal; every iPhone before iOS 26 |
| Linux | 1.9 % | 10 % | OpenGL or Vulkan; nearly all of Linux |
| macOS | 0.6 % | 3 % | ANGLE on Metal; Safari before 26, Firefox on Intel |

**Which gain reaches whom.** What is measured here is the Windows quarter of them, on a far faster card than they have. Four kinds of gain:

- *Fewer calls and less work on the page's thread* (gap 2) reaches all of them, and the phones most: their processors are several times slower than this one, and the thread is what bounds a picture there long before this card would. Firefox' users gain double, since the same picture costs the thread two to three times as much there.
- *A shorter start* (gap 1) reaches all of them too. Shaders compiled aside (`KHR_parallel_shader_compile`) exist in 73 % of the WebGL2 reports and not in Firefox, so a start that only leans on that leaves Firefox at its 20 to 35 s.
- *Less time on the card that is not pixels* (gap 3) was measured for Windows only; on Android and iOS the calls go another way and nothing here says what they cost there. Fewer passes helps tile-based phone cards more than this one, since every change of target costs them a store and a load.
- *Fewer pixels shaded* (shadows, passes over the whole picture) counts little on an RTX 5080 and most on phones and on the built-in cards of old laptops. This machine cannot show it; it needs a phone or a weak card.
- Ways that need an extension reach only its share: many draws in one call (`WEBGL_multi_draw`) 93 % but not Firefox.

## 4. The five largest gaps, and a goal

Ordered by what a player without WebGPU loses to them. Each says where it was seen, how large it is, and what would show it closed.

**1. The start.** In the nine games with a world a first visit in Chrome is ready after 3.1 to 11.9 s in WebGL2 where WebGPU needs 1.0 to 5.0 s: 2.3 to 3.3 times as long at High, up to 18.5 s at Ultra (`start_boat`), and the time scatters from turn to turn far more than WebGPU's (`start_race` 10.3 to 17.3 s). Edge: 3.2 to 20.8 s against 1.1 to 5.8 s, 2.1 to 4.5 times. Firefox: 18 to 35 s. The two 2D games start in a second either way. Nothing else in this page costs a player ten seconds. Closed when the *start* table says so.

**2. The page's thread.** WebGL2 needs 1.9 to 3.4 times the thread time of WebGPU on the same thread (0.7 to 2.9 ms against 0.3 to 1.1), and it is the thread that also runs the game. It bounds the picture in `start_third`, `start_world`, `start_race` and `show_players`, the four games that lose most (1.35 to 1.51 times). The profiler puts more of it in the engine's own `webgl.js` (0.5 to 1.8 ms a picture) than inside the browser's calls (0.4 to 0.8 ms): no vertex array objects, so every draw describes its buffers anew; 8 to 12 calls a draw; state looked up by name for every draw (`ready`, `found`, `fit`, and the guard at line 26). The count of calls is paid a second time in the browser's process for the card, which must carry each of them out: in the glass scene with 925 panes its main thread works 955 ms of every second for Bones (4.4 ms a picture) and 393 ms for three.js (1.0 ms a picture), and it, not the page, is then what bounds the picture. The glass scene is this gap alone. In Firefox the same picture costs the thread 1.8 to 3 times as much again, and on a phone the processor is several times slower: there this gap is the whole picture. Closed when the *split* table shows WebGL2's thread within 1.5 times WebGPU's on the page, and the profile's count of calls a draw has fallen.

**3. The card's time.** By the card's own clock a WebGL2 picture takes 1.3 to 2.4 times WebGPU's in the 3D games (`show_players` 0.68 and 1.65 ms, `start_third` 1.74 and 3.75), yet it loses less to pixels. It bounds `start_boat` and `show_worlds`. The table of passes in section 1 says where it goes; it was made twice, and what both makings show is this. **One texel** that works out the exposure by 2,304 reads in a single pixel shader: 0.23 or 0.62 ms in every 3D game (the same game shows either, by the picture), up to a fifth of the card's time. **The copy onto the canvas**, 0.16 to 0.24 ms at the end of every picture (WebGPU draws into the canvas' own texture and copies nothing; three.js' classic renderer draws straight into the canvas). The **passes that stand for compute**: in most games they cost what the compute costs, in `start_third` and `show_worlds` three to four times as much (1.25 and 1.89 ms against 0.37 and 0.48). **Shadow maps**: 0.5 to 1.1 ms against 0.10 in `start_world`, 0.46 against 0.19 in `start_third`, level elsewhere. **The scene pass** itself: between WebGPU's time and twice it, and it differs between the two makings (`start_third` 1.24 and 2.03 ms against 1.18, `show_players` 0.60 and 1.23 against 0.43) though WebGL2 draws no particles and no grass; in scenes with very many things it is the whole gap (gap 5). Also the processor time of the browser's process for the card is higher in every 3D game. Closed when the card's column of the *split* table comes within 1.3 times, and the table of passes has no single texel that costs a quarter millisecond.

**4. Waiting for the card on the page's thread.** Two calls make the page stand still until the card has done everything sent so far. `readPixels` reads results back (`near`, line 77 of `webgl.js`): 52 times a second in `start_race`, 2.9 ms each, a fifth of that game's thread time, and with it 10 ms of processor a picture in the browser's process for the card. `getError` is asked after every 32nd picture for the first 4,000 pictures (line 191): at a player's 60 pictures a second that is a halt every half second through the first minute of play; the profiler saw 0.19 ms a picture go to it in the glass scene. WebGL2 can read back without waiting in every browser (a pixel buffer and a fence). Closed when Chrome's trace of a second (`node gl/trace.mjs games start_race webgl2 --sum 1`) shows no `GLES2::ReadPixels` and no `CommandBufferHelper::Finish`.

**5. Three small scenes where three.js' WebGL2 is quicker.** Glass (400 panes, each its own draw, sorted): Bones on WebGL2 takes 1.63 times the time of three.js on WebGL2 with either of its renderers (2.00 against 1.23 ms). It is mostly gap 2: a draw costs Bones 3.7 µs of the page's thread and three.js 2.5 to 2.7, and the browser's process for the card twice to four times as long; the card too takes longer for the panes (the scene pass 1.58 against 0.97 ms). A still world of 40,000 things: 1.15 times the classic renderer's time. A thousand skinned people: 1.12 times the classic renderer with its bones baked. Both are the scene pass on the card, which costs Bones' WebGL2 1.7 to 4.4 times what it costs Bones' WebGPU (still 1.22 against 0.28 ms, crowd 0.88 against 0.41, and copies 2.41 against 1.42): with compute WebGPU leaves out what is not seen, and WebGL2 draws it. With no shadow map drawn three.js' WebGL2 is at 0.6 times Bones' WebGL2 in both. In the other five scenes Bones' WebGL2 is 1.7 to 2.8 times as quick as three.js' quickest WebGL2 way, in copies thanks to its shadows. Closed when the *small scenes* table has no row under 0.93 "of its time".

**Not a gap of speed, and still what a player sees first:** without WebGPU grass, particles, spray, fluid and `gi` are missing from the picture.

### The goal proposed for 0.9

On this machine, Chrome, 1920x1080, High, three rounds of `node gl/all.mjs`, under 8 % counting as no difference:

| | today | goal |
| --- | --- | --- |
| WebGL2's time from picture to picture beside WebGPU's, all eleven games | 0.84 to 1.51 times | **at most 1.15 times** in every game |
| WebGL2's drawing thread beside WebGPU on the page's thread | 1.9 to 3.4 times in the nine 3D games | **at most 1.5 times** |
| First visit ready, WebGL2 beside WebGPU | 2.3 to 3.3 times, 3.1 to 11.9 s | **at most 1.5 times, and under 6 s** |
| Small scenes beside three.js' quickest WebGL2 way | quicker in 5 of 8, glass at 1.63 times its time | **no slower in all 8** |
| Waits for the card on the page's thread | `readPixels` 52 a second in `start_race` | **none** in Chrome's trace |
| One texel that costs the card a quarter millisecond | 0.23 or 0.62 ms in every 3D game | **none** in the table of passes |

It is ambitious because the thread must lose half its time and the start two thirds; it is provable because every line is a column of a table that one command makes again. What it does not prove is a phone: a second goal there needs a phone in the measuring.

## What could not be measured

- **A phone, a built-in card, a Mac, Linux.** Four fifths of those without WebGPU are not on Windows; everything here is one fast Windows machine, where pixels are nearly free. The order of the gaps on a phone may differ: pixels and passes will weigh more.
- **Firefox' pictures.** Without a window it puts the picture together on the processor, has no clock of the card and no WebGPU; only thread and start count there. Firefox with a window (where it has WebGPU on Windows since 141) was not measured: no window may open on this screen.
- **Dogfight in WebGL2**: no three.js side exists (section 2).
- **Why the start is slow**: measured, not taken apart (v09/gl-start).
- **What the missing parts would cost.** Grass, particles, spray, fluid and `gi` are left out without WebGPU, so a game that uses one draws less in WebGL2 than beside it; the tables do not correct for that.
- **The small scenes in Edge and Firefox**: Chrome only. Shadows apart: one round. WebGPU on the page's thread: High only.
- **Whether three.js could leave shadow maps undrawn** in the scenes where Bones does: not tried; its rows with no map drawn show what it would gain.
- **The passes to the hundredth.** A clock round every pass costs something itself, a clock of the card runs on while the card does the browser's own work, and one picture differs from the next: between two makings of the table the scene pass of `start_third` read 1.24 and 2.03 ms, and one small pass 0.03 and 0.9 ms. The table of passes is for finding the costly pass, and only what both makings showed is claimed here. The times that count are the one clock round the whole picture, three rounds, in the other tables.

## Make the tables again

```
# in versus, branch v09/gl-measure; BONES = a checkout of Bones whose games are built (gl/README.md)
node gl/all.mjs                      # everything, three rounds, breadth first; writes results/gl/TABLES.md
node gl/run.mjs games --browsers chrome --ways webgpu,webgl2 --runs 3 --file games-chrome
node gl/table.mjs games --file games-chrome --ways webgpu,webgl2
node gl/table.mjs split --file games-chrome       # thread and card apart
node gl/run.mjs stress --browsers chrome --runs 3 --settle 4000 --file stress --set best
node gl/table.mjs stress --file stress
node gl/profile.mjs games start_third webgl2      # where the page's thread spends a picture
node gl/trace.mjs games start_race webgl2 --sum 1 # Chrome's own trace of a second
node gl/passes.mjs games start_third + games start_third webgpu   # the card's time pass by pass
node gl/passtable.mjs                             # all passes measured, as one table
```

## Faults of the measuring, found and mended

- **Sleeping on Windows** (found 27 December, 22:02; it touched WebGL2 only). While three pictures were on their way the page waited for a fence of WebGL2 by sleeping half a millisecond between two looks. On Windows a sleeping thread is woken by the system's clock, up to 15.6 ms later. Chrome's own trace of such a wait shows no thread at work for 15 ms (`node gl/trace.mjs stress crowd bones-gl`: 44 halts in a second, the middle one 14.9 ms, and no piece of work of 6 ms on any thread). Wherever the card bounded a WebGL2 picture its time was too long: a thousand skinned people on WebGL2 went from 3.59 to 1.37 ms by the mending alone, and three.js' WebGL2 rows gained as much. The page now asks again with its next task and never sleeps (`tools/spy.js`). Every WebGL2 row from before is marked and was measured again.
- **Asking a sleeping worker in Firefox.** A game's helpers sleep in shared memory; a question put to such a worker through Playwright kills the page's process in Firefox a third of a second later ("Target crashed"; `node gl/fox.mjs start_tiles --do seat` shows it, and the same page lives when only the page is asked). It looked as if no Bones game played in Firefox. They all do.
- **Disturbed turns.** On 27 December from 20:24:48 until about 21:33 four jobs of v09/issue-7 ran on this PC without holding to the lock. Every row saved in that time is marked `disturbed` in the files (`node gl/disturbed.mjs`), kept, and was measured again; a table counts such a row only where no calm one exists, and says how many. By the rows themselves little showed: what other programs used of the processors during those turns was 21 to 109 % of one processor, as before (39 to 107 %).
