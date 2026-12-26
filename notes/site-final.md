# The last look at the site, and the last numbers for 0.6.0

Engine ae6b179b (`join/0.5.1`). SpaceTower: Linux x86-64, Core Ultra 9 285K, RTX 5090 (driver 620.85.02), Blood 0.0.23, 25 December 2026. Nothing here stops the release.

## Firefox on Linux: seconds to the first picture
For `docs/PERFORMANCE.md`, "Firefox on Linux". Firefox 162.0.2 with WebGPU switched on, without a window, 1920x1080, the machine quiet (load 1 to 6 from the build before, nothing else running, measuring turn held). The middle of three, in brackets the least and the most.
A first visit has an empty profile and an empty store of the driver's shaders. The demo opened by itself on a page that may share memory: four threads in both visits. On the web site the first visit has one thread.
"Whole" is when nothing that the picture needs is still being made. Again: `node notes/site/start.mjs OUT DIR`.

| Demo | First picture, first visit | second visit | Whole, first visit | second visit |
| --- | --- | --- | --- | --- |
| show_isle | 0.43 (0.41 to 0.44) | 0.42 (0.39 to 0.46) | 1.16 (1.15 to 1.18) | 0.90 (0.78 to 0.93) |
| show_sprites | 0.59 (0.52 to 0.61) | 0.44 (0.43 to 0.48) | 0.68 (0.64 to 1.02) | 0.60 (0.59 to 0.63) |
| dogfight | 5.09 (5.00 to 5.10) | 0.93 (0.93 to 0.94) | 5.53 (5.44 to 5.54) | 1.37 (1.36 to 1.38) |
| show_worlds | 0.63 (0.62 to 0.68) | 0.55 (0.55 to 0.56) | 3.01 (3.00 to 3.10) | 1.11 (1.09 to 1.14) |
| show_players | 2.92 (2.89 to 2.94) | 0.82 (0.81 to 0.90) | 3.15 (3.12 to 3.17) | 1.15 (1.14 to 1.24) |

No error of the graphics card in 30 visits. All hold 60 pictures a second, but `dogfight` begins with about 30 to 34 for its first 4 s at a first visit and 35 to 44 for 2 s at a second (one long look of 16 s each; the three rounds say the same: 38 to 42 between 2.5 and 4.5 s after the start). `show_players` had 55 once. Why was not looked into.

## A hidden game with an open line, in Firefox itself
`start_coop` hosts a room over a relay; then another tab really comes before it (`document.hidden` is true). Ten new browsers, ten times 20.0 pictures a second while hidden, 60 again afterwards, no errors. Without a line it rests: 0. Again: `node notes/site/hidden.mjs build/web/start_coop 10`.
So `CHANGELOG.md:153` ("has not been tried in Firefox itself yet") can go. How often Firefox hangs in a worker's `new Worker` is about 1 in 450, so ten times show that the new way works, not that the old one failed.

## Bytes
`game.wasm` for one thread in MB, for the table "Bytes" in `docs/PERFORMANCE.md`; 0.5.0 from `notes/small.md`. The last two columns are exact, in bytes.

