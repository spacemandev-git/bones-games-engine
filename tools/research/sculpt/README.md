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
node tools/research/sculpt/final.mjs TABLE OUT            # a final reading in one go: draws, checks, and lays out every judge's kit in ONE fixed company
```

`pair.mjs` writes `OUT/beside.png` (with names), `OUT/blind/near.png` and `far.png` (as 1 and 2, in an order drawn from the seed), `OUT.key/key.txt`
(move it away before a judge sees `OUT`), and `OUT/report.txt`: triangles, maps, bytes, joints and clips, coordinates in use, detail by size with maps, as
clay and as colour alone, colour, the gaps that go with "too clean" (very dark and very light surface, paint on plain surface, left against right), painted light, outline overlap and how far the outlines lie apart from eight sides and in six moments of the move.
`FILE.glb@coarse`, `@soft`, `@tall`, `@broad`, `@turn=15`, `@drop=PART` plant a fault; `@move`, `@idle`, `@clip=NAME` pose it; `@top=0.82` keeps what lies above that share of the height (a head); `@unturned` is for a file that
faces -Z; several go one behind the other. A judge gets a folder of a kit and nothing else; keys and lists lie elsewhere.

| | |
| --- | --- |
| `shots/` | a small Blood program on `model.Scene`, the picture renderer of `bones model view`: one fixed light, no graphics card, the same picture on every machine. Modes: `full`, `clay` (shape alone), `relief` (grey with the relief map), `colour` (flat colour, no light). It poses each mesh by the skeleton of its own node and prints the file's facts as JSON: triangles, maps, joints, clips, triangles and surface in ten bands of height, the share of the square of texture coordinates in use |
| `lib/png.mjs` | PNG in and out with Node alone |
| `lib/measure.mjs` | detail by size inside the outline (fine 0.4 to 1.5 % of the model's size, middle 1.5 to 6 %, large 6 to 25 %), the share of surface that is busy or at rest, how colour is used, outlines and their overlap |
| `lib/clean.mjs` | what unlit colour and bare shape hold, for the words "too clean, too even": spread of light, share of very dark and very light surface, paint on plain surface at two grains, how unevenly detail lies, left against right, pieces, outline against hull, what is left at 200 pixels |
| `lib/pair.mjs`, `lib/numbers.mjs` | a comparison of two models that were drawn; the numbers of one |
| `study.mjs`, `beside.mjs` | the sheets and tables |

`BONES_CARD_LOCK=FOLDER` makes it wait while somebody measures times (docs/ENGINE.md); `SCULPT_YIELD_TO=NAME` only for that holder.

## The company a model stands in
The single question ("from a released game?") moves with what else is in the kit. Tried on 28 December 2026 with six models, each in a large kit
(21 models, most of them released ones) and a small one (9), two goes of three judges each: four designs of our own got 9 of 24 yes in the large kit
and 24 of 24 in the small one, the same in both goes; one simple model got 6 of 6 and 5 of 6. So a share means something only beside the share of
the released ones in the SAME kit, and all final readings use one company: `final.mjs` takes it as the `anchor` lines of its table. Three judges of
one go agree far more than two goes do: a go is one reading. The question of pairs ("which is better made?") has not moved once.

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
- A pattern that comes again is counted by laying the picture over itself; a surface with long straight lines scores as high as a wall of even bricks.
- The planted turned joint is the one that lies out to a side and carries most there: a shoulder on three of five figures, a joint of the trunk on two.
- Softness was looked for and not found as a count (28 December 2026): the width of the step in light across an edge, as clay and with maps, and the share of the outline that runs straight are the same for what judges call crisp and what they call melted; the set's own clay is as soft as ours. The share of mesh edges that meet at more than 30 degrees (`sharp_edge_share` in the facts) is 25 to 43 % in the set and 9 to 22 % in what makers gave, so it tells the two groups apart, but not a model that passes from one that fails, and it falls with every subdivision.
- "Too clean, too even, toy-like" was looked for in 26 counts of colour and shape (`lib/clean.mjs`, 28 December 2026) over the 22 models that are built after and seven of the makers'. None parts the two groups: on every count the makers' models lie inside the range of the released ones. Beside the nearest released model of its kind some gaps show (paint on plain surface, left against right, strength of colour, very dark surface), so the counts serve the judge's report on a pair; they are no check a maker could pass or fail alone, and no command was made of them.
- The renderer cuts nothing out by a mask: leaves and ragged cloth drawn on cards show as whole cards unless the file blends them.
