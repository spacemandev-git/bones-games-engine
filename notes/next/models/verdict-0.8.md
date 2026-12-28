# Verdict on the models of 0.8

27 December 2026, the critic of `v09/model-critic` (Fable 5.2), on SpaceTower (Linux x86-64). State judged: `join/0.9` 60f5df6d7, which is
0.8.0 with the plan of 0.9. Nothing in the engine was changed. The measure: [measure.md](measure.md). Every score: [scores-0.8.md](scores-0.8.md).
The sheet: `node notes/next/models/sheet.mjs` (20 s). Heads and faces were left to `v09/face-critic`.

## The short answer

- **Bones 0.8 has no low-poly models.** The library is a set of smooth, textured toys of 1,200 to 46,000 triangles, in the middle 10,500: twenty
  times what a designed low-poly prop has. `--style low-poly` is a filter over them: it flattens the light and gives round things eight sides,
  leaves 6,000 triangles in the middle, breaks some and changes nothing that the eye sees in most.
- **In its own look the library is well made**, and I say so against my brief: 66 of 87 are named at 40 pixels without help, colours are chosen,
  detail is ordered. What is wrong with it for a game is its cost, its catalogue measures (17 of 87 lose a third of themselves at 40 pixels), and
  that it is three hands, not one.
- **The grammar can do low-poly today.** My six recipes, pushed by somebody who knows what to aim at, are whole at 300 to 1,000 triangles and
  score as the library's best ten. The first round from the guide alone does not get there: the guide never says the word, and the plain
  words `ball`, `box`, `blob` give 1,728, 44 and thousands of triangles.
- **Animals in the facet look are the nearest thing to real low-poly in the engine**, and the best starting point: meant planes, two or three
  colours. Their faults are proportions (legs of one or two pixels at play size, a fox that is a recoloured wolf) and that nobody can look at one
  from the side or the back.
- **Bodies in the facet look are one body.** `strong` is `average` within 2 %; a boy of nine is a grown figure; limbs are thin tubes at any build.

## Scores

1 hurts, 3 is competent and plain, 5 is what the sets named in the measure do. Library and own recipes: means of the single scores; the rest judged as groups.

| | A read small | B proportion, push | C planes, edges | D economy | E colour | F order of detail | G one hand |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Library, as the tool shows it (87) | 4.2 | 3.3 | 2.8 | 1.1 | 3.5 | 3.3 | 2 |
| Library in `--style low-poly` | 4 | 3.3 | 2 | 1.3 | 3 | 3 | 2 |
| Animals and creatures, facet (20) | 4 | 2.5 | 4 | 4 | 3.5 | 3 | 4 |
| Bodies and hands, facet | 4 | 2 | 3 | 5 | 3 | 3 | 4 |
| Own recipes, first round from the guide (6) | 4.7 | 2.8 | 2.3 | 3.5 | 2.7 | 2.5 | 2 |
| Own recipes, pushed (6) | 5.0 | 4.0 | 4.0 | 4.8 | 3.7 | 3.2 | 4 |
| **All of it as one set** | | | | | | | **1** |

## The library

![The library, page 1](pictures/props-1.jpg)
![The library, page 2](pictures/props-2.jpg)

(Numbers are those of the key; the last three props are on [props-3](pictures/props-3.jpg). The twelve pictures with flat faces among them are my own recipes.)

**Numbers.** Triangles as built: least 1,204 (fence), middle 10,532, most 46,168 (train), all 1.21 million; 20 models over 20,000. Against the budgets of
the measure the middle model is 20 times too heavy, the best (fence) 4 times, the worst (sunflower, 43,366 for a flower) 145 times; none is
within four times. In the 256 pixel picture a triangle covers 2.5 pixels in the middle; for 21 models under 1.5. Materials, which are draw calls: 5 in
the middle, 10 and more for 16 models, 14 for the astronaut. What a game draws is more than this: the bake adds corners for its shade
(the chair has 9,076 triangles as built and 10,560 baked).

**Blind naming.** I knew the 87 names, so this is not blind: with the list in my head I named all 87 at 40 pixels in colour, five of them only because
nothing else was left (bollard, old_key, axe, turret, spaceship). From the black shape alone 38 are unmistakable, 28 need their colour, 21 are a lump, a slab or
a stick: wheel, console, bookshelf, crate, car, chest, cheese, sci_crate, vending_machine, hay_bale, jerrycan, astronaut, turret among them.

