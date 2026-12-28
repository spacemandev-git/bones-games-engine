# What the 3D world makers give: first round

28 December 2026, branch `v09/worlds-judge` from `join/0.9` (12ba1e53c). A desktop with an x86-64 chip (24 cores, Linux), shared with other agents. No maker was changed. The brief: [worlds-0.9](../worlds-0.9.md). The 2D side is `v09/levels-judge`.

About four and a half hours. It is a first round: the bench stands, eight makers are counted on 30 to 120 seeds each, and one blind comparison is done (dungeon floors). Much is not tested yet; section 7 lists it.

## 1. The finding

1. **What is made can be walked, where somebody had proved it before.** Dungeons 100 of 100, islands 100 of 100, harbour towns 98 of 100, stations 100 of 100: `nav` finds the way over the finished triangles and a body in `phys` walks it. No river uphill, no house in a river, no road under the sea in any counted world.
2. **Where nobody had proved it, it breaks.** Upper floors of houses: 117 of 202 rooms cannot be reached, because attic and tower stairs are 52 degrees steep and a body as `phys` gives it climbs 48.7. The castle: a body never gets into the top room of the keep (0 of 21), and every seed gives the same castle.
3. **Judges do not prefer our dungeon floors.** Shown as bare floor plans, drawn alike, Bones against a free generator (rot.js) and against what a model wrote in three minutes: Bones was chosen in 3 of 24 pairs by one judge and 2 of 24 by the other, the same answer both ways round in all 48. Marks for "interesting to explore", 1 to 5: Bones 2.1, rot.js 3.0 and 3.9, the three-minute generator 4.0. Counted cause: the middle Bones floor has **no loop at all** and 5 dead-end rooms of 14. This is a judgement of plans only; see the limits in section 5.
4. **Sense as a viewer sees it is mostly good.** Told only "a village by a river", two judges called none of 6 real villages faulty and found the planted bad ones (5 of 6 calls). What they named in the sound ones: fields that stand as thick slabs, outer roads that stop in open land, a walk that ends in nothing.

## 2. The bench

All in this branch; nothing under `engine/`.

