# players

Up to five programs play a game with verbs, tell what is wrong with it, and get credit only for what a replay shows again. How to use it: [docs/PLAYERS.md](../../docs/PLAYERS.md). This page is about how it is made, what was measured, and
where it ends.

```
tools/bones players my_game                                    the four roles, five minutes each
tools/bones players my_game --yours "python3 my_player.py"     your own program
tools/bones players my_game --verbs "take coin | go mill"      by hand
tools/bones players my_game --replay FILE                      a finding once more
```

## How it works
| File | |
| --- | --- |
| `engine/agent/senses.blood` | inside the game: what the figure sees, hears, reads and remembers |
| **[`engine/tester`](../../engine/tester/README.md)** | what needs no process, so that a page can use it too: |
| `verbs.blood` | reads an answer: verbs, raw inputs, or a reason why not |
| `body.blood`, `side.blood` | turn a verb into keys, mouse and clicks; `side` is for games seen from the side |
| `roles.blood` | the four players that come with it. They get the same lines as any other program |
| `table.blood` | a turn: what a player is told, and what its answer does |
| `team.blood` | board, journals, who gets credit |
| `proof.blood` | what counts as wrong, and whether a replay shows it |
| **here** | |
| `program.blood` | talks to a program outside: a line out, a line in, with limits |
| `round.blood`, `proof.blood` | rounds and replays, each in a game of its own |

The games are those of [`record`](../record/README.md); the inputs and the way-finding are [`pilot`](../../engine/pilot/README.md), which the recorder's players use as well.

**Decisions are inputs.** A verb becomes events at ticks. A finding holds the line that began the round and the events up to that moment, so a replay asks nobody, needs no player and no verbs.

**Credit.** Each kind of fault has its own test in the replay: the game stops with the same trap, the same number is none, the same promise is broken, the game hangs again, the figure falls or rises as long and as far again, or no key moves it for the same minute. Two finds are one
when it is the same trap, number or promise, or the same place (8 m for a hole, 3 m for being stuck). The earliest is proven first; if it does not show itself again, up to three others of its kind are tried.

**What is no fault.** A fall of 60 m counts below `Agent.bounds`, or when no ground has followed 30 s later; a figure is stuck when nothing has moved it over the ground for 60 s of trying. A round waits for that at its end. `Agent.busy` stops all of
these clocks. A hang is a minute without an answer to a request to play, or 15 s of processor time spent on it: on a crowded machine a game is slow, but then it has not worked either (Linux tells; elsewhere it is the minute). What it answers while it
loads may take three minutes. Its message does not name the request, for a replay asks in other steps. Games are ended by a signal they cannot refuse, also when `players` itself is told to stop (`INT`, `TERM`); after `KILL` a game that hangs runs on.

**A goal nobody reached** proves nothing about the game, so it is a suspicion with the nearest try, and never counts.

## What `near` keeps from players, and tells you
Players are not told of values, notes, goals not yet met, places not seen, or that any of this is missing. The last line of the summary tells *you*: `not told at level near: ...`. If a player should know one of these, let the game show it:
on the screen, as a sound, or as a marker.

## Numbers
Linux, 16 cores shared with other builds (load 40 to 60), four rounds at a time, release builds, level `near`, the four roles, nothing drawn. Seeds 1 to 5 where five runs are given, else 1 to 3.

**Bugs planted in `games/planted`**, runs in which each was found and replayed:
| Variant | 2 min per player | 5 min per player |
| --- | --- | --- |
| 1 a wall one falls through | 4 of 5 | 5 of 5 |
| 2 the last coin stops the game | 5 of 5 | 5 of 5 |
| 3 a number that is none | 5 of 5 | 5 of 5 |
| 4 a patch that never lets go | 3 of 5 | 5 of 5 |
| 6 a broken promise | 4 of 5 | 5 of 5 |
| 5 a gate that stays shut: a suspicion, not counted | 4 of 5 | 5 of 5 |
| 0 sound: anything reported | 0 of 5 | 0 of 5 |

Each bug gave one finding a run, not several. The same runs on 2 cores found the same bugs as often; there fewer goals were reached in 2 min.

