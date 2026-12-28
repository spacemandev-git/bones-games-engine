# sculpt

Finely detailed figures, ships, buildings, rocks and bones from a text of named parts and plates. One text gives a light mesh, its maps (colour, relief, roughness, metal, glow) and, for figures, a skeleton with stances and what the hands hold. Plain data, no GPU, no clock: the same text gives the same bits on every machine.

```blood
let q = sculpt.asked(text)                        // which body and which things the text wants
let r = sculpt.read(text, body, things)?          // sculpt.Bad says the line and the cure
let o = r.make(sculpt.How { map: 2048, most: 20000 })
let seen = r.look(o, sculpt.Show { at: "helm" })?  // seen.sheet: eight pictures; seen.lines: what is wrong, the worst first
gltf.turn(mut o.model)                            // files face +Z, everything in Bones -Z
let bytes = gltf.write(o.model)?
```
From the command line: `tools/bones sculpt guide`, `look`, `export`. The figure behind a line `body` comes from `cast.build` and `Cast.export`; `games/studio/sculpt.blood` shows it. A game takes the finished `.glb` and does not name this package. Six designs of our own: `library/sculpts`. 
Numbers: on 12 cores of a busy machine a first look at our examples takes 6 to 8 s and at a figure in 88 parts 12 to 17 s, an export 10 to 40 s. Limits: 400 parts, 6 m in the text's own size (`scale=` for more), one square of maps; no faces and no bare hands of its own.

Why it is made this way: [ways.md](../../notes/next/sculpt/ways.md).

## How it works, and its three interfaces
There is no fine model that is baked down. The shape is a function, and the mesh and every texel ask it.

```
text -> Recipe -> distance(part, place) -> net -> light mesh -> one square map
                          |                                          |
                          +------------> Place -> Mat.paint -> Texel -+-> .glb
```
1. **`Recipe`** ([recipe.blood](recipe.blood)): what the text says, as plain data.
2. **`Recipe.distance(part, place, least)`** ([distance.blood](distance.blood)): metres to the surface, less than 0 inside.
3. **`Mat.paint(Place) -> Texel`** ([place.blood](place.blood)): all the painter is told, all it answers.

Each file begins with the promises of its interface. Whoever keeps them can work alone.

## Who owns which file (while 0.9 is built)
| Piece | Files | Also |
| --- | --- | --- |
| the frame | `make.blood`, `look.blood`, `place.blood`, `small.blood`, `board.blood`, `package.blood`, this page | `games/studio/sculpt.blood`, `sculpt` in `tools/agent/make.mjs` |
| A, words and guide | `words.blood`, `read.blood`, `faults.blood`, `guide.blood` | |
| B, shapes | `distance.blood`, `bounds.blood` | |
| C, mesh and map | `net.blood`, `grid.blood`, `unwrap.blood`, `bake.blood` | |
| D, painter | `paint.blood`, `marks.blood` | the fields of `Place` |
| E, bodies and hands | `body.blood` | |

`recipe.blood` belongs to nobody alone: add fields at the end of their struct, each with a default under which old recipes stay what they were. The same for `read.blood` while A has not begun: B, D and E add the line in `words.blood` that lists their word and the one that reads it, nothing else. Need a change in a file of others? Ask its owner, or put it into a commit of its own and say so. The same text gives the same bytes: after a change that should not alter the picture compare the sums of the examples.
