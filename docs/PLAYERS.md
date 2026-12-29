# Players

`tools/bones players` lets up to five programs play your game with words such as `go` and `take`, and reports what is wrong with it only when the same inputs show it again.

```
tools/bones players my_game
```
Four players come with it and cost nothing: they are small programs, no models. Your own program can sit at the same table. The game needs [`agent`](../engine/agent/README.md), which every `kit` game has.

```
planted at level near, seed 1: 4 players, 20 min of play in 24.71 s
goals 4/4: coin_2 (newcomer, round 1, 4.3 s), coin_1 (rule_breaker, round 1, 7.8 s), coin_3 (newcomer, round 1, 19.6 s), chest (newcomer, round 1, 20.4 s)
  rule_breaker: 5 rounds, 300 s, 57 lines, 85 of 105 verbs went well, 4 goals, 4 falls; rounds ended: found the chest (3 times), the figure is stuck, time; its time is up
  ... (the other three)
FOUND the figure is stuck at -5.13 0.41 3.09
  first by hurried, round 6, 35.5 s; met 7 times, credited once
  again: tools/bones players planted --replay data/players/planted/findings/1.txt
not told at level near: the values things, coins, share, menu
```
That was `games/planted --variant 4`, a small game with a bug to choose. Try it: `--variant 1` to `6` each have another, 0 has none.

To watch them at it, plant a fault yourself and run along: `tools/play.sh show_players`.

