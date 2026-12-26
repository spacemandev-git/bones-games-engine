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

`model.guide(topic)` teaches the language: recipes shapes changes place materials prints blobs rig drawing quality example variants ink export.
**Parts by their names**: `Kit.finish(Bake { apart: true })` makes every part and group a node of its own, with its name, its place in the tree and its pivot, and names the
materials in `geo.Model.material_names`. `bones model export` writes files that way, `--list` prints them, `guide export` tells what is called how. `model.lods_apart` thins
such a model out. Without `apart`, parts that no clip moves become one mesh for each material: fewer draws, and what games get from a recipe.
One recipe in many versions: `bones model view RECIPE --variants LIST --save SHEET.png` packs a picture of each into one static
sheet, `export … --save FOLDER` writes a .glb file of each, `check` says which are sound. Each shape is built and shaded once, however
many colours and views (`--view "35 11; map=35 54"`) there are of it, and the bytes are the same with any number of threads.
All pictures of a list have one scale and one ground line, so their sizes compare; `--base 38` makes the widest base 38 pixels wide,
for pieces on a board, and `--fit each` fits every picture to its own model. In code: `Scene.extent`, `stand` and `View.stand`
for one camera, `Kit.shade` and `Kit.finish_in` for one shade under many colours.
In an art style: `bones model look RECIPE --style comic-ink`, or `style art=comic-ink` as a line of the recipe. The [style](../style/README.md)
gives colours by their role (`color=main`), how round and how rough things are, and the lines of our pictures: `model.build_text_with`, `model.ink_of`.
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

**A little at a time.** `model.Making.of(recipe, settings, files, bake, 32)` is a model on its way: each `step(mut woven)` does a fraction of a millisecond and says what there is: `.Shape` with colours and
textures, `.Hulls`, `.Whole`. `model()` gives it. It is the very model of `build_text_with` and `finish`, for those take the same steps in a row. Games have it ready in [live](../live/README.md), as `k.model` and `Stage.build`.

**What `check` says.** One entry for a fault, with the part as it is written and its line; copies are counted. `report(k).text(true)`, on the
command line `--long`, lists every place.

```
size 1.7 x 0.5 x 1 m (x y z), 7 parts, 308 triangles, 3 materials
! floating: `arm` (line 4) x2, 0.24 m from `panel` (line 5); add (-0.241,0,0) to its at=
! flicker, two colours in one plane: `panel` (line 5) and `stripe` (line 6) x2 at (-0.51,0.23,0.086) -x and (0.51,0.23,-0.086) +x; move one 1 mm out, or cut it
```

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

Measured on an M-series laptop (10 cores) that was busy with other builds, so these are upper bounds:

| | |
|---|---|
| Recipe to solids | 1–20 ms; with metaballs or many cuts 60–300 ms; the same blob again costs nothing |
| Full bake (40 rays, 256² patterns) | 0.06–1.5 s for 3k–48k triangles |
| Light bake (12 rays, 128²) | 20–390 ms; all 31 models 14 s in a browser on one thread, room included |
| Boolean fuzz | 120 odd pairs, 3 operations each: no open edge, no wrong volume |
| LODs of a 48k model, 3 levels | 0.26 s |
| `model` in `games/same`, before and after the work on 0.5 (as wasm on one thread, NVIDIA GB10 (20 arm64 cores, Linux, shared with other work), Node 24, median of five) | 659 → 535 ms |
| Shade and levels of `site/scene/meadow` in Chromium, start of the game, 1 / 4 threads, least of six | 2.54 → 1.96 s / 1.53 → 0.89 s |
| Gallery, 628k triangles, 1920×1080 | 3.5 ms GPU for the whole frame on an M4 Max at full clock, 0.8 of it for the shadows of two lamps; CPU 1.1–2.1 ms |

**Ink** (`View.ink`, `guide("ink")`): light in steps, a contour, lines between parts and colours, hatching; widths in pixels of the finished picture.
Bake with `Bake { flat: true, texture: 0 }`: lit places then have exactly the colours of the recipe. A contour counts as cover, so it stays in cut-outs.
`.None` is the usual picture to the bit. Processor time for 1000 x 1000 pixels, one run each on a busy PC: chest 5.8 s as usual, 9.0 with ink, 14.6 as
paper; dragon 6.3, 12.6 and 15.1. Two shades of one colour on one part have no line between them, and what stands behind glass has none
either. How the same look could come into a running game: [INK_IN_GAMES.md](INK_IN_GAMES.md), a proposal.

**Layers and blocks**: `stack NAME gap=0.01 to=front` lays its lines on each other, `blocks NAME` fuses equal blocks that share a face and drops the
faces between them (blocks of different `tint` stay apart). Both keep what `check` can find: a sheet that lies over nothing and a block that touches none.

Limits: booleans want closed solids and fall back to a 3D grid (rounded edges) when exact cutting fails. UVs of a plain
`finish` repeat, so painting details needs `atlas`; it projects along the axes, keeps no texture for skinned or glass
meshes, and fills about half the square. Skin weights come from distance to bones, not heat. Clips are keyed turns, moves
and scales; there is no IK. The picture renderer is a small ray tracer for judging shape, not a match for the engine's
look. LODs under about 20 % may lose very thin parts that are not marked `keep`; `atlas` forgets the marks, so make the levels first.

Methods: Wang et al. 2008 (rotation-minimising frames), Ju et al. 2002 (dual contouring), Garland and Heckbert 1997
(quadric simplification), Taubin 1995 (smoothing), Van Oosterom and Strackee 1983 (solid angle, winding numbers), Catmull
and Clark 1978 (subdivision), Quilez (smooth distance blends), Ericson 2005 (closest points), Schuler (tangents on screen).