| Part | What |
| --- | --- |
| `games/trial_worlds` | Blood, no window. `MAKER=… SEEDS="…" OUT=dir`: one world a seed as `SEED.json` (places, lines, the maker's notes, the walk) and `SEED.tri` (every triangle with a class: ground, water, built, thing, plant, road, door). Then `nav` is baked over the finished solids, a way is asked from stop to stop, and a body of 0.28 m by 1.75 m walks it; its track is kept twice a second |
| `tools/research/worlds/seeds.mjs` | the seeds, drawn before anything was looked at: SHA-256 of maker and number. Never picked |
| `run.sh`, `draw-all.sh` | make and draw all seeds of a maker, nice, on eight cores |
| `lib.mjs`, `draw.mjs` | pictures **without a graphics card**: a small renderer of triangles, plain grey, one light, one camera. From above, at the start, on arriving, at the best view, and a storyboard of eight moments of the real walk. Whoever made the triangles, the picture is the same kind |
| `count.mjs` | the counts of section 3, one row a seed in [rows/](rows/) |
| `grids.mjs` | dungeon floors of any maker as one grid of metres; Bones' floors are read back from its triangles. Also spoils floors on purpose |
| `judge.mjs` | lays out what a blind judge sees; the key lies apart |
| `opponents/fetch.sh`, `opponents/agent/gen.mjs` | rot.js (BSD-3-Clause, read, fetched to `build/`, nothing committed); the generator a fresh model wrote |

The makers and their task:

| Name | Maker | Recipe | Walk |
| --- | --- | --- | --- |
| dungeon | `dungeon` | as it comes: 14 rooms, 1 storey, 2 locks; the five styles by turns | start, every key, goal |
| village | `town` | "STYLE river village with a chapel, an inn, a smithy and a market", five styles, on the valley of `town_demo` | end of the farthest street, middle, farthest named place |
| house | `town.House` | house, cottage, inn, shop, smithy, chapel by turns, five styles | from before the front door to the farthest room |
| castle | `town.House` castle | stone, brick, adobe by turns | road, gate, highest room of the keep |
| harbour, station | `pieces` | the two sets that come with it | landing to top |
| isle | `worlds` + `terrain` + `town` + `dungeon` + `foliage` | `games/isle_demo` as it is | beach, village, gate, last room of the crypt; **the demo's own proof**, there and back |
| land | `terrain` + `foliage` | five sentences by turns, 4 km as described | **a camera on the height, no body**: most level dry spot to the highest within 700 m |

## 3. Counted

100 seeds a maker; castle 30, house 120.

| Maker | Made | `nav` finds the walk | Body arrives | Walk, middle | To make, middle | Seeds apart: mean; nearest other | Twins among pairs; first repeat |
| --- | --- | --- | --- | --- | --- | --- | --- |
| dungeon | 100 | 100 | 100 | 172 m, 38 s | 162 ms | 0.60; 0.49 | 0 of 4,950; none |
| isle | 100, all by the first plan | 100 | 100, and back | 487 m, 186 s | 1.5 s | 0.94; 0.68 | 0; none |
| village | 100 | 95 | 95 | 226 m, 43 s | 310 ms | 0.85; 0.68 | 0; none |
| harbour | 100 | 100 | 98 | 55 m, 12 s | 72 ms | 0.38; 0.20 | 20; at the 36th seed |
| station | 100 | 100 | 100 | 37 m, 8 s | 48 ms | 0.34; 0.16 | 117; at the 7th |
| land | 100 | (camera) | (camera) | 687 m | 2.0 s | 0.54; 0.20 | 26; at the 14th |
| house | 120 | 61 | 59 | 6 m | 8 ms | 0.43; 0.02 | 656 of 7,140; at the 6th |
| castle | 30 | 21 | **0** | 56 m | 88 ms | **0; 0** | **435 of 435**; at the 2nd |

"Apart" is one coarse measure: the map from above on 32 by 32 cells, what is built against what is not (land: water, low, high); 0 is the same map, 1 nothing in common; a twin is under 0.15. It sees outlines, not style. Times to make are one run on a busy machine.

**Faults of sense, on the triangles and by the walk.** "0" means looked for and not found.

| | dungeon | isle | village | house | castle | harbour | station | land |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| river uphill | | 0 of 100 rivers | | | | | | 0 of 562 rivers |
| house in the river | | 0 of 1,700 | 0 of 2,500 | | | | | |
| tree on a road, tree inside a house | | 0 of 368,194 | | | | | | |
| piece of road steeper than 20 degrees | | 3 of 42,819 | 0 of 26,016 | | | | | |
| road under the sea | | 0 | | | | | | |
| room without a use | 0 of 1,400 | | | | | | | |
| room, chest, key or door `nav` does not reach | 0 | | see 4.6 | rooms: 122 of 417 | rooms: 229 of 450 | ways: 2 of 5,239 | 0 | |
| stair steeper than a body climbs | | 953 of 2,602 | 825 of 3,014 | 84 of 154 | | | | |
| the outside seen from inside | 15 worlds (mine 10 of 26) | | | | | | | |
| wished river or lake, got none | | | | | | | | 0 of 62; 0 of 24 |
| the maker's own `check` names something | | 9 worlds | 11 worlds | | | | | |
| the maker says it left something out | 0 | 9 worlds | 0 | | | 19 worlds | 9 worlds | 0 |
| plants refused | | | | | | | | dunes: 14 of 14 |

**Choices and repeats in dungeons** (from the areas and their links): loops, middle **0**; dead-end rooms, middle 5 of 14; roles of rooms, middle 9 kinds; the same piece of furniture within 12 m of the walker, middle 8, worst 16 (pillars).

**Sights and time without change** come from the views of the walk (`draw.mjs`: how many kinds of thing and how the depths spread; "nothing new" when the view stays nearly the same). Dungeon: 9 sights a walk, longest stretch without change 1 s in the middle and 6.5 s at worst. Isle 7; 3 s; 14 s. Village 5; 2.5 s; 10 s. Land 8; 1.5 s; 31.5 s. **These two measures were not tested against planted worlds, so I do not rank makers by them yet.** For pieces, houses and the castle they failed outright (0 sights): the measure wants several classes of thing in view and those worlds have one.

## 4. Fault or gap, best first

Gain against effort is my estimate.

### 4.1 Dungeon floors have no loops and no place that stands out
- **How often:** judges chose the other floor in 21 of 24 and 22 of 24 pairs; marks 2.1 of 5 (10 floors) against 3.0, 3.9 and 4.0. Counted on 100 seeds: no loop in the middle floor, 5 dead ends of 14 rooms.
- **Picture:** ![fifteen Bones dungeons from above](pictures/dungeon-15.jpg) ![a pair as a judge saw it: Bones left](pictures/pair-example.jpg)
- **What judges said**, again and again: "a pure chain of boxes", "plain boxes with dead ends", "mostly linear"; of the others: "loops", "a pillared goal hall", "halls of different character". One sentence a floor: Bones' ten could only be told apart by where start and goal lie; "2 of 10" would be remembered, against 4 of 10 for the three-minute generator.
- **Maker:** `engine/dungeon`: `Recipe.loops` is 0.35 as it comes, and the README's "How" (shortest tree, then some pairs with no third room nearer). Rooms are of one size class; the goal room is a room like any other.
- **Mend:** always one loop through start and goal; a goal hall that differs in size or shape, chosen once a level; two or three sizes of room; one large choice a level (ring, two wings, hub), as "Oatmeal spice" says. Then judge again, old against new.
- **Gain high, effort middle.** A matter of taste in part: the judges saw plans only (section 5).

### 4.2 Attic and tower stairs are too steep for a body, so upper floors are cut off
- **How often:** 84 of 154 stairs in single houses are 52 degrees (36 of 120 houses; every chapel: 72 of 72). In villages 825 of 3,014, on islands 953 of 2,602. `phys.CharacterDesc.max_slope` is 0.85 (48.7 degrees), `nav.Walker.slope` 0.8. Rooms above the ground floor that `nav` does not reach: 117 of 202; on the ground floor 5 of 215.
- **Picture:** ![a chapel: the tower rooms are not reached](pictures/chapel-top.jpg)
- **Maker:** `engine/town/kit.blood`, where a `Flight` becomes one tilted box (`tilt = atan2(rise, run)`, near line 811): rise 2.55 to 2.95 m on a run of 1.96 to 2.3 m.
- **Mend:** give those flights a run that keeps under 45 degrees, or a turn; or let `Town.check` name every stair a body as it comes cannot climb. The README says nothing of it today.
- **Gain high, effort small to middle.** Not every lost upper room is explained by this: a cottage with a 33 degree stair also lost its bedroom. Not looked into.

### 4.3 One castle, and nobody gets up its keep
- **How often:** 30 seeds, 435 of 435 pairs the same outline (the keep's top room changes side). The body stopped at one of two spots, at the foot of the keep's stair, in 21 of 21 walks; in 9 of 30 `nav` found no way to the top room at all.
- **Picture:** ![the castle with the way nav gave](pictures/castle-walk-stops.jpg) ![fifteen seeds](pictures/castle-15.jpg)
- **Maker:** `engine/town/castle.blood`. Its test in `games/together` walks the wall, not the keep.
- **Mend:** let the seed choose among a few plans (keep in the middle or at the wall, two to six towers, the yard's buildings); find what stops the body at -5.27, -9.11 (stone) and 5.27, 3.4, -2.09.
- **Gain middle, effort middle.**

### 4.4 In a mine one sees out of the level
- **How often:** from the walker's eye the empty outside showed in 15 of 100 dungeons: mine 10 of 26, crypt 3 of 15, sewer 2 of 25, bunker and station none.
- **Picture:** ![third and seventh picture: sky beside the timber frame](pictures/mine-outside-seen.jpg)
- **Maker:** `engine/dungeon`, the mine "bends its outline with noise".
- **Mend:** close the wall behind the frames of gates, or keep the bent wall outside the solid one.
- **Gain middle, effort small.** My eye stands where the body's head is and draws both sides of a triangle; a game's camera behind the hero may see it more or less often.

### 4.5 `foliage` refuses the desert
- **How often:** "desert dunes with mesas": `Wild.describe` gives a planting that `Planting.problem` refuses ("kinds must list 1..32 species") in 14 of 14 lands.
- **Mend:** an empty planting is a planting; or `describe` says so itself.
- **Gain small, effort small.**

### 4.6 Not settled: rooms of village houses
In villages `nav` reached 1,092 of 8,113 rooms and 2,376 of 3,202 front doors; in single houses of the same package 295 of 417 rooms. The gap is too large for the steep stairs alone. It may be my bench (the land's triangles under the floors, door leaves standing open as boxes). `games/together` only pushes a body 0.7 m through front doors. **Not called a fault.** A test that walks into every room of a village would settle it.

### 4.7 Smaller, and matters of taste
- Harbour: the body stopped on a stair in 2 of 100 towns (seeds 2105478626, 1413267547), one piece of way unreached in 2 others. 19 of 100 say they left a wish out.
- Villages: `nav` found no way along the walk in 5 of 100; `Town.check` named 13 things in 11.
- Judges on sound villages, taste: fields "like a raised slab" (named in 3 of 6 by one judge or the other), outer roads that "stop in open land" (6 of 6), paving with a ragged edge (2).
- Villages are one kind of place: one river through the middle and the village at its bridge, in all fifteen of the sheet. My measure of outlines calls them far apart (0.85); the eye does not. Islands of one form (lagoon, 25 of 100) look alike in the same way. Seen, not counted.
- Station: at my coarse measure the 7th seed already has a twin, and 117 of 4,950 pairs are twins.
- Island and land: plants 2 m high stand in 0.3 to 1 m of sea on every island (1.3 %); 0.6 % of trees on land lie within my estimate of a river bed. Reeds or a fault: not judged.

## 5. The blind rounds

Judges are fresh model calls that saw only a folder of pictures. All prompts and answers: [rows/judges/](rows/judges/).

**The judges were tested first.** Twelve floors, six sound (Bones, rot.js, the three-minute generator) and six spoilt (two sealed by one cell of wall, two shuffled in blocks, one corridor, the same room ten times), unmarked. ![two spoilt, two sound](pictures/judge-test-floors.jpg)

| Judge | Planted found | Sound called faulty | Used for |
| --- | --- | --- | --- |
| Haiku | 2 of 6 | 1 of 6 | nothing |
| Sonnet | 4 of 6 (both sealed ones missed) | 0 of 6 | taste |
| Opus | 6 of 6 | 0 of 6 | sense and taste |

For views of villages (three planted: houses on the river, 5 m in the air, sunk 2 m): Sonnet 3 of 3, Opus 2 of 3, neither called a sound one faulty. ![a planted one: the houses stand on the river](pictures/judge-village-planted.jpg) ![a sound one](pictures/village-sound.jpg)

**Sense, 40 floors, Opus:** faulty: Bones 0 of 10, rot.js uniform 0 of 10, rot.js digger 2 of 10 (corridors that end blind), three-minute generator 1 of 10 (eight stubs).

**Where would you rather go, 24 pairs, each both ways round:**

| Bones against | Opus chose Bones | Sonnet chose Bones |
| --- | --- | --- |
| rot.js digger | 2 of 8 | 2 of 8 |
| rot.js uniform | 1 of 8 | 0 of 8 |
| the three-minute generator | 0 of 8 | 0 of 8 |
| all | 3 of 24 | 2 of 24 |

Left was chosen 24 of 48 times by both, and no pair got another answer when turned round. Over all 24 pairs chance is ruled out (sign test, 3 of 24: p = 0.0003). Against the digger alone it is not (2 of 8).

**Limits of this round, plainly.** The judges saw bare floors. They did not see what Bones has and the others lack: furniture by the role of a room, locks and keys laid by playing, lamps, five styles, storeys, real walls. Floors were drawn at one picture size, not one scale. Bones ran with the recipe as it comes; `loops: 1` was not tried. Two judges are few, and both are language models: "judges prefer", nothing more. No hand-made level stood beside them.

**One sentence a world** (ten seeds each, one judge): harbour towns were told apart by their outline (horseshoe, dumbbell, a hole in the middle), "4 of 10" remembered; Bones dungeons by where start and goal lie, "2 of 10"; the three-minute generator by its corridors and its one pillared hall, "4 of 10". The second step, finding each again from the sentence, was not run.

**Cost:** ten judge calls and one writing call, about 0.46 million tokens in all (test 108 thousand, sense 51, villages 80, pairs 131, sentences 44, the generator 46). I cannot read the weekly allowance from here, so the share is not stated.

## 6. The command that is missing

`bones level many` shows 2D seeds. For 3D there is nothing. What I built for myself, and what a finished `tools/bones world many` should do:

- take **any** maker by name with its recipe or sentence (`world many dungeon "small dark crypt" --seeds 40`), and a game's own maker through one call the game exports;
- draw each seed from above and from a walker's eye at the start, at the goal and at the best view, on one sheet, **without a graphics card**, in seconds; the software renderer here does a dungeon in about a second and an island in about twenty;
- walk each world with `nav` and a body of the hero's own size, and print for each seed what failed in one line: no way, the body stopped where, which room or door nobody reaches, which stair is too steep;
- say how much the seeds differ and which are twins, in more than one measure (outline, graph of rooms, what is in sight);
- exit 1 when something failed, so that an agent can mend and run again.

And `tools/bones world walk`: the storyboard of one seed with the sentence "what is wrong, what is dull" beside each picture. The storyboard is here; the sentences today come from a judge model, not from a rule.

Three things would have saved me an hour: one form of solid for `nav` and `phys` across `town`, `dungeon`, `pieces` (the notes of 26 December ask for it already); a way to ask a `Town` for the body that fits its stairs; `Dungeon.areas` with the links as edges, so loops can be counted without guessing.

## 7. Not tested

- **Makers:** `worlds.Endless`, `city`, `floorplan` from a drawing, places by rule in `scene`, `foliage` alone, dungeons with two storeys or other recipes, ruins, floating islands, the palace.
- **Opponents:** only for dungeon floors. No world made by hand (Freedoom's maps, BSD-3-Clause, would be the first to fetch), no free generator for land, towns or cities, nothing drawn "as a game would show ours": no picture came from the engine's own renderer in this round.
- **Blind rounds:** pairs of walks or views for any maker but the dungeon; the oatmeal test in its strict form; storyboards judged for "what would you do next"; a curve of tension.
- **Fun:** not at all. No skill, no danger, no second go, and no page for people.
- **Measures of mine that I do not trust yet:** sights and time without change (never tested on planted worlds); trees off the ground (my land triangles are coarser than the land; left out of the table); second ways in floors (a wide corridor counts as two).
- The body walks with doors open and is steered straight at each turn of `nav`'s path; a player who strafes may pass where it stopped.
- Islands were drawn 68 of 100 when their views were counted; their other numbers are of all 100.

## 8. Where things are

- Rows: [rows/](rows/) (one CSV and one JSON of sums a maker, the floors of the four sources, judges with prompts, answers and keys).
- Contact sheets, 15 seeds each: [dungeon](pictures/dungeon-15.jpg), [village](pictures/village-15.jpg), [isle](pictures/isle-15.jpg), [land](pictures/land-15.jpg), [harbour](pictures/harbour-15.jpg), [station](pictures/station-15.jpg), [house](pictures/house-15.jpg), [castle](pictures/castle-15.jpg).
- To make everything again: `tools/bones build trial_worlds`, then `tools/research/worlds/run.sh MAKER`, `draw-all.sh MAKER`, `node tools/research/worlds/count.mjs MAKER`. Triangles and storyboards of every seed are not committed (17 GB); they come back bit for bit from the seeds.