To drive the page of a game yourself: [the tool link](../engine/agent/README.md#the-link).

## The four
| Player | What it does |
| --- | --- |
| `newcomer` | tries each key once, talks to people, clicks choices, takes what it sees |
| `explorer` | wants to have been everywhere |
| `hurried` | goes for the goals and has no patience |
| `rule_breaker` | runs into walls, presses two keys at once, takes what is not there |

`--team explorer,explorer,hurried` seats others. `--minutes 5` is play for each, in the time of the game, which runs much faster than a clock. What one learns stays with it for the next round: where it has been, where walls
are, who has hurt it.

## See how they played
`--keep` writes every round to `rounds/NAME-N.txt`: which verb began at which tick, all inputs, and how things stood every five seconds. `--replay` with such a file plays the round again in a fresh game and says whether it went the same way.

## What counts
| | |
| --- | --- |
| **FOUND** | the game stops or hangs, a number is none, the figure falls or rises without end, no key moves it any more, or a promise is broken. The inputs were played in a fresh game and showed it again. Met five times, it counts once |
| **suspicion** | a goal nobody got to, or nobody even saw. A replay proves that a try fails, not that there is no way, so this never counts |
| **not proven** | it happened, and did not happen again. Never counts; the inputs are kept |
| **opinion** | what a player says it thinks. Never checked, never counted |

**When it counts.** So that a parachute and a scene are no faults:
- *falls*: more than 60 m down without a rest, and below the box the game gives with `bounds`, or no ground after 30 s more. *Rises*: more than 200 m up, for a minute, without a rest. Not in games whose figure flies.
- *stuck*: every key is tried again and again for a minute, alone and with a jump, and none moves the figure over the ground. A figure that can only hop is stuck.
- *hangs*: no answer for a minute, or for 15 s in which the game was busy all the while. After two hangs a player stops.

When your game itself holds or carries the figure for longer, say so each tick while it lasts, and none of the first two counts: `g.k.agent.busy("scene")`, `g.k.agent.busy("parachute")`.

**One fault may count several times.** Places 8 m apart (falls) or 3 m apart (stuck) are taken for different holes and traps; a rule that holds the figure wherever it stands is then found in several places. The summary says when that may be so.
A game that breaks while its keys are tried, before anybody plays, is a finding too; its replay tries the keys again. The keys are learnt once for each build.

It ends with 1 when something was FOUND, with 0 when not, and with 2 when nobody has played or the call was wrong: an unknown option, a program that ended at once. It needs no graphics card. No finding does not mean there is no bug:
it means these players did not meet one in this time. More `--minutes` and another `--seed` look elsewhere.

**Promises** let the players see what only you can know:
```
g.k.agent.promise("coins are never lost", g.coins >= g.most)
```
Call it each tick. When it does not hold, the state says so, and every player reports it with the inputs that led there.

## What players are told
At level `near`, the default, a player knows what its figure **sees** (in the picture, not behind a wall), **hears** (sounds and words within 25 m), **reads** on the screen and **remembers**. It is not told values, places it has
not seen, or goals whose place nobody has seen, and nothing tells it that something was left out. How far it sees: 80 m, or as far as it gets in 15 seconds when it drives or flies.
**You are told**: the last line of the summary names what was kept from them. `--level handbook` adds the names, `--level all` everything.

A kit game needs no line for this. A game may say more:
```
a.secret("chest")                                  // not even the handbook names it
a.says("bert", "The mill stopped.", bert.pos)      // whoever is near hears it
a.sight(30.0)                                      // how far one sees, in games without a camera of the kit: 10 unless told
a.walls({ name, from, to => my_wall_between(from, to) })
```

## By hand
```
tools/bones players my_game --verbs "look around; explore | take coin | go mill within 40"
```
plays what stands between the `|`, and shows after each what a player is told. It is the quickest way to see your game as a player does. `--verbs FILE` reads a line at a time from a file. The verbs: `go`, `take`, `talk`, `use`, `fight`,
`choose`, `press`, `look`, `jump`, `explore`, `wait`; the [table](../engine/agent/README.md#what-an-outside-player-is-told-and-what-it-answers) says what each takes. A verb becomes keys, mouse and clicks, nothing a person could not do, and
ends with `ok` or with a reason: `"why":"every way there is blocked, still 3.6 m away"`.

## Your own program
```
tools/bones players my_game --yours "python3 my_player.py" --yours "python3 my_player.py" --minutes 10
```
It reads one line of JSON and answers with one line of verbs, over and over:
```python
import json, sys
for line in sys.stdin:
    told = json.loads(line)
    if "over" in told: continue               # the last line of a round wants no answer
    goals = [t["name"] for t in told["sees"] if t["kind"] == "goal"]
    went_well = told.get("did", {"ok": True})["ok"]
    if not went_well: print(json.dumps({"note": told["did"]["why"], "about": told["did"]["verb"], "source": "saw"}))
    print("take " + goals[0] if goals and went_well else "explore", flush=True)
```
Beside the answer it may print lines that begin with `{`:
| | |
| --- | --- |
| `{"note":"..","about":"gate","source":"saw"}` | a note in its own journal; a newer one about the same replaces it. It gets the journal back with the first line of each round. `source`: `saw`, `heard`, `read` or `guess` |
| `{"claim":"mill"}` | tells the others on the board that it goes for this |
| `{"found":"stuck"}` | the keys are tried; if none moves the figure, it is a finding |
| `{"opinion":"..","why":".."}`, and any other `found` | written down as an opinion |
| `{"tokens":1200,"money":0.004}` | what thinking has cost. It is added up and shown as reported; nothing is guessed |

Each has its own copy of the game. What the others learnt comes in `board`: claims, routes to goals, ways that led nowhere, findings.
`--think 60` is how many seconds it may take for a line, `--lines 2000` how often it is asked, `--notes 40` what its journal holds. The game stands still while it thinks. A program that ends or stays silent leaves the table; the others play on.
It is started as you wrote it, with your rights: this is no cage for programs you do not trust. Only what it *says* is treated with care: names, notes and verbs are cut to length and are never a path or a command.

## What they cannot do
- They find what they meet. No finding is no proof that there is no bug.
- On foot, by pointing and from the side the four play whole starters, though not every goal of each. Boats, cars and planes they steer, but do not finish a race or a flight.
- A game that is wrong for less than those times, or in a way none of the kinds covers (a dash through a wall onto good ground, a coin counted twice), is not found, unless a promise says what must hold.
- They judge rules, not looks, and only what the game names: markers, entities, people, words on the screen.
- The tool plays the native game, not the one in a browser. [`games/show_players`](../games/show_players/README.md) seats the same four inside a page, at a game written for it with `agent.Inside`.

What was measured, and how it works: [tools/players](../tools/players/README.md).

## Where things are
`data/players/my_game`: `findings/N.txt` (inputs, for `--replay`), `findings.jsonl`, `board.jsonl`, `opinions.jsonl`, `scores.jsonl`, `journal-NAME.jsonl`, and with `--keep` `rounds/`. No player is told of this folder. A new run replaces them.
