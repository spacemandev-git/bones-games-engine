# record

Plays a game many times over, with varied players in varied worlds, and leaves a data set: pictures, actions, exact labels, state, and a recipe that makes
each episode again. What the files hold stands in [docs/WORLD_DATA.md](../../docs/WORLD_DATA.md); this page is about the program that makes them.

```
tools/bones record my_game --hours 2 --layers rgb,depth       two hours of play in data/my_game
tools/bones record my_game --hours 5 --layers rgb,depth       the same data set, three hours longer; also goes on after Ctrl-C
tools/bones record --check data/my_game                       looks for faults
tools/bones record --again data/my_game --size 512x512        the same episodes, drawn larger, and compared state by state
tools/bones record my_game --episodes 200 --branches 8        25 moments, each continued in 8 ways
```
`tools/bones record --help` lists every option. The game needs [`agent`](../../engine/agent/README.md) (every `kit` game has it), and nothing else: the program finds
out by itself what the keys do that the game declares with `agent.control`. It presses no others, and moves the mouse only in games that call `agent.mouse_look`, or that are played by pointing.

## What happens
1. The game is built with `--release`. One copy tries every key and the mouse and sees what they move; another records two seconds. Now the program knows whether the
   game is walked, driven, flown or pointed at, and tells how much space and time the whole takes. It stops when the disk is too small.
2. `--jobs` games play at once, and as many more load meanwhile. **Each episode has a process of its own**: nothing is left over from the one before.
3. Whole episodes go into `train-00000.tar` and its followers of about 500 MB. `episodes.jsonl` gets a line, in the order of the numbers.
4. At the end, or after Ctrl-C, `dataset.json` is written and the quality is told.

The episodes depend on the options and `--seed` alone, not on `--jobs` (up to 8), on the load of the machine or on stops in between. A stop with Ctrl-C only makes the next
archive begin earlier.

## Players
| Name | What it does |
| --- | --- |
| `random` | holds keys for random times and sweeps the mouse smoothly |
| `explore` | goes where this and earlier episodes have seldom been, finds ways round walls, looks about, keeps off places where it fell |
| `goals` | goes to the goals and markers the game declares, the seldom met first; takes the game's own way when it answers `Agent.wants_way` |
| `mix` | changes between them, presses wrong keys, rests |
| `file` | `--script FILE`: lines `TICK KIND CODE X Y`, as `BONES_SCRIPT` takes them |
| `yours` | `--yours "python3 my_player.py"`: a program of your own |

`--players explore=2,goals=1` sets the shares. Every choice comes from the seed of the episode. No player presses keys whose name says quit, pause, menu, restart and the like.
`explore` and `goals` know what the episodes up to 24 numbers before theirs have seen; so thin places are filled by themselves as the set grows.

**Your own player** gets one line of JSON before each frame: first the full state, as `tools/bones state` shows it, then the answer to each action. It answers each with one
line of inputs, `kind:code:x:y` with spaces between, and `@N` for N ticks later. An empty line changes nothing.
```python
import json, sys
for line in sys.stdin:                                   # W is key 26; 1 presses, 2 lets go; 4 moves the mouse by x and y pixels
    state = json.loads(line)
    print("1:26:0:0 4:0:3:0" if state["tick"] < 60 else "2:26:0:0", flush=True)
```
It is started anew for each episode, and has 10 seconds to read a line and answer it. If it takes longer, the episode counts as broken; when the first four break, the recorder stops and says why.
A program that ends early is no fault: the game goes on without inputs.

## Variety
`--variants 100` is the number of worlds. A game that asks `agent.variant()` builds each itself. In any other `kit` game the program changes sun, clouds, haze, fog, wind and exposure;
`--plain` leaves them alone, `--camera` changes the lens and the height of the eye too. What was chosen stands in `varied` with each episode.

`--hold-out` keeps variants for the split `test`: `10%`, a number, or which ones: `4,8-12`. Another twentieth goes to `val`. No seed, variant or moment is in two splits.
Each episode draws its variant, so a set of a few episodes may have none for testing.

`--branches N` plays up to a moment, and from there on in N ways: what would have happened with other actions. All N have the same `moment`, the same first frame and the same split.

## What is left out
- **Nearly the same**: an episode that ends in the same state as one of the 2000 before it, or in which for more than 95 of 100 seconds the same keys were held within half a square of the same
  place. A square is 1 m for a walker and larger for the fast. With `--again` nothing is left out.
- **Standing still**: an episode ends when nothing has moved for 10 s.
- **Broken**: a crash, or a number that is not one. It costs that one episode; `findings.jsonl` keeps its recipe, the reason and the last lines of the log: a bug of the game to look
  at. When the graphics card reports errors or loses pictures, the episode is played once more in a new process; if it fails again, the run stops and says which one it was.

## Quality
Told at the end, and kept under `quality` in `dataset.json`: how much of the time each key is held, how long nothing moved, how many squares were seen, how many new ones the first and the last episodes
found, how often each goal was met. Lines that begin with `thin` name what is missing. Read them before you record for days: new squares at the end mean that more hours show more of the world; none mean
that more hours show the same.

## Folder
`dataset.json`, `episodes.jsonl`, `findings.jsonl` and the `.tar` files are the data. `.record/` holds what the program needs to go on: the plan, what the keys do, a note for each episode, and the logs of
the games. Without it the data are whole, but cannot be added to.

## Limits
- Players know keys, places and markers, not rules. They light fires and pass gates, but seldom finish a game; a ship that must first be talked out of the harbour stays there ([`voyage`](https://github.com/spacemandev-git/bones-games-engine/tree/v0.4.0/games/voyage) of v0.4.0).
- In games seen from the side `explore` and `goals` still fall early.
- A game that has no kit and does not ask for its variant shows the same world and the same light each time.
- Rain is not varied by the program, since `kit` does not draw it.
- A game that shows several views in one picture (split screen, mirror, a further camera, as `start_split`) records `rgb` alone, just as it stands on the screen; other layers are refused.
- The same data for any number of games at once holds up to `--jobs 8`; with more, players know what happened a little later.
