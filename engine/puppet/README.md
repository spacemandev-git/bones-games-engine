# puppet

Figures of bones for 2D games: a hero whose clothes change, a dragon that bends, a crowd that runs. Made from a few lines of text, or read from DragonBones files. They are drawn through `sprite`, with its light, glow and order.

```
let fox = puppet.figure("fox")?                       // a ready one, or the text of your own recipe
let _ = fox.pack(mut batch.sheet)                     // once: its pictures go into the sheet of the sprites
let me = puppet.Player.new(fox)                       // one for each fox; the `Puppet` is shared
let _ = me.go(fox, 0.1)                               // walks by itself from now on

me.x += speed / 60.0                                  // every tick: move it as you like, the feet follow
me.left = speed < 0.0                                 // seen from the other side; letters stay readable
if hurt { let _ = me.act(fox, "hit", [], 0.05) }      // once, over whatever it does; ["chest"]: only from there on
me.tick(fox, 1.0 / 60.0)
for e in me.fired { if e.name == "step" { … } }       // what the clips said in this tick

me.draw(fox, mut batch)                               // every picture, between `begin` and `draw` of the batch
```

- **Recipes**: a plan (`person`, `beast`, `bug`), then parts, colours, clothes and moves in words. The engine paints the pictures and makes `idle walk run jump hit attack` and more. Ready: `knight fox dragon spider imp wolf`. The language: [figures.md](../../skills/bones/references/figures.md).
- **Look at it**: `tools/bones puppet show FILE [clip …] [skins=a,b]` paints a strip of each clip (`cells=12` moments, `columns=6`, `scale=2`), `check FILE` says where its bones lie, which points, hit shapes and events it has, and what to mend.
- **Walking**: `go` sets the feet by rules for 2, 4 and up to 12 legs, at any speed, forwards and back; a foot on the ground stays there. Set `me.walk.slope`, `air`, `fall` and `crouch` before `tick`. `keep_pace` instead fits the clip `walk` or `run` to a speed.
- **Clips**: `play` changes softly to another one, `act` lays one over it, wholly or on some bones, `layers` gives all the rest (weight, speed, adding). With `travels`, `moved_x` is how far the clip itself went.
- **Clothes and weapons**: `wear`, `take_off`, `change_into(["armour", "sword"])`, while it runs. Later ones cover earlier ones.
- **Points and hits**: `point(p, "hand")` gives place and direction, for sparks or a carried thing; `touched(p, x, y, r)` tells which hit shape a ball meets, as a number in `p.hits`: `head body leg`, on beasts `head body tail`, on bugs `head body`.
- **Events**: in `me.fired` after `tick`. The ready clips say `step` (walk, run), `land` (jump), and in `attack` `strike` for a person, `bite` for beast and bug; the rest stands in [figures.md](../../skills/bones/references/figures.md).
- **By hand**: `look_at` turns a bone to a place, `reach` brings a hand or foot there. Between `pose` and `solve`, the two halves of `tick`, `change` moves any bone.
- **Swing**: tails, hair and cloaks swing on their own. `wind` blows on them; after a jump to another place call `calm`.

**DragonBones** (5.x, JSON): `read_dragonbones(skeleton, "", regions, [picture], 1.0)?` with `regions = read_dragonbones_atlas(atlas)?`. It reads bones, slots, skins, meshes with weights, IK, clips with their curves, colours, bent meshes, draw order and events. `warnings` names, in sentences, what a file uses that is not drawn. A file may hold several figures: `dragonbones_names` lists them, and the tool takes `figure=NAME`. When a clip asks for another to follow, the event `play` carries its name. `bones puppet sample DIR` writes a small file to look at.

## Numbers (x86-64 with 24 cores, very busy; least of 240 pictures; knights with armour, helmet and sword, all walking by `go`)

| Figures | Tick, native | Draw, native | Tick, browser | Draw, browser | Pieces |
|---|---|---|---|---|---|
| 1 | 3.4 µs | 10.6 µs | too short to time | 35 µs | 316 |
| 100 | 3.3 µs each | 9.5 µs each | 4.7 µs each | 18 µs each | 22,388 |
| 1,000 | 3.6 µs each | 9.4 µs each | 4.6 µs each | 18 µs each | 216,703 |

All are one draw with the other sprites. Large figures take more pieces than small ones. A figure in play takes about 45 KB, its clips 48 to 98 KB once for all; the pictures of the knight fill 8 % of the sheet, of the dragon 15 %, of the others 1 % or less.
In the browser, a game grows by 526 KB for recipes or 284 KB for the DragonBones reader alone; games without `puppet` do not grow by it.

## Limits

- All figures of a game share one 2,048 × 2,048 sheet with its sprites: `pack` gives false when it is full, and what found no place is not drawn. `finish detail=1` or `finish pixel` makes smaller pictures.
- One side view: no figures seen from the front or from above.
- From DragonBones not drawn: figures inside figures, paths, colours that are added, blend modes but the normal one. IK bends two bones at most, meshes that share another's corners stay flat, and a curve with several bends between two keys gets one. Each comes as a warning. JSON only, no binary files. Slots that add light are drawn as normal ones that glow. Nor can a figure wear a skin from another file.
- The reader was tried with 38 published files of the editor, in its formats 5.0 and 5.5: 78 figures, some of them in both formats. All are read and were looked at, up to three clips each; the main ones stand as in the still pictures published with them. What is missing in them stands above: 10 of the files hold a figure inside a figure (mostly weapons and flames), 4 add light. Older formats were not tried. The files came from the MIT repositories DragonBonesJS and DragonBonesCPP, and none of them lies here; the editor's own collection of art demos is CC BY-NC-SA, so nothing was taken from it.
- A DragonBones file may have 64 MB, 8 million values, 512 bones, 2,000 slots, 2,000 clips, 1,000 skins, 60,000 corners in a mesh, names of 200 bytes and 32 million pixels of pictures; beyond that it is refused with a sentence. Of its IK constraints the first 128 work, of the events of a clip the first 4,096; a warning says so.
- A figure tells at most 64 events in one tick.
- Tails and cloaks swing a little differently in steps of another length; in steps of 1/60 s they repeat to the bit.
- Limbs fold sharply when bent by more than about 120 degrees.

The file format was read from DragonBones' own description of it; see `THIRD_PARTY.md`. [`puppet_demo`](https://github.com/spacemandev-git/bones-games-engine/tree/v0.4.0/games/puppet_demo) of v0.4.0 shows it all: a knight who runs, jumps, strikes and changes clothes, a fox, a dragon and a crowd.
