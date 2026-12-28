# model

3D modelling without an editor: a short text recipe becomes a finished `geo.Model` with parts, materials, UVs, baked
shade, wear, bones and clips. Look at it as pictures, read what is wrong as text. Everything runs on the CPU, needs no
GPU, and gives the same mesh for the same recipe on every machine and thread count.

```
let k = model.build_text("""
    model stool
    param legs=3
    seat: cylinder 0.2 0.04 at=(0,0.5,0) round=0.012 mat=oak
    ring i legs r=0.13
      leg: cylinder 0.018 from=(0,0,0) to=(-0.03,0.49,0) mat=walnut
    """, "legs=4")?                         // fails { model.Bad }: the line and how to fix it
let said = model.check(k)                   // in words: floating, open, inside-out, z-fighting or tiny parts; model.report(k) in pieces
let m = k.finish(model.Bake {})             // geo.Model, for any renderer
let png = model.png(model.turntable(m, 420))
let cut = model.Scene.new(m, "", 0.0).render(model.View { yaw: 35.0, pitch: 18.0, back: .Clear }, 512, 512)
let drawn = model.View { yaw: 35.0, ink: .Some(model.Ink { steps: 3, line: 3.0, inner: 1.5 }) }   // ink on flat colour; model.PAPER for paper
let icon = model.png_clear(cut)             // RGBA, only the model: no ground, backdrop or shadow; also turntable_clear(m, 420)
let apart = model.compare(m, reference, "auto")   // difference from a picture, in words
let far = model.lods(m, [0.4, 0.15])        // also k.hulls(24), k.single_hull(32) for collision
let cost = model.cost([m, far[0], far[1]], [0.4, 0.15])   // a table: triangles of every part in every level, bytes of its textures
let one = model.atlas(m, 1024)              // unique unwrap: one material, its colour, bumps, roughness and glow painted
let (name, files) = model.read_recipe(path, root, model.Words {}, [""])   // a recipe with prints, or one that uses others
let card = model.build_files(name, files, "value=3")?
let world = model.pose(m, "walk", t)        // then model.skin_matrices(m, world)
```

`print=king.png face=top` puts a picture, or one of a sheet (`cards.json#king`), on a side of a part; `guide prints` tells which way is
up on each side. A recipe names its pictures by paths from its own folder, and whoever builds it reads them: `model.read_recipe` from disk,
inside the project and behind no links, or `model.collect` with a reader of your own. `build_text` alone says which picture it misses.
The borders of a print stay where they are in `lods`, so a model with prints keeps a few more triangles there.

`model.guide(topic)` teaches the language: recipes shapes changes place materials prints blobs rig drawing quality example variants ink export promises.
**Parts by their names**: `Kit.finish(Bake { apart: true })` makes every part and group a node of its own, with its name, its place in the tree and its pivot, and names the
materials in `geo.Model.material_names`. `bones model export` writes files that way, `--list` prints them, `guide export` tells what is called how. `model.lods_apart` thins
such a model out. Without `apart`, parts that no clip moves become one mesh for each material: fewer draws, and what games get from a recipe.
One recipe in many versions: `bones model view RECIPE --variants LIST --save SHEET.png` packs a picture of each into one static
sheet, `export … --save FOLDER` writes a .glb file of each, `check` says which are sound. Each shape is built and shaded once, however
many colours and views (`--view "35 11; map=35 54"`) there are of it, and the bytes are the same with any number of threads.
All pictures of a list have one scale and one ground line, so their sizes compare; `--base 38` makes the widest base 38 pixels wide,
for pieces on a board, and `--fit each` fits every picture to its own model. In code: `Scene.extent`, `stand` and `View.stand`
for one camera, `Kit.shade` and `Kit.finish_in` for one shade under many colours.
**Things in use.** Materials look used unless a recipe says otherwise: boards with knots and sawn ends, forged iron, dark patchy rust, washed colours, dirt where a corner is deep and
splashes at the foot, light edges where hands were. Wood wider than 0.3 m is cut into boards, no two alike; cloth sinks between what holds it (`sag=0` to `4`), and never through it.
`new`, `clean`, `used` and `old`, on a part or on `style`, say how much. `model NAME materials=1` brings back, to the byte, what a recipe without that word was before 0.8; one that says `materials=2` stays as it was; a recipe that is used by another
follows the one that uses it. Plaster, concrete and stone lie in patches of 0.1 to 1.2 m by the size of the part, two in four without a crack, so that no crack comes again nearby:
`cracks=0..1`, `scale_tex=` metres of a patch, `style seed=` other places. What it costs: of ten things of wood, iron, stone, clay and cloth, three files are smaller than with `materials=1` (an axe by a fifth), five 8 to 30 % larger, a tent half as large again and a well of 72 stones, each cut into patches, by three quarters. `guide materials` has it for whoever writes recipes.
In an art style: `bones model look RECIPE --style comic-ink`, or `style art=comic-ink` as a line of the recipe. The [style](../style/README.md)
gives colours by their role (`color=main`), how round and how rough things are, and the lines of our pictures: `model.build_text_with`, `model.ink_of`.
`style art=used` makes things darker and more worn still, `style art=real` new and quiet, both with true curves.

