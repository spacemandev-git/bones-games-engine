# A test bench for finely detailed models

For the judge `v09/sculpt-judge`. It reads model files and changes nothing in the engine. What it found: [notes/next/sculpt/bar.md](../../../notes/next/sculpt/bar.md).
No file, picture or name of the private test set belongs in this folder: results go to a folder outside the clone.

```sh
tools/blood build sculpt_shots.main --release -o build/sculpt_shots
node tools/research/sculpt/study.mjs OUT FILE.glb …      # every model alone: a sheet each, OUT/numbers.json, OUT/table.txt; about 4 s a model
node tools/research/sculpt/pair.mjs OUT A.glb B.glb       # THE command: two models, same views, both lights; sheets with names and blind, and the counts
node tools/research/sculpt/beside.mjs OUT.png LEFT_DIR RIGHT_DIR …   # pairs that study has drawn, side by side
node tools/research/sculpt/own.mjs FILE.glb plates=chest,greave   # for MAKERS, on their own model, no original: holes, plates that bend, texels, paint
node tools/research/sculpt/planted.mjs OUT FILE.glb …     # each model against itself with a planted fault: what the counts see
node tools/research/sculpt/kit.mjs OUT LIST.txt seed=1 [far]   # a kit for blind judges: pictures under numbers, TASK.md, the key in OUT.key
node tools/research/sculpt/score.mjs KEYS ANSWERS NAME…   # what the judges said, by what each item was
```

`pair.mjs` writes `OUT/beside.png` (with names), `OUT/blind/near.png` and `far.png` (as 1 and 2, in an order drawn from the seed), `OUT.key/key.txt`
(move it away before a judge sees `OUT`), and `OUT/report.txt`: triangles, maps, bytes, joints and clips, coordinates in use, detail by size with maps, as
clay and as colour alone, colour, painted light, outline overlap and how far the outlines lie apart from eight sides and in six moments of the move.
`FILE.glb@coarse`, `@soft`, `@tall`, `@broad`, `@turn=15`, `@drop=PART` plant a fault; `@move`, `@idle`, `@clip=NAME` pose it; `@unturned` is for a file that
faces -Z; several go one behind the other. A judge gets a folder of a kit and nothing else; keys and lists lie elsewhere.

| | |
| --- | --- |
| `shots/` | a small Blood program on `model.Scene`, the picture renderer of `bones model view`: one fixed light, no graphics card, the same picture on every machine. Modes: `full`, `clay` (shape alone), `relief` (grey with the relief map), `colour` (flat colour, no light). It poses each mesh by the skeleton of its own node and prints the file's facts as JSON: triangles, maps, joints, clips, triangles and surface in ten bands of height, the share of the square of texture coordinates in use |
| `lib/png.mjs` | PNG in and out with Node alone |
| `lib/measure.mjs` | detail by size inside the outline (fine 0.4 to 1.5 % of the model's size, middle 1.5 to 6 %, large 6 to 25 %), the share of surface that is busy or at rest, how colour is used, outlines and their overlap |
| `lib/pair.mjs`, `lib/numbers.mjs` | a comparison of two models that were drawn; the numbers of one |
| `study.mjs`, `beside.mjs` | the sheets and tables |

`BONES_CARD_LOCK=FOLDER` makes it wait while somebody measures times (docs/ENGINE.md); `SCULPT_YIELD_TO=NAME` only for that holder.

## What a maker may run
`own.mjs` needs no original, so it cannot fit a model to one. It tells: triangles and maps against the limits; the size of a texel in millimetres at the
model's height (`height=1.8` sets it); the open edge in heights of the model, by part, and what the engine's own check of finished files finds (holes that
a camera looks into with their place and side, faces turned inwards, what is open underneath); which parts stretch by more than 2 % in any clip, and as a
fault those named with `plates=`; light with a direction painted into colour; detail and colour against the guards; and how strongly a pattern comes again
(a number without a verdict). `pair.mjs` against an original is the judge's alone.

## Limits
- The light is a studio's, not a game's. The second light is the model mirrored and the picture turned back: the same lamp, from the right.
- Outlines are compared in the pose the files rest in. Another pose costs more than a fault of proportion.
- Detail is counted as contrast. Shiny metal counts as much as a painted panel: the counts catch bare surfaces and noise, they do not tell good from plain.
- A pattern that comes again is counted by laying the picture over itself; a hull with long straight panel lines scores as high as a wall of even bricks.
- The planted turned joint is the one that lies out to a side and carries most there: a shoulder on three of five figures, a joint of the trunk on two.
- The renderer cuts nothing out by a mask: leaves and ragged cloth drawn on cards show as whole cards unless the file blends them.
