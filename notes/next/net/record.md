# Recording a session and playing it again

**Built on 28 December 2026 (`v09/net-record`): `--record FOLDER` for every server made with `realm.serve`, and `--replay FOLDER` in the same program.** How to use it is in [engine/realm/README.md](../../../engine/realm/README.md), how it works in
[INSIDE.md](../../../engine/realm/INSIDE.md). Off unless the owner asks for it.

| What was asked | What was measured |
|---|---|
| 1,000 players for an hour under 500 MB | walking, waving and talking: 26 MB. All of them turning with the mouse all the time, another number in every tick: 226 MB, reckoned up from 300 players in 10 s. Both players were programs, not people |
| under 3 % of a tick | 0.1 to 0.4 % (43 to 195 µs of 50 ms). The whole server with its writing thread, 1,000 players, four runs of each turn about: 91 to 96 % of a core with, 93 to 107 % without. So nothing that could be told from chance |
| played again at least 10 times as fast | about 440 times: 1,031 ticks (51 s) in 0.12 s |
| a planted fault is named in tick, thing and field | a clock in the test world: `tick 217: thing 3: number 0`, with both values |
| killed in the middle: good up to the last second | `kill -9` three times: 185, 206 and 226 ticks of about 186, 212 and 238 could be played, so 0.05 to 0.6 s were lost |
| no secrets, names and chat only by the owner's word | a test looks for the password, addresses, account records, tickets, the server's keys, names and chat in the unpacked file; folder 0700, files 0600 |

A real game, `start_world` as it is, with 40 players of its own crowd: 526 and 528 ticks came out the same, 60 KB, 9 µs a tick. A game that does not record is the same to the byte as before, in the browser: `start_party`, `start_world`, `start_side`.

The machine was shared: 83 to 86 % idle for size and speed, 0 to 69 % for the processor.

## Turned down
- **A recording of what is sent to players** instead of what goes in: 2.4 MB a second for 1,000 players, against 26 to 226 MB an hour, and it shows a fault but not where it comes from.
- **A strong hash per tick.** It says only that something differs. Plain sums, one for each number, let the replay work out which thing and which number it was, if it was one.
- **Taking inputs where they arrive.** They count where the world takes them; what lies in the queue would have to be recorded with its timing. So the queues are compared before and after `World.tick`, and `net.Server` stayed as it was.

## Not done
- Worlds of several zones: each zone would need a recording of its own and the walkers between them.
- Cutting a recording down to the shortest one that still shows the fault (package `verify`), and the package `metrics`.
- A command that makes a test from a recording. It takes three lines with `realm.Replay`.
- `tools/bones replay-server`: the server's own `--replay` needs no second program, and it must be the same program anyway.
- Nobody has recorded real people yet.

## Beside it: inputs after a gap
When a line stood still for a second, the queue of inputs at the server stayed long for some 20 s, and everything a player did counted late. It now shrinks in about 5 s, one input at a time and never two within half a second.
16 players in browsers, 100 ms there and back, 2 % lost, UDP dead after 14 s, 40 s, two runs before and two after; ms until half of the own inputs count: Chromium 264 and 279, now 172 and 184; Firefox 249 and 242, now 181 and 190.
Stand-stills and jumps are the same. On a line that is not cut: 144 and 129, now 125 and 136 (one run each). The machine was 33 to 93 % idle.

## Seen, and since mended (`v09/net-ghost`)
`tools/test/realm.sh short` now and then found somebody shown who had been gone for over 2 s: once in 33 runs on this busy machine, in 19 of 24 on a quiet one. It was neither the watcher, whose news was 50 ms old, nor a word lost while a session moved.
A direct line can be dead for up to a second before anybody knows. The test's player said goodbye once over such a line and hung up, so the server never heard it and kept them until they came back or 20 s were over. `realm.Visit` says goodbye over the WebSocket, and now the test's
players do too. A recording showed it: the player's last step in tick 62, taken out in tick 135, when they came back.
Rooms over the relay had the same fault for real players, there for 3 s: mended in `Wire.depart`. The limit of the test is what it was, and each such look now says who looked, how fresh their news was, and how the other one went.
