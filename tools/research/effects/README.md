# Judging effects

Tools of the critic `v09/fx-critic` (28 December 2026). They read the engine and change nothing in it. The verdict made with them: [`notes/next/effects/verdict.md`](../../../notes/next/effects/verdict.md).

## `sheet.mjs`: one effect as it has to be judged

```sh
tools/blood build vfx_demo.main -o build/vfx_demo
node tools/research/effects/sheet.mjs fire explosion library/effects/frost_burst.vfx
node tools/research/effects/sheet.mjs --all --out build/fx-sheet --jobs 4 --raw
```

One PNG for each effect: up to 24 moments near by (every frame or two in the first 0.35 s, then the whole life), six of them as a black outline on white, three at play distance by day and three by night, the last two rows as large as in a 960x540 window. `key.txt` beside them names the seconds of every cell. `--raw` keeps the single frames. All 76 take about 12 minutes on a busy machine.

The outline is a difference picture of the effect without its `light`, `flash` and `shake` layers, not a matte: smoke as dark as the floor behind it is missed.

## `fx_stage`: an effect in a game

The empty third-person starter with three people as foes. It is kept here so that no suite counts it as a game; to run it, copy it:

```sh
cp -r tools/research/effects/fx_stage games/fx_stage
tools/bones check fx_stage
tools/bones sheet fx_stage --times 1.52,1.6,1.8,2.5 --env FX=explosion --env FX_AT=0,0,-2 --out build/stage.png
BONES_STYLE=cel FX=fire tools/bones screenshot fx_stage --frame 180
```

| Variable | Meaning | Default |
| --- | --- | --- |
| `FX` | a preset, a sentence for `describe`, or the absolute path of a `.vfx` file | `explosion` |
| `FX_AT` | `x,y,z` of the effect; the hero starts at `0,0.1,6` and looks towards -z | `0,0,0` |
| `FX_TICK` | the tick of the first play | 90 |
| `FX_EVERY` | play again every so many ticks | once |
| `FX_N` | so many copies on a ring | 1 |
| `FX_FROM` | ticks after the first play at which the 60 measured frames begin | 3 |
| `FX_HUD` | `0` hides the counters | shown |

At exit it logs the medians of the effect timers (simulate, light, sort, opaque, late), the median frame on the processor, the slowest of the twelve frames from the first play, and the particles in use. For cost: `BONES_HEADLESS=1 BONES_SIZE=1920x1080`, under the measuring lock: `cost.sh` does three runs of ten effects and of the empty scene (`FX_N=0`).

## `viewers.py`: pictures for blind viewers

```sh
python3 tools/research/effects/viewers.py build/fx-sheet OUT [FOLDER_OF_OTHER_PICTURES]
```

From the raw frames of `sheet.mjs --raw` it makes strips of eight moments, four of them with a planted fault (frozen, all white, popping, a quarter of the speed), outline strips without names, and single stills of 256 pixels mixed with pictures of other engines, with a `key.txt` that the viewer never sees. A viewer who does not find the planted faults is not used. Pictures of others are for looking only: never commit them. Prompt and answers of the round of 28 December: [`rows/viewers.md`](../../../notes/next/effects/rows/viewers.md).

## What `bones vfx review` should learn

Section 2 of the verdict.