**Colour that shapes** (`shading.blood`): `color=[#4a3226,#a5764a]` runs from the foot of a part to its top and lies in the colours of its corners; `paint=(top,#6fae4a)` gives faces that
look that way another colour; `paint=(odd,#8a5a33)` every other face round about, as the staves of a barrel. One part takes one of the two.

**With few faces** (`coarse.blood`): a style with `coarse=1`, such as `low-poly`, builds differently instead of drawing differently. The recipe is run twice, for the size of the whole
decides: a ball has 80, 32, 20 or 8 faces and something round 8, 6, 5 or 4 sides by their share of it, and what is about as wide as something round before it gets as many, so that a
hoop lies flat on its barrel. No edge is softened that the recipe does not name (and `bevel=` and `round=` are one flat cut), curves are at most two pieces between points, a `blob` is
folded into about 22 faces a lump. In the bake each face has one shade and no corner is added; all that is opaque is one material with its colours in the corners; metal is matt and
darker in its own hue; glass stays glass. `coarse=2.5` and more is the same recipe for far away: `look`, `lods` and `export --lods` build those levels anew (`Kit.farther`) and do not
thin them out. Parts that would cover no pixel go. The word `far` in a recipe is 0 near by, 1 for a level with less than half of the triangles and 2 with a quarter or less, so that it can
leave out what nobody sees there: `if far<2`, `repeat i if(far,0,16)`. In every other style it is 0. The style as it was before 0.9 is `art=low-poly@1`.

**What a player sees** (`small.blood`): `report` draws the model's parts into a picture of 40 pixels, takes away what no square of three pixels fits into, and names the lines that
lose most. It notes a loss above 15 % with few faces and above 45 % without. A kit of few faces also gets its triangles beside those of its kind (`BUDGET`, by the last word of its
name), and a note for glass that lies before something solid. The last cell of the turntable is the same size of picture, with its outline (`at_play`). All of these are notes: a model
stays sound. The rule of a set, with its colours, is `guide("lowpoly")`; the models `lowpoly_*` of the library keep to it.
A .glb holds the shape and the colours, not the lines; its `asset.extras.style` names what a game needs a shader for.
The same solids are there as functions: `box lathe loft boolean Solid.bevel .shell .subdivide .bend .decimate Clay …`.
Command line and 31 example recipes: `games/model_demo` (`tools/blood build model_demo.main -o build/model_demo`, then
`build/model_demo look FILE`).

**Shared parts.** `use parts/crest.txt` takes the shapes, params, lets and materials of another recipe, and `use barrel` a model of the library;
`guide use` tells how. `model.read_recipe` reads them from disk together with all pictures; a program with files of another kind gives a reader:

```blood
let files = model.collect("crests/lion_3.txt", model.Words {}, ["value=3"]) { path => model.File { name: path, bytes: my_bytes(path) } }   // no bytes: no such file
let k = model.build_files("crests/lion_3.txt", files, "value=3")?
```

A program that loads in the background asks `model.wants(name, files, words, settings)` what is still to be read, adds it, and asks again until
nothing is left. The settings count because they may name a picture. `model.gather` gives one `Recipe` out of all files, for `set`, `params` and `build_with(r, files)`. Paths count from the project and cannot leave it;
at most 60 files, 8 deep, 1 MB. Languages with other `Words` (`draw`) share all this: run `Recipe.steps()` for the params, look names up in the
file of the line that asks (`file_of(line.no)`, then what it `sees`), and pass faults through `Recipe.told`.

