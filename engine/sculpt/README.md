# sculpt

Finely detailed figures, ships, buildings, rocks and bones from a text of named parts and plates. One text gives a light mesh, its maps (colour, relief, roughness, metal, glow) and, for figures, a skeleton with stances and what the hands hold. Plain data, no GPU, no clock: the same text gives the same bits on every machine.

```blood
let q = sculpt.asked(text)                        // which body and which things the text wants
let r = sculpt.read(text, body, things)?          // sculpt.Bad says the line and the cure
let o = r.make(sculpt.How { map: 2048, most: 20000 })
let bytes = gltf.write(o.model)?                  // o.said: what is wrong with it
```
A game takes the finished `.glb` and does not name this package. Six designs of our own: `library/sculpts`. Why it is made this way: [ways.md](../../notes/next/sculpt/ways.md).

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
| the frame | `make.blood`, `place.blood`, `small.blood`, `board.blood`, `package.blood`, this page | `games/studio/sculpt.blood`, `tools/agent/sculpt.mjs` |
| A, words and guide | `read.blood`, `faults.blood` | the guide page |
| B, shapes | `distance.blood`, `bounds.blood` | |
| C, mesh and map | `net.blood`, `grid.blood`, `unwrap.blood`, `bake.blood` | |
| D, painter | `paint.blood`, `marks.blood` | the fields of `Place` |
| E, bodies and hands | `body.blood` | |

`recipe.blood` belongs to nobody alone: add fields at the end of their struct, each with a default under which old recipes stay what they were. The same for `read.blood` while A has not begun: B, D and E add the line that reads their word, nothing else. Need a change in a file of others? Ask its owner, or put it into a commit of its own and say so. A change of the picture changes the sums in `sculpt_tests.blood`: put the new ones in with a word why.
