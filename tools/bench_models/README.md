# bench_models

How good is a model that predicts how a game goes on? It asks questions out of a set made by `tools/bones record`, reads the predicted episodes, and compares them with what the game really
did. No model runs in here: you run yours and hand in files.

```
tools/bones bench models plan data/my_game --known data/my_game_again    writes data/my_game/questions
tools/bones bench models score data/my_game my_answers --json score.json the report, and the numbers for programs
tools/bones bench models proof data/my_game                              are the tests any good? Eight predictors with known faults
```
The guide with the way from the first recording to the report: [docs/BENCH.md](../../docs/BENCH.md).

| Test | What is measured | What the number cannot tell |
| --- | --- | --- |
| `action` | Branches of one moment: is each prediction nearer to its own way on than to its sisters'? Beside it, whether the *differences* between ways point where the true ones do | A model with one good way and three that are all alike can still guess. Frames in which the true ways look alike are not asked |
| `memory` | A thing goes out of sight for half a second or more and comes back: is the picture at its place nearer to the thing than to what is left and right of it? The labels say where | It wants the thing in the exact place. A model that remembers it a metre further left gets no more than one that forgot it, and so does one that blurs it away. Under 50 is "not there"; 40 to 46 is usual then |
| `space` | Pixels are carried from one picture to a later one by the true camera and depth: do they fit better than unmoved ones? | Moving somehow gets 50 to 75. What is wrong in colour but moves rightly gets 100. If depth is handed in: pixels within a quarter of the true distance after one common factor, so metres need not be yours |
| `events` | What vanishes, appears, is earned or reached: within a quarter of a second, and *not* in the second after | Who never says anything gets 50. Pictures and json files count alike |
| `drift` | Every frame: half structure, half colour, between the truth (100) and any other picture of the game (0). A curve second by second | A future that is possible but not the true one counts as wrong: a passer who turns left instead of right costs as much as a fault |
| `worlds` | `drift` in held-out worlds as a share of `drift` in known ones | It says nothing when the new worlds are harder by themselves. So the last shown picture, held, is scored beside it: it knows no world and must get about 100. Under that, a part of the loss is the worlds' and not the model's |

Beside `drift` stand three measures from papers, written here anew: SSIM (Wang, Bovik, Sheikh and Simoncelli, 2004), PSNR, and GMSD (Xue, Zhang, Mou and Bovik, 2014). The check by warping follows Godard,
Mac Aodha and Brostow (2017), the one of distances Eigen, Puhrsch and Fergus (2014), and the spread is Tukey's jackknife (1958): two standard errors, over stretches of play and not over frames, which would
make every number look far too sure. None of the measures sees as people do.

## Are the tests any good?
**No learned model has been measured with it yet.** What has been measured are predictors that need no training, each with one fault. The truth has to be first everywhere, and each fault worst in the test
meant for it (*). `start_third`, a village on foot, 101 questions of 128x128, 5 s each; made anew by `proof`:

```
         action         memory         space          events         drift          worlds
truth    100.0 ± 0.0    100.0 ± 0.0    100.0 ± 0.0    100.0 ± 0.0    100.0 ± 0.0    100.0 ± 0.0      what the game really did
noise    100.0 ± 0.0    90.8 ± 0.8     98.1 ± 0.2     100.0 ± 0.0    98.8 ± 0.0     100.0 ± 0.0      the truth with a little noise
swapped  0.0 ± 0.0 *    44.3 ± 4.7     66.9 ± 2.0     51.4 ± 2.9     16.4 ± 4.1     56.1 ± 19.3      what follows from the actions of another player
forgets  100.0 ± 0.0    39.0 ± 1.9 *   96.9 ± 0.7     98.1 ± 2.1     90.2 ± 1.6     100.0 ± 4.8      what was out of sight is not there any more
frozen   25.0 ± 0.0     42.7 ± 5.0     0.0 ± 0.0 *    50.0 ± 0.0     21.5 ± 4.9     64.6 ± 25.4      the last shown picture, again and again
late     61.1 ± 18.8    43.3 ± 5.1     63.9 ± 2.3     0.0 ± 0.0 *    25.6 ± 4.2     70.7 ± 17.8      the truth, one second late
colours  100.0 ± 0.0    89.4 ± 2.4     99.8 ± 0.1     99.5 ± 1.0     49.8 ± 1.1 *   100.0 ± 2.9      colours that run away, more every second
heart    100.0 ± 0.0    87.9 ± 1.1     99.8 ± 0.2     99.5 ± 1.0     48.7 ± 7.5     37.8 ± 1.2 *     right colours where it was trained, wrong ones elsewhere
```

The same with `rally`, a drive, 23 questions: each fault that can be tried is worst in its own test too (action 0, space 0, events 0, drift 60, worlds 51). A driver does not look back, so `memory` is not asked there, and `proof` says so. With
4 drives in new worlds and 2 events this is a check of the method, not of a model.

Faults that are not about one thing alone show in several tests, and rightly: a model that blurs everything it was not trained on got 73 in `worlds` and 49 in `memory`, since small things blur away.

## How many questions
For a gross fault in new worlds a handful of stretches of play of either kind is enough: `heart` stands at 51 ± 6 with 4 and 8 of them, at 38 ± 1 with 9 and 17, at 30 ± 1 with 78 and 85. A small difference is another matter. Weak predictors
such as `late` scatter so much from place to place that 120 to 170 stretches of either kind are needed to show 10 points; from 9 stretches the report guessed 40 to 80, so it now says when it guesses from
few. In both sets the last picture, held, stayed under 100 (65 ± 25 and 82 ± 15): those new villages are harder by themselves.

## Limits
- Nobody checks that a model has not seen the test split. `questions/` holds all it needs: `shown.tar` and the actions.
- The camera and the labels come from the true episode. A model that takes another way is measured as wrong, not as different.
- Things smaller than a four-hundredth of the picture are not asked for in `memory`; at 128x128 that is 41 pixels.
- `events` and `memory` depend on what the players did. The report says how many stretches each number rests on; under five it says so.
- Speed: `plan` 7 s, `score` 5 s for 101 questions (9,900 pictures of 128x128) with 4 threads on a machine busy with other work; `proof` 36 s. A game pays nothing: nothing of this runs inside one.
- Answers may come from strangers: sizes are checked before anything is unpacked, names are never used as paths, what cannot be read counts as a black picture. `games/fuzz` breaks questions and answers.
