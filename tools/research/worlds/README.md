# The worlds judge: a bench for what the 3D makers give

Made for 0.9 on `v09/worlds-judge`. It changes no maker. The findings are in [notes/next/worlds/worlds.md](../../../notes/next/worlds/worlds.md).

```sh
node tools/research/worlds/seeds.mjs                 # the seeds of every maker, from a hash; never picked
tools/bones build trial_worlds                       # the Blood half: games/trial_worlds
tools/research/worlds/run.sh dungeon                 # 100 worlds as data into build/worlds/dungeon (village, house, castle, harbour, station, isle, land)
tools/research/worlds/draw-all.sh dungeon            # map, start, goal, best view and a storyboard of the walk for each seed; no graphics card
node tools/research/worlds/count.mjs dungeon         # faults, choices, how far seeds lie apart: notes/next/worlds/rows/dungeon.csv and .json
tools/research/worlds/opponents/fetch.sh             # rot.js into build/opponents (BSD-3-Clause; never committed)
node tools/research/worlds/grids.mjs make build/worlds/grids tools/research/worlds/opponents/agent/gen.mjs   # dungeon floors of all sources as grids
node tools/research/worlds/judge.mjs test build/worlds/judge      # what a blind judge sees: test, sense, pairs, words MAKER, village; keys apart
```

- A world is `SEED.json` (stops, the body's track twice a second, things with whether `nav` reaches them, lines of roads and rivers, the maker's notes) and `SEED.tri`
  (ten 32-bit numbers a triangle: nine floats and a class: 0 ground, 1 water, 2 built, 3 thing, 4 plant, 5 road, 6 door).
- A new maker is one function in `games/trial_worlds` that fills a `Made`, and one line in `main.blood` and `seeds.mjs`.
- `opponents/agent/gen.mjs` was written by a fresh model (Sonnet) in three minutes from a task of twelve lines, without Bones. It is an opponent, not a tool.
- Trees are drawn as stand-ins of their true height and reach. Land is drawn from every second sample.
- Known weak: `sight` and "time without change" in `draw.mjs` were never tested on planted worlds.