**Bugs planted by somebody else** in copies of two starters (not kept here), 1 minute for each player. The rules for falls, stuck figures and hangs were changed after a first look at these very games, so this shows that the repairs
hold, not how often a new bug is met:
| | Seeds tried | FOUND |
| --- | --- | --- |
| a rise without end; a figure that can only hop | 1 and 2 | 2 of 2 each |
| a hang after the third coin | 1 and 2 | 2 of 2, in 85 and 92 s |
| a trap when a third person is met | 1 | 1 of 1 |
| a dash into walls; a trap; a lost round that never ends; a broken number | 2 | 1 of 1 each |
| sound: a parachute from 100 m, 20 s long; a scene that holds the figure for 30 s; no bug (one of the two games: seed 1 only) | 1 and 2 | nothing, as it should be |

**Not measured:** how the times for a hang (60 s, or 15 s of work) hold on a machine that is starved on purpose. The runs here were made on 24 cores at loads between 30 and 80, on 16 cores at 40 to 60 and on 2 cores at 6 to 20: no false hang.

**Goals reached**, beside `tools/bones playtest --draw=false`, which knows every place from the start:
| Game | players | `playtest` |
| --- | --- | --- |
| `start_tiles` | 9 of 9 in 5 min and in 2 min, five times each; on 2 cores 7 to 9 in 2 min | 8, never the beacon |
| `start_click` | 4 of 4 in 2 min, three times, with the hearth | 3, never the hearth |
| `start_side` | 10 of 10 in 5 min, five times | 8 |
| `start_third` | 6 of 6 in 2 min, three times | all |
| `start_first` | 4, 2, 4 of 4 in 2 min | all |
| `start_top` | 2, 2, 1 of 3 in 2 min | 2 |
| `start_coop` | 1, 2, 1 of 2 in 3 min | 2 |
| `start_boat`, `start_race`, `start_flight` | 6, 5, 3 of 7; 2, 2, 2 of 4; 1, 1, 1 of 10 in 3 min | 0, 0, 1 |

In these 39 runs of starters nothing was reported as FOUND.

**Speed:** 20 minutes of play (four players, 5 min each) took 5 to 7 s in `start_tiles`, 6 to 18 s in `planted`, 28 to 41 s in `start_side`; on 2 cores 14 to 18, 16 to 35 and 56 to 81 s.

**What it costs a game that uses none of it:** no allocation (a test holds that); 20 000 ticks of `start_tiles` took 1.92 s of processor time before and 1.95 s after, 4 000 of `start_third` 1.75 s and 1.76 s (medians of 7 and 6 runs in
turn), which is less than the runs differ among themselves. In browsers the senses, the
promises and `busy` are left out; what remains is a compiler that arranges its code a little differently, also in packages that did not change. Against the version before `players`: `start_tiles` 2 329 703 to 2 330 722 bytes (1.0 kB
more; 0.1 kB less with `gzip -9`, 0.7 kB more with brotli), `start_third` 7 908 832 to 7 920 658 (11.8 kB more; 0.6 kB with `gzip -9`).

## Limits
- **One fault in several places** counts once for each place: a rule that holds the figure anywhere gives a finding every 3 m. All hangs of a game count as one.
- **It finds what its players meet.** The rates above are for bugs planted by the same hand that made the players; yours may hide better. Silence is no proof.
- On foot, by pointing and seen from the side the roles play whole starters. **Boats, cars and planes** they only steer by verbs: `go ring 1` flies there, but they crash, get lost, and do not finish a race. `playtest` does no better there.
- **From the side** the way is found by falling: 51 to 95 falls for each player in five minutes. Lifts beside a ledge are left out.
- **Fights** are walked into and struck through. `start_top` ends in the third wave.
- **Ways across water** that only the game knows are taken when the game answers `Agent.wants_way`; else a shore is a wall.
- The senses know markers, entities, people and what `kit` shows. What a game draws but never names is unseen. A wall hides a thing when it hides two points close above the ground.
- Findings are about the rules of the game, not its looks: no picture is judged.
- No browser: the tool plays the native game, on macOS and Linux. The players themselves run in a page too, see [`games/show_players`](../../games/show_players/README.md).
- A program given with `--yours` runs with your rights.

## Tests
`tools/blood test engine/tester tools/players --release`. The parsers of verbs and of finding files are fed 30 000 broken lines there. `games/planted` is a small game with six bugs to
choose from: `tools/bones players planted --variant 1` (a wall one falls through), 2 (the last coin stops the game), 3 (a number that is none), 4 (a patch that never lets go), 5 (a gate that stays shut), 6 (a broken promise); 0 has none, and
there the players must report nothing.