![40 pixels](pictures/small.jpg)
![Outlines](pictures/outline.jpg)

**Best ten** (design 20 or 21 of 25): lighthouse, biplane, scarecrow, fire_hydrant, mushroom_house, lantern, balloon, train, traffic_cone, windmill.
Why: each has an outline nobody else has, two or three strong colours with an accent (red and white bands, a yellow cap, a glowing flame), thick main
forms, and detail in one place. Not one of them is cheap: 1,440 (the cone) to 46,168 triangles.

![Best ten](pictures/best-ten.jpg)

**Worst ten** (design 9 to 14): old_key, bookshelf, satellite_dish, wrench, street_lamp, bread, bollard, iron_cage, hammer, traffic_light.
Why: old_key lies flat, three loops and a bit in one brass, and reads as a chain. Bookshelf and (just outside the ten) vending_machine are slabs whose
whole interest is hundreds of spines and cans that are noise at 150 pixels and 26,618 and 33,452 triangles. Wrench, hammer and axe have the measures of a
tool shop and lie across the picture: 40 pixels long, 3 to 5 thick. Street_lamp and traffic_light are hair-thin poles; 65 % and 37 % of them
are under 3 pixels thick at 40. Bollard is only known to who knows harbours. Seen at 300 pixels all of these are sound work: the fault is that they
were made for a close-up no game gives them.

![Worst ten](pictures/worst-ten.jpg)

**Three hands in one library.** (1) Things as a shop sells them, worn: hammer, wrench, saw, table, chair, bucket, anchor: true measures, dull colours.
(2) Toys: burger, apple, mushroom_house, well, windmill, treehouse, submarine, owl, cactus: fat, saturated, four of them on a green disc.
(3) Clean machines: console, sci_crate, drone, turret, spaceship, robot. And one model, pine_tree, is faceted. Pick any ten and they part at once.

## `--style low-poly`

![Four models as they are and in the style](pictures/style-breaks.jpg)

- At 192 pixels most of the 87 look as before, without their textures ([facets-1](pictures/facets-1.jpg), [facets-2](pictures/facets-2.jpg)). Triangles: 6,068 in the middle; only crate (408),
  fence (612) and axe (720) come under 1,000. The vending machine keeps 30,476.
- **It breaks things.** The barrel's four hoops become eight-sided and cut through fourteen staves, so only their corners show, as grey shards. Iron and
  steel turn white: the black bucket, the sword's blade, the camera's body (the style caps `metal` at 0.2 and the pale base colour of the metal is what is left).
  Round things get eight sides whatever their size: the teapot is an octagon and the lantern's ring has corners.
- **Soft bodies stay dough.** Owl, dragon and my first fox keep thousands of small triangles of chance; flat light on them shows noise, not planes.
- Under the style there are then two hands again: recipes written for it (my six, pine_tree, boulders, crystal) and all the others.

## Animals and creatures in the facet look

![Sixteen animals and four creatures](pictures/beasts.jpg)

1 songbird, 2 brown cow, 3 stone golem with moss, 4 wolf, 5 elephant, 6 eagle, 7 goblin with a club, 8 boar, 9 small and round forest spirit, 10 horse,
11 lizard, 12 bear, 13 stag, 14 dragon, 15 hare, 16 red fox, 17 tiger, 18 cat, 19 frog man in a cloak, 20 heron.

- **Good:** planes that are meant, two or three flat colours placed along edges (socks, muzzle, belly), 2,600 to 5,000 triangles near. Bear, boar, elephant,
  hare, horse, stag, heron and the golem are named at once. They still read at 40 pixels ([beasts-40](pictures/beasts-40.jpg)).
- **Proportions are those of a photograph.** Legs are about a sixth of the trunk's depth and one to two pixels wide at 40; the wolf's pale legs nearly go into the
  ground. Heads are small. The sets named in the measure give a fox a head a third of its length and legs a third of its trunk.
- **Too few bodies.** The fox is the wolf, a tenth thinner in the leg, with longer ears and tail (`wild_names.blood:6`): tall and lean, where a fox is low
  and long with a tail as large as itself. The cat is a lean dog with stripes and a round face; the eagle is the songbird in brown; the dragon is a
  lizard with horns, small in its picture.
- **"red fox" is red** (`#a82a2a`, with a pink belly): the word is taken for a colour and overrules the fox's own russet and white, which `fox` alone gets right.
- **Four seeds are one animal**: size and width change by 6 % (`told_animals.blood:231`), nothing else.

