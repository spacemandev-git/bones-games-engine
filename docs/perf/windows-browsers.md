# The five demos in browsers on Windows

24 December 2026, on one PC: Windows 10 22H2, RTX 5080 with driver 621.47, Ryzen 7 5800X, a 3840x2160 screen of 60 Hz at 125 %.
Chrome for Testing 159.0.8154.112, Edge 159.0.4402.78, Firefox 162.0.2, each in a window of 1536x864, drawn at 1920x1080.
The demos are the site as built that evening, with the `host.js` of `win/browsers` 7d9d2583. The site was built again in the middle of the rounds: Firefox's visits
to all but `show_worlds` and Edge's to `show_players`, `show_sprites` and `show_isle` saw the build before, the rest the one after.

**The machine was busy.** Other programs built and tested beside these visits, often with the processor at 99 %, and two browsers ran at a time below normal priority.
So the seconds say what works and what is slow against what, not how fast this PC is.

A first visit has an empty profile; the second has the shaders and files the first one left. Best quality counts from the first picture. The longest gap is that of the
first 60 s (30 s at the second visit), without the start before the first picture. "Pipelines" is the time from asking for the first one to having the last.

| Demo | Browser | First picture, s: 1st / 2nd visit | Whole, s | Frames a second | Longest gap, ms | Best quality after, s | Pipelines, s |
| --- | --- | --- | --- | --- | --- | --- | --- |
| show_players | Chrome | 3.9 / 2.0 | 6.1 / 3.9 | 59.5 / 59.7 | 117 / 34 | High 1.0 / High 1.1 | 5.4 / 1.8 |
| show_players | Edge | 5.9 / 2.2 | 8.0 / 4.1 | 59.7 / 59.6 | 83 / 33 | High 1.1 / High 1.1 | 5.1 / 2.0 |
| show_players | Firefox | 22.7 / 23.8 | 24.5 / 25.6 | 59.1 / 58.8 | 150 / 150 | High 1.6 / High 1.6 | 21.7 / 21.6 |
| show_sprites | Chrome | 0.4 / 0.3 | 0.5 / 0.4 | 59.9 / 59.8 | 100 / 117 | High 1.6 / High 1.2 | 1.5 / 0.2 |
| show_sprites | Edge | 0.7 / 0.5 | 0.8 / 0.6 | 59.8 / 59.6 | 217 / 200 | High 1.6 / High 1.2 | 3.2 / 0.3 |
| show_sprites | Firefox | 13.9 / 13.7 | 14.2 / 13.9 | 59.6 / 59.5 | 183 / 167 | High 2.4 / High 1.5 | 13.1 / 12.5 |
| show_isle | Chrome | 0.2 / 0.2 | 2.0 / 1.7 | 59.5 / 59.7 | 433 / 83 | High 1.8 / High 1.5 | 0.8 / 0.1 |
| show_isle | Edge | 0.3 / 0.3 | 2.2 / 1.8 | 59.5 / 59.6 | 350 / 100 | High 1.8 / High 1.5 | 0.9 / 0.1 |
| show_isle | Firefox | 1.0 / 1.1 | 7.4 / 7.8 | 55.1 / 50.4 | 4667 / 5050 | High 6.3 / High 6.6 | 4.8 / 5.1 |
| dogfight | Chrome | 3.2 / 1.6 | 5.4 / 4.0 | 59.5 / 59.1 | 150 / 167 | High 1.3 / High 1.4 | 6.5 / 5.3 |
| dogfight | Edge | 6.3 / 1.4 | 10.7 / 3.8 | 59.0 / 59.4 | 167 / 117 | High 3.5 / High 1.4 | 13.2 / 4.5 |
| dogfight | Firefox | 29.3 / 41.8 | 33.0 / 44.0 | 55.8 / 58.1 | 1767 / 383 | High 3.4 / High 1.8 | 30.0 / 41.0 |
| show_worlds | Chrome | 0.4 / 0.3 | 13.8 / 10.1 | 56.9 / 59.1 | 1517 / 167 | High 35.4 / High 1.5 | 4.7 / 1.1 |
| show_worlds | Edge | 1.4 / 0.4 | 15.2 / 10.3 | 56.6 / 59.1 | 2000 / 100 | High 35.7 / High 1.6 | 5.6 / 1.3 |
| show_worlds | Firefox | 10.0 / 11.3 | 22.1 / 23.2 | 41.9 / 32.5 | 9150 / 10167 | High 12.5 / High 12.4 | 21.0 / 21.9 |

