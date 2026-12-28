# Fine detail made inside Bones: the judges, the counts, and the marks

By the judge `v09/sculpt-judge`, 28 December 2026, **before anything is rebuilt**. After the first rebuild is judged nothing here changes.
The look is described in [bar.md](bar.md); the tools are in `tools/research/sculpt`; the round that decided for 0.9 is [round-strict.md](round-strict.md).
The comparison is a private set of finely made models; no piece of it is described here.

## How far the judges can be trusted

Nine blind judges (fresh agents, each alone, pictures under numbers, the key in another folder) saw 27 single models and 23 pairs, three judges for each item in three different orders. Among them, planted: eight models of Bones as it is today, models of the set with their maps at an eighth (`soft`), with a quarter of their triangles (`coarse`), with wrong proportions (`tall`: upper half a fifth longer, lower a tenth shorter, a tenth wider), and each model beside itself.

**One model, "is this from a released game?"**

| | near (whole and close, two lights) | at play distance (120 and 60 pixels) |
| --- | --- | --- |
| the private set, 13 models | 36 of 39 yes | 36 of 39 yes |
| Bones that day, 8 models | 3 of 24 (all three for the boulders) | 2 of 24 (both for the knight) |
| planted `soft`, 4 models | 4 of 12 | **12 of 12** |
| planted `coarse`, 2 models | **6 of 6** | **6 of 6** |

**Two models side by side, near, "which is better made?"**

| | the original | the other | same |
| --- | --- | --- | --- |
| a model beside itself, 5 | 0 | 0 | 15 of 15 |
| `soft`, 5 | 15 of 15 | 0 | 0 |
| `coarse`, 5 | 13 of 15 | 2 | 0 |
| `tall`, 5 | 12 of 15 | 0 | 3 |
| a model of the set beside Bones' nearest, 3 | 7 of 9 | 1 | 1 |

"The same design?" was answered rightly in 69 of 69: yes for every planted pair, no for the three pairs of different models.

What follows from it:
- **Judges of pairs can be trusted.** They saw every planted fault in 40 of 45 answers and never saw a difference where there was none.
- **Judges of single models tell today's Bones from the set** (5 of 48 against 72 of 78), the three judges agreeing on 46 of 54 items. They do **not** see a quarter of the triangles, and at play distance they do not see maps at an eighth. So the question of the brief, asked of single models, is necessary and not enough; and the play distance alone proves nothing about maps.
- Spread: with three judges an item is 0, 1, 2 or 3 of 3. A share over seven rebuilds and three judges moves by about 0.1 from one round to the next; a mark that is met or missed by less than that is called undecided and judged again by three new judges.
- All judges are language models of one maker. A person's eye, the user's first of all, goes before them where they differ.

## How far the counts can be trusted

Planted on eight models of the set (`tools/research/sculpt/planted.mjs`), each case against the model as it is:

| case | outline overlap, middle of eight sides | outlines apart, hundredths of the model's size | detail fine / middle, case over original |
| --- | --- | --- | --- |
| itself | 1.000 | 0.00 | 1.00 / 1.00 |
| `coarse` | 0.95 to 0.98 (figures) | 0.17 to 0.31 | 0.94 to 1.16 / 0.97 to 0.99 |
| `soft` | 1.000 | 0.00 | **0.87 to 0.96** / 0.98 to 1.01 |
| a tenth broader | 0.92 to 0.94 | 0.41 to 0.92 | 0.99 / 0.99 |
| `tall` | 0.78 to 0.89 | 1.02 to 1.35 | 1.00 / 1.00 |
| without its weapon (3 characters) | 0.84 to 0.97 | 0.25 to 0.74 | 1.00 / 1.00 |
| one arm turned at the shoulder by 8, 15, 30 degrees (3 characters) | 0.95 to 0.97, 0.92 to 0.95, 0.86 to 0.95 | 0.24 to 0.32, 0.31 to 0.55, 0.38 to 0.84 | 1.00 / 1.00 |
| a moment of its run | 0.62 to 0.83 | 1.6 to 3.5 | 1.00 / 1.02 |
| **another character of the set**, 276 pairs | middle 0.49; the nearest stranger of each 0.47 to **0.86** | the nearest stranger 1.19 to 5.2 | |

