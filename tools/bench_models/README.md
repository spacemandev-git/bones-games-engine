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
| `worlds` | `drift` in held-out worlds as a share of `drift` in known ones | It says nothing when the new worlds are harder by themselves. So the last shown picture, held, is scored beside it: it knows no world and must get about 100 |

Beside `drift` stand three measures from papers, written here anew: SSIM (Wang, Bovik, Sheikh and Simoncelli, 2004), PSNR, and GMSD (Xue, Zhang, Mou and Bovik, 2014). The check by warping follows Godard,
Mac Aodha and Brostow (2017), the one of distances Eigen, Puhrsch and Fergus (2014), and the spread is Tukey's jackknife (1958): two standard errors, over stretches of play and not over frames, which would
make every number look far too sure. None of the measures sees as people do.

## Are the tests any good?
**No learned model has been measured with it yet.** What has been measured are predictors that need no training, each with one fault. The truth has to be first everywhere, and each fault worst in the test
meant for it (*). `start_third`, a village on foot, @THIRD_Q@ questions of 128x128, 5 s each; made anew by `proof`:

@THIRD@

The same with `rally`, a drive, @RALLY_Q@ questions: @RALLY_TEXT@

Faults that are not about one thing alone show in several tests, and rightly: a model that blurs everything it was not trained on got 73 in `worlds` and 49 in `memory`, since small things blur away.

## How many questions
@MANY@

## Limits
- Nobody checks that a model has not seen the test split. `questions/` holds all it needs: `shown.tar` and the actions.
- The camera and the labels come from the true episode. A model that takes another way is measured as wrong, not as different.
- Things smaller than a four-hundredth of the picture are not asked for in `memory`; at 128x128 that is 41 pixels.
- `events` and `memory` depend on what the players did. The report says how many stretches each number rests on; under five it says so.
- Speed: @SPEED@
- Answers may come from strangers: sizes are checked before anything is unpacked, names are never used as paths, what cannot be read counts as a black picture. `games/fuzz` breaks questions and answers.
