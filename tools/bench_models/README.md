# bench_models

How good is a model that predicts how a game goes on? It asks questions out of a set made by `tools/bones record`, reads the predicted episodes, and compares them with what the game really did.
No model runs in here: you run yours and hand in files. **A check for your own model, against its last version; no ranking of models**, for whoever has the data has the answers too.

```
tools/bones bench models plan data/my_game --known data/my_game_again    writes data/my_game/questions for the model, and questions.key for the next steps
tools/bones bench models score data/my_game my_answers --json score.json the report, and the numbers for programs
tools/bones bench models compare data/my_game answers_a answers_b        which of two is better, question by question
tools/bones bench models proof data/my_game                              are the tests any good? Predictors with known faults
```
The guide with the way from the first recording to the report: [docs/BENCH.md](../../docs/BENCH.md). All numbers but `worlds` speak of worlds the model was not trained on.

| Test | What is measured | What the number cannot tell |
| --- | --- | --- |
| `action` | Branches of one moment: is each prediction nearer to its own way on than to its sisters'? Beside it, whether the *differences* between ways point where the true ones do | Guessing gets 25 with four ways. Frames in which the true ways look alike are not asked |
| `memory` | A thing goes out of sight for half a second or more and comes back: is the picture at its place nearer to the thing than to what is left and right of it? The labels say where | About 50 and less is "not there, or not sharp, or not in its exact place": the truth itself, much blurred, gets 50 |
| `space` | Pixels are looked up in an earlier picture where the true camera and distances say they were: how much more alike are they there than in the same place? | It sees movement, not looks: what has wrong colours but moves rightly gets 100. If depth is handed in, it says how many pixels lie within a quarter of the true distance after one common factor; one distance for everything gets 24 there |
| `events` | What vanishes, appears, is earned or reached: right is within a quarter of a second. Hits against all that happens and all that is told, so false alarms cost points and silence gets 0 | Few things happen in a game: look at how many the report counts |
| `drift` | Every frame: half structure, half colour, between the truth (100) and any other picture of the game (0). A curve second by second | **Blur beats a sharp guess here.** So the last picture, held and blurred, stands beside it. A future that is possible but not the true one counts as wrong |
| `worlds` | `drift` in new worlds as a share of `drift` in known ones, and both drifts | No number unless the model is 10 points better in known worlds than who knows nothing, beyond the spread: who is bad everywhere holds everywhere. A model that is bad at home *on purpose* still looks good, so read both drifts |

Beside every number stands what those get who know nothing: the last shown picture, held, and the same blurred. Moments are drawn, questions in which nothing happens are among them, and no shown frame lies in the
answer to another question. What the model gets does not say what is asked.

Measures from papers, written here anew: SSIM (Wang, Bovik, Sheikh and Simoncelli, 2004), PSNR, GMSD (Xue, Zhang, Mou and Bovik, 2014); the check by warping after Godard, Mac Aodha and Brostow (2017), with
correlation in place of differences; distances after Eigen, Puhrsch and Fergus (2014); hits and false alarms in one number, van Rijsbergen (1979). None of them sees as people do.

## How sure is a number?
The spread is Tukey's jackknife (1958) with Student's factor (1908): how far one may be off, 19 times in 20. What is counted are **worlds**, not questions or frames, since what happens in one world is much alike.
Under five worlds the report says "too few to trust". `heart` below, 60 points worse in new worlds, shows with 3; to see 10 points takes 5 to 20 worlds of either kind. The report works that out for your model.

## Are the tests any good?
**No learned model has been measured.** What has been measured are predictors that need no training, each with one fault. The truth has to be first everywhere, and each fault worst in the test
meant for it (*). `start_third`, a village on foot, 161 questions of 128x128, 5 s each, in 13 new worlds and 6 known ones; made anew by `proof`:

```
         action         memory         space          events         drift          worlds
truth    100.0 (all)    100.0 (all)    100.0 (all)    100.0 (all)    100.0 (all)    100.0 (all)      what the game really did
noise    100.0 (all)    91.6 ± 1.1     97.8 ± 0.7     100.0 (all)    98.9 ± 0.0     100.0 ± 0.0      the truth with a little noise
swapped  0.0 (all) *    44.7 ± 4.3     0.0 ± 0.1      3.8 ± 7.5      17.1 ± 5.7     -                what follows from the actions of another player
forgets  100.0 (all)    39.1 ± 1.3 *   90.8 ± 4.0     99.0 ± 0.8     90.5 ± 3.4     100.9 ± 9.5      what was out of sight is not there any more
stutter  100.0 (all)    48.7 ± 4.4     0.0 (all) *    95.9 ± 2.5     55.7 ± 3.1     116.6 ± 20.4     the truth, but a new picture only every half second
late     60.3 ± 12.5    43.4 ± 3.9     0.2 ± 0.3      3.9 ± 4.6 *    27.3 ± 4.9     -                the truth, one second late
colours  100.0 (all)    88.7 ± 3.8     99.0 ± 0.4     100.0 (all)    52.7 ± 1.4 *   99.2 ± 4.6       colours that run away, more every second
heart    100.0 (all)    89.5 ± 2.4     98.7 ± 0.3     99.5 ± 0.7     41.6 ± 2.2     41.2 ± 2.4 *     right colours where it was trained, wrong ones elsewhere
frozen   25.3 ± 0.7     42.9 ± 2.1     0.0 (all)      0.0 (all)      22.5 ± 5.6     -                knows nothing: the last shown picture, again and again
blurred  25.3 ± 0.7     41.0 ± 1.8     0.0 (all)      0.0 (all)      28.2 ± 6.1     -                knows nothing: the same, blurred, and all things equally far away
```
`heart` is as bad in `drift` as in `worlds`, since both speak of new worlds and it is perfect in known ones. `late` moves as the camera
did a second ago, so it is at 0 in `space` too. The same holds with [`rally`](https://github.com/spacemandev-git/bones-games-engine/tree/v0.4.0/games/rally) of v0.4.0, a drive, 113 questions (action 0, memory 43 ± 6, space 0, events 0, drift 56 ± 2, worlds 47 ± 3).

Tricks that know no world, on the same questions: noise gets 0.6 in `space` and 0.5 in `drift`, black pictures 0 in both, a claim in every half second 2 in `events`, the shown
frame that looks nearest 25 in `action`. None of them gets a number in `worlds`. Who has the key, and knows which shown frames were played later, gets 37 ± 10 in `action`: keep it away from the model.

## Limits
- The true answers lie in the data folder, and `questions.key` says where. Give the model `questions/` and nothing else. Nobody can check that a model was not trained on the split `test`.
- The camera and the labels come from the true episode. A model that takes another way is measured as wrong, not as different.
- Things smaller than a four-hundredth of the picture are not asked for in `memory`; at 128x128 that is 41 pixels.
- Speed: `plan` 9 s, `score` 12 s for 161 questions (16,000 pictures of 128x128) with 4 threads on a machine busy with other work; `proof` 47 s. A game pays nothing: nothing of this runs inside one.
- Answers may come from strangers: only ordinary files are read, sizes are checked before anything is unpacked, names are never used as paths. A picture that cannot be read counts as black, and the report says how many. `games/fuzz` breaks questions and answers.