- **Outline overlap of 0.85 means little.** Two characters of one kind reach 0.86 without being the same design; a typical nearest stranger has 0.70 to 0.78. *Outlines apart* separates better: with the limit at 0.9 no stranger passes (the nearest is 1.19, two of one kind) and no fault of a fifth in proportion (1.02 and more), while a tenth of breadth is the edge for a figure. For a thing wider than tall a tenth costs more: 1.17 on a building.
- **The outline does not know the weapon.** A missing weapon costs less than a tenth of breadth. Whether it is there is asked of the judges (recognition) and counted by hand.
- **The outline is a test of the pose as much as of the shape,** but not a hair trigger: one arm off by 30 degrees stays under the limit, a moment of the run does not.
- **Detail by size sees neither fault of the maps.** Maps at an eighth lose a tenth of the fine band, because their coarse texels are fine contrast too; Bones' bare knight lies at the middle of the set. It finds only what is bare (a character, ship, vehicle or building under about 0.035 fine with maps; rock and sky are quiet by nature) and cannot be a pass mark.
- **Light with a direction painted into colour** (`painted light`: how far the unlit colour goes with the way a place faces, within a neighbourhood): lit clay, the planted case, gives 0.61 to 0.78 upwards; the characters of the set at most 0.42, most under 0.2. It is fooled wherever a material follows the facing (a roof against its walls, bands round a ball: up to 0.78). It flags; a person decides.
- Relief maps change no count enough to prove that they are there; the file's own list of maps says it.

## The marks of the brief, checked

| The brief | Reachable? | Does it mean what the user means? | Can it be cheated? | Proposal |
| --- | --- | --- | --- | --- |
| Blind, judges name ours "from a released game" at least two thirds as often as the originals, at play distance and at conversation distance | Today 0.11 as often near (3 of 24 against 36 of 39). Two thirds near is the whole work of 0.9; far it is easy | Near: yes. Far: no, maps at an eighth pass 12 of 12 | By pooling near and far; by showing only far; by one light | **Keep, near and far counted apart, both to be met, each in both lights.** Three judges a model, new ones each round |
| | | | | **Add: beside its original, near.** Judges prefer the original in at most two thirds of the answers (ours or "same" in a third or more). A planted `soft` gets 0 of 15 here, so this is the mark that maps cannot slip past |
| At least five of seven rebuilds recognised as the same design from a list of twelve | Yes | Yes, if the twelve hold its kin; colour alone would do it otherwise | By colour | **Keep; the twelve always hold the two nearest strangers by outline; and asked a second time as clay, four of seven** |
| Outline overlap from eight sides at least 0.85 in the middle | Yes, also by a kin design | No | By any figure of the same kind | **Replace: outlines apart at most 0.9 hundredths of the model's size in the middle of eight sides and at most 1.8 on the worst, in the original's pose, weapon included** (about 0.90 of overlap; a fault of a fifth in proportion fails, a tenth of breadth is the edge, no stranger passes) |
| 10,000 to 25,000 triangles | Three of the seven originals have under 8,000 | The floor asks for waste | | **At most 25,000, no floor** (agreed by the coordinator) |
| At most four maps of 2,048, 6 MB compressed, made in 3 minutes on 8 cores, the same bytes everywhere | The set: one to six maps, mostly 1,024; 1.8 to 12.8 MB uncompressed | Yes | | Keep. **Add: one unwrap for a character** (the set fills 86 to 97 % of the square; at least 75 %), not many repeating maps |
| Things: the same blind mark; ship or building 30,000, small thing 5,000; outline 0.9 | Yes; the largest thing of the set has 166,796 | For planets and skies an outline says nothing: a ball is a ball | A plain ball passes | **Outline as above for ships, vehicles, buildings, rock, small things. Planets and skies: no outline mark; blind marks only, the pair shown whole and close** |
| Walks, runs, aims and falls without plates that bend and without holes | Unmeasured as yet | Yes | | **Add a count before the rebuilds are judged:** of the surface a maker marks as plate, no edge changes its length by more than 2 % in any clip; open edges seen from eight sides: none. The judges see six moments of the run beside the original's |
| A game carries the finished file: 0 bytes of code for games without one | | | | Keep |