**Again and again.** `model.make` builds and finishes a recipe and gives, in `Made.kept`, the answers that took longer than their bytes are worth: how open each corner
is to the sky, and the shapes of blobs, cuts and hulls. Given back as `before`, the next build of the same recipe takes them and does the rest anew, to the same bits; what does
not fit is worked out. `model.key_of` is the key to keep them under ([kept](../kept/README.md)). Levels do this by themselves.
`Made.dyed` says which textures are patterns that other models have too. To keep a finished model, keep it with `undyed(textures, dyed)` and each of `woven.patterns()` once
under its `key()`; `woven.put` and `woven.dye_again` bring them back to the same bits, and a pattern that was lost is drawn.

**A little at a time.** `model.Making.of(recipe, settings, files, bake, 32)` is a model on its way: each `step(mut woven)` does a fraction of a millisecond and says what there is: `.Shape` with colours and
textures, `.Hulls`, `.Whole`. `model()` gives it. It is the very model of `build_text_with` and `finish`, for those take the same steps in a row. Games have it ready in [live](../live/README.md), as `k.model` and `Stage.build`.

**Wrong lines come back right.** `bones model` ends an error with a line that means the same and was tried: the recipe was built with it, up to
that line. Your file stays as it is.

```
line 4: there is no material `wood`
  write: seat: box (0.5,0.05,0.5) mat=oak
line 7: write `NAME: SHAPE …`, for example `translate: box (1,1,1)`
  write: part1: cylinder 0.03 0.4 at=(0.2,0.2,0)
```

It knows slips of the pen, words of habit (`radius= height= fillet= rotate=`), `for` lines of other languages, a part used before it is made, and
single lines of OpenSCAD, CadQuery, Blender and three.js; where Z was up there, Y is up here. Without a certain meaning there is no line. In your
own tool: `model.mended(name, files, settings, choice, bad.text)` after `build_files` failed. A game that does not call it carries none of it.

**What `check` says.** One entry for a fault, with the part as it is written and its line; copies are counted. `report(k).text(true)`, on the
command line `--long`, lists every place.

```
size 1.7 x 0.5 x 1 m (x y z), 7 parts, 308 triangles, 3 materials
! floating: `arm` (line 4) x2, 0.24 m from `panel` (line 5); add (-0.241,0,0) to its at=
! flicker, two colours in one plane: `panel` (line 5) and `stripe` (line 6) x2 at (-0.51,0.23,0.086) -x and (0.51,0.23,-0.086) +x; move one 1 mm out, or cut it
```

It also names what a line asked for and did not get, which a picture rarely shows: a `bevel=` or `round=` wider than half of the thinnest side, a
`cut` that touches nothing (a row of cuts needs one hit), a cylinder, cone, capsule or tube without a height (it is 1 m high then), a part that
lies twice in one place, and one that lies wholly inside others, where nobody can see it. Behind glass, with a hole
that leads to it, moved out by a clip, or with more than half of the copies of its line in sight, a part is not buried. Of one part in several pieces it tells
those that touch nothing while others are held: the outer letters of a flat `text` on a round body. The mesh stays as it is: `Kit.slips` only notes what happened.

**While clips play.** `check` runs every clip through its whole length and names what runs into what, how deep, when it is worst and when it begins:

```
! clip `open` runs into something: `leaf` (line 11) goes 0.025 m into `body` (line 2), worst at 0.25 s, from 0.16 s on; see it: --clip "open 0.25"
```

The pose at rest is the measure: a hinge, an axle or a ball that is sunk into its socket there may be so all the time, and near the line that something turns around
nothing counts. What moves together is not held against itself. When the same clip runs clear with its signs changed, the report says so: that is the usual slip.
What goes in by less than 2 % of what moves is let pass, unless the place is long. The skin of a `blob` that bones bend is not judged, only the hard parts that they carry.
`look --clip "open 0.25"` shows that moment from all sides, `look --clip open` twelve moments of the clip; in code `turntable_seen` with a `Sight`.

**Promises.** What no check can guess the recipe says itself: `must seat.top < 0.5`, `must leg on ground`, `must gap(lid,box) > 0.002`, `must open clear` (`guide promises`).
`report` measures them on the finished model; `Report.kept` counts those that hold.

```
! broken promise, line 11, `must leg4 on ground`: `leg4` (line 22) ends 0.03 m above the ground
! broken promise, line 5, `must 0.7 < shelf.top < 0.9`: shelf.top is 0.95 m, wanted less than 0.9 m, so it is 0.05 m too much
```

