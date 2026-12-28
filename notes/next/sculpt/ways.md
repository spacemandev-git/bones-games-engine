# Fine detail made inside Bones: which way

By `v09/sculpt-ways`, 28 December 2026. The trial tool is `tools/research/sculpt-ways` on the branch `v09/sculpt-ways`: 2,700 lines. What became of it: [engine/sculpt](../../../engine/sculpt/README.md).
All pictures here show designs of our own. The two figures we measured ourselves against are other people's and appear only in words.

![A ship, a rock, a gate house, a diver, a ram's skull and a weapon, each from one text](ways.webp)

## 1. The finding
**Build one package, `sculpt`: a text names parts and plates; the tool makes of it, at once, a light mesh, its unwrapping and its maps, all out of one exact description of the shape. No model of millions of triangles in between, and no library of ready pictures.** About 12 working days of agents, in five pieces that can go side by side after the first day.

Three reasons:
1. **It gets there for armour.** Of three judges who did not know what was what, two called our rebuild of an armoured figure "from a released game", near and at play distance; the original 3 of 3, Bones as it was that morning 1 of 12. Beside its original the original won all 3. So: another class than before, not yet the original.
2. **The text is short, and a first try works.** Three designs written without looking at a result (diver, gate house, rock; 13 to 91 lines) were read without an error and could be recognised at once. The writer was I, who made the language: a real stranger has not tried.
3. **Same bytes on two kinds of machine, no dependency, and nothing in a game.** Two designs gave equal SHA-256 on x86-64 and arm64. A game carries the finished `.glb`.

The weak side: **paint and living forms.** Judges called the paint "smeared" near and "flat" far, and everything that repeats evenly gave us away. Of our own designs, in the same round: ship 3 of 3, diver, rock and gate house 1, 1 and 0 of 3. The rules in section 5 answer that, and bone and hide got words of their own; **no judge has seen the state after it**, which is what the picture shows. What I see: the creature's head went from plates laid on to one grown shell, and its folds now read like the original's; its form is still plainer.

## 2. The ways that were tried
All three make the same figure from the same text, so the difference is the way alone.

| | a. plates as bodies of their own | b. everything stamped on one light body | c. as b, colour only, no relief |
| --- | --- | --- | --- |
| What it is | each plate is cut out of space around the body, has thickness, edges and a gap; relief only for what is under about 7 mm | the light body is the only mesh; plates, seams and bolts are relief and paint | painted seams and shade alone |
| Near | real edges, real shadows between plates | the outline and the side give it away as a painted suit | flat |
| Triangles | armoured figure 20,776; an earlier state looked nearly the same at 15,808 as at 20,029 | fewer | as b |
| In motion | each plate hangs stiffly on one bone; nothing tore in walk, run, fall and crouch | plates must bend with the skin (not filmed, it follows from the way) | as b |
| Ships, buildings | yes: nothing in it needs a skeleton | large flat hulls only | far things only |
| **Verdict** | **the way** | **kept as one word, `flush`**, for panels of soft suits and hulls | no |

b and c were tried on a bust, b on a creature too; whole figures only with a. **Pictures of one's own design as a guide**, the third way of the brief, were not tried as pictures: what is left of it is the word `drawn`, an outline from the front and the side given row by row. It serves helmets, hulls and boots well.

**What was not needed: a fine sculpt that is baked down.** Studios do this because their fine model is all they have. Ours is a function: for each point of space it says how far the surface is. A texel asks it directly for relief, edges, hollows, openness and the nearest seam. That saves the millions of triangles, the search for matching places and the usual faults of baking. Taking in a sculpt from **another** program stays with `v09/detail`.

## 3. How it works
```
text → parts as distance functions → for each part a net with sharp corners → what nobody can see is cut away
     → as few triangles as keep the shape → unrolled and packed into one square
     → each texel asks the function: height, edge, hollow, openness, seam → the painter: colour, relief, roughness, metal, glow
     → bones: plates stiff, suit bending → poses and what the hands hold → .glb
```

| Measured | triangles | of the square packed | a texel | lines of text |
| --- | --- | --- | --- | --- |
| armoured figure | 20,776 | 67 % | 1.5 mm | 271 + 60 |
| ship | 12,897 | 74 % | 1.2 mm at the size written, before `scale` | 117 |
| diver | 15,871 | 71 % | 1.2 mm | 91 |
| gate house | 5,494 | 69 % | 1.4 mm, likewise before `scale` | 45 |
| rock (map of 1,024) | 8,164 | 65 % | 1.7 mm, likewise | 13 |
| ram's skull | 4,576 | 63 % | 0.4 mm | 24 |
| a creature's head | 9,112 | 63 % | 0.7 mm | 83 |

One set of maps of 2,048 each where nothing else is said; what it holds brings a set of 1,024. The judge's own check of the figure: no plate stretches in its pose, no light with a direction in the colour, relief and roughness are there.

**Time.** 5 to 15 s for armour and ships before the last round, with at most 8 of 24 cores on a busy machine. The new words cost more: `folds`, `facets` and uneven bricks brought 20 to 70 s for the texels alone, on 6 to 8 cores with a load of 80. That is within the mark of 3 minutes and too slow for trying. Two cures, neither tried: a coarse map for `look` (a quarter of the points), and asking slow words once on a grid.

**Bytes.** The files are 2 to 14 MB because the maps are plain PNG. `bones assets texture` has to bring them under the 6 MB of the mark; not tried.

**The same everywhere?** The ship and the diver of an earlier state gave equal SHA-256 on x86-64 and arm64. The words added since (`crease folds layers cover`, bricks) were not compared, nor was wasm.

## 4. What the maker sees
One page, one command. A maker who has never seen it needs no more than this:

```sh
tools/bones sculpt guide                          # the page: 40 lines of words, two whole examples
tools/bones sculpt look build/knight.txt          # makes it and opens one sheet: front, side, back, near; full, relief, clay
tools/bones sculpt export build/knight.txt --save build/knight.glb
```
```text
sculpt knight
body tall strong                                  # or none, for a thing
mat steel #8d9196 metal=0.9 wear=0.7              # wear, dirt and mottling have good defaults
part suit cloth                                   # what bends
  flesh grow=0.012
plate chest over suit steel from=front mirror     # what stays stiff; hangs on the bone below it
  outline (0,1.42) (0.13,1.46) (0.16,1.30) (0.10,1.16) (0,1.12)
  groove (0.03,1.42) (0.05,1.20)
  bolt (0.12,1.42) (0.13,1.32)
```

**What `look` must do by itself**, for a maker will not think of it:
- show a figure in a natural stance, never with spread arms (a judge named the stiff pose first), and in two lights;
- say in words what is wrong, with the line and the cure. **The counts of `tools/research/sculpt/own.mjs` belong here, after every make**: holes one looks into with place and side, faces turned inside out, plates that stretch in a pose, texels over 1.6 mm, light with a direction in the colour, too little fine detail. Built in already: a piece that touches nothing, with place and gap. Still wanted: for an unknown word the nearest known one;
- keep the last picture beside the new one;
- be done in under 10 s with a coarse map. `export` may take longer.

**What a maker should not have to say** and today must:
- plain coordinates of a body. `@arm+(0.02,0,0)` (a place by a joint) works, but an outline for `from=front` is still in metres of the world. Wanted: outlines in shares of the body part, so that one text fits a small and a large figure;
- how a second hand reaches the weapon. `reach`, `point` and `grip` work, but the numbers came from a helper script. Wanted: `hold weapon.glb right=grip left=fore`, with the grips named in the weapon's own text. Guide: after another pose the left hand lets go, unless the weapon is held again;
- `bone=`. It can be guessed from the place in most cases.

## 5. The words
Settled, all in the trial tool. Metres, +Y up, front −Z, `mirror` makes the other side.

| Word | What it does |
| --- | --- |
| `sculpt NAME scale= flow=` | begins; `flow` is where water and dirt run |
| `body FILE` · `bone` | whose skeleton and flesh · an extra joint |
| `mat NAME #colour rough= metal= size= weave= glow= edge=` | with `wear`, `dirt`, `mottle`, `spots`, `blotch` (broad), `wash` (runs into hollows), each `=(strength,#colour)` |
| `part NAME MAT mirror bone= fine=` | lumps that melt together |
| `plate NAME over PART MAT` | a shell above a part: `from=front\|back\|side\|top\|(yaw,pitch)` or rolled `around=arm\|thigh\|…`; `gap thick edge swell flare`, its section along it `bulge front side behind`; `n= step= rise=` for a row of them; `flush` for relief only |
| `outline (…) … soft=` | the edge of the plate |
| lumps | `flesh ball box hoop limb pipe slab hull drawn/row tendons shells spikes`, each with `blend=` and `cut` |
| cut in or set on | `groove inset raise bolt slats bricks ribs text paint`; a groove is dark by its depth |
| **living things** | `crease` (one fold, sharp below and round above), **`folds n= (…)(…) \| (…)(…)`** (folds that flow between guide lines, broken and of changing width: bone, hide, bark, muscle, drawn cloth), `grain` |
| **stone and land** | `layers` (beds), `facets` (broken planes), `cover mat= much=` (moss, snow, sand on what looks up and where water stays) |
| `age dirt\|wear\|heat\|wet near=\|along=\|below=` | wear in a chosen place |
| `pose NAME` with `reach point grip hold` | a stance as a clip of one moment |

**Rules the painter keeps by itself**, each bought with a judge's word:
1. Nothing repeats evenly. Bricks differ in width, height, tint, slant, corners; some have sunk in.
2. Dirt and moss sit where water and shade are, with a torn edge, never as round blobs.
3. Wear in three sizes: thin old patches, rubbed rims, chips.
4. A thread under two texels fades into plain colour.
5. Only what belongs to a place goes into colour (openness, edges, seams). Never light from a side.
6. Heads and hands get finer triangles than the rest.

**How living things are written.** One `part`: `hull`s for the masses, `pipe`s for ridges and horns, all with a wide `blend` (0.02 to 0.03 for a head) so that nothing looks put on. Then one line of `folds` with three to six guides over the whole. Plates only for what is really a plate. My first head did it the other way round and looked like a toy.

## 6. What moves into `engine/` and what stays
| Piece | Where | Why |
| --- | --- | --- |
| **`sculpt`**: words, distance functions, net, painter | new package `engine/sculpt`, on `math`, `geo`, `model` | a game that wants to make things while it runs may, for its own price; nobody else depends on it |
| sharp-cornered net, cutting away what is hidden | `engine/model` (`Solid`) | `model` clay would gain by it too |
| unrolling and packing by true outline | `engine/model`, beside `atlas` | `atlas` packs boxes; both should be one. Look there first |
| relief as the graphics card reads it, levels of detail, own skeletons | **`v09/detail`**, not again here | this tool writes plain relief and joints; `detail` settles the convention |
| bodies, joints, poses | `engine/figure`, `engine/pose` as they are | the trial reads a body from `character export`; the tool should ask `figure` directly |
| the judge's checks | `tools/`, called by `look`; the parts about form are partly in `model`'s own check already | one answer, not two tools |
| the commands `guide`, `look`, `export`, the sheet | `tools/` | a game never needs them |
| my own viewer of 310 lines | nowhere | use the engine's light, so that the sheet shows what the game shows |

**Cost.** For a game that does not use it: 0 bytes, to be proved by the size test, since no package of the starters may name it. For one that sculpts while running: not measured. The trial tool natively is 2.9 MB with its viewer and file reading, which says little about wasm.

## 7. Land, rock and buildings
- **Rock, cliff, asteroid**: `hull` for the mass, `layers`, `facets`, two or three deep `crease`s, `cover`. Make about five rocks per land once, let `foliage` or `pieces` strew them, turned and sunk in. The rock in the picture is that, in 13 lines.
- **Land itself stays with `terrain`.** It is a height map of kilometres; this is a thing of metres. What it should take over is the painter: the same rules for hollows, edges and `cover`, so that rock and ground look like one place.
- **Buildings**: walls, doors, windows, roofs as one text each, exported as pieces for `pieces` and `town`, with one shared set of maps. `bricks` vary by themselves. A whole house in one square is too coarse: at 20 m a texel is over a centimetre. Hence repeating walls with varied bricks plus unique corners and gates. A shared square for many pieces is **not built**.
- **Ships**: as shown; for hulls over about 30 m the same question of texels, the same answer.
- **Planets, clouds, nebulae**: not this tool.

## 8. Order of work
**Day 1, one agent: the frame.** Move the trial into `engine/sculpt` with its three interfaces, tests of same bytes, and `bones sculpt look`. Then side by side:

| Piece | Gets | Gives | Days |
| --- | --- | --- | --- |
| **A. Words and guide** | `Recipe` | reader with good faults, outlines in shares of the body, guessed bones, the page; tried by small models, at most 25 calls | 2 |
| **B. Shapes** | `Recipe → distance(part, place)` | cloth and coats, open shells closed, faster stone, tails and extra legs | 2–3 |
| **C. Mesh and map** | `distance → geo.Mesh` with coordinates | one packer with `atlas`, triangles where eyes go, levels of detail with `detail`, shared squares | 2 |
| **D. Painter** | `Place { height, edge, hollow, open, seam, flow } → Texel` | the largest gap: main seams sharper, small named shapes (hatches, vents, labels), wear that tells a story, bone and hide | 3 |
| **E. Bodies and hands** | `geo.Mesh + skeleton` | `hold` with two named grips, stances, stretch under 2 % on plates, aiming and falling | 2 |

The three interfaces are the bold line of section 3: `Recipe` (what the text says), `distance` (what the shape is), `Place → Texel` (how it looks). Whoever keeps to them can work alone. After B and D: the judge again, with new judges.

## 9. Risks
1. **Paint stops short of the original.** The likeliest. The original's look is drawn by a painter who knows what each spot is. Rules give even quality, not intention. Cure: more words for small named things, rather than cleverer noise.
2. **The maker sees too little.** All my gains came from looking at large pictures beside a target. A small model with one small sheet may stop early.
3. **Coordinates.** 271 lines of numbers for an armoured figure are far for a small model. Section 4 names the cures; if they fail, the way out is a set of our own plates (`armour` words) to be changed rather than written.
4. **Time.** On a busy machine 15 s become a minute, and trying often is the whole method.
5. **Same bytes in wasm** are untested.

## 10. What is open
- **The figure, from the judge, not done:** a living stance, a rounder helmet, more small named shapes. Done as rules: finer triangles for head and hands, wear in three sizes.
- **Shells:** one looks into `greave` at the shin and two more places, and `toecap` is said to face inwards. The tool now keeps a wider inner rim where the gap is wide, and that did not cure these. Open edge 33 heights of the body (37.6 before); most of it lies against the body, where nobody sees it.
- **Creature:** only the head. The body, digitigrade legs and claws are untried, and with them bending skin with `folds`.
- **Never tried:** aiming while walking, falling to the ground, the present figure in motion (an earlier state walked, ran, fell and crouched without a tear), levels of detail, compressed maps, wasm.
- `floating` also names a hollow inside a part, which nobody sees.
- No tests, no lint and no `tools/test.sh` have been run for the trial tool.