| Game | As it is | With gzip | | As it is | With gzip |
| --- | --- | --- | --- | --- | --- |
| start_tiles | 2.09 → 1.95 | 0.81 → 0.74 | −8.2 % | 1,949,212 | 744,270 |
| start_flight | 3.71 → 3.62 | 1.41 → 1.36 | −4.0 % | 3,623,022 | 1,355,042 |
| start_boat | 3.71 → 3.62 | 1.41 → 1.35 | −3.8 % | 3,617,586 | 1,352,976 |
| start_race | 3.79 → 3.69 | 1.43 → 1.38 | −3.7 % | 3,692,458 | 1,380,316 |
| start_blocks | 4.76 → 4.70 | 1.83 → 1.83 | −0.3 % | 4,700,315 | 1,828,094 |
| starter | 5.28 → 5.31 | 2.04 → 2.07 | +1.6 % | 5,314,503 | 2,070,939 |
| start_side | 6.70 → 6.75 | 2.60 → 2.66 | +2.4 % | 6,750,570 | 2,657,106 |
| start_first | 6.71 → 6.78 | 2.59 → 2.66 | +2.9 % | 6,775,637 | 2,663,798 |
| start_click | 7.13 → 7.16 | 2.75 → 2.81 | +2.3 % | 7,157,124 | 2,812,347 |
| start_split | 7.44 → 7.50 | 2.88 → 2.94 | +2.3 % | 7,498,021 | 2,942,688 |
| start_third | 7.54 → 7.59 | 2.91 → 2.98 | +2.4 % | 7,592,633 | 2,980,537 |
| start_party | 8.37 → 8.39 | 3.21 → 3.28 | +2.0 % | 8,386,716 | 3,275,645 |
| start_world | 10.59 → 10.44 | 4.07 → 4.10 | +0.7 % | 10,437,432 | 4,102,989 |
| start_top | 10.90 → 10.73 | 4.16 → 4.20 | +0.9 % | 10,727,322 | 4,198,692 |
| start_coop | 11.72 → 11.51 | 4.44 → 4.47 | +0.5 % | 11,506,287 | 4,467,223 |
| show_worlds | 3.13 → 2.94 | 1.20 → 1.12 | −6.7 % | 2,936,984 | 1,120,507 |
| show_sprites | 3.38 → 3.18 | 1.31 → 1.23 | −6.1 % | 3,175,067 | 1,228,731 |
| dogfight | 4.95 → 4.80 | 1.95 → 1.89 | −3.5 % | 4,799,059 | 1,885,251 |
| show_players | 7.11 → 7.08 | 2.73 → 2.77 | +1.6 % | 7,075,050 | 2,774,688 |

- `start_race` is 3.69 and 1.38 again, 3.7 % smaller than in 0.5.0.
- `start_blocks` has turned from +0.4 % to −0.3 %.
- `CHANGELOG.md:24` then reads: of the fifteen starters, ten are 0.5 to 2.9 % larger over the line, `start_blocks` as large as before, and `start_tiles`, `start_race`, `start_boat` and `start_flight` 4 to 8 % smaller.
- Not in the table: `show_isle` 2.85 and 1.05 (0.5.0: 1.13 with gzip, −6.8 %).

## The site
- `tools/build-site.sh --demos`: 51 s with the bake beside it. `garden.scene: 22 recipes, 66 KB`, no line that begins `tools/bake.sh:`, five times "and with threads". 55,332 KB of the 58,368 allowed.
- The demos are committed. The site built from the commit alone (0.4 s) is the same, byte for byte.
- `site/shelf` has the new picture of `tree_stump` already.
- `node tools/test/site.mjs`: 36 ok. 12 fail, all of them WebKit, which cannot start here: those are for the Mac.
- `notes/site/visit.mjs`, five demos, two visits each: Chromium and Firefox, each as GitHub serves them, `--host=plain` and `--net=8`: 60 of 60 live, no error, no 404. Pictures looked at: right. The page was looked at on a desk and a phone.
- `--nogpu`: `show_sprites` plays in Chromium, the 3D demos show their film; Firefox without a window has no WebGL2 and shows five films.
- The four 3D demos opened by themselves through WebGL2 in Chromium: 60 a second, no errors, right. The site still shows films for them (`tools/site-cards.mjs:35`).
- 209 links of the page: none dead (outside addresses not opened).

**A false alarm, for whoever sees it again.** In Chromium's WebGL mode on this machine films failed ("The film did not arrive") and once WebGL went with them. A bare page with the film and nothing of ours fails too, 11 of 16; with `--disable-accelerated-video-decode` 16 of 16 play, as in the usual mode. `visit.mjs --nogpu` starts it that way now.

## Texts for `papers`
- `site/index.html:538`: `blood pkg fetch` should be `tools/blood pkg fetch`, as in the README.
- `CHANGELOG.md:24` and `:153`, see above.
- The foot of the page says 0.5.0 until `release.mjs minor`; then `tools/build-site.sh OUT` once more.

## Baked files
`notes/bake-x86.txt` is from ae6b179b (39 s, 100 files, 0 not exported). Against the list from 992da140 only `models/tree_stump.glb` is another, as its recipe is.

## Not tried
Safari and WebKit, phones, a real host, Firefox with a window.
