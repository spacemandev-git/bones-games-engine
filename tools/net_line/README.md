# net_line: what a bad line does to a player, in browsers too

Real browsers (Chromium, Firefox) and native clients over UDP and WebSocket play in one real `realm`, each over a bad line of their own. One thing in the
world carries the server's clock as if it were a place, so every picture says to the millisecond how old what it shows is. Nothing is drawn. Linux only.

```sh
tools/net_line/build.sh
tools/net_line/line.sh OUT 100 20 2 1 60          # 100 ms there and back, uneven by 20, 2 % lost one by one, for 60 s
tools/net_line/line.sh OUT 100 20 5 t150 60       # dead for 150 ms at a time, 5 % of all time, both ways at once
python3 tools/net_line/count.py OUT               # one line for each kind of player
tools/net_line/grid.sh FOLDER 60 6 < LIST         # many of them; a line of LIST: NAME RTT JITTER LOSS BURST [WHO=udp,ws COUNT=8 SNAP=1 CC=cubic NOTE=word]
```
- **The line is real.** `unshare -Urn` makes a network without root, `tc netem` loses, delays and jitters packets in it, and the kernel's own TCP finds the
  loss and sends again (`nstat.txt`, `ss.txt` of every run). A proxy between two sockets could not show that. Nobody outside sees the network.
- **Each player has a line of their own**, so loss of one does not touch the others.
- **Loss in a row is counted in time** (`t150`), not in packets (`3`: three in a row on average). Of a burst that lasts so many packets whoever sends little
  while they wait, as TCP does, gets out only after seconds, which no radio does. The packet kind is kept for comparing with other people's numbers.
- `count.py` leaves out the first 5 s, and pictures that came late by themselves (over 50 ms); it counts those as `hitch`.
- **`WHO=`** says who plays: `chromium` and `firefox` as they are, with a direct line beside the WebSocket; `wschromium`, `wsfirefox` without it; `udp`, `ws` native. `CUT=14` lets UDP die for good after 14 s, `CUT=0` from the start.
- Browsers come from what is installed: `tools/browser.mjs` finds Chromium, Playwright its own Firefox. Nothing is downloaded.

What came out: [notes/next/net/line.md](https://github.com/spacemandev-git/bones-games-engine/blob/v0.9.0/notes/next/net/line.md).