Building only keeps the line (`Kit.promises`), so a model is the same to the bit with promises and without, also with wrong ones, and a game pays nothing for them.

**Finished files.** `form(model, name, up)` judges a `geo.Model` of any origin (`form.blood`; `bones assets check FILE`): bodies turned inside out, holes that a camera
could look into, two colours in one plane, a size that is a unit off. A fault is only what is wrong for every use; open sheets, what hangs in the air, lies twice in
one place or is never seen are notes. Of the 87 models of the library, exported, none has a fault.
Distances are between surfaces; how deep two bodies are in each other is felt at some hundred points. In a clip 96 moments and every key are tried.

**Cut open.** `look --cut x`, or `y=0.4` for a place in metres, leaves away the half towards the camera, also for shadows and mirrors, and closes what the plane goes through with
a striped face in the colour of the part: the smallest one that holds the place. Views that look along the plane stay whole, open meshes have no inside. In code: `Sight { cut: .Some(model.cut_of(m, "x")?) }`.

The shift counts as `at=` does on that line, inside `mirror`, `group rot=…` or `on=` too: `at=(0.8,0.3,0)` becomes `at=(-0.241,0,0)+(0.8,0.3,0)`.
It was tried on all copies of the line before it is told. Where no one shift holds them all, `--long` has one for each. Several files that are all
sound give one line, `7 of 7 sound: closed, facing out, nothing floating, no flicker`. The largest group of parts that touch, by surface, is the
model; what touches neither it nor the ground floats.

**Thin trim in levels of detail.** A level may move the surface by more than a rim is thick. Thin parts that this would ruin are thinned out by
themselves: none of their corners or edge middles moves by more than 0.35 of the part's thickness. So they stay whole in usual levels, for a few
triangles more (1 to 2 % at a share of 0.4 to 0.32, 8 to 10 % at 0.15 to 0.05). Specks far below what a level still shows (a rod whose radius is under a fifth of
its limit) may break, and so may meshes that do not know their parts, such as imported ones.
To be sure, mark a part: `rail: torus 0.7 0.014 keep`. A kept part leaves out only triangles that change nothing visible (no corner or edge middle of its
surface moves by more than 0.0002 of the mesh's size or 0.05 of the part's thickness). `keep=0.5` leaves at least half of its triangles and never
moves it by more than 0.35 of its thickness, so it may keep more than you asked. What kept parts cost comes on top of the level's share; the table of
`cost`, which `bones model lods`, `look --lods 0.4,0.15` and `check --lods 0.4,0.15` print, tells how much. A group or a shape of your own hands `keep` to its parts.

Measured on an M-series laptop (10 cores) that was busy with other builds, so these are upper bounds. The rows with (1) are older than 0.7, when blobs, cuts and rounding were written anew:

| | |
|---|---|
| Recipe to solids (1) | 1–20 ms; with metaballs or many cuts 60–300 ms; the same blob again costs nothing |
| Full bake (40 rays, 256² patterns) | 0.06–1.5 s for 3k–48k triangles |
| Light bake (12 rays, 128²) | 20–390 ms; the 31 models that the library had then 14 s in a browser on one thread, room included (1) |
| Made-up parts, 300 with cuts, in 0.7 | cut: no open edge, none used twice, none passes through itself; rounded after the cuts: the same; hollowed: 299 the same, 1 refused with its reason |
| LODs of a 48k model, 3 levels | 0.26 s |
| `model` in `games/same`, before and after the work on 0.5 (as wasm on one thread, NVIDIA GB10 (20 arm64 cores, Linux, shared with other work), Node 24, median of five) | 659 → 535 ms |
| Shade and levels of `site/scene/meadow` in Chromium, start of the game, 1 / 4 threads, least of six | 2.54 → 1.96 s / 1.53 → 0.89 s |
| Gallery, 628k triangles, 1920×1080 | 3.5 ms GPU for the whole frame on an M4 Max at full clock, 0.8 of it for the shadows of two lamps; CPU 1.1–2.1 ms |

**Pictures** follow eight rays through the tree at once (`pack.blood`), all cells of a sheet share the cores. Where two surfaces lie in one place, the ray is asked again alone,
so that a picture is the same to the byte with one thread or many, and as it was before: 261 pictures of the 87 models of the library were compared. `pack_tests` holds that.