All thirty visits: the game ran in a worker with four threads, without a GPU error or an error in the console, and the pictures were looked at.
From 15 s after the first picture on, no gap in Chrome and Edge was over 34 ms. `show_worlds` begins with its signs in the rain, which is why it is whole so late.

Earlier the same evening Firefox had the machine to itself, with an older build. First visit / second, first picture: `show_players` 16.6 / 16.4 s, `show_sprites` 10.4 / 9.2 s, `starter` 23.6 / 22.9 s.

## What is slow

- **Firefox makes the pipelines one after another and keeps none for the next visit.** It needs 5 to 41 s for what Chrome does in 1 to 7. The slowest seen alone were
  `vs fs` with 3.0 s and `vs_skin fs` with 2.3 s (`show_players`). The times of single pipelines in the busy rounds are mostly waiting.
- `show_isle` in Firefox draws its first picture after 1 s, but it is black, and the next comes about 5 s later. `show_worlds` stands still for 9, 6.5 and 2.3 s in its opening.
- Slowest at a first visit in Chrome and Edge: `vs fs` (up to 2.5 and 5.3 s) and `far_vs far_fs`, `rock_vs rock_fs` and `bake` in `dogfight` (3.5 to 4.2 s in Edge).
- `show_sprites` has one pause of 100 to 217 ms about 2 s after the first picture, when it goes to High; in Edge nearly all of it was the game's own code.

## Quality

- Every visit reached High, mostly within 4 s, and did not swing. `show_worlds` at a first visit in Chrome and Edge took 35 s: the pause for its shaders 1 s after the first picture
  passed for slow code, so it went down to 0.54 of the width and climbed back in small steps. Mended since: 3.9 and 4.6 s ([Quality](../PERFORMANCE.md#quality)).
- Firefox's first visit to `dogfight` ended at 0.7 of the width, after a pause of 575 ms at 56 s, in which the game itself worked for 84 ms.
- The processor four times slower for 20 s (`show_players` in Edge, on the page's thread, since DevTools cannot slow a worker): High to Low within 4 s, then fewer pixels, 0.42 of the width
  at the lowest, and no swinging. After the slow time it stayed there for 36 s, though a frame needed a quarter of its time, and was back at High after 67 s.

## What visitors do

| | Chrome | Edge | Firefox |
| --- | --- | --- | --- |
| Keys; a key held while the focus is lost lets go; keys work after the pause | yes | yes | yes, with the loss of focus played by a script |
| Mouse; the wheel zooms and the page does not scroll | yes | yes | yes |
| Four window sizes, then 24 quick ones | yes | yes | yes |
| Scale 125 % and 150 %: a pixel of the picture for each of the screen | yes | yes | yes |
| Hidden for 4 s: rests, silent, 60 frames a second soon after | yes | yes | yes |
| Sound: none before the first click, there after it | yes | yes | yes |
| `dogfight`, invitation opened in a tab nobody has seen; host or guest hidden | goes on | goes on | goes on |
| The web page: live game on "Play" (`show_sprites` / `show_players`) | 2.1 / 4.1 s | 2.8 / 7.8 s | 18.0 / 25.8 s |

- Chrome from a server that sends no headers for shared memory: one thread at the first visit, four at the second.
- Firefox without WebGPU: `show_sprites` plays on WebGL2, on the page's thread. `show_players` and `show_isle` show a film and the words "Your browser cannot run this live, so here is a
  film of it. In Chrome or Edge you can play it." The buttons of `dogfight` and `show_worlds` say "Watch" too.

Not tried: a gamepad (none is attached), a real loss of focus in Firefox (it has none under remote control), Windows 11, cards by AMD or Intel, a laptop, a screen faster than 60 Hz.
