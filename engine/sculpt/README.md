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
From the command line: `tools/bones sculpt guide`, `look`, `export`. The figure behind a line `body` comes from `cast.build` and `Cast.export`; `games/studio/sculpt.blood` shows it. A game takes the finished `.glb` and does not name this package. Eight designs of our own: `library/sculpts`. 
Numbers: on 12 cores of a busy machine a first look at our examples takes 6 to 8 s and at a figure in 88 parts 12 to 17 s, an export 10 to 40 s. Limits: 400 parts, 6 m in the text's own size (`scale=` for more), one square of maps; no faces of its own.

Why it is made this way: [ways.md](../../notes/next/sculpt/ways.md).

## Armour as files of its own
`wear cuirass chestplate backplate slot=chest layer=armour hides=chest,belly` in a text with a `body` puts parts together to one piece. `let (one, note) = r.piece("cuirass")?` is the recipe of that piece alone, laid round the same body; make it, call `sculpt.bare_bones` on each level, turn it and write it with `gltf.noted(bytes, "gear", "\"$note\"")`. From the command line: `sculpt export FILE --piece cuirass --save build/cuirass.glb`.
- The body is at rest, the file faces +Z, the piece has a map of its own and only the joints it hangs on with those above them, under our names; no clips.
- `asset.extras.gear` says `slot=chest layer=armour hides=chest,belly`. Slots: head face neck chest shoulders arms hands waist legs feet back main_hand off_hand. Layers: cloth (0 to 6 mm over the skin), armour (from 8 mm), cloak. Hides: hair beard ears face head neck chest belly hips upper_arms forearms hands thighs shins feet, one side alone as `hand_l`.
- A triangle of the wearer goes if all its corners are hidden, so a piece should reach 20 mm beyond the edge of what it hides.

## Hands
`flesh` gets hands with five fingers by itself, in a part `NAME_hands`; `hand nails=MATERIAL` makes them a part of your own, and `glove thick=0.004 cuff=0.06,0.01 seams` puts gloves on them, with `plates=steel` a gauntlet (part `NAME_plates`). They follow age, sex and build of the line `body`. Without a `body` one right hand stands alone, with a skeleton of its own: `library/sculpts/gauntlet.txt`.
- Fingers bend at the joints of our skeleton. In a pose `grip hand_r 70`, `fist`, `open`, `point` or `rest`, which is what a hand does without a line; with `hold` each finger closes until it touches the thing.
- A glove never fills the gap between two fingers: there it is pressed flat, however thick it is.
- A suit ends at the wrist as soon as a part has a `hand` or `glove`. Cut the hands off your flesh yourself, for a vest, and none are made.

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
| E, bodies and hands | `body.blood`, `hands.blood` | |

`recipe.blood` belongs to nobody alone: add fields at the end of their struct, each with a default under which old recipes stay what they were. The same for `read.blood` while A has not begun: B, D and E add the line in `words.blood` that lists their word and the one that reads it, nothing else. Need a change in a file of others? Ask its owner, or put it into a commit of its own and say so. The same text gives the same bytes: after a change that should not alter the picture compare the sums of the examples.

## Net and map, what holds

- The light mesh is closed, keeps every sharp edge and thin plate, and is at most `Made.off` from the shape. Triangles go where eyes go: `zones.blood` cuts large nets into zones that are thinned side by side.
- No more than a thousandth of the surface lies folded onto itself (`Made.folded`; measured 0.01 to 0.07 % on our designs). More is told in `Made.said`, with the part.
- `Made.levels()` gives three levels, about 100, 40 and 12 percent of the triangles, on one set of maps. A game's scene changes them where the difference is about a pixel at 1080p: 21 and 69 metres for a person.
- The map has one texel size for all parts, 4 texels of room between patches at 2048 (2 at 1024), and is cut at sharp rims, where the normals are split too.
- Time for all of it at 2048 on 8 fast cores: ship 9 s, diver 12 s, gatehouse 9 s. Files with 2048 maps: ship 5.5 MB, diver 5.7 MB; as BC7 for the card 7.4 and 9.3 MB, or 3.9 and 4.6 MB at 1024, a sixteenth of the memory.
