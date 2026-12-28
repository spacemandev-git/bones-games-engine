# What the 3D world makers give: second round

28 December 2026, branch `v09/worlds-judge-2` from the joined state 16e143c22. A desktop with an arm64 chip (20 cores, Linux), shared with other agents. No maker was changed, and nothing was mended. The brief: [worlds-0.9](../worlds-0.9.md); the first round: [worlds](worlds.md). Since then `town` and `dungeon` were mended (`changes/town-make.md`, `changes/dungeon-make.md`). This round checks that, on fresh seeds, and judges blind.

About two hours. Everything a judge said is "judges prefer"; nobody played anything.

## 1. The verdict

1. **The faults of sense of the first round are gone, counted on fresh seeds.** A body gets up every keep (100 of 100; before 0), into the farthest room of every house (120 of 120; before 59), along every village walk (100 of 100; before 95). No stair is too steep (0 of 3,489; before 799 of 3,473 on the same seeds). No sky from inside a dungeon (0 of 6,838 views; before 9, in 7 worlds).
2. **Dungeons: judges now prefer the new one, clearly.** New against old of the same seed, as a walker sees it: new in 44 of 48 showings by the two judges who passed the planted check (Opus 24 of 24, Sonnet 20 of 24), never turned by the order. As bare floor plans: marks 4.1 and 4.0 of 5 (old 2.3 and 2.6; first round 2.1). Loops: middle 5, never fewer than 1 (before 0).
3. **Against the free generator of the first round we now win every pair** (rot.js, both makers: 96 of 96 showings, three judges). There we had lost 27 of 32.
4. **Against what an agent writes without Bones we still lose, on bare plans.** A fresh model (Opus) wrote a generator in two minutes; judges chose it over Bones in 38 of 48 showings (Opus 14 of 16, Fable 16 of 16, Sonnet 8 of 16). What they name: round and eight-sided halls, courts with a ring, galleries with alcoves, a goal chamber that stands alone. Bones has rectangles, crosses and piers. Plans only: the furniture, locks and styles that Bones has and the other lacks were not shown.
5. **Castles: six plans, but a thinner yard, and twins inside a plan.** 63 of 100 castles have another with exactly the same outline (before: all). Judges chose the new castle in 34 of 48 showings when the yard was shown (Opus 16, Sonnet 18 of 24), and a third judge chose the old one in 16 of 24: every time a judge took the old castle, the reason was "two halls and a well against a nearly empty ring". Counted: a smithy stands in 39 of 100 new castles and a barn in 44; the old one had both in all.
6. **Villages: no preference, 38 of 72 for the new.** It splits by where my walk begins. Where the new walk is under 270 m, new won 27 of 30 showings; where it begins far out on one of the new tracks (over 340 m), old won 31 of 42: "starts on nothing". The slab fields of the first round are gone (a judge called them broken in 3 old villages, in no new one).
7. **The oatmeal test, strict form** (one judge sees one place, another must find it among ten by the sentence): dungeons 4 of 4 old and new, villages 4 of 4 old and new, castles 2 of 4 new against 0 of 4 old. A castle's sentence fits 2.3 of the ten new ones (before 6.3). Dungeons are told apart by their furniture, hardly by their plan.
8. **One thing is not as the change note says for a game that uses `nav`.** Village stairs are 44 degrees; `nav` baked at 0.15 m cells loses 142 of 1,603 rooms above them (9 %), at 0.10 m cells 3. The rooms can be walked; a common bake does not find them, and nothing says so.
9. **City is the most uniform maker** (60 of 60 seeds one plan, by the makers' own survey tool, and by the sheet). Endless land: 46 of 60 walks have over 100 m with nothing on them. Floor plans: 100 of 100 of its own sample drawings read back as drawn.
10. **Best of the class in browser engines:** shown for dungeon floors against rot.js only. For towns, castles, land and cities no free browser generator was found to run beside ours in this round; that claim is not tested.

## 2. Counted, old beside new

Fresh seeds from a new hash (`seeds-2.json`, "round 2" in the text that is hashed), drawn before anything was made. The bench is the first round's (`tools/research/worlds/bench`, `tools/research/worlds`). **"Old, same seeds" is the first round's state (da8432e01) built here and run on the same fresh seeds**, so the two columns differ in the makers only. "Round 1" is what the first report said, on its own seeds and on another machine.

| | Round 1 | Old, same seeds | New |
| --- | --- | --- | --- |
| **castle** (100 seeds; round 1: 30): body reaches the top of the keep | 0 of 21 | 0 of 67 | **100 of 100** |
| castle: no way for `nav` at all | 9 of 30 | 33 of 100 | 0 of 100 |
| castle: rooms `nav` does not reach | 229 of 450 | 778 of 1,500 | 0 of 1,733 |
| castle: pairs with the same outline (under 0.15 apart) | 435 of 435 | 4,950 of 4,950 | 1,409 of 4,950 |
| castle: castles with an exact twin; first repeat | all; 2nd seed | 100 of 100; 2nd | 63 of 100; 2nd |
| **house** (120): body arrives in the farthest room | 59 | 59 | **120** |
| house: rooms `nav` does not reach | 122 of 417 | 137 of 416 | 0 of 411 |
| house: stairs steeper than a body climbs | 84 of 154 | 81 of 160 | 0 of 155 |
| house: twin pairs; first repeat | 656 of 7,140; 6th | 589; 8th | 626; 8th |
| **village** (100): walk done by the body | 95 | 95 | **100** |
| village: stairs too steep | 825 of 3,014 | 718 of 2,913 | 0 of 2,798 |
| village: rooms `nav` does not reach, baked at 0.15 m | 7,021 of 8,113 | 6,780 of 8,040 | 716 of 7,946 |
| village: front doors `nav` does not reach | 826 of 3,202 | 778 of 3,200 | 229 of 3,205 |
| village: the maker's own `check` names something | 11 worlds | 13 | 4 |
| village: piece of road steeper than 20 degrees | 0 of 26,016 | not counted | 9 of 29,416 |
| village: seeds apart, mean; nearest other | 0.85; 0.68 | 0.85; 0.70 | 0.93; 0.74 |
| **dungeon** (100): body arrives | 100 | 100 | 100 |
| dungeon: loops, middle (fewest) | 0 | 0 | **5** (1) |
| dungeon: dead-end rooms of 14, middle | 5 | 5 | 3 |
| dungeon: views with sky, of the walker's views | 15 worlds | 9 of 7,544, in 7 worlds | **0 of 6,838** |
| dungeon: the same piece within 12 m, middle; worst | 8; 16 | 9; 19 | 8; **23** |
| dungeon: worlds with 14 or more of one piece in sight | | 9 | 19 |
| dungeon: seeds apart, mean; nearest other | 0.60; 0.49 | 0.60; 0.50 | 0.65; 0.54 |
| dungeon: to make, middle | 162 ms | | 125 ms |
| **dungeon, two storeys** (60; never run before): body arrives; loops, middle | | | 60 of 60; 6 |
| **isle** (100): body there and back | 100 | | 100 |
| isle: the maker left something out or `check` names it | 9 worlds | | 2 |
| **land** (100): wished river or lake, got none | 0 | | 0 |
| land: "desert dunes with mesas" refused by `foliage` | 14 of 14 | | 0 of 16; 929 plants a land |
| land: twin pairs; first repeat | 26; 14th | | 128; 19th |
| **harbour** (100): body arrives; left a wish out | 98; 19 | | 100; 17 |
| **station** (100): twin pairs; first repeat | 117; 7th | | 136; 4th |

All new worlds were made (880 of 880), and the body arrived in every one that has a walk.

**Three things in these numbers are my bench and not the makers:**
- The first count of sky in new dungeons was 5 views. All five were the last step of a walk, where the body stands still and my camera looked at its own feet. `draw.mjs` now drops a spot that comes twice; the table has the recount for old and new alike.
- 3 new dungeon rooms "not reached": the middle of a bent or pillared room lies in rock or under an altar. `nav` reaches the rooms.
- The 716 village rooms. Twenty villages baked again at 0.10 m cells (`CELL_MM=100`): 3 of 1,603 rooms unreached, against 142 at 0.15 m. So the stairs are walkable, and a bake at 0.15 m loses 18 % of first floors. See 4.2.

The maker's own `check` in the four villages: "A road is 0.5 m off the ground" (3), a blocked way to a door and a chamber nobody can walk into (1). On two islands the village left a house's chamber out for the same reason.

## 3. The blind rounds

Judges are fresh model sessions (Opus, Sonnet, Fable) that were given a folder of pictures and a question, nothing else. A world is four plain grey pictures in a row: the map from above, the walker's eye at the start, at the best view, on arriving. Prompts, answers and keys: [rows/judges-2](rows/judges-2/). 61 sessions, about 3.5 million tokens (section 6).

### 3.1 The judges were tested first
Rule set before the answers came: of 9 planted worlds find at least 7, call at most 1 of 9 sound ones broken ([test3d](rows/judges-2/test3d.md)).

| Judge | 3D: planted found | 3D: sound called broken | Floors: planted found | Floors: sound called faulty |
| --- | --- | --- | --- | --- |
| Opus | 8 of 9 | 0 of 9 | 5 of 6 | 0 of 6 |
| Sonnet | 7 of 9 | 0 of 9 | 5 of 6 | 0 of 6 |
| Fable | 7 of 9 | 0 of 9 | 5 of 6 | 0 of 6 |

All three passed. **What none of them sees:** a village sunk by 2 m, and a floor sealed by one cell of wall. Sonnet and Fable also missed furniture hanging 1.6 m in the air. So whether a place can be walked is counted, never judged.

Every folder of pairs also held two planted pairs, each both ways round. An answer counts in the headline only if the spoilt side was called broken in at least 3 of the 4. Fable failed that for castles and dungeons (2 of 4 each: it did not see the buried gate or the hanging furniture), and Sonnet for the first castle folder (1 of 4; its line numbers had slipped). Their answers are given beside the others, not in the sums. No judge called a sound side of a planted pair broken.

### 3.2 New against old, the same seed, 12 pairs each, both ways round

| | Opus | Sonnet | Fable | Pairs the same both ways |
| --- | --- | --- | --- | --- |
| dungeon: new preferred | **24 of 24** | **20 of 24** | (22 of 24) | 36 of 36 |
| castle, yard shown: new preferred | 16 of 24 | 18 of 24 | (8 of 24) | 36 of 36 |
| castle, arrival shown: new preferred | 12 of 24 | (5 of 24) | (8 of 24) | 33 of 36 |
| village: new preferred | 18 of 24 | 8 of 24 | 12 of 24 | 34 of 36 |

The upper row was chosen in 143 of 288 showings: no judge leaned to a side.

- **Dungeon.** Chance is ruled out for Opus (12 of 12 pairs, sign test p = 0.0005) and for Sonnet (10 of 12, p = 0.04). Reasons, again and again: "loops", "a pillared hall as a landmark", "ring corridor round a central hall", against "a chain of boxes", "big empty rooms". ![a pair: old above, new below](pictures-2/pair-dungeon-old-new.jpg)
- **Castle.** The first folder is spoilt by my bench: the old walk never got up the keep, so its last picture showed the furnished hall on the ground floor, and the new one's showed a rail on the deck from a hand's width. I laid the pairs out again with a picture taken in the yard instead. Then the two judges who passed chose new in 17 of 24 pairs; that is not beyond chance (p = 0.06). Whoever chose the old castle said the same thing each time: its yard has two halls, a well and stalls, the new ring or pointed yard has one building or none. ![new above, old below](pictures-2/pair-castle-new-old.jpg)
- **Village.** The judges disagree, and the split follows the length of my walk (verdict, point 6). The bench starts at the end of the farthest road; in the new villages that is often a track that leads far out, with a tree and a bench on it and nothing else in sight. Part bench, part a real thing: a long way with nothing on it. ![new above: the start is bare land](pictures-2/pair-village-new-old.jpg)

### 3.3 Against others: dungeon floors as bare plans
As in the first round: one grid of metres a floor, drawn alike, whoever made it. Six sources, 100 fresh seeds each: Bones new, Bones old, rot.js Digger and Uniform (BSD-3-Clause, fetched to `build/`, nothing committed), the generator of the first round (Sonnet, three minutes), and a new one written for this round by a fresh Opus session in two minutes from a task of seven points, without Bones (`opponents/agent-opus/gen.mjs`).

**Where would you rather go? Bones new against each, 8 pairs each, both ways round:**

| Bones new against | Opus | Sonnet | Fable | all |
| --- | --- | --- | --- | --- |
| Bones old | 16 of 16 | 16 | 16 | 48 of 48 |
| rot.js Digger | 16 | 16 | 16 | 48 of 48 |
| rot.js Uniform | 16 | 16 | 16 | 48 of 48 |
| the generator of round 1 (Sonnet) | 11 | 6 | 12 | 29 of 48 |
| the new generator (Opus) | 2 | 8 | 0 | **10 of 48** |

Left was chosen 119 of 240 times; one pair of 120 turned with the order. In the first round Bones was chosen in 5 of 48 showings in all.

**Marks for "interesting to explore", 1 to 5, ten floors a source:**

| | Opus | Fable | called faulty |
| --- | --- | --- | --- |
| the new generator (Opus) | 4.4 | 4.0 | 0 |
| Bones new | 4.1 | 4.0 | 0 |
| the generator of round 1 | 3.8 | 4.0 | 7 of 10 by Opus (corridors that end blind), 1 by Fable |
| rot.js Uniform | 3.0 | 3.0 | 0 |
| rot.js Digger | 2.7 | 2.9 | 4 of 10 by Opus |
| Bones old | 2.3 | 2.6 | 0 |

![the new generator left, Bones right](pictures-2/floors-agent-opus-bones.jpg) ![Bones left, the new generator right](pictures-2/floors-bones-agent-opus.jpg)

What wins for the two-minute generator, in the judges' words: "round central goal with ring corridors", "courtyard ring and round chambers", "colonnade hall", "cave spine". It builds each floor round one of five ideas, draws up to 40 drafts a seed and keeps the best by its own score. Counted on the plans: its way from start to goal is 90 m in the middle, Bones' 49 m (old Bones 107 m): the new ring puts the goal near the entrance, and the plan does not show the locks between.

**Limits, as in the first round:** plans only, at one picture size and not one scale; Bones with the recipe as it comes; no level made by hand beside them; the judges are language models, and two of the three are of the family that wrote the generators.

### 3.4 The oatmeal test
[rows/judges-2/oatmeal.md](rows/judges-2/oatmeal.md). Ten worlds of one recipe, seeds 20 to 29.

**The first form failed as a test.** One judge saw all ten and wrote a sentence each; another matched: 10 of 10 for dungeons and castles, old and new, also for the old castle, where all ten are one plan ("the smooth one with the barrel"). Whoever sees all ten finds the one crate that differs. Its last line is still worth reading: of ten, a player "would tell apart a week later" 5 new castles (old 2), 7 new dungeons (old 4), "by their furnishings; maps are alike".

**The strict form:** a judge sees one place and nothing else and says what they remember it by; another gets four such sentences and the ten pictures.

| | Found, first choice | The sentence fits how many of ten | By what |
| --- | --- | --- | --- |
| castle new | 2 of 4 | 2.3 | the plan: "two square walls, one inside the other", "five-sided" |
| castle old | 0 of 4 | 6.3 | nothing: "a square castle with a twin-towered gate" |
| dungeon new | 4 of 4 | 1.0 | furniture and one hall: "tombs topped by carved figures", "a square hall with four pillars" |
| dungeon old | 4 of 4 | 1.0 | furniture only: "a console with round dials"; the plan is "boxy rooms" every time |
| village new | 4 of 4 | 1.0 | where river and bridge lie, and the house at the end |
| village old | 4 of 4 | 1.5 | the same |

Four places a set is few. Dungeons and villages could be found again before the mending too; castles could not, and now half can.

## 4. Fault or gap, worst first

Gain against effort is my estimate. Pictures are in [pictures-2](pictures-2/).

### Before 0.9 goes out

**4.1 The new castle plans have thin yards, and castles of one plan are twins.**
- How often: judges took the old castle in 14 of 48 showings with the yard in view, and one more judge in 16 of 24; the reason every time was the yard. Smithy in 39 of 100 castles, barn in 44 (old: 100 and 100). 63 of 100 have an exact twin in outline, and every one a near twin; a sentence about one castle fits 2.3 of ten.
- Picture: ![fifteen seeds](pictures-2/castle-15.jpg)
- Maker: `engine/town/castle.blood` ("What stands in the yard, and what lies about where there is room for it").
- Mend: every plan gets its yard buildings, a well and stalls, fitted to its own yard (a ring has room along the wall); inside a plan let the seed move the keep, change the number of towers and the size of the yard.
- Gain high, effort small to middle. It is the one place where the mending lost something the old state had.

**4.2 Stairs of 44 degrees, and `nav` that takes 45.8.**
- How often: baked at 0.15 m cells, `nav` loses 716 of 7,946 village rooms (565 of 3,139 on first floors); at 0.10 m, 3 of 1,603. `Town.check` says nothing, for a body does get up.
- Maker: `engine/town/kit.blood` (the flights), `engine/town/README.md`.
- Mend: one line in the README and in `Town.check`'s answer: which cell `nav` needs for a town; or `Town` hands out its own settings for a bake; or the flights get a run that stays under 40 degrees. A game whose people use `nav` will otherwise never see them go upstairs, and nobody is told.
- Gain middle, effort small (the line) to middle (the stairs).

### Next release

**4.3 Dungeon rooms have three shapes; what an agent writes in two minutes has more.**
- How often: Bones' plans lost 38 of 48 showings against it; marks 4.1 and 4.0 against 4.4 and 4.0.
- Maker: `engine/dungeon`.
- Mend: round and eight-sided rooms, a court with a walk round it as a room of its own, a gallery with alcoves, a goal chamber that stands free of the rooms about it. Then judge again, and judge as a walker sees it, where Bones' furniture counts.
- Gain high, effort middle. Not before 0.9: against the old state and against rot.js the plans already win every pair.

**4.4 A mine shows the same crystals or lamps many times at once.**
- How often: 14 or more of one piece within 12 m of the walker in 19 of 100 dungeons (old 9); worst 23 crystals (seed 1822273367, mine). Mines 16 of the 19.
- Maker: `engine/dungeon`, the furniture of large halls. Mend: a cap on one piece a hall, or more kinds for the mine. Gain small, effort small.

**4.5 Tracks out of a village lead through nothing.**
- How often: where the walk began on a track over 340 m from the goal (7 of 12 villages), judges took the old village in 31 of 42 showings: "starts on nothing", "starts on bare hill".
- Maker: `engine/town`, the new tracks ("with a tree and a bench to rest at on the way"). Mend: something to see from the far end of each track (the farm it leads to, in sight; a shrine, a mill), or shorter tracks. My bench should also begin at the edge of the village, to tell the two apart.
- Gain middle, effort small.

**4.6 City: one plan for every seed.** By `tools/bones world many city` on 60 fresh seeds ([survey](rows/round-2/survey.txt)), and seen on the sheet: a round patch of houses in a wood, no water, no bridge, 60 of 60. The body stops on the way in 3 of 60; a tree stands on a street in 35 of 60 cities (126 of 67,223 trees); one road is steeper than 20 degrees. Maker: `engine/city`. Mend: let the seed choose among plans (river and bridge, a hill, a wall, a harbour). Gain high, effort large. Not judged blind.

**4.7 Endless land: long ways with nothing, and some stops nobody reaches.** `world many show_endless`, 60 seeds: over 100 m with no house, place or thing in 46 of 60 walks (worst 390 m); no way to a stop in 4 of 60 (a watchtower on a height); the body stops in the open in 3 of 60. The survey looks at the land, its places and roads only, not at houses and trees. Maker: `engine/worlds`. Gain middle, effort middle.

**4.8 Houses and stations repeat as before.** Every single house has a near twin among 120 (first repeat at the 8th seed; 626 twin pairs, before 656). Stations: first repeat at the 4th seed. Harbour: 17 of 100 leave a square out ("only 0 of 2 squares found room"). Land: the 19th seed has a twin. None of this was to be mended this time, and none was.

**4.9 Small.** Village `check`: a road 0.5 m off the ground in 3 of 100. A village road piece steeper than 20 degrees in 9 of 100 villages (9 of 29,416 pieces; before 0). A chamber nobody can walk into in 1 village and on 2 islands of 100, each named by the maker itself.

## 5. What the first round did not test

- **Dungeons with two storeys:** 60 of 60 made and walked, loops 6 in the middle. Counted, not judged.
- **City and endless land:** with the makers' own survey tool, 60 fresh seeds each (4.6, 4.7). I looked at the city sheet; I did not check the tool against my bench.
- **Places by rule in `scene`:** `world many` on the village of the starter `third`, 24 seeds: a body gets into 302 of 302 rooms, nothing wrong found, and 21 of 24 seeds have a twin, 10 different ones in all. That scene is written by hand with a seed in a few lines, so this says little; no scene that lays a whole place by rules was at hand.
- **Floor plans:** each of the five sample plans of `floorplan` drawn as a scan (turned up to 7 degrees, grain up to 0.3, shade up to 0.4, by the seed), read back and compared: 100 of 100 read, with the rooms and openings that were drawn, no fault added ([rows](rows/round-2/plan.csv)). Its own drawings only; no drawing by a person.

## 6. Not tested, and what is weak

- **Fun:** not at all. No play, no skill, no danger, no second go, no people. Judges saw four still pictures a world.
- **Other browser engines:** only rot.js, only dungeon floors. No free generator for villages, castles, land or cities ran beside ours. No level made by hand.
- **As a game shows it:** every blind picture is my plain grey renderer. Textures, light, styles and sound never reached a judge; the opponents' floors were never built in 3D, so Bones' furniture never met them.
- **Not run:** `foliage` alone, ruins, floating islands, the palace, `pieces` beyond its two sets, recipes other than the ones that come, `loops: 1`, which plan of the six or five a seed chose (the recipe's text does not say it).
- **My bench:** the picture "on arriving" is often a wall or a rail from very near, and the first picture of a new dungeon sometimes a wall; the village walk starts at the far end of a track; roads are drawn as ribbons that the coarse land cuts through (a judge called that broken once, in old and new alike). "Sights" and "time without change" are still untested against planted worlds and are not used here.
- **The judges:** three models of one maker; they miss small faults (3.1); Fable failed the planted pairs for castles and dungeons. Four places a set in the strict oatmeal test.
- **Islands and land** were counted again but not judged blind, and not run in the old state.

**Cost:** 61 judge sessions and one writing session, about 3.5 million tokens: the tests 0.31, pairs old against new 1.10, floors 0.45, the oatmeal test 1.56 (24 sessions that saw one picture each cost 37 thousand apiece, nearly all of it the session itself), the generator 0.06. The share of the weekly allowance cannot be read from here.

**Failures kept:** the first form of the oatmeal test (3.4); the first castle folder (3.2); Sonnet's slipped line numbers there; five sky views that were my camera (2); three lines of the floor-plan run lost at the end of a pipe and run again.

## 7. Where things are

- Rows: [rows/round-2](rows/round-2/) (one CSV and one JSON of sums a maker; `old-state/` for the first round's state on the same seeds; `floors-*.csv`; `plan.csv`; `survey.txt`), [rows/judges-2](rows/judges-2/) (answers, `prompts/`, `keys/`).
- Sheets of 15 seeds: [dungeon](pictures-2/dungeon-15.jpg), [village](pictures-2/village-15.jpg), [castle](pictures-2/castle-15.jpg). A planted castle as a judge saw it: [sunk](pictures-2/judge-test-castle-sunk.jpg).
- Tools new in this round, under `tools/research/worlds`: `seeds-2.json`, `judge2.mjs` (test, pairs, oatmeal), `score2.mjs`, `opponents/agent-opus/gen.mjs`. Changed: `draw.mjs` (the last step of a walk), `count.mjs` and `draw-all.sh` (`WORLDS_DIR`), `grids.mjs` and `judge.mjs` (two more sources). In the bench: `CELL_MM` for villages, and the maker `plan`.
- To make it again: the README there. ImageMagick is wanted (`magick`, `montage`); where it is missing, two small stand-ins with Pillow did the same here and are not committed.