**New, from the coordinator's answers of today:**
- **Both lights.** Every blind sheet shows the model lit from the left and from the right; a rebuild must hold in both. Shade that belongs to a place (hollows, seams, undersides, under a plate) and wear may be in the colour. Light with a direction may not: no highlight on one side of a rim, no shade that a lamp would throw. Told apart in three ways: the bake may write into colour only terms that have no direction (how open a place is, how sharp an edge, how thick, how high); `painted light` above 0.3 on a character, ship, vehicle or building is looked at by hand; and the judges see both lights.
- **Relief and roughness are maps of the file**, where the set has painted them: the list of maps says so.
- **The counts guard, the judges decide.** A rebuild of a character, ship, vehicle or building whose fine detail with maps is under 0.035, or any whose mean saturation is more than 0.15 above its original's, goes back before it is judged.
- **Nothing is copied.** Makers have the pictures. They do not run the bench against an original themselves: the judge does, at most three times a figure, and gives back the report and the side-by-side sheet. So an outline cannot be fitted by a program in a loop.

## As settled with the coordinator, 28 December 2026
All proposals above stand, with these rulings:
- **Maps:** a figure has one set at 2,048 (colour, relief, roughness and what else it needs), and a weapon or large thing in its hand one set at 1,024 besides. No mark on the share of the square in use; it is reported. Instead what is seen: **a texel at most 1.6 mm on a grown person's armour.**
- **The pair mark is the hard one** and is not softened if it is missed.
- **Judges:** three for a round on the way; for the final rebuilds **five near, five at play distance, five on the pair**, new ones each time.
- **Things:** the near sheets count; play distance is only reported (three things of the set itself get 1, 1 and 0 of 3 there).
- **What a maker may run alone:** `own.mjs`, which needs no original. The bench against an original stays with the judge, three times a figure.

## What the rounds taught about the single question (28 December 2026, after six rounds on the makers' trial files)
- **A go is one reading.** Three judges of one go, each with the pictures in another order, agree with each other far more than two goes agree: the same file got 0 of 3 and 3 of 3 within an hour.
- **The company decides.** Six models, each in a large kit (21 models: twelve of the set, four of Bones as it was that morning, the rest ours) and in a small one (9 models), two goes each, twelve judges: four designs of our own got **9 of 24** in the large kit and **24 of 24** in the small one, and each of the four fell in both goes; a good piece of the set got 6 of 6 and 5 of 6, a weak one 3 of 6 and 1 of 6. Among many models of the set ours are judged against them; among few they pass.
- **So the single mark is read only in one fixed company, the large one,** which is also what the brief means by "beside the originals": the twelve anchors of the set and the four of Bones' own from the first morning, the same in every final kit; two goes of three judges; ours against the set's share **in the same kits**. With the set at 52 of 60 there, two thirds as often is 0.58: a model is through at 4 of 6 or more, and 3 of 6 is not decided.
- **The pair mark has none of this.** Over all rounds a model beside itself was called "same" 30 of 30 times and a blurred one was found 30 of 30 times; one rebuild lost 12 of 12 in four goes. It leads.

## Not tested
A person as judge; judges of another maker; the engine's own light in a game (the bench's is a studio's); plates in motion; planets and skies beyond looking; an elbow or a wrist turned (only a shoulder was).
