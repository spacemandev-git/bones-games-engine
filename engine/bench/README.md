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

`tools/bench` plays: it starts the games, the recorder's players, the roles of `tools/players` and outside programs, and lets a clean build count. `tools/bones bench proof` tries all of that in a minute or two: the same runs twice, a lie, a program that begins again to be paid twice, five broken ones. `tools/bench/solver` is an outside player that knows `start_tiles` by heart: a bench
that does not put it first is broken.

## Rules
- **Only the clean build counts.** A score comes from a game built out of this folder that was given the episode's line from the task and the inputs of the run, and nothing else. `build` is a hash of the sources and assets of the game and of every engine package
  it uses.
- **Same looks for everybody.** Whether a task is done is looked at every 3 ticks, however the answers fell. A goal counts once it was reached, a probe only at a look.
- **Who does not finish has used all the time.** Whoever leaves early, breaks or gives no answer lets go of every key and stands still for the rest: the world goes on without them.
- **One round.** A run ends when the player begins again in a menu: goals and rewards of an earlier round would else count twice.
- **A tie** is a difference of averages below `(2.58 + 6 / (n + m - 2)) * sqrt(a² / n + b² / m)`, close to Student's t at one in a hundred, and anything with fewer than 3 runs. With the usual 2 standard errors, looking at four measures in turn called one of two equal
  players better in 18 of 100 tables of 8 seeds; now it is 2 to 3. Players are compared by the first measure that is no tie, and each with the first of the place above, so that a chain of ties does not lift anybody.
- **Limits.** Task: 16 KB, 200 lines, 1000 seeds, 4 hours. Run: 50 MB, 200 inputs in a tick. Answer of a program: 4096 bytes a line, 100 lines beside it, 16 MB on stderr, and its patience in seconds.

## Numbers (24 cores, Linux, beside a dozen other builds, load 50 to 100)
Averages of 8 seeds, each another world, paused clock; `still` gets 0 everywhere:

| Task | newcomer (near) | goals | random | explore | |
| --- | --- | --- | --- | --- | --- |
| `start_third` mill, third person | 1.00 finished, 32.0 s | 0.75, 61.4 s | 0 | 0 | |
| `start_tiles` beacon, from above | 0.75 finished, 102.6 s | 0, 1.6 stars | 0, 1.5 stars | 0, 1.3 stars | solver 1.00, 12.5 s |
| `start_click` hearth, mouse | 1.00 finished, 89.0 s | 0, 1.6 of 3 embers | 0, 0.63 embers | 0, 0.63 embers | |

| | |
| --- | --- |
| 104 runs of three games counted twice here, and once each on macOS (Apple chip), Linux (x86-64, no graphics card) and Linux (ARM) | the same bytes everywhere; 80 s to 6 min |
| 32 runs of `start_tiles`, played and counted | 15 s with 12 games at once |
| one run with 1.9 million inputs and three other hostile files | counted or refused in 14 s, with the build |
| a program that thinks 2 s for each answer, `start_third`, 5 seeds | fastest run 23.3 s on the live clock; the same program without the wait, paused: 12.4 s |
| the solver, `start_tiles`, 5 seeds | live 13.5 s, paused 13.8 s |
| `start_tiles` changed to be won after 1 s with 99 hearts | claimed finished 1, hearts 99; counted finished 0, hearts 0 |
| 40 000 broken task files, 40 000 broken runs | refused with a sentence or read back the same; none stops the program |

## What it does not do
- Windows has not been tried.
- Ties are judged measure by measure and seed for seed independently; pairing the seeds would need fewer of them.
- Raw inputs of an outside program are keys and mouse (kinds 1 to 6). Pad and touch only come from runs handed in.
- [What a table does not prove](../../docs/BENCH.md#what-bench-cannot-promise).
