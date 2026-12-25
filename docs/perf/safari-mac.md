# The five demos in Safari on a Mac

24 December 2026, on one Mac: M4 Max with 16 cores, macOS 27.3, Safari 27.3 itself, a screen of 60 Hz with two pixels to one of the page. The page as `tools/build-site.sh --demos` built it from
`mac/safari` 9d8475a8, opened from this machine at an address that Safari had never seen, each demo twice. Other programs built and tested beside it (load 10 to 13).
A script pressed the button of the demo and pushed the stick; nobody played.

| Demo | Live after, s: 1st / 2nd visit | Frames a second | Drawn at | Threads |
| --- | --- | --- | --- | --- |
| show_isle | 8.0 / 1.8 | 59.4 / 59.7 | 1919x1081 | 1 / 4 |
| show_sprites | 2.8 / 1.5 | 59.5 / 59.8 | 2968x1672 | 1 / 4 |
| dogfight | 8.0 / 2.9 | 59.6 / 59.7 | 1924x1078 | 1 / 4 |
| show_worlds | 4.3 / 1.5 | 55.3 / 59.4 | 1919x1081 | 1 / 4 |
| show_players | 3.7 / 2.3 | 59.7 / 59.9 | 1919x1081 | 1 / 4 |

All ten visits: the game ran on the page, as it should in Safari ([why](../WEB_THREADS.md)), without a GPU error, a message or a film in its place. The first visit has one thread, for the page may share memory from the second on.
The system keeps finished shaders of every program, so a stranger's first visit can take longer.

## The release state, 7e5c75ef
The same day and the same Mac, but **not the Safari app**: the engine of Safari 27.3 (22626.1.17.11.6) in a test window of 1280x720 with two pixels to one, 60 Hz. The seconds run until the world stands with nothing missing.
"First visit" means a new store for the page. The Mac had made these shaders before and still had them, so a stranger's first visit takes longer. Do not compare these seconds with the table above.

| Demo | World stands after, s: 1st / 2nd visit | Frames a second | Drawn at: 1st / 2nd visit |
| --- | --- | --- | --- |
| show_isle | 0.6 / 0.3 | 60 / 60 | 2560x1440 / 2150x1210 |
| show_sprites | 0.2 / 0.2 | 60 / 60 | 2560x1440 |
| dogfight | 1.2 / 0.8 | 58 / 59 | 1578x888 / 1322x744 |
| show_worlds | 0.7 / 0.6 | 58 / 59 | 1706x960 |
| show_players | 1.1 / 1.2 | 59 / 59 | 2150x1210 / 1706x960 |

- The load of the Mac was about 8 for `dogfight` and `show_worlds`, and up to about 24 for the others. With more work beside them, `dogfight` and `show_worlds` fell to 38 to 54 frames a second.
- `dogfight` goes down to Low by itself after 3 to 5 s.
- No GPU error in the ten visits. Picture, sound, a change of the window's size, going away and coming back were good in all five.
- `tools/test/site.mjs`: 45 of 45 in Chromium and in WebKit, six of them with a mended version of the test.
- Started by the button of the site, a demo stood between 41 ms sooner and 64 ms later than on its own page, five starts each way.

Not tested with this state: the Safari app itself, a phone, a match of two players.

## A hidden tab in a room
Two tabs shared a match of `dogfight` by a link, and the second hid the first, which was the host. About two seconds after a tab is hidden, the system lets every clock in it tick only about four times a second: the
page's, a worker's, and a worker that sleeps in `Atomics.wait`. Messages from the network still came 19 to 20 times a second. So a hidden game takes its turns from what the others send as well as from its clock.

| | Host hidden: pictures and turns a second | Host's ticks a second, of 60 | The guest's pictures a second, by the second |
| --- | --- | --- | --- |
| by the clock alone | 4.6 | 48 | 6 to 60 |
| and by what the others send | 15.3 | 60 | 22 to 61 |

One match each, on a busy machine. The match went on in both. When the guest's tab closed, the host's was seen again and ran at 60 at once, alone. In a window of the same engine whose clocks the system slowed less, a hidden
host got 18 to 20 turns a second in place of 11, and a hidden guest 17 to 18 in place of 12. A game that runs in a worker has the same slow clock; there this was tried only by a test in Chromium.

## A line that breaks off
`host.js` and `game.wasm` were cut off halfway, with their length told and in chunks, and `host.js` refused altogether, in the engine of Safari 27.3 with the pages of `soak` 76af6f8b. The page and a packed game both say
"The game could not be loaded. Look at the connection, then load the page again." Only a server that calls half of `host.js` the whole file brings Safari's own words, "Unexpected end of script".

## What limits dogfight
The graphics card, by the number of pixels; neither the game nor the threads. In the engine of Safari 27.3, a window of 1280x720 with two pixels to one:

| | Drawn at | Gap between pictures, middle / 95 % | The page's thread, a frame |
| --- | --- | --- | --- |
| as it comes: quality low, 0.56 of the width | 2133x1200 | 16.7 / 18.0 ms | 1.0 ms |
| the same in a worker, 0.48 of the width | 2133x1200 | 17.4 / 24.7 ms | 1.1 ms |
| high, whole width | 2560x1440 | 40.7 / 62.4 ms | 1.7 ms |
| low, whole width | 1280x720 | 16.7 / 18.1 ms | 1.0 ms |
| low, whole width | 640x360 | 16.7 / 18.1 ms | 1.0 ms |
| one thread | 2133x1200 | 16.7 / 32.9 ms | 1.2 ms |

Safari gives no GPU times. Chromium on the same Mac does, at high quality and 2560x1440: 9.1 ms in the middle and 29 ms for one frame in twenty, 49 frames a second, on a busy machine (load 18), so all of it is too long.
A frame has 41 passes and 128 draws, and no pass stands out: `ui`, `final` and `post` cover about 2 ms each, ambient occlusion, `late`, the clouds, `opaque` and the copies for `late` 1.0 to 1.4 (they overlap, so they do not add up).
At low quality and 0.72 of the width the whole frame takes 3.5 ms. To try first: fewer passes over the whole picture (`post`, `final` and `ui` in one, no copy for `late` where nothing needs it), measured with nothing else running.
