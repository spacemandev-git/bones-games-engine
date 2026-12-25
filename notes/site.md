# The site and its demos, tried out before the release

SpaceTower, 25 December 2026, Core Ultra 9 285K, RTX 5090, load 90 to 170 from other work all the time: **no time here is a measurement of speed.**
Chromium 1223 of Playwright, the installed Firefox 162 with WebGPU switched on, both without a window.
State tried whole: 94e833f8 (`join/0.5.1` 424f3324 with `v051/site`). After the later merge of 7b856308, which changes only texts and `tools/browser.mjs`: `show_isle`, `show_sprites` without WebGPU and the two tests of the small workspace again, all well.

## The steps of a release, with the time each took
| Step | Time |
| --- | --- |
| `sh tools/fetch-native.sh`, `npm ci`, `tools/blood pkg fetch` in a new clone | 28 s, under 1 s, under 1 s |
| `tools/test.sh --fresh` on the last commit | not run here (piece `all`) |
| `tools/build-site.sh --demos OUT` (OUT new or empty). Must print `garden.scene: 22 recipes, 66 KB` and no line that begins `tools/bake.sh:` | 74 s; 118 and 157 s on a busier machine |
| `node tools/test/site.mjs OUT --pictures=DIR`: page and demos. Three demo cases and all layout cases in WebKit fail on this Linux, which lacks its libraries: run those on the Mac | about 2 minutes |
| `node notes/site/visit.mjs OUT DIR`, then with `--browser=firefox`, `--nogpu --only=show_sprites`, `--host=plain`, `--net=8` | about 1 minute each |
| `git add -A site/demo && git commit`. `-A`, for `site/demo/show_players/garden.scene.baked` is a new file | at once |
| `node tools/release.mjs check`, then `minor` (it asks for a clean tree, so the demos are committed before) | under 1 s each |
| `tools/build-site.sh OUT2` as GitHub does it: the foot must say the new version; only `index.html` differs from OUT | 0.5 s |
| push of the commit with its tag: the merger, when the user says so | |

The last four were tried in a throwaway clone: "Bones 0.6.0" was committed and tagged there, the page said so, nothing was pushed.
Demos and version: `kept.ENGINE` still says 0.5.0 in demos built before `minor`. The game and its baked file say the same, so they fit each other.

## Mended
1. The demos were built without their baked levels (`tools/small-ws.sh` left out `games/studio`): `show_players` would have gone out without what `changes/files.md` promises.
2. Firefox hangs for good now and then in `new Worker` inside a worker: 17 of 7817 tries with no game at all (`notes/site/nest.mjs`); in `dogfight` 5 of 24 starts with four threads under heavy load. In 0.5.0 too. The site then showed the film after 45 s. Now the page starts the game itself after 5 s (`engine/rhi/web/host.js`, `hire` and `play`); seen 5 times of 5.
3. The link to The Beacons led to `main`, where the game no longer lies.

## Sizes, packed, one thread (bytes)
| Demo | 0.5.0 | now | |
| --- | --- | --- | --- |
| show_isle | 1,127,408 | 1,140,875 | +1.2 % |
| show_sprites | 1,299,422 | 1,310,262 | +0.8 % |
| dogfight | 1,946,156 | 1,987,270 | +2.1 % |
| show_worlds | 1,192,217 | 1,213,785 | +1.8 % |
| show_players | 2,713,110 | 2,828,351 | +4.2 %, and 66,758 for the baked level |

`host.js` 116,711 to 127,771, unpacked. The whole site 55.4 MB of the 57 allowed (54.6 before), and 43 MB of unpacked games beside it, which `build-site.sh` does not count.

## Texts for `papers`
- `site/index.html:510`: "Firefox, phones: no demo has run live there yet" is wrong. All five ran live in Firefox 162, on Linux here and on Windows (`docs/perf/windows-browsers.md`). Phones: still true.
- `site/index.html:510`: "nine of the thirteen 3D starters", "race, boat and flight need WebGPU": no longer so (`changes/anywhere.md`). `site/index.html:103` speaks of 2D games only.
- `site/index.html:537`: `blood pkg fetch` should be `tools/blood pkg fetch`, as in the README.
- `changes/page.md:2`: "from the second visit on … on the site". On the site it is the third: the first visit has one thread, the second loads the file for several threads anew, and only then nothing is loaded.

## To decide
Without WebGPU the site shows a film for the four 3D demos (`tools/site-cards.mjs`, `d.flat`). Since `anywhere` they run there: opened directly through WebGL2, 57 to 60 pictures a second on this card, no errors, pictures right. Not tried on a weak card, so left as it is.

## Not tried
WebKit and Safari, phones, a real host, Firefox on Windows with mend 2, speed.
