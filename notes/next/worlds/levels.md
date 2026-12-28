# 2D levels in 0.9: how good are they really?

28 December 2026, branch `v09/levels-judge`, first round. The brief: [worlds-0.9](../worlds-0.9.md). Judged: `gen` with its five texts (crypt, cave, farm, isle, ridge) and the texts of the starters `rogue` and `platform`. No maker was changed. The bench: [tools/research/levels](../../../tools/research/levels/README.md). Rows, prompts and answers: [rows/levels](rows/levels).

## The finding
**Every level can be won, and nothing in them is broken. As something to play, they are behind a generator that an agent wrote alone in under ten minutes, and the reasons are few, countable and mostly in the texts, not in the maker.**

| Question | Bones | Beside whom |
| --- | --- | --- |
| Does it make sense? | 2,100 of 2,100 levels can be won, by the engine's proof and by a second player written for this test. No thing out of reach, no pit without a way out, no foe at the start, in any of them. Judges gave the rogue starter 4.6 of 5 and the crypt 3.9 | the agent's floors 4.7; rot.js 3.2 to 3.4 |
| Is it interesting? | one loop in every floor, never none and never two; the cave's short way meets no foe in 299 of 300; 532 of 832 end rooms of the crypt hold nothing | rot.js Digger has 2 to 10 loops; the agent leaves no end room empty |
| Is it novel? | seeds differ, but less than the rivals': the level most like a given crypt differs in 54 % of its cells, the agent's in 70 %. Stages are built from 5 pieces (ridge) or 11 (starter): 77 % and 44 % of all windows of eight columns come again in the same stage | agent's stages 28 %, SuperTux by hand 48 % |
| Would one play it again? | judges prefer the agent's floor to the crypt in **8 of 8 pairs**, the agent's stage to the platform starter in **7 of 8** and to the ridge in 5 of 6. The rogue starter ties with the agent (3 to 3). The crypt wins against rot.js Rogue (4 to 0) and NetHack's layouts (5 to 1) and ties with rot.js Digger (3 to 3) | see the pairs below |

"Judges prefer" means three language models looking at maps and storyboards. No person has played yet; the page for that is ready (last section).

## Sheets
The first six seeds of every maker (three for stages), all in the same plain drawing. Green: start. Pink ring: goal. Red: foes. Blue: key and gate. Gold: things to take.

![Floors](levels/sheet-floors.png)
![Caves and land](levels/sheet-land.png)
![Stages](levels/sheet-stages.png)

## How it was tested
1. **Seeds first.** 400 seeds from a hash, written down before a level was looked at; the first 300 used for each text. Levels for pictures, judges and the page are taken in that order.
2. **One plain form and one plain drawing** for every maker, so that nobody knows a maker by its looks.
3. **Counting** over 300 seeds a maker. The bench's own two players (from above, from the side) agree with the engine's proof on all 2,100 levels.
4. **Rivals for the same task.** An agent (Claude Opus 5.6) that got the wish in words, no Bones, half an hour; it took under ten minutes and wrote its own check. rot.js 2.2.1 (BSD-3): Digger, Uniform, Rogue, Cellular. By hand: 22 floors of NetHack 3.6.7 (NGPL) and 3 stages of SuperTux 0.6.3 (GPL-2+, CC-BY-SA). Licences read; a script fetches them; nothing of theirs is in the branch.
5. **Judges tested first**: 16 planted bad levels among 69 real ones, unmarked.
6. **Blind rounds**: sense, pairs, the oatmeal test.

## By counting
From above, 300 seeds each (NetHack 20). Middle value, with the tenth and the ninetieth of a hundred in brackets.

| Maker | Won | Loops | Longest stretch of nothing, steps | Share of the way with nothing near | Foes near the way, of all | Nearest other seed differs in | Fields of the range |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Bones crypt | 300 | 1 (1..1) | 27 (10..58) | 48 % | 4 of 7 | 54 % | 40 |
| Bones rogue starter | 300 | 1 (1..1) | 24 (9..46) | 44 % | 4 of 8 | 51 % | 40 |
| Agent, alone | 300 | 1 (1..2) | 34 (20..62) | 57 % | 3 of 7 | 70 % | 24 |
| rot.js Digger | 300 | 6 (2..10) | 34 (19..62) | 51 % | 4 of 7 | 75 % | 15 |
| rot.js Uniform | 300 | 0 (0..1) | 29 (17..50) | 45 % | 5 of 7 | 81 % | 17 |
| rot.js Rogue | 300 | 1 (1..1) | 41 (24..68) | 61 % | 3 of 7 | 52 % | 60 |
| NetHack by hand | 20 of 22 | 0 (0..6) | 19 (0..48) | 40 % | 4 of 6 | 42 % | 18 |
| Bones cave | 300 | 1 (1..1) | 59 (48..68) | **100 %** | **0 of 7** | 53 % | 11 |
| rot.js Cellular | 300 | 5 (2..10) | 54 (10..97) | 72 % | 3 of 7 | 48 % | 78 |
| Bones isle | 300 | 6 (3..8) | 15 (7..29) | 66 % | 0 of 5 | 27 % | 3 |
| Bones farm | 300 | 10 (7..13) | 58 (35..88) | 89 % | no foes | 24 % | 24 |

