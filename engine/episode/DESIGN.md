# episode: training data for world models out of any game (working design)

Whoever makes a game with Bones can turn it into as much training data as they like: pictures, the actions that led to them,
exact labels, and the state behind them; every episode can be made again from a few hundred bytes. For anyone, for any game, with
standard file formats and no service in between. What people record is theirs.
This file is the agreement between those who build the parts. It becomes README.md when they stand.

```
tools/bones record my_game --hours 10 --size 256x256 --fps 20 --players explore,goals,random --out data/my_game
tools/bones record --again data/my_game --size 1024x576 --layers rgb,depth,ids      # the same episodes, other pictures
tools/bones record --check data/my_game
```

## What it must do
1. **Any game.** A game that uses `agent.Agent` (all starters, everything on `kit`) records without a change. A few optional calls give more:
   `reward(name, value)`, `done(why)`, `class(entity, "tree")`, `variant(seed)`.
2. **Actions as they were made**: keys, buttons, sticks and mouse, tick by tick, in one described action space per game; also as a fixed vector.
3. **Layers**, all of the same moment and pixel: `rgb` (as shown, or without interface), `depth` (metres), `ids` (which object), `classes`, `normals`,
   `flow` (where each pixel comes from in the picture before, with what was hidden), and per frame the camera (position, rotation, lens matrix), the state the
   game shows (`probe`, `note`, `marker`, `goal`, events, rewards) and, if wanted, sound.
4. **Repeatable.** An episode is: build of the game, seed, variant, start, actions. Played again it gives the same state in every tick, proven by a hash per
   second, on any machine. So a data set can be passed on as its recipe and drawn again in another size or with more layers.
   Pictures from different graphics cards may differ in the last bits: say so, never claim otherwise.
5. **What if.** From one saved moment, several continuations with different actions (`--branches 4`).
6. **Variety on purpose**: seeds for layout, light, weather, look, figures, camera; what was varied is written down; `--hold-out` keeps some variants for testing only.
7. **Players**: random with sticky actions, explorers that seek places not yet seen, goal seekers, a mix with mistakes, or a player of your own over the link.
8. **Splits without leaks**: train, validation and test differ by seed and variant, not by cutting episodes apart; repeated episodes are dropped.
9. **Live too**: `reset(seed)`, `step(actions) -> pictures, rewards, done` for many games at once, to train players or to try a world model against the real thing.
10. **Runs for days**: many processes, stops and goes on, a crash of one game costs one episode (which is kept as a finding), disk use told beforehand.

## Files (version 1)
`dataset.json` (what, how, by which version, action space, layers with units, splits, counts, seeds), `episodes.jsonl` (one line each, with the recipe), and shards
`train-00000.tar`…: plain tar, files of one frame share a name, as WebDataset readers expect:
`E000123-000456.rgb.png  .depth.npy (float16 or 32, metres, inf for sky)  .ids.npy (uint32)  .flow.npy (float16, 2)  .json (action, camera, state, reward)`.
`--video` stores rgb per episode as lossless FFV1 instead. Everything opens without our tools.

## Parts and owners
| Part | Files | Owner |
|---|---|---|
| layers: ids, classes, depth, normals, flow; small pictures quickly back from the graphics card | `engine/gfx/labels.blood` and hooks in the packages that draw | layers |
| recorder, files, playing again, hashes, live stepping | `engine/episode/*.blood`, verbs in `engine/agent` | recorder |
| players, variety, the program that runs many games: `tools/record/` in Blood, reached as `tools/bones record` | `tools/record/` | players |
| proof: checks, example data, reading guide, three games made ready, measured numbers | `tools/record/check*`, `docs/WORLD_DATA.md`, `games/start_third`, `games/rally`, `games/show_neon` | proof |

## Agreement
```blood
// episode: used inside the game, by `agent` and `app` themselves; games need not call it
pub struct Layers { rgb, depth, ids, classes, normals, flow: bool }
pub struct Shot { w, h, tick, rgb: Vec<u8>, depth: Vec<f32>, ids: Vec<u32>, classes: Vec<u8>, normals: Vec<i8>, flow: Vec<f32>, camera: CameraPose }
// gfx/labels: Frame.labels(mut f, layers, w, h) before `begin`; Frame.take_labels(mut f) -> Option<Shot> some frames later, in order, none lost
// agent link verbs: `episode seed variant`, `act …`, `watch layers w h every`, `hash`
```

## Rules
- Everything in Blood, no new C, no foreign library; new tools are Blood programs (`tools/bones` only starts them). One exception, to be kept tiny: an example of
  how to read the files in Python, because that is where people train; it uses only the standard library and numpy.
- With recording off, a game pays nothing: same pictures, same speed, no larger web build worth speaking of.
- Labels are exact or absent. Where a package cannot say which object a pixel shows (glass, smoke, particles), the rule is written down.
- Numbers are measured, with machine load; frames per second is counted after files are written.
- Each owner works on a branch `episode-PART` from `episode`; `recorder` joins them in `episode`. Change a signature here first and tell the others.
