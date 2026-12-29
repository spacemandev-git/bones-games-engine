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
From the command line: `tools/bones sculpt guide`, `look`, `export`. The figure behind a line `body` comes from `cast.build` and `Cast.export`; `games/studio/sculpt.blood` shows it. A game takes the finished `.glb` and does not name this package. Designs of our own: `library/sculpts`.
Numbers: on 12 cores of a busy machine a first look at our examples takes 6 to 8 s and at a figure in 88 parts 12 to 17 s, an export 10 to 40 s. Limits: 400 parts, 6 m in the text's own size (`scale=` for more), one square of maps; heads are those of `character` with hair and beard of our own, and their faces do not move.

Why it is made this way: [ways.md](https://github.com/spacemandev-git/bones-games-engine/blob/v0.9.0/notes/next/sculpt/ways.md).

## Armour as files of its own
`wear cuirass chestplate backplate slot=chest layer=armour hides=chest,belly` in a text with a `body` puts parts together to one piece. `let (one, note) = r.piece("cuirass")?` is the recipe of that piece alone, laid round the same body; make it, call `sculpt.bare_bones` on each level, turn it and write it with `gltf.noted(bytes, "gear", "\"$note\"")`. From the command line: `sculpt export FILE --piece cuirass --save build/cuirass.glb`.
- The body is at rest, the file faces +Z, the piece has a map of its own and only the joints it hangs on with those above them, under our names; no clips.
- `asset.extras.gear` says `slot=chest layer=armour hides=chest,belly`. Slots: head face neck chest shoulders arms hands waist legs feet back main_hand off_hand. Layers: cloth (0 to 6 mm over the skin), armour (from 8 mm), cloak. Hides: hair beard ears face head neck chest belly hips upper_arms forearms hands thighs shins feet, one side alone as `hand_l`.
- `body=` after that: how wide the body it was laid round is, see `girth.blood`, so that a game can fit it to another.
- A triangle of the wearer goes if all its corners are hidden, so a piece should reach 20 mm beyond the edge of what it hides.

## Hands
`flesh` gets hands with five fingers by itself, in a part `NAME_hands`; `hand nails=MATERIAL` makes them a part of your own, and `glove thick=0.004 cuff=0.06,0.01 seams` puts gloves on them, with `plates=steel` a gauntlet (parts `NAME_plates` and `NAME_plates_2`). They follow age, sex and build of the line `body`. Without a `body` one right hand stands alone, with a skeleton of its own: `library/sculpts/gauntlet.txt`.
- Fingers bend at the joints of our skeleton. In a pose `grip hand_r 70`, `fist`, `open`, `point` or `rest`, which is what a hand does without a line; with `hold` each finger closes until it touches the thing.
- A glove never fills the gap between two fingers: there it is pressed flat, however thick it is.
- A suit ends at the wrist as soon as a part has a `hand` or `glove`. Cut the hands off your flesh yourself, for a vest, and none are made.

## Bodies, cloth and heads
`flesh` is a body with calves, kneecaps, shoulder blades and all, as thick as the one `character` makes for the same words; a tight suit shows it.
- `cloth tight`, `loose` or `thick` under a part: a net a little too large is laid on the body in the stance of the text and let go. It slides, hangs on belts and boots and folds where there is too much of it. The same text falls the same way; `seed=` is another way, and left is never the mirror of right. Give what lies over it, straps and pads, a `bone=`: then it presses the cloth flat. A patch or pocket without one folds with it.
- `stance ease`, `watch`, `stride` or `brace`: one foot carries, hips and shoulders lean against each other. The mesh itself stays at rest with its arms out, for clips. In a stance far from the one of the text the folds are those of the first.
- What hangs more than 3 cm off the body, a skirt or a cloak, follows all that is about as near, so a skirt goes with both legs.
- `head`, `hair` and `beard` are parts; `face` says whose. Hair is made of locks that lie over each other, not of cards. It is good from a step away; nearer its edge at the temples is dark and hard.
- `head eyes=#54482f moves` blinks, talks and shows feelings: after `cast.adopt`, `a.face = anim.Face.of(.Happy)`. A creature gets `eye` lines and `bone jaw … of=head`. `look FILE --face all` shows the faces, `export --shapes` adds the usual shapes for other programs. A sculpted head that others wear needs `down=0.12`; it fits painted, real and low-poly people, but not those with `bones=few`.
- Example: [traveller.txt](../../library/sculpts/traveller.txt).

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

## Which file does what
| Piece | Files |
| --- | --- |
| the frame | `make.blood`, `look.blood`, `place.blood`, `small.blood`, `board.blood`; `games/studio/sculpt.blood`, `sculpt` in `tools/agent/make.mjs` |
| words and guide | `words.blood`, `read.blood`, `faults.blood`, `guide.blood` |
| shapes | `distance.blood`, `bounds.blood` |
| mesh and map | `net.blood`, `grid.blood`, `thin.blood`, `zones.blood`, `far.blood`, `unwrap.blood`, `lay.blood`, `bake.blood`, `module.blood`, `rim.blood` |
| painter | `paint.blood`, `marks.blood`, `form.blood`, `years.blood`, and the fields of `Place` |
| bodies, heads, cloth and hands | `body.blood`, `flesh.blood`, `head.blood`, `cloth.blood`, `hands.blood`, `stance.blood` |

`recipe.blood` belongs to nobody alone: add fields at the end of their struct, each with a default under which old recipes stay what they were. A new word needs a line in `words.blood` and one in `read.blood` that reads it. The same text gives the same bytes: after a change that should not alter the picture compare the sums of the examples.

## What makes a model look finished
Blind judges looked at a fixed company of 27 models and were asked of each: is this from a released game? Four of six answers let one through. The eight designs of `library/sculpts` that were shown all passed: courier, diver and ground with 12 of 12 answers over two rounds, gate house and thrower with 8 of 12. These are the reasons they gave where ours lost, and others that we met on the way, the worst first. The guide has them in short.
1. **Flat plates.** Plain blocky plates, "less depth between layers", is what they said most of figures in armour. It lies in layers: `tier` for a rim, a second plate on the first, a dark gap behind.
2. **Things that stand together and are not joined.** Battlements stood on the wall like loose blocks. Now a parapet carries them and the courses of the wall run through. A tank wants a cradle and straps.
3. **Even repeats.** One size of brick with an outline round each reads as a grid; so do rings on a horn and slabs on a back. Take three sizes in zones, `raise` some stones, `inset` one, leave one coping out. Thin joints, `wide=0.003`, not outlines.
4. **A cylinder that stays a cylinder.** The canister of the thrower was rings on a rod. A valve, a gauge, a hose, clamps and a label made it a bottle of gas.
5. **Even wear.** Broad strokes on every edge look like a brush. Low `wear=` on smooth painted metal, more on what is gripped or rubbed.
6. **Arms spread wide.** A figure without a `pose` or `stance` is judged as unfinished. Give the hand something to hold, and look at cloth there: a coat with `bone=hips` does not give way to a thigh, so its wearer stands with level feet or the coat gets `cloth loose`.
7. **Both sides alike.** Three things on one side only are enough: a marking, a repair, some gear.
8. **Detail everywhere.** Outline first, five to ten large plates, then seams and bolts, with quiet faces between.
9. **Many strong colours.** Two or three materials of different lightness and one strong colour in a small place.
10. **Strokes finer than the net.** A needle of 1 mm turned into a ball. Paint such things. Fuller lumps on the body move plates and cloth too: after a change to a line `body` look at all of it again.

The two weakest, gate house and thrower, were mended after that round and have not been judged again.

## Paint, what the tool does by itself
Beside released figures ours looked clean and even, and counts of the bare colour map said why. So, unless a text says otherwise:
- Every face larger than a hand carries scratches, runs and stains, `field=` 0 to 2 on a line `mat`. They have places in space (`years.blood`), so the left is never the right.
- Colours are two thirds as strong as written, and white leaves room for the light on rims; `strong` keeps a colour as it is, for one small thing.
- Gaps behind plates and between parts are nearly black, whole masses shade one another, and no two rims are worn alike.
- Roughness goes with all of it. Nothing gets darker towards the ground, only where a thing stands.

## Several things on one map, and pieces that meet
`module wall wall_stones wall_foot at=(0,0,0) wide=1` makes the parts it names one of several things in a file: walls, a gate, a crate, all on one square of maps, so a whole street of them is one set of pictures on the card. [masonry.txt](../../library/sculpts/masonry.txt) has seven. A scene takes one by name: `model file=masonry.glb part=wall`.
- `wide=1` cuts it there: it can be set beside itself. `fits=wall` lets a window or a gate stand beside the wall, `left=` and `right=` say where a corner is cut. Parts must go on 12 % of the width past a cut; `look` says so when they do not.
- At a joint the mesh has the same corners on both sides, on every level of detail; bricks are counted from the ends, so they run on; paint and relief fade to the same picture. The middle of each piece is its own.
- The end of a wall is cut open, for its neighbour covers it. `sculpt make` does not call that a hole; `assets check` of the file does. Let a row end at a corner, a gate post or another thing that covers it.
- Stand modules 100 mm apart or more in the text, or they darken each other. Flat walls are best told with `scale=2` and `blend=0.0005`: details under 7 mm of the text's size go into the relief alone.
- It joins along level rows only: no storeys on top of each other, no slopes that meet.

`sculpt ground scale=10 tile=1.2,1.2` is a piece of ground that fits itself on all four sides, with the same joint. A strip hangs below its borders, for the moment when the piece beside it shows another level of detail.

## Net and map, what holds

- The light mesh is closed, keeps every sharp edge and thin plate, and is at most `Made.off` from the shape. Triangles go where eyes go: `zones.blood` cuts large nets into zones that are thinned side by side.
- No more than a thousandth of the surface lies folded onto itself (`Made.folded`; measured 0.01 to 0.07 % on our designs). More is told in `Made.said`, with the part.
- Fewer triangles than a thing needs to look like itself are not made: `sculpt` then makes the fewest that do and says how many. A far level that would save less than an eighth is left out.
- `Made.levels()` gives three levels, about 100, 40 and 12 percent of the triangles, on one set of maps. A game's scene changes them where the difference is about a pixel at 1080p: 21 and 69 metres for a person.
- The map has one texel size for all parts, 4 texels of room between patches at 2048 (2 at 1024), and is cut at sharp rims, where the normals are split too.
- Where the shape turns within a texel or two, nine places of the texel are asked and the relief is their mean: what is narrower than a texel fades instead of breaking up. The first quick look (`coarse`) does without.
- A texel costs 3 µs of one core on a plain box, 4 to 4.5 with bricks or grain, 6 to 7 with layered rock or folds; about 1 µs of it is what the years do to a face. At 2048 a figure needs 1.4 GB of memory while it is made, at 1024 1.0 GB. In a browser nothing of it is built or tried: what stands in the way there is that memory and, without threads, a minute or two of time, not a call that a browser lacks.
- Time for all of it at 2048 on 8 fast cores: ship 9 s, diver 12 s, gatehouse 9 s. Files with 2048 maps: ship 5.5 MB, diver 5.7 MB; as BC7 for the card 7.4 and 9.3 MB, or 3.9 and 4.6 MB at 1024, a sixteenth of the memory.
