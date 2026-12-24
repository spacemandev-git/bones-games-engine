# show_players

Four players of [`tools/bones players`](../../docs/PLAYERS.md) play one small game at once, inside the page. You plant a fault, they look for it, and whoever finds it has its keys played again in a new game, as the proof.

```
tools/build-web.sh show_players      # or, in a window: tools/play.sh show_players
```
The game: three coins open a gate, and behind it stands a crown. The players are programs and no language models. Each has a game of its own; the picture lays them over each other as four figures in one garden.

| | |
| --- | --- |
| Plant a fault | the buttons below, or 1 to 5: a wall one falls through, a bog that never lets go, a gate that stays shut, a broken promise, a number that is none. Mend takes it out |
| Follow a player | click its card, or Tab. Over its head stands what it tries, or why that failed; dots show where it has been |
| Time | 1x to 8x. Before a find it slows down by itself |
| Show me again | R. The same inputs in a new game: quickly at first, the last seconds at the pace they were played |
| Run along | E, then WASD and Space, or two thumbs. You are checked like the four, and what you find is proven the same way |
| Gamepad | the stick points at the buttons, or walks while you run along; X runs along, Y next, B again, A jumps |

`SEED=7 PLANT=1 PACE=8` begin it differently. The same seed and fault make the same run.

## How it works
- `sim.blood` is the game without a picture, 0.1 us a tick and 5 us to copy; it answers through [`agent.Inside`](../../engine/agent/README.md).
- `table.blood` seats [`tester`](../../engine/tester/README.md), the code of the tool, at four of them. A player's turn is played to its end ahead of the picture, which follows on a tape. The turn always goes to the player who is behind, so the earliest find wins, however fast the page is.
- A find counts when `tester.again` sees it in a new game. `me.blood` holds the visitor to the same.
- The gate is a suspicion for the tool (nobody proves that there is no way in). Here it counts when somebody ran against it with three coins in hand, failed to get the crown, and nobody ever got in.

## Numbers
Time of play until the find, 96 seeds for each fault. All 480 were found and proven; in 96 sound games of eight minutes for each player nothing was found.

| Fault | half within | nine of ten within | longest |
| --- | --- | --- | --- |
| Number | 5 s | 10 s | 16 s |
| Promise | 25 s | 53 s | 98 s |
| Wall | 28 s | 53 s | 89 s |
| Bog | 40 s | 115 s | 191 s |
| Gate | 71 s | 170 s | 341 s |

At 8x the longest takes three quarters of a minute.

In Chromium on a Core Ultra 9 285K with an RTX 5090, 3024x1964 pixels, at 8x (`tools/profile-web.mjs`, on a quiet machine): 60 frames a second, 99 % within 16.7 ms, longest pause 33 ms, page thread 1.6 ms (95 % within 3.1, longest 14.8,
when a player plays a long turn ahead). First picture after 1.5 s. With the processor slowed four times: 95 % within 17.4 ms, longest pause 42 ms, page thread 5.8 ms. Wasm 11.25 MB, 4.2 MB with `gzip`, 3.0 MB with brotli; all else 31 kB.

## Limits
- Not measured on an M4, on a real phone, or in Safari and Firefox. WebGL2 was tried in Chromium.
- One fault at a time, and only these five: the garden walks by a few lines of its own (`yard.blood`), not by `phys`.
- The players find what they meet. What they are, and what they miss: [tools/players](../../tools/players/README.md).
