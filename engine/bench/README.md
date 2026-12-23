# bench: tasks, runs and tables that say who plays better

What `tools/bones bench` counts with: the format of task files and runs, what a run is worth, and when a lead is one. No game links it, so games pay nothing for it.
The guide with a first command, a program of your own and everything a task can say is [docs/BENCH.md](../../docs/BENCH.md).

```
let (task, wrong) = bench.read(text)           // wrong: line and sentence for everything that does not fit
let run = bench.read_run(text)                 // .Ok(run), or .Err(why): inputs nobody could make are refused
let y = bench.Tally {}
y.count(restarts)                              // the game's note: whoever begins again ends the run
y.see(task, tick, probes, goals, reward, end)  // every bench.LOOK ticks, until y.over
let values = y.score(task)
out(bench.table(task, game, build, engine, scores).text())
```
| File | |
| --- | --- |
| `task.blood` | reads and writes `games/GAME/bench/NAME.task` |
| `run.blood` | a run: seed and inputs with their ticks. Its `claims` and `hashes` are what the player's own copy said, and serve only to notice that another copy goes another way |
| `tally.blood` | what a run is worth, from goals, probes, rewards and the end the game declares |
| `table.blood` | averages, spreads, ties, as text and as JSON |

`tools/bench` plays: it starts the games, the recorder's players, the roles of `tools/players` and outside programs, and lets a clean build count. `tools/bones bench proof` tries all of that in a minute or two: the same runs twice, a lie, tricks, broken programs. `tools/bench/solver` is an outside player that knows `start_tiles` by heart: a bench that does not put it first is broken.

## Rules
- **Only the clean build counts.** A score comes from a game built out of this folder that was given the episode's line from the task and the inputs of the run, and nothing else. It is built anew each time, and its checksum is taken before and after every count; when it differs once, the whole table is dropped.
- **Nobody plays while others count.** Rounds of an outside program come first. When its last one is over and the program has been ended, its runs are counted out of memory, and only then do ours play. Scores are never kept in files: `bench table` counts the runs anew.
- **`build`** is a hash of the folders of the game and of every package it uses, as `workspace.blood` resolves them, without documents, tests, tasks and `third_party`. A package that is in none of these folders is refused.
- **Same looks for everybody.** Whether a task is done is looked at every 3 ticks, however the answers fell. A goal counts once it was reached, a probe only at a look.
- **Who does not finish has used all the time.** Whoever leaves early, breaks or gives no answer lets go of every key and stands still for the rest: the world goes on without them. A run that cannot be counted at all is worth nothing, but it stays in the table.
- **Nobody is asked before tick 24**, when a game stands; earlier inputs in a run are refused.
- **One round.** A run ends when the player begins again in a menu: goals and rewards of an earlier round would else count twice.
- **One run for each seed.** The first counts, and more are told. A row is one player with one program, one level of sight and one clock. The program is a hash of its command and of the files that names; for ours, of `tools/players` and `tools/record`.
- **A tie** is a lead that is not beyond Welch's test with Student's t at `0.05 / tries`, where `tries` is the number of measures times the pairs of players: whoever looks twenty times finds something. Players are compared by the first measure that is no tie, each with the first of the place above, so that a
  chain of ties does not lift anybody. Places go to rows with all seeds of the task, at least 5. A row's place goes from one behind all that are clearly ahead of it to one before all that are clearly behind it: `1-3`, in JSON `place` and `place_to`. There `each` has a run's value for every one of the row's `seeds`, beside the `median`.
  Simulated with equal players: a table names a wrong winner in at most 5.6 of 100 cases, for 2, 6 and 10 players with 5, 8 and 32 seeds, and in 3.4 when most runs are good and some very bad. Before, with a fixed factor, it was 18 with 8 seeds, and up to 61 with ten players.
- **Limits.** Task: 16 KB, 200 lines, 1000 seeds, 4 hours. Run: 50 MB, 200 inputs in a tick. Answer of a program: 4096 bytes a line are read and 2000 letters taken, a longer one is refused and costs its turn; 1 MB without the end of a line, 100 lines beside an answer, 16 MB on stderr or no answer within its patience cost the round.

## Numbers (24 cores, Linux, beside a dozen other builds, load 50 to 100)
Averages of 8 seeds, each another world, paused clock, on commit `f3b82fae`; `still` gets 0 everywhere:

| Task | newcomer (near) | goals | random | explore | |
| --- | --- | --- | --- | --- | --- |
| `start_third` mill, third person | 1.00 finished, 30.9 s | 0.50, 101.6 s | 0 | 0 | the program of the guide 1.00, 26.7 s |
| `start_tiles` beacon, from above | 0.75 finished, 110.2 s | 0, 2.5 stars | 0, 1.5 stars | 0, 1.3 stars | solver 1.00, 12.5 s |
| `start_click` hearth, mouse | 1.00 finished, 111.9 s | 0.13, 2.5 of 3 embers | 0, 0.63 embers | 0, 0.63 embers | |

| | |
| --- | --- |
| 104 runs of three games (bench 1, before these tables) counted twice here, and once each on macOS (Apple chip), Linux (x86-64, no graphics card) and Linux (ARM) | the same bytes everywhere; 80 s to 6 min |
| 176 runs of the same tasks (bench 2), 4 games at once here and 8 on another Linux machine without a graphics card | the same tables, and the same `build` |
| 32 runs of `start_tiles`, played and counted | 15 s with 12 games at once |
| one run with 1.9 million inputs and three other hostile files | counted or refused in 14 s, with the build |
| a program that thinks 2 s for each answer, `start_third`, 5 seeds (bench 2) | fastest run 23.1 s and 26.0 s in two tries on the live clock, with 4 and 5 villages finished; the same program without the wait, paused: 12.9 s |
| the solver, `start_tiles`, 5 seeds (bench 2) | live 13.9 s, paused 13.8 s |
| `start_tiles` changed to be won after 1 s with 99 hearts | claimed finished 1, hearts 99; counted finished 0, hearts 0 |
| 40 000 broken task files, 40 000 broken runs | refused with a sentence or read back the same; none stops the program |

## What it does not do
- Windows has not been tried.
- Seeds are not paired when players are compared. Pairing would need fewer of them where some seeds are hard for everybody.
- It does not lock a player in, and does not catch every cheat: a player has your rights. A program that hides itself can outlast its turn and answer in place of the clean build. A table is worth as much as your trust in the players' authors.
- Raw inputs of an outside program are keys and mouse (kinds 1 to 6). Pad and touch only come from runs handed in.
- [What a table does not prove](../../docs/BENCH.md#what-bench-cannot-promise).