Foes and chests of rot.js and NetHack are placed by the bench, the same way for each: those rows say something about their layouts only. In the crypts the foes come late, as they should: of five parts of the way, foes are near in 21, 21, 29, 53 and 70 % of the steps.

From the side, 300 seeds each (SuperTux 3 that the bench's hero can win, of 5 read).

| Maker | Won | Pits without a way out | Jumps asked | Longest run of columns where nothing is asked | Share of such columns | Windows that come again in the same stage | Nearest other seed differs in |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Bones ridge | 300 | 0 | 22 (20..24) | 24 (16..30) | 42 % | **77 %** | 30 % |
| Bones platform starter | 300 | 0 | 12 (9..15) | 27 (17..42) | **56 %** | 44 % | 50 % |
| Agent, alone | 300 | 0 | 16 (14..18) | 16 (12..20) | 36 % | 28 % | 68 % |
| SuperTux by hand | 3 | 0 | 13 (12..15) | 28 (25..32) | 34 % | 48 % | 86 % |

## By judges
**The test of the judges.** 10 planted floors (key behind its own gate, goal walled up, all foes at the start, key and chests in rock, one corridor, the same room ten times) and 6 planted stages (a pit and a wall nobody passes, thorns too wide, bare flat ground). A judge is used when it finds 8 of 10 and calls at most 1 in 10 sound levels unwinnable.

| Judge | Planted found, from above | From the side | Sound levels called unwinnable | Used |
| --- | --- | --- | --- | --- |
| Claude Opus 5.6 | 10 of 10 | 6 of 6 | 0 of 48; 1 of 21 | yes |
| Claude Sonnet 5.6 | 10 of 10 | 6 of 6 | 0 of 48; 1 of 21 | yes |
| Claude Fable 5.2 | 9 of 10 | 6 of 6 | 0 of 48; 1 of 21 | yes |
| Claude Haiku 5.5 | 1 of 5 | not asked | 0 of 24 | **no** |

The one alarm of all three is the same SuperTux stage, a chasm of ten cells. They are likely right: the bench's reader loses SuperTux's moving platforms. Two judges wrote small scripts to measure pictures, which the task did not allow for; their answers were kept.

**Sense**, 1 (nonsense) to 5 (everything has a reason), six levels a maker, three judges.

| Maker | Sense | Faults named, of 18 judgements |
| --- | --- | --- |
| Agent, floors | 4.7 | none |
| Bones rogue starter | 4.6 | none |
| Bones crypt | 3.9 | empty parts in 9 |
| Bones cave | 3.8 | the way meets no foe in 2, an empty end in 1 |
| rot.js Rogue, Cellular, Digger | 3.4, 3.3, 3.2 | empty parts, corridors that lead nowhere |
| NetHack by hand | 1.6 | no structure in 18: the six that came first are its "big rooms", one hall each. A poor sample of hand work |
| Agent, stages | 4.4 | none |
| Bones platform starter | 4.0 | a checkpoint one cell from a foe, in 1 |
| Bones ridge | 3.8 | an empty nook off the way in 4 of the 6 stages; "the same thorn pit with two planks" again and again in 5 of 6 |
| SuperTux by hand | 1.9 | empty: the reader loses its blocks and coins. Not a fair picture of SuperTux |

**Pairs: which would you rather play again?** Each pair was seen by three judges, by one of them the other way round. A pair goes to whoever has two of its three votes. Chance is the sign test over pairs, two-sided.

| Pair | Pairs for Bones | Votes for Bones | Chance | Reasons given most |
| --- | --- | --- | --- | --- |
| crypt against the agent's floor | **0 of 8** | 2 of 24 | 0.008 | "many side rooms empty", "not one chest anywhere" |
| rogue starter against the agent's floor | 3 of 6 | 9 of 18 | 1 | no clear line |
| crypt against rot.js Digger | 3 of 6 | 9 of 18 | 1 | for Bones: rooms with shape, a key trip; against: empty rooms |
| crypt against rot.js Rogue | 4 of 4 | 12 of 12 | 0.13 | "look-alike boxes" on the other side |
| crypt against NetHack's layouts | 5 of 6 | 16 of 18 | 0.22 | the other side is one hall |
| cave against rot.js Cellular | 2 of 6 | 5 of 18 | 0.69 | "the way meets no foe at all", "a chain of similar blobs" |
| platform starter against the agent's stage | **1 of 8** | 3 of 24 | 0.07 | "long flat walking", "flat walks between a few set pieces" |
| ridge against the agent's stage | 1 of 6 | 7 of 18 | 0.22 | "the same thorn pit with planks, over and over" |
| platform starter against SuperTux | 3 of 3 | 9 of 9 | 0.25 | see above: not a fair picture of SuperTux |

Only the first row rules chance out. The second from the bottom is odd: Fable chose the ridge six times of six, Opus never and Sonnet once. The left picture was chosen in 83 of 159 votes: no pull to one side.

**The oatmeal test.** One judge wrote a sentence for each of ten levels of a maker; another got the ten pictures under new names and the sentences in another order. It found **10 of 10 for all six makers** (chance: 1). So this test does not tell makers apart when the viewers are models: they can always find a difference. What is left is the writer's own mark for "how alike", 1 to 5: the agent's floors 3; Bones' crypt, cave and platform starter, the agent's stages and rot.js Digger all 4. Its words on the crypt: "the same kind of dungeon of boxy rooms and thin corridors with a key closet, locked gate, one-way door and guard at the goal, told apart mostly by water, rubble and layout". On the platform starter: "the same kit of flat ground, small steps, gaps, spike pits with planks and a hairpin coin shelf, only shuffled". One judge, six sets: a hint, no more.

## The list: fault or gap, best first
"Line" is a line of `engine/gen/texts.blood` unless a file is named. Gain is what the numbers and the judges' reasons point to; effort is my guess.

| # | Fault or gap | How often | Picture | Maker and line | What would mend it | Gain against effort |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | **Cave: the short way to the goal meets no foe.** The loop has 3 to 4 rooms, the way 5 to 7, and spiders stand only `in=way`. A player who walks straight never fights | 299 of 300; the loop has fewer rooms in 300 of 300 | ![](levels/fault-cave-loop.png) | CAVE, lines 190 and 198 | `in=way,loop`; or make the loop the long way round, or one-way as in the crypt | high; minutes |
| 2 | **Crypt: end rooms with nothing in them.** The text places one key and no chest, so every treasure room but one is an empty dead end | 532 of 832 end rooms, in 300 of 300 levels. The rogue starter, which places chests: 95 of 682 | ![](levels/fault-crypt-empty.png) | CRYPT, lines 23, 29, 46 | a line `place loot chest … in=treasure`. And `level check` has no note for an end room with nothing in it (`prove.blood`) | high: named in most lost pairs; minutes for the text, an hour for the note |
| 3 | **`bones level many` shows none of this.** It says how long, how full, how different. It does not say how many foes the winning way meets, how many end rooms are empty, how many loops there are, how long nothing happens, or which two seeds are most alike | every text | | `engine/gen/spread.blood` (66 lines), `games/sprite_tool/level.blood` | five lines more in `Spread.text()`; the counting is in `tools/research/levels/lib` to take ideas from | high for every agent that writes a text; a day |
| 4 | **Stages from few pieces.** The ridge has 5 pieces for the way and lays about 19 a stage | the same piece twice running in 141 of 300; 77 % of windows come again in the same stage, 87 % in the next seed | ![](levels/fault-ridge-same.png) | RIDGE, lines 133 to 158 | ten to twelve pieces as the starter has (there: twice running in 0 of 300, windows again 44 %); a rule "not the same piece twice running" in `side.blood` | high; an hour for pieces, half a day for the rule |
| 5 | **Platform starter: long runs where nothing is asked.** The pieces `field`, `bell` and `hill` are level ground | 56 % of the columns ask nothing (agent 36 %); the longest run is 27 columns in the middle, about 3 s of holding right; 42 in one stage of ten | ![](levels/fault-platform-flat.png) | `games/start_platform/assets/ridge.level` | shorter rests, a foe or a step on every flat piece, a steeper `tension` line | high: the first stage a new user sees; an hour |
| 6 | **Isle: all places in one corner.** The way has 2 to 3 rooms, laid side by side, on a map of 88 x 60. Roads are laid between rooms only and read as stubs. Wolves stand by far woods | goal under 40 steps from the start in 272 of 300; no unbroken road in 300 of 300; no foe near the way in 244; land runs into the rim of the map in 155 | ![](levels/fault-isle-corner.png) | ISLE, lines 204 to 221; where rooms are laid on finished land (`plan.blood`, `build.blood`) | `prove way>=60` instead of 15; rooms spread over the land; the road drawn through a room; the land kept two cells off the rim | high for this text; text an hour, maker one to two days |
| 7 | **Always one loop.** Each text has one `loop` line, so every floor is a ring with two or three stubs | crypt, rogue and cave: 1 loop in 300 of 300 (tenth to ninetieth: 1..1). rot.js Digger: 2 to 10 | sheets above | CRYPT line 22, CAVE line 190, `games/start_rogue/assets/crypt.level` | a `pick shape` with two or three plans: one ring, two rings, a tree with a short cut back | middle; an hour if a text may hold two `loop` lines with `if=`, else the maker |
| 8 | **Other end rooms left empty by the count.** Two crystals for two crystal rooms may land in one; one or two gems for one or two caves | cave: 143 of 600 crystal rooms; ridge: 155 of 523 secret caves, in 155 of 300 stages; isle: 187 of 600 camps; farm: mine and beach 329 of 331 (nothing is placed there at all) | | CAVE line 197, RIDGE `place loot gem`, ISLE `place loot chest`, FARM line 85; `place.blood` | a word `each` for `place`: one in every room of that purpose | middle; half a day |
| 9 | **Seeds lie closer together than the rivals'.** Rooms fall on the same places of the coarse grid; sizes and lengths hardly move | nearest other seed: crypt 54 %, rogue 51 %, agent 70 %, Digger 75 %. Cave: way 47 to 68 steps, 11 fields of the range (Cellular 78). Ridge: every stage takes 29.0 to 29.4 s. Isle: land is 48.9 to 49.5 % of the map, 3 fields | sheets above | the texts: `size=`, `rooms=` | larger choices taken once a level, as the research page says: `pick size` small or large, `pick length`; `size=` as a span | middle; text only |
| 10 | **Farm: grass nobody reaches**, walled in by the trees of the edge. No harm, but a player sees ground and cannot go there | 300 of 300 | ![](levels/fault-farm.png) | FARM lines 96 and 98; `fill.blood` | turn what nobody reaches into trees after the fill | low; an hour |

One judge saw a checkpoint one cell from a foe in the platform starter (1 of 6 stages). Not counted over all seeds.

## Matters of taste, named as such
- The crypt spans 67 % of its map in the middle, the cave 62 %: a third is rock. Costs nothing in play.
- Ridge ground is 3 to 9 cells deep with sky under it. A game draws what it likes below.
- Rooms on a grid read as "boxy" to the judge that wrote the sentences. The research page said the same of the trial.
- The farm has no foes and no goal worth the name. It is a place, not a level; it was counted, not judged.

## What was not tested, and what is weak
- **No person played.** Everything under "judges" is three language models reading pictures.
- **A model may like what a model wrote.** The strongest rival is an agent's work, and the judges are its kin. People must settle this.
- **Pairs are few**: 3 to 8 a row. Only "crypt against the agent's floor" rules chance out.
- The hand-made rivals are thin: NetHack's files hold layouts whose things the bench had to place, and the first six are its plainest; SuperTux lost its blocks, coins and moving platforms in the reading.
- **Not run:** BSP, Edgar, wave function collapse, Spelunky's way. `--kind side` and `--kind tiles` make no levels with `gen` in `join/0.9` (`games/start_side`, `games/start_tiles` do not call it), so there was nothing of theirs to judge.
- **Not judged blind:** isle and farm (counting and my own look only), the `drawn` text, texts changed by `--pick`.
- **Not done:** whether skill pays and whether a second go differs (it needs play), foes that move, time.
- The branch `mda-review` with the play critic of December is not on the exchange; nothing of it was used.
- One judge's line in the pairs speaks of jumps under a pair of floors: it may have mixed up two names. One vote of 159.

## Costs
20 calls of judges and 1 of the rival maker, never more than three judges at once: Sonnet 5.6 seven, Opus 5.6 seven and the maker, Fable 5.2 five, Haiku 5.5 one. Each read some dozens of small pictures. The harness gave me no count of tokens, so **I cannot say what share of the weekly allowance it was**. Whoever can read the account should look at it before a second round.

## The page for people
```sh
sh tools/research/levels/run.sh          # once: makes the levels
node tools/research/levels/page/serve.mjs     # prints its address; Ctrl-C stops it
```
Two levels, A and B; play both, then say which one again. 65 pairs, Bones against each rival, thrown anew each time, sides thrown too. Who made what is shown after the answer. Keyboard and touch; tried in a headless browser at desk and phone size, from above and from the side. It listens on one private address of the machine and turns away callers from elsewhere. Answers: `tools/research/levels/page/answers.jsonl`, one line each. It plays every level with one plain set of rules, not with the starter games. It is not running now.
