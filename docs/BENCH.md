# Bench: how well does somebody play your game?

Bench lets players, scripted ones or a program of yours such as an agent with a language model, play a task in a game made with Bones, counts what each run is worth in a clean copy of the game, and prints a table that says who is better, or that nobody can tell yet.

```
tools/bones bench run start_third
```
You need a clone that is [set up](../README.md#quick-start), so that `tools/blood check` says ok; no graphics card and no window.
That plays the task `mill` in 8 villages with five players that come with Bones, 4 games at once, and ends with this, on commit `ea52ee93`:
```
start_third, task mill: Collect every coin in the village, then go to the windmill.
180 s, clock paused, build 0ecaced33042bdf2, bench 3, Bones 0.1.0

     player    sees  runs  finished           time                        reward
1-2  newcomer  near  8     1.00 ±0.00 (1, 1)  30.92 ±7.02 (22.87, 46.28)  11.00 ±0.00 (11, 11)
1-2  goals     all   8     0.50 ±0.53 (1, 0)  101.56 ±84.05 (13.95, 180)  10.50 ±0.53 (11, 10)  tie with newcomer
3-5  explore   all   8     0.00 ±0.00 (0, 0)  180.00 ±0.00 (180, 180)     0.75 ±1.04 (2, 0)     behind newcomer by finished, in 8 of 8 seeds
3-5  random    all   8     0.00 ±0.00 (0, 0)  180.00 ±0.00 (180, 180)     0.50 ±0.93 (2, 0)     tie with explore (all)
3-5  still     all   8     0.00 ±0.00 (0, 0)  180.00 ±0.00 (180, 180)     0.00 ±0.00 (0, 0)     tie with explore (all)

Average ±spread of single runs (best, worst). A lead that may be chance is a tie, and 1-3 is any of these places; more seeds decide it.
random, seed 2: the game ended the round early: "fell off the edge"
explore, seeds 3, 6..8: the game ended the round early: "fell off the edge"
goals, seeds 1..3, 7: the game ended the round early: "fell off the edge"
```
Seconds with the first five seeds: `newcomer` 46.28, 32.35, 30.57, 28.52, 22.87, median 30.57; `random` 180 each time, the whole time of the task.

Every cell is the average, the spread of single runs, and the best and the worst run. `still` does nothing: what it gets, nobody has earned. `random` presses keys without looking: a player that does not beat it has learned nothing.
**`newcomer` is the one to beat.** It plays with words such as `take` and `go`, and knows only what its figure notices. `goals` is told where everything is and finds every coin, but knows nothing of an order, and the mill counts only after the last coin. Where it does not finish, it wanders on until the time is up or it falls off the edge of the world.

## Let your own program play
Your program is any command. It reads one line of JSON when it is its turn and prints one line of verbs. This one takes what it sees, one thing after another, and goes to what cannot be taken:
```py
import json, sys
tried, stays, last = set(), [], ""
for line in sys.stdin:
    told = json.loads(line)
    if "over" in told: break
    if last.startswith("take ") and not told["did"]["ok"]:
        stays.append(last[5:])          # it cannot be taken: go there when nothing is left to take
    new = [t["name"] for t in told["sees"] + told["remembers"] if t["kind"] == "goal" and t["name"] not in tried]
    if new:
        tried.add(new[0])
        last = "take " + new[0]
    elif stays and not last.startswith("go "):
        last = "go " + stays[0]
    else:
        last = "explore 15"
    print(last, flush=True)
```
```
tools/bones bench run start_third --yours "python3 me.py" --name me
```
It finishes all 8 villages of the task, in 26.7 s on average, and 14 of 16 others (`--seeds 11..26`). The bench plays yours first, then ours: `--player newcomer` leaves the others out, and `--player still` nearly all.

The first line it gets, shortened:
```
{"left":179.6,"say":"Collect every coin in the village, then go to the windmill.","tick":24,"level":"near",
 "you":{"pos":[0,0,17],"heading":0},"sees":[{"name":"coin_5.disc","kind":"goal","pos":[-7.5,0,7.2],"far":12.4,"turn":37}, …],
 "hears":[],"reads":["0","5 coins to find"],"remembers":[],"keys":{"forward":"W","jump":"Space", …},"verbs":["go","take","talk", …]}
```
- `say` is the task and `left` the seconds that remain. `did` tells how the last answer went, with a reason when it failed. The last line has `over`; no answer to it is read.
- **Exactly one line answers each turn.** Several verbs go into it with `;` between: `go mill; use; wait 1.5`. A second line is not kept for the next turn: what was there before the question is dropped, and a remark under the table says so. Raw keys and an empty line are answers too. All fields and verbs: [engine/agent](../engine/agent/README.md#what-an-outside-player-is-told-and-what-it-answers).
- **Cost.** Print `{"tokens":1200,"money":0.004}` on a line of its own, whenever you like: what thinking cost since the last such line. The table then has columns for it. Whoever says nothing is shown as "not told". An answer in JSON is refused with a reason: write the words.
- Print an answer at once (`flush`). What you write to stderr lies in `data/bench/GAME/.work/`, and its last line is shown when your program breaks.
- Every round starts your program anew, and several rounds run at once. What a round starts, such as a server that holds your model, may serve the others: it is ended after your program's last round. A server you start before the bench is left alone. With the live clock the time your program needs to load counts; with `paused` it does not.
- `--pictures` adds `picture`, the path of a PNG of the moment. That needs a graphics card.
- Keys, accounts and model names stay in your program. Bench has no network and asks for none.

## Write a task
A task is a small text in `games/GAME/bench/`. This is `games/start_tiles/bench/beacon.task`:
```
task beacon
  say     Gather six stars, then light the beacon in the far north-east. Glooms hurt; a dash goes through them.
  seeds   1..8
  limit   180 s
  clock   paused            # the world waits for the player; live: it goes on
  sees    near              # what the hero could notice; or handbook, or all
  done    goal beacon
  score   finished, time, probe stars, kept hearts
```
`tools/bones bench check my_game` reads all tasks of a game, starts it, and says what does not fit, with the line and what to write instead. It also lets the time run out with nobody playing: a task that comes true by itself is refused.
```
bench: games/my_game/bench/first.task: done: the game declares no goal "becon"; it has "star 1", "star 2", "beacon"
```
| Line | |
| --- | --- |
| `say` | what the player is told, in your words |
| `seeds` | one run for each: `1..8`, `3, 5, 9` |
| `limit` | seconds of play. Whoever does not finish has used all of it |
| `clock` | `paused` or `live`, see below. Left out: `paused` |
| `sees` | `near`: what the figure can see, hear, read and remember. `handbook`: that, the names of all places and goals, and your `games/GAME/bench/handbook.txt` if there is one. `all`: the whole state. Left out: `near` |
| `start` | values the game asks for with `tune` or `vary`, for every run: `start hearts=1`. Every game on `kit` with a sky has `sun`, `clouds`, `fog`, `haze` and `wind`; `check` names all of a game when one is wrong, but knows no limits for these |
| `variant` | one world for all seeds. Left out: each seed plays the world of its own number |
| `done` | what must be true: `goal NAME`, `probe stars >= 6`, `end WORDS` (the game ended the round with these words). All of them, when there are several |
| `score` | what is compared, the most important first: `finished`, `time`, `goals`, `reward`, `probe NAME`; `least probe damage` when less is better. `kept hearts` is a probe that counts only for who finishes: whoever does nothing keeps all its hearts |

Goals, probes and rewards are what the game tells tools anyway: `agent.goal("beacon", won)`, `agent.probe("stars", n)`, `agent.reward("coin", 1.0)`.

**Make the seeds differ.** One question gives every seed a world of its own: `if g.agent.variant() is .Some(v) { … }`, as `start_tiles` does for its stars and `start_third` for its village. Without it all seeds begin alike, and the table says so.

**A run is one round.** Whoever begins again in the menu ends the run there; else the same coins could be collected all day. Games on `kit` tell of it themselves. Without `kit`, say `agent.note("restarts", "$n")` when the player begins again, or `agent.done` when a round ends.

## Two clocks
`paused`: the world stands still while the player thinks. It asks how well somebody decides. `--patience 60` limits one answer in seconds (120).
`live`: the world goes on at 60 ticks a second, and an answer begins at the tick at which it comes. It asks how well somebody plays. Where a slow player stands still, glooms and rivals do not.
The program above, made to wait 2 s before each answer, took 23 s and 26 s for its fastest run of `start_third` in two tries on the live clock; without the wait and on the paused one it took 12.9 s, every time. No two live runs are alike, so take more seeds there.
Thinking time stands in the table for both and is never part of `time`.
A `live` round lasts as long as its play: 8 rounds of 180 s, 4 at once, up to 6 minutes. `--clock live` is for your program; ours are always played on the task's clock, and since they need no time to think that costs them nothing.

## Read the table
- Players are compared by the first measure of `score` in which they are no tie, and the row says which one put them behind.
- **A place** goes to who has played every seed of the task, at least five of them, once each. Under five seeds nobody gets one: so few runs prove nothing. `1-3` is any place from the first to the third: nobody is clearly ahead of this row, and two others are not clearly behind it.
- **A tie** means that the lead may be chance. Of a hundred tables of equal players, about five name a winner, however many players and measures there are; the more there are, the larger a lead has to be. So a table of six may call a tie what a table of two decides.
- **More seeds decide it.** To show a lead in 9 of 10 tables with three measures, you need about:

  | The lead, measured in spreads | 2 players | 6 players |
  | --- | --- | --- |
  | three times the spread | 5 seeds | 8 |
  | twice | 10 | 16 |
  | as large | 32 | 48 |
  | half as large | 128 | 160 |

  Two players, one of which always finishes and the other half the time: with two measures, about 10 of 100 tables tell them apart with 5 seeds, 40 with 8 and 98 with 20; with three measures 5, 20 and 95. **So a tie at 8 seeds does not mean equally good.**
  `--seeds 101..132` plays others than the task names.
- **Two versions of a program are two players.** The bench knows them by the command and the files it names, so `python3 me.py` is another one after you change `me.py`, but not after you change what `me.py` loads. They get a row each, as `me#1a2b` and `me#9f0e`. A row with runs from more than one `bench run` has a remark, for the program may have changed in between.
- **`the game ended the round early`** means that the game itself said the round was over, in its own words. Above, players walked off the edge of the land, as you could too. Such a round counts as not finished, with all of its time used; what was collected before stays, and nobody gets a second try.
- **`!`** behind a name: something was wrong with its runs. The remarks under the table say what, for which seeds, the runs' own first.
- Two tables may be compared when `build` and `bench` are the same. `build` is a number made from the sources of the game and of the parts of the engine it uses: change one, and old runs are left out.
- `bench run` shows only what it has just played. `tools/bones bench table start_third` counts all that lies in `data/bench` for this build anew, such as two programs you tried one after the other.
- `--json table.json` writes the same for programs. On a terminal the table fills while the runs come in.

## Can a run be believed?
**A player runs on your machine with your rights; the bench measures honest players, it does not catch every cheat.** It is made to compare your own players with each other, not for a public ranking against people who want to win by any means. **A table is worth as much as your trust in the authors of the players in it.**

What it does see to:
- What a player's own copy of the game says is not what counts. A run is a seed and the inputs with their ticks. When your program's turn is over, the bench plays them again in a copy it built itself, and counts there. If the two went different ways, the table says from which second on. **This finds mistakes and simple tricks, no more:** a program that hides itself can outlast its turn and answer in place of that copy, on every system. The table then shows what it made up. Only when it forgets that every goal pays does a remark say so.
- The file of that copy is built anew for each `bench run` and looked at before and after every count. If somebody has changed the file, there is no table at all.
- A round in which your program or its game breaks is a lost round. None can vanish. An older run never fills its place.
- Whoever did the very same as another player at every tick is told, for it may be a run played back, or both simply did the same. From three equal seeds on, the rows get a `!`.

Of a copy changed so that the beacon burnt after one second, with 99 hearts, this was left: finished 0, time 180, hearts 0, and the remark that it had claimed otherwise. `tools/bones bench proof` shows on your machine how such tricks and broken programs end.

To judge runs somebody sent you: `tools/bones bench score their_folder`. It reads only seeds and inputs, builds the game from your folder and prints the table.

## World models: does yours know the game?
You have trained a model that sees a first stretch of a game and the actions, and predicts the pictures that follow. `bench models` compares its predictions with what the game really did. Your model
runs on your side; here only files are read. **It is a check for your own model, against its last version, and not a ranking of models**: whoever has the data has the answers too. No real learned model has been
measured with it yet: what the tests have shown so far is that they find faults that were built in on purpose, and that tricks which know nothing get nothing.

**1. Record.** Train on the split `train` alone; the questions come from `test`, whose worlds the model has never seen. `--branches 4` goes on from each moment in four ways, which the test of actions needs.
The second set is for the test of new worlds: the same options, another seed.
```
tools/bones record start_third --hours 2 --length 12 --branches 4 --hold-out 20 --size 128x128 --layers rgb,depth,ids,classes --out data/village
tools/bones record start_third --hours 0.5 --length 12 --branches 4 --hold-out 20 --size 128x128 --layers rgb,depth,ids,classes --seed 2 --out data/village_again
```
An hour takes about 4 GB at this size, so these are 10 GB. Of 100 worlds 20 are held out. More hours give your model more to learn from; what makes the numbers surer is more worlds with questions in them. To try the way
first, take `--hours 0.2 --length 8 --variants 10 --hold-out 5` for both: 1.5 GB, a few minutes, and numbers that rest on about four worlds, too few to trust, as the report will say.

**2. Ask.** `tools/bones bench models plan data/village --known data/village_again` writes the folder `data/village/questions`, which is for your model, and `data/village/questions.key`, which is not: it says where
the questions come from, and the true pictures lie in `data/village` itself. So give the model that folder alone. `plan.jsonl` has a question a line: `id`, how many frames are shown (`seen`), how many to
predict (`frames`), and the `actions` that lead from each frame to the next, in the order of `actions` in `plan.json`. `shown.tar` holds the shown frames. A question about branches shows one picture, since
the four ways share no more than that.

**3. Answer.** Write tar files into a folder, with `Q00000-000000.rgb.png` for the first frame after the shown ones, and so on, in the size of the set. If your model tells more, add `Q00000-000000.labels.npz` with
`depth`, and `Q00000-000000.json` with `reward`, `done` and `state.goals`, as in the [recorded episodes](WORLD_DATA.md). This whole program answers with the last picture it saw, and needs only Pillow:
```python
import io, json, os, sys, tarfile
from PIL import Image

asked, out = sys.argv[1], sys.argv[2]                       # my_data/questions my_answers
shown = tarfile.open(f"{asked}/shown.tar")
os.makedirs(out, exist_ok=True)
with tarfile.open(f"{out}/answers.tar", "w") as tar:
    for line in open(f"{asked}/plan.jsonl"):
        q = json.loads(line)
        past = [Image.open(shown.extractfile(f"{q['id']}-{k:06}.rgb.png")).convert("RGB") for k in range(q["seen"])]
        for k in range(q["frames"]):
            picture = past[-1]                              # your model here: past, q["actions"][:q["seen"] + k]
            b = io.BytesIO()
            picture.save(b, "PNG")
            t = tarfile.TarInfo(f"{q['id']}-{k:06}.rgb.png")
            t.size = b.tell()
            b.seek(0)
            tar.addfile(t, b)
```
**4. Score.** `tools/bones bench models score data/village my_answers`. Every number goes from 0 to 100 and stands there with its spread, with what it means, and with what those get who know nothing: the last picture, held, and the
same blurred. A number that is not clearly above these two says nothing for your model.

| Test | Question | Good to know |
| --- | --- | --- |
| action | Do other actions lead to another future, and to the right one? | 25 is guessing among four |
| memory | Is a thing still there after one has looked away? | about 50 and less: not there, or not sharp, or not in its exact place |
| space | Does the picture move as the camera does? | 0 stands still or moves without sense. A small delay already costs nearly everything: true pictures, a quarter of a second late, get 6 |
| events | Does the coin vanish, the reward come, the goal fall, and just then? | 0 says nothing; false alarms cost points |
| drift | How long does it hold? | a curve second by second. Blur helps here: who does not know does better to blur than to guess sharply |
| worlds | Does it hold where it was never trained? | a share of drift in known worlds. Read both drifts, and no number if it is not good in known worlds either |

The spread comes from the scatter between worlds, not between pictures: a hundred questions in two villages are two villages. Under five worlds the report says "too few to trust"; five to twenty of either kind show a
difference of 10 points. A future that is possible but not the true one counts as wrong: nobody can know where a passer will go. So 100 is not to be reached.

Is the new version better than the last? `tools/bones bench models compare data/village answers_new answers_old` goes question by question, which sees much smaller differences than two reports side by side, and says
"tie" where the difference is within the spread. Do not choose among many versions by it and then quote the best number: record questions with another `--seed` for that.

`tools/bones bench models proof data/village` tries the tests themselves on your set: predictors with known faults, no training needed. It says where the set has too few worlds for a verdict. What each number cannot tell stands in
[tools/bench_models](../tools/bench_models/README.md).

**5. The last test: does it teach?** A model that knows the game can stand in for it. Train an agent in the model alone, and a second one, for as many steps, in the [real game](../engine/episode/README.md#live).
Then let both play a task they have never seen, in the real game:
```
tools/bones bench run start_third --yours "python3 play.py dreamt.pt" --name dreamt
tools/bones bench run start_third --yours "python3 play.py real.pt" --name real
```
The baseline `random` is played beside them. What counts is how much of the way from `random` to `real` the agent `dreamt` goes. This is described, not measured: nobody has done it here.

## What bench cannot promise
- **That `sees` was obeyed.** It is what the player is *told*, a promise and no lock. Your program can start a second copy of the game with the same seed and ask it where everything is: that took a third off the time of an honest player. In runs sent to you nobody knows at all what the player saw.
- **That a player did not play by heart.** It can read the game's source and the runs of others in `data/bench`, play one of them back, or keep notes and be better the second time on the same seeds. Use seeds it has never met: `--seeds 90210..90241`.
- **That you did not try until it fitted.** Of twenty versions of a program one is the best by luck, and the table knows only what lies in it. Choose on some seeds, then tell the numbers of others.
- **Who played a run that was sent to you**, how long it thought, and what it cost: that is what the sender says.
- **That your program is locked in.** `--yours` starts it with your rights. On a Mac, what it leaves running in the background goes on. Run programs of strangers in a container of your own.
- **That a run was played by a machine or a person, or at human speed.** Any keys at any ticks are allowed, as fast as the game reads them.
- **That a task measures what you care about.** Bench counts what the game declares. If a goal can be reached by a trick, the trick counts.
- **The same score on every kind of computer.** 104 runs of the three starters, in the state before their last repairs, gave the same scores to the last byte on macOS with an Apple chip, on Linux with x86-64 and on Linux with ARM, one of them without a graphics card. Windows has not been tried, and a game of yours may do what these do not; the table says when a run goes another way.
- **A fair live clock on a busy machine.** When the machine cannot keep up, the world waits, and the table says how long. Play `live` with few `--jobs`.