![red fox, seeds 1 and 2; fox; the critic's fox](pictures/fox.jpg)

- **Tufts** at chest, cheek and tail are loose shards that read as damage, not as fur.
- **Nobody can look at an animal properly.** `character sheet`, `check` and `text` know no beast: the recipe that `describe --save` writes is refused by
  `sheet` ("no part called beast"). So there is one view, three quarters from the front, with the animal on a quarter of the picture; no side, no back,
  no far level, no count of triangles, no export.
- **Creatures** ([creatures](pictures/creatures.jpg)): the golem has a body of its own and is the best facet figure I saw. Goblin, frog man and forest spirit are the
  human body with another skin or head; "small and round" is neither. `thornback` gives an old woman in a dress and `giant spider` a soldier, each
  with a line "not used": a picture of something else is worse than a refusal.

## Bodies and hands in the facet look

![Eight builds](pictures/bodies.jpg)

From left: male strong, female slim, male heavy, male lanky; boy of nine, male of seventy and stout, female curvy, male average.

- **`strong` is `average`**: measured in the picture, waist +2 %, thigh +2 %, calf +11 %, chest with arms +6 %; the shoulders stay narrow. `persons.blood:28` asks for chest 1.14
  and limbs 1.18; the facet body does not show it.
- **`heavy` and `stout` are a slim person in a barrel**: the waist is 40 % wider, the thigh 14 %, arms and neck as before. I had first written that they do
  not differ at all; the measurement refuted that.
- **A boy of nine is a grown figure** scaled to 1.34 m, 5.4 heads, with a grown trunk and legs (and is drawn in the woman's suit).
- **Limbs are tubes** of one thickness from hip to ankle; the shoulder is a block beside the trunk with a dark slit, not a mass over it.
- **The trunk is banded**: rings of faces that look down catch less light, so chest and waist carry dark stripes that read as a belt on bare skin and as
  a seam on shirts.
- **Hems stand off.** Every shirt, vest and tunic ends in a shelf that sticks out behind, over the seat ([people](pictures/people.jpg), side views).
- **Hands** are good: five fingers, clear planes, they read at conversation size. **Toes** are spiked blocks with pale faces ([hands-feet](pictures/hands-feet.jpg)).
- Cost is right: 5,100 to 5,600 triangles near, 1,100 to 1,200 middle, 300 far.

## Using the tool as a maker: six models

Written from `tools/bones model guide` alone, before I had read any recipe of the library. Recipes: `recipes/`.

![First round, as the tool shows it and in the style](pictures/own-first.jpg)
![The same six, pushed](pictures/own-pushed.jpg)

| | rounds | first round | pushed | what stopped me |
| --- | --- | --- | --- | --- |
| chair | 2 | 1,028 triangles for eleven boxes | 304 | nothing; it came out as a chair from a catalogue until I made every part twice as thick |
| lantern | 2 | 1,194 | 342 | `at=` is the middle: the glass sat half sunk; the tool said so with the number to write |
| house | 5 | 240 | 694 | a frame from `tube sides=4` with `rot=` came out as an arrow (turning order, known since the audit of 25 December); `mirror x` mirrors about the model's middle, so shutters `in=window` landed at the door; `glass` on a wall shows the wall, so the window was gone |
| tree | 2 | 7,432: four balls of 1,728 and a trunk | 858 | nothing in the guide says that `rock` is the faceted lump a crown wants |
| cart | 2 | 4,424 | 662 | two colours in one plane, told with the place; `ring … r=0` for spokes had to be guessed |
| fox | 3 | 3,128, a sausage toy | 1,024 | `blob` gives dough; eyes inside it are "buried"; planes only by `loft`, whose five numbers a point I had to try out; no colour for a belly or a tail tip but another part |

All twelve parsed at the first try. Of twelve slips eight were answered with the line and what to write; four passed in silence (the frame, the shutters, the window, `color=[a,b]`). The tool is good to work with. Where it leads to plain or clumsy results:

1. **The first page does not know low-poly.** No word of `style art=low-poly`, of palettes, of thickness, of triangles. Its one example is a stool with legs
   of 16 mm and a hoop of 8 mm: it teaches thin. "Exaggerate" stands in `guide quality`, which a first reader does not open.
2. **Plain words are dear.** `ball` 1,728 triangles at half a metre (`make.blood:139`), `capsule` 1,600, `torus` 800, `cylinder` 316; `box` 44, because a
   small bevel is automatic (`make.blood:25`), and 124 after the bake. A cube with `bevel=0` is 12 triangles and still 70 baked, also in the low-poly style.
3. **Things look used by themselves.** Boards, knots, rust and dirt arrive unasked. That is the right default for hand 1 of the library and the wrong one for a
   set: every first model is brown and busy.
4. **Colour belongs to a part.** No gradient along a trunk, no lighter top faces, no white belly on one body: `gradient=`, `fade=`, `colors=` are refused,
   `color=[a,b]` is taken in silence. A two-coloured thing is two parts that overlap, with the flicker that `check` then finds.
5. **Soft bodies cannot be planes.** `blob` is the only word for an animal; it makes cells of 2 cm, not eight faces.
6. **`look` never shows play size.** Twelve cells of 280 pixels and none of 40, no outline. I judged my chair good until the sheet showed its legs as hairs.

## Faults and gaps, by how much they hurt

"Mends" says what kind of change it is: **D** better defaults, **T** guide text or tool, **L** library recipes, **G** new geometry or a new word.

| # | Fault | Picture, place | Cause | What a good one does | Mends | Size |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Low-poly is a filter, not a way of building: no prop is designed as few faces | [props-1](pictures/props-1.jpg), [facets-1](pictures/facets-1.jpg), [wires](pictures/wires.jpg): library chair 9,076 against 304 | library recipes written for smooth light; `engine/model/art.blood:112` only caps sides and flattens normals | every face moves the outline or turns a plane; 130 to 960 triangles a prop (counted in Kenney's files) | D, L | large (30 recipes), middle (defaults) |
| 2 | Twenty times the triangles; 2.5 pixels a triangle; the bake multiplies boxes by six | `scores-0.8.md`; cube 12 → 70 | `make.blood:139` (ball by radius, not by its share of the model), `:25` (bevel), corners split for shade in `shade.blood:292`, rivets and spines as geometry | size and importance decide the count; under a few pixels a triangle is waste; flat faces need no extra corners | D | middle |
| 3 | Four hands: worn shop goods, toys, clean machines in the library; then the facet figures, lit and framed by another tool | [hands-of-the-set](pictures/hands-of-the-set.jpg) | no rule for a set anywhere; `model` and `character` have their own light, ground and colour habits | one palette, one least thickness, one bevel, one density across props, animals and people | T, L, D | large |
| 4 | Catalogue measures: 17 of 87 lose over 30 % of their shape at 40 pixels | [small](pictures/small.jpg), [worst-ten](pictures/worst-ten.jpg): street_lamp 65 %, pickaxe 77 % | library; the stool on page one of the guide; no warning in `check` | nothing thinner than a twelfth of the thing; the defining part larger than life | T, L | small (text, warning), middle (recipes) |
| 5 | Colour cannot shape: no gradient, no colour for a face, no palette; a material a draw; the style whitens metal and loses glass | [style-breaks](pictures/style-breaks.jpg) (bucket, sword, camera); own house 7 materials in the style | `engine/model/material.blood`; `art.blood` caps `metal`; plain colours are not joined into one material | one small palette picture or corner colours, gradients on trunks and crowns, one material a set | G, D | middle |
| 6 | Animals: photograph proportions, too few bodies, one view, seeds that do not vary, "red fox" red | [beasts](pictures/beasts.jpg), [fox](pictures/fox.jpg), [beasts-40](pictures/beasts-40.jpg) | `wild_names.blood:6`, `wild_forms.blood`, `told_animals.blood:231`, `tools/agent/character.mjs` (no beast in `sheet`, `check`, `text`) | legs a third of the trunk, heads a third of the length; a fox has its own body; three foxes are three foxes | D, T, G | middle |
| 7 | Bodies: one body for all builds and ages, tube limbs, banded trunk, shelf hems, spiked toes | [bodies](pictures/bodies.jpg), [people](pictures/people.jpg), [hands-feet](pictures/hands-feet.jpg) | `engine/figure/facet_body.blood`; build numbers of `persons.blood:28` barely reach it | builds read as outlines at 40 pixels: a triangle, a barrel, a pole; a child has a child's legs | G, D | middle |
| 8 | Soft bodies are dough, and noise in flat light | [wires](pictures/wires.jpg) (dragon 19,246), [own-first](pictures/own-first.jpg) (fox) | `engine/model/clay.blood`: cells of a fixed size | a body of eight to thirty meant faces a part | G | middle to large |
| 9 | Far levels are thinned, and break where designed models begin | [levels](pictures/levels.jpg): library chair in slivers at 524, the pushed chair whole at 230 | `engine/model/reduce.blood` on dense meshes with thin parts | a far level is built coarser from the recipe, and its outline is looked at | D after 1 | middle |
| 10 | The guide leads to a plain first model | [own-first](pictures/own-first.jpg) | `engine/model/guide.blood:37` (the stool), `:226` (where "exaggerate" stands) | says the aim, shows a chunky example, names the budget | T | small |
| 11 | Stumbling blocks: `mirror x` with `in=`; `glass` on a wall; `color=[a,b]` in silence; `taper=(y,a,b)` unexplained; a creature that is not known gives a stranger | house rounds 3 to 5; [creatures](pictures/creatures.jpg) | `engine/model/run.blood:174` (mirror), `engine/figure/told.blood` | a word either works where it is written or says why not | T, D | small each |
| 12 | Makers never see what players see: no 40 pixels, no outline in `look` or `sheet` | this report's [small](pictures/small.jpg) and [outline](pictures/outline.jpg) come from my script | `engine/model/picture.blood`, `tools/agent/make.mjs` | zoom out early and often | T | small |

![Wires: where the triangles are](pictures/wires.jpg)
![Far levels: the library chair at 10,560, 1,590, 524 and 208 triangles; the pushed chair at 930, 462 and 230](pictures/levels.jpg)
![Six things the engine makes, side by side: library barrel, library owl, the barrel in the low-poly style, a facet fox, a facet body, the critic's fox](pictures/hands-of-the-set.jpg)

Not a fault, to keep: the tool's answers to slips; `check` (buried, floating, flicker with the line); `rock`, `loft`, `taper`, `bend`, `tint=rand()` and `param`,
which are all a low-poly maker needs for props; hands; the golem.

## If only three things could be changed

1. **Make low-poly a way of building.** In `style art=low-poly` shapes are coarse by their share of the model (a ball of 20 to 80 faces, round things of 6 to
   8 sides, nothing automatic on edges, one shade a face and no corners added by the bake), parts that hug each other keep the same sides, plain colours
   share one material, and `check` prints the budget ("694 of 1,500"). Then every recipe written in the style is cheap by itself. (Faults 1, 2, 9, half of 5.)
2. **Write the hand down and hold everything to it.** One page: the palette, the least thickness (a twelfth), the bevel, the density, three sizes of
   detail; on page one of the guide with a chunky example; `check` warns for what will vanish at 40 pixels; `look` gets a cell at 40 pixels and an
   outline; a gradient and a face colour as words. Then thirty library models are written anew to it as the set that shows how. (Faults 3, 4, 5, 10, 12.)
3. **Push the facet figures to the same hand and let them be looked at.** Animals: legs and heads larger, a body of its own for fox, cat and eagle, seeds
   that change the outline, `character sheet` and `check` for beasts. Bodies: builds and ages that differ as outlines, shoulders and hems rebuilt.
   (Faults 6, 7.)

## The sheet

```sh
node notes/next/models/sheet.mjs                # 20 s here: 99 props, 20 animals and creatures, 4 bodies
node notes/next/models/sheet.mjs --seed 4       # another order; --only props|beasts|people; --out build/NAME
```

It writes `build/models-sheet/`: `props-N.png` (as the tool shows them), `facets-N.png` (in the low-poly style), `small.png` (40 pixels), `outline.png`,
`beasts.png`, `people.png`, and `key.txt`, which is opened after judging. The set is `set.txt`; a subject that an engine no longer has is left out and named
in the key. It needs the tools built (`tools/blood pkg fetch`, and `sh tools/fetch-native.sh` for the figures) and nothing else.

## Refuted on the way

- "The library reads badly small": no. 66 of 87 are named at 40 pixels, in colour.
- "Heavy bodies are the same as slim ones": no, the waist is 40 % wider; it is the limbs that do not follow.
- "Animals vanish at 40 pixels": no, they read; their legs are at the limit.
- "The grammar cannot do low-poly": no. It can, for props; it cannot for soft bodies and for colour that shapes.

## Not looked at

Heads and faces. Motion: clips of models, walks of animals, cloth. The looks `painted` and `real`. Models inside a running game, under its light and camera:
every picture here is the tool's own. Browsers, exported files, far levels as a game switches them. The creatures with their own skeleton (thornback,
gustling, grumm), plants of the land, town pieces, vehicles of the games, 2D. Speed. Every score is one critic's eye: nobody else named the pictures.
