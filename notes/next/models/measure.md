# The measure for low-poly models

27 December 2026, the critic of `v09/model-critic`. Heads and faces are not judged here: see `v09/face-critic`.
How it was applied to 0.8: [verdict-0.8.md](verdict-0.8.md). The sheet that it is applied to: `node notes/next/models/sheet.mjs`.

## What good looks like

Low-poly is not "few triangles after thinning". It is a model that was **designed** as a small number of flat faces, each of which
does work: it moves the outline, or it turns a plane towards another light. What skilled makers do, with where it is said or shown:

1. **The outline first, and it is read small.** Sets are made for a camera that shows a chair at 30 to 60 pixels. An art guide for a
   station game says it shortly: zoom out early and often, give detail only where it changes the outline, and when a detail matters but is too
   small to see, make it bigger ([SS3D art guide, shape](https://github.com/RE-SS3D/.gitbook/blob/main/Art%20Guide/3d/modeling/shape.md)).
2. **A caricature, not a copy: chunky.** The same guide: do not reproduce the thing, emphasise what defines it; thick edges, large buttons.
   In the preview of KayKit's Furniture Bits ([kaylousberg.itch.io/furniture-bits](https://kaylousberg.itch.io/furniture-bits)) a chair is a
   thick slab with a back and four stubs; a table leg is about a quarter as thick as the table is high. In the preview of Quaternius'
   Ultimate Animated Animals ([quaternius.com](https://quaternius.com/packs/ultimateanimatedanimals.html)) the dogs and the fox have heads
   about a third of their length, legs about a third as thick as the trunk is deep, and the fox's tail is nearly as large as its trunk. Nothing in either
   picture is thinner than about a twelfth of the thing it belongs to.
3. **Triangles follow size and importance.** Polygons are a finite resource; a thing half as large gets half the subdivision, or a set looks
   messy; one smooth thing beside faceted ones breaks it ([How To Make Low Poly Look Good, Game Developer](https://gamedeveloper.com/design/how-to-make-low-poly-look-good)).
   Triangles under a few pixels do nothing but cost ([Android developers, geometry](https://developer.android.com/games/optimize/geometry)).
   Counted by me in public-domain files of Kenney ([starter kits](https://github.com/KenneyNL), CC0): a small house 452 triangles, a garage 196,
   a group of trees 380, a fountain 152, a figure 550, a truck 946, a motorcycle 960; each one material and one small picture of colours.
4. **Bevels where they catch light, and wide.** A bevel is there to give an edge its own strip of light: first on edges of the outline and on
   large flat things (a fridge is otherwise a tall box), one or two steps, not on small parts; one width on edges of very different length
   looks huge on the short one and vanishes on the long one ([SS3D, bevels](https://github.com/RE-SS3D/.gitbook/blob/main/Art%20Guide/3d/modeling/shape.md);
   [bevel width on low-poly](https://www.tripo3d.ai/blog/explore/smart-mesh-bevel-width-consistency-on-low-poly)). A bevel too thin to see at
   150 pixels is only triangles.
5. **Colour does the work of texture.** One small palette for a whole set: a picture of 32 by 32 or 64 by 64 pixels with flat swatches and a
   few gradient strips, every face pointed at one swatch, so that a set is one material and one draw
   ([Low Poly Palette](https://superhivemarket.com/products/low-poly-palette/docs); [Going back to low poly palettes](https://medium.com/@kumokairo/going-back-to-low-poly-palettes-1689fbe84ce1)),
   or colours in the corners of the mesh. Two or three main colours and one accent a thing; neighbours differ in lightness, not only in hue;
   saturation held back so that the accent can speak. Gradients (a trunk darker at the foot, a crown lighter on top) replace painted shade.
   Kenney's Furniture Kit preview ([kenney.nl/assets/furniture-kit](https://kenney.nl/assets/furniture-kit)) furnishes a whole flat, several dozen pieces, with five colours.
6. **Large, middle, small.** Most of a thing is quiet; detail sits in one or two places and comes in three sizes, roughly seven tenths
   large, two tenths middle, one tenth small. A brick wall is not every brick: a few, large enough to read.
7. **One hand.** Across a set the same things are constant: how thick the thinnest part is against the whole, how wide a bevel is, how
   many pixels a triangle covers, the palette, how round a "round" thing is. Kenney's Nature Kit ([kenney.nl/assets/nature-kit](https://kenney.nl/assets/nature-kit))
   holds a tree, a rock, a bridge and a tent together with five hues and one way of cutting corners.
8. **Variation by design.** Three trees are three outlines (and three sizes with fitting triangle counts), not one tree scaled; variants
   differ in outline first, colour second.
9. **Far levels are made, not thinned.** Halve the triangles a level and look at the outline at each change with the camera of the game;
   automatic thinning does not know which edges carry the outline.

Whole games to look at for one hand and for colour (their pictures stay where they are): *A Short Hike*, *Monument Valley*, *Islanders*,
*Townscaper*, *Tunic*; for sets: Kenney, Quaternius, KayKit, Synty's POLYGON series ([syntystore.com](https://syntystore.com)).

## The criteria

Each is judged on the sheet, where no picture carries a name. 5 is what the sets named above do; 3 is competent and plain; 1 hurts a game.

| | Criterion | Test | 1 | 3 | 5 |
| --- | --- | --- | --- | --- | --- |
| A | **Read small** | `small.png`: "what is this?" at 40 pixels, in colour; `outline.png`: the same from the black shape | not named, or taken for something else | named in colour, a lump or a stick as a shape | named from the black shape alone |
| B | **Proportion and push** | is the defining part larger than in life; is anything too thin to survive? Number: share of the shape under 3 pixels thick at 40 pixels | parts vanish or flicker (share over 0.45); measures of a catalogue | true measures, nothing lost (share to 0.3) | a caricature: thick, the defining part pushed (share to 0.1) |
| C | **Planes and edges** | at 150 pixels: can the big faces be counted, has each its own lightness; are bevels seen? | dough or noise: facets of chance, or smooth with no plane | planes right, edges dead (sharp boxes) or bevels too thin to see | every face meant; outline edges carry a visible strip of light |
| D | **Economy** | triangles against the budget below; pixels a triangle in the 256 picture; materials | over 8 times the budget, under 4 pixels a triangle, 8 materials and more | to 4 times, 8 to 30 pixels, to 4 materials | in budget, over 30 pixels, 1 or 2 materials; no triangle that changes neither outline nor a plane |
| E | **Colour** | squint, or look at the picture in grey: do the parts separate? count main colours and accents | one colour, or six that fight; parts merge in grey | right local colours, no accent, flat | 2 or 3 main and one accent, light against dark at the place to look at, a gradient or tint that shapes |
| F | **Order of detail** | where does the eye go first; is there a quiet area; does small detail survive at 150 pixels; is the back made? | detail everywhere or nowhere; a blank back | one size of detail, evenly spread | large, middle, small; one place of interest; the back finished |
| G | **One hand** | "which of these are from the same set?": mix any ten from the sheet | three hands or more in ten | two | nobody can part them; two of a kind differ in outline and still belong together |

**Budgets** (as the game draws them, near level), from counted and published sets: a small prop 300 triangles; furniture, a tool, a plant 600; a tree, a vehicle, a
small building 1,500; an animal 2,500; a person 6,000. A far level is a quarter of that and keeps the outline.

**Numbers the sheet prints** for every prop: triangles (as built, and in the low-poly style), materials, faults of `check`, pixels a triangle,
the share of its box that is filled, the share under 3 pixels thick. The numbers do not judge alone: a fence is thin by nature and a crate is a box. They
say where to look.

**The blind questions**, asked of the sheet before the key is opened:
1. What is number N at 40 pixels? And from its black shape?
2. Which of these ten are from the same set? (ten numbers drawn by chance from all pages)
3. Which is the animal: N, M, K? (for `beasts.png`: kind, not breed)
4. Is this body strong, slim, heavy, old, a child? (for `people.png`, heads covered)
5. Which is the far level? (two pictures of one thing at 40 pixels; right if nobody can tell)

A critic who knows the names of the set is not blind for question 1: say so, and count only what the shape itself gives.

## What is judged at which size

As for faces: a close view (the model 400 pixels), a conversation (150), play (40). A to B at 40, C to F at 150, nothing but faults of making at 400.
A model that is only good at 400 is not a low-poly model.