**Ink** (`View.ink`, `guide("ink")`): light in steps, a contour, lines between parts and colours, hatching; widths in pixels of the finished picture.
Bake with `Bake { flat: true, texture: 0 }`: lit places then have exactly the colours of the recipe. A contour counts as cover, so it stays in cut-outs.
`.None` is the usual picture to the bit. Processor time for 1000 x 1000 pixels, one run each on a busy PC: chest 5.8 s as usual, 9.0 with ink, 14.6 as
paper; dragon 6.3, 12.6 and 15.1. Two shades of one colour on one part have no line between them, and what stands behind glass has none
either. How the same look could come into a running game: [INK_IN_GAMES.md](INK_IN_GAMES.md), a proposal.

**Layers and blocks**: `stack NAME gap=0.01 to=front` lays its lines on each other, `blocks NAME` fuses equal blocks that share a face and drops the
faces between them (blocks of different `tint` stay apart). Both keep what `check` can find: a sheet that lies over nothing and a block that touches none.

**Blobs** keep their grid only where the surface is, in bricks of 8 x 8 x 8 places, and in each of these ask only the lumps that can have a share in the seam there: so a blob of a hundred lumps costs
little more than its surface. `chips=0.3` on a blob breaks flat faces out of it, for rock: up to 0.3 of half its width deep, `chips=(0.3,20)` for 20 of them all round instead of 12. None faces down, bumps stay
between them, colours stay on them. In code `Clay.chip`. Milliseconds from lumps to a closed mesh, before it is thinned out, one core of an Intel Core Ultra 9 285K, least of three, before and now:

| Library recipe | Lumps | Native | WebAssembly in Node 24 |
|---|---|---|---|
| `boulders`, three blobs, without `chips` | 7, 3, 3 | 35 → 8 | 66 → 16 |
| `tree_stump` | 66 | 235 → 17 | 315 → 25 |
| `treehouse`, two blobs | 88, 35 | 916 → 77 | 1722 → 161 |
| `dragon` | 102 | 1012 → 49 | 1534 → 79 |

What is around it stays: `bones model check dragon` took 60 instead of 103 ms when this was measured, before `check` looked at clips too, which makes it about a fifth longer; a level that `tools/bake.sh` worked out beforehand
has its blobs already and starts no faster. `start_coop` without that file: 1.7 instead of 2.5 s of code until its first frames, in Node on one thread.

**Cuts, rounding, walls.** Rounding a block after cuts takes about 3.4 ms, hollowing one with cuts about 21; without cuts they cost what they always did. What `cut`, `join` and `common` leave is closed, its flat faces whole again and without spare corners: a plate with 8 by 8 round
holes has 8,460 triangles. `bevel=` and `round=` may follow a cut. Where there is no room for the width, as between a hole and an edge near it, it shrinks there
and nowhere else, down to nothing. `round=(w,6,upright)` rounds only the edges that go up, `top` and `bottom` only the rim of that side. `shell=` holds after
cuts too; where a wall is too thick for the part the line is refused, with the thickest that fits. `check` names a part that is folded over, so that more than 3
% of it show their inside, or lies inside out; one that only sinks into itself looks right and is let be. More than 400,000 faces after a cut are an error.

Limits: cuts want closed solids; of a surface with open edges they take or leave pieces and close nothing. UVs of a plain
`finish` repeat, so painting details needs `atlas`; it projects along the axes, keeps no texture for skinned or glass
meshes, and fills 60 to 80 % of the square. Skin weights come from distance to bones, not heat. Clips are keyed turns, moves
and scales; there is no IK. The picture renderer is a small ray tracer for judging shape, not a match for the engine's
look. LODs under about 20 % may lose very thin parts that are not marked `keep`; `atlas` forgets the marks, so make the levels first.

Methods: Smith 2009 (cuts that stay closed whatever is rounded), Wang et al. 2008 (rotation-minimising frames), Ju et al. 2002 (dual contouring), Garland and Heckbert 1997
(quadric simplification), Eberly 2002 (triangles of outlines with holes), Lawson 1977 (turning edges until no triangle is thinner than it must be), Taubin 1995 (smoothing), Van Oosterom and Strackee 1983 (solid angle, winding numbers), Catmull
and Clark 1978 (subdivision), Quilez (smooth distance blends), Ericson 2005 (closest points), Schuler (tangents on screen).
