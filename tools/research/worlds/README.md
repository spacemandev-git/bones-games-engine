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

## Second round (`v09/worlds-judge-2`)

The findings: [notes/next/worlds/worlds-2.md](../../../notes/next/worlds/worlds-2.md). The tools above now read `seeds-2.json`: fresh seeds from a new hash (`WORLDS_ROUND`, as it comes "round 2"); `seeds.json` of the first round stays.

```sh
WORLDS_DIR=build/worlds-old tools/research/worlds/draw-all.sh castle        # the same tools on another folder of worlds: here the first round's state, built in a
BENCH=…/old/build/agent/main/bin/trial_worlds tools/research/worlds/run.sh castle 1000 build/worlds-old/castle   # checkout of its own and run on the same seeds
node tools/research/worlds/judge2.mjs test3d build/judge2                   # 18 worlds, nine spoilt on purpose
node tools/research/worlds/judge2.mjs pairs build/judge2 dungeon            # old against new, both ways round, with planted pairs; `castle yard` shows the yard
node tools/research/worlds/judge2.mjs oat build/judge2 castle new           # the oatmeal test: ten of one recipe to describe, and to find again
node tools/research/worlds/score2.mjs pairs|floors|sense|oat KEY ANSWERS…   # the answers against the key
CELL_MM=100 MAKER=village SEEDS="…" OUT=dir build/agent/main/bin/trial_worlds   # a village's `nav` on finer cells
MAKER=plan SEEDS="…" build/agent/main/bin/trial_worlds                      # `floorplan`: a sample plan drawn as a crooked scan and read back, one line a seed
```

- `grids.mjs make OUT AGENT [AGENT2]` also writes `agent-opus` (a second generator, `opponents/agent-opus/gen.mjs`, written by a fresh Opus session in two minutes) and `bones-old` when `build/worlds-old/dungeon` is there.
- `opponents/fetch.sh` only checks the licence: fetch rot.js first with `npm pack rot-js@2.2.1` in `build/opponents` and unpack it.
- `draw.mjs` drops a spot of the walk that comes twice running: there the eye looked at its own feet, and the first round could count that as sky.
- A judge is given a copy of one folder of pictures outside the checkout; the keys stay in `build/judge2/keys`.
