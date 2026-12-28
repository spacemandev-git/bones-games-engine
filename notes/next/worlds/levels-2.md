# 2D levels in 0.9, judged a second time

28 December 2026, branch `v09/levels-judge`. The state judged: `join/0.9-untested` at `16e143c22`, which holds the mending of `v09/levels-make`. The first judging: [levels.md](levels.md). The bench: [tools/research/levels](../../../tools/research/levels/README.md) (`run2.sh`). Rows, prompts and answers: [rows/levels-2](rows/levels-2). No maker was changed.

## The finding
**The mending worked. On fresh seeds every level can still be won, nine of the ten faults of the first list are gone or much smaller, and judges now prefer the mended levels to the old ones, to a fresh agent's and to rot.js in every row, most of them beyond chance.** Against the agent of round one, which won 8 of 8 against the old crypt, the mended crypt now takes 8 of 12 pairs: ahead, but not beyond chance.

Nothing found must hold 0.9 back. What is left is dullness in places, not breakage: long level ground in the stages, long bare corridors in the crypt, and a short way to the goal in the cave and on the isle that passes most of what was made.

"Judges prefer" means three language models reading maps and storyboards. No person has played yet; the page for that is ready (last section).

## Sheets
The first six seeds of round two (three for stages), the maker of round one above the mended one, in the same plain drawing. Green: start. Pink ring: goal. Red: foes. Blue: key and gate. Gold: things to take.

![Floors](levels-2/sheet-floors.png)
![Caves and land](levels-2/sheet-land.png)
![Stages](levels-2/sheet-stages.png)

## How it was tested
1. **Fresh seeds, drawn before looking**: 400 from a hash with a new word (`seeds-2.txt`), the first 300 used. None was used in round one.
2. **Old against new on the same seeds.** "Before" is the maker and the texts as round one judged them (a dumper built at that commit, `recipes/old/`). "Mended" is the joined state (`recipes/`). 300 seeds for each of the seven texts, both ways: 4,200 levels.
3. **A fresh rival**: an agent (Claude Fable 5.2) that got the same wish in words as the first one, no Bones, half an hour, and knew nothing of the first. It took about twelve minutes (`rivals/agent2/`). The first agent's generators (Claude Opus 5.6) and rot.js Digger and Cellular ran again on the fresh seeds.
4. **Judges tested first**, as before: 16 planted bad levels among 78 real ones, unmarked, each confirmed bad by the bench's own counting.
5. **Blind pairs both ways round**: 144 pairs, each seen by three judges, one of them with the sides changed. A pair goes to whoever has two of its three votes; chance is the sign test over pairs, two-sided.
6. **The oatmeal test** on crypt, platform starter and ridge, before and mended, and on the fresh agent.

## The first list, before and mended
300 fresh seeds each. Middle value where a span is given, with the tenth and the ninetieth of a hundred in brackets.

| # | Fault of round one | Before | Mended |
| --- | --- | --- | --- |
| 1 | Cave: the winning way meets no foe | 300 of 300 | **6 of 300** |
| 2 | Crypt: end rooms with nothing in them | 518 of 818 rooms, in 300 of 300 levels | **0 of 926** |
| | Rogue starter: the same | 105 of 677, in 105 levels | **0 of 866** |
| 3 | `bones level many` says none of this | nothing | **mended**: `level many` and `check` now name a way without foes, empty end rooms, long nothing, a piece again and again, one plan for all, seeds alike (`engine/gen/dull.blood`). Run on the seven mended texts with 300 seeds each, it names nothing dull in any of them |
| 4 | Ridge: pieces for the way | 5 | **10** |
| | Ridge: the same piece twice running | 157 of 300 | **9 of 300** |
| | Ridge: windows of eight columns that come again in the same stage | 76 % | **12 %** |
| 5 | Platform starter: columns where nothing is asked | 57 % | 43 % |
| | Platform starter: longest such run, columns | 29 (18..40) | 25 (15..36) |
| | Platform starter: stages with such a run of 30 or more | 133 of 300 | **97 of 300** (fresh agent: 5 of 300) |
| 6 | Isle: goal under 40 steps from the start | 267 of 300 | **0 of 300** |
| | Isle: the winning way meets no foe | 230 of 300 | **0 of 300** |
| | Isle: land runs into the rim of the map | 150 of 300 | **0 of 300** |
| | Isle: no unbroken road from start to goal | 300 of 300 | **102 of 300** |
| 7 | Floors with exactly one loop: crypt | 297 of 300 | 144 of 300 (124 have two, 32 three or four) |
| | rogue starter | 300 of 300 | 159 of 300 |
| 8 | Cave: crystal rooms without a crystal | 152 of 600 | **0 of 761** |
| | Ridge: secret caves without a gem | 154 of 526 | **0 of 444** |
| | Isle: camps with nothing | 186 of 600 | **0 of 749** |
| | Farm: mine and beach with nothing | 340 of 343 | **0 of 343** |
| 9 | Nearest other seed differs in: crypt | 53 % | **71 %** (first agent 70 %, Digger 75 %) |
| | rogue starter · cave · isle | 51 · 53 · 27 % | 71 · 70 · 41 % |
| | ridge · platform starter | 32 · 49 % | 59 · 62 % (fresh agent 54 %, first agent 69 %) |
| | Ridge: time a stage takes | 29.0 to 29.4 s | 26.8 to 27.6 s: **still all one length** |
| 10 | Farm: grass nobody reaches | 300 of 300 | **0 of 300** |

All 2,100 mended levels are won by the engine's proof and by the bench's own two players. Small new things by counting: in 2 of 300 caves three cells of floor are reached by nobody; in 3 of 300 caves the second loop found no room and was left out (the level says so); in 1 ridge and 1 platform stage of 300 the bench's rougher hero does not get a coin (weak: the engine's hero may).

## By judges
**The test of the judges.** A judge is used when it finds 8 of 10 planted levels and calls at most 1 in 10 sound ones unwinnable.

| Judge | Planted found, from above | From the side | Sound levels called unwinnable | Used |
| --- | --- | --- | --- | --- |
| Claude Opus 5.6 | 10 of 10 | 6 of 6 | 0 of 48; 0 of 30 | yes |
| Claude Sonnet 5.6 | 10 of 10 | 6 of 6 | 0 of 48; 0 of 30 | yes |
| Claude Fable 5.2 | 9 of 10 (missed a walled-up goal again) | 6 of 6 | 0 of 48; 0 of 30 | yes |

Claude Haiku 5.5 failed this test in round one and was not asked again.

**Pairs: which would you rather play again?** "Mended" is the left name in each row.

| Pair | Pairs for the mended maker | Votes | Chance |
| --- | --- | --- | --- |
| crypt: mended against before | **11 of 12** | 32 of 36 | 0.006 |
| crypt against the fresh agent's floor | **12 of 12** | 31 of 36 | under 0.001 |
| crypt against rot.js Digger | **12 of 12** | 35 of 36 | under 0.001 |
| crypt against the first agent's floor (round one: 0 of 8) | 8 of 12 | 27 of 36 | 0.39 |
| platform starter: mended against before | **12 of 12** | 36 of 36 | under 0.001 |
| platform starter against the fresh agent's stage | **12 of 12** | 36 of 36 | under 0.001 |
| platform starter against the first agent's stage (round one: 1 of 8) | **12 of 12** | 36 of 36 | under 0.001 |
| ridge: mended against before | **12 of 12** | 36 of 36 | under 0.001 |
| ridge against the fresh agent's stage | **12 of 12** | 36 of 36 | under 0.001 |
| ridge against the first agent's stage (round one: 1 of 6) | 6 of 6 | 18 of 18 | 0.03 |
| cave: mended against before | 6 of 6 | 18 of 18 | 0.03 |
| cave against rot.js Cellular (round one: 2 of 6) | 5 of 6 | 14 of 18 | 0.22 |
| rogue starter: mended against before | 5 of 6 | 14 of 18 | 0.22 |
| rogue starter against the fresh agent's floor | 6 of 6 | 15 of 18 | 0.03 |
| isle: mended against before | 6 of 6 | 18 of 18 | 0.03 |

The left picture was chosen in 220 of 432 votes: no pull to one side. No judge preferred the other side in any row; the nearest is Fable with 3 of 6 for the old rogue starter. How sure they were when they chose the mended one (1 a coin toss, 3 clearly), on average: 2.9 for the isle, 1.9 to 2.3 for the stages, 1.6 to 2.2 for floors and caves.

Reasons given for the mended levels: a loop and side ways with chests, halls of different shapes, water and rubble (floors); an upper way, hollow rocks with coins, more foes and changes of height (stages). SuperTux was left out this time: the bench's reader loses too much of it to be fair.

**Sense**, 1 (nonsense) to 5 (everything has a reason), six levels a maker, three judges, 18 judgements each.

| Maker | Sense | Faults named that are not taste |
| --- | --- | --- |
| Rogue starter, mended | 4.5 | none |
| Fresh agent, floors | 4.4 | none |
| Isle, mended | 4.2 | parts of the island with nothing, in 6 |
| Crypt, mended | 4.1 | a wing behind the one-way door that leads nowhere, in 4; empty rooms in 1 |
| Cave, mended | 3.9 | goal near the start in 1, an empty hall in 1 |
| Crypt, before | 3.7 | empty parts in 9 |
| rot.js Digger | 3.6 | empty in 4, others in 3 |
| Cave, before | 3.2 | empty in 7, others in 6 |
| Platform starter, mended | 3.8 | two foes over the only landing between two pits, in 1 |
| Ridge, mended | 3.7 | none |
| Fresh agent, stages | 3.7 | none |
| Platform starter, before | 3.4 | empty in 1 |
| Ridge, before | 3.4 | others in 5 |

One thing here is against Bones: for plain sense the fresh agent's floors (4.4) still stand above the mended crypt (4.1), though the judges would rather play the crypt.

**The oatmeal test.** As in round one the finder (Opus) found 10 of 10 by the writer's sentences for all three mended texts, so finding says nothing with model judges. What is left is the mark "how alike", 1 (ten places) to 5 (ten bowls of the same), now from two writers (Sonnet, Fable):

| Maker | Alike | In their words |
| --- | --- | --- |
| Crypt, before | 4, 4 | "plain boxy rooms on straight corridors with the same key closet" |
| Crypt, mended | **3, 3** | "the same recipe ... but water, rubble, pillared halls, round caverns and where start and goal lie give most of them a face of their own" |
| Fresh agent, floors | 4, 4 | |
| Platform starter, before | 4, 4 | |
| Platform starter, mended | 4, 4 | "the same kit of hanging pyramids, curled nooks, plank bridges, thorn beds and slits, merely shuffled" |
| Ridge, before | 4, 5 | "every stretch of every level repeats the same thorn notch" |
| Ridge, mended | 4, 4 | "the same handful of set pieces ... returns in every level in a slightly different order" |
| Fresh agent, stages | 3, 4 | |

So the crypt gained a step, and the stages did not: they repeat less inside one stage, but one stage is still much like the next.

## What is open, worst first
"Line" is a line of `engine/gen/texts.blood` unless a file is named. Gain is what the numbers and the judges' reasons point to; effort is my guess.

| # | Fault or gap | How often | Picture | File and line | Cure | Gain against effort |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | **Stages: long level ground where nothing is asked.** Foes stand on it, but the bench's hero only walks | platform starter: a run of 30 columns or more in 97 of 300 stages, the longest 61; ridge: in 21 of 300. Named by judges on the mended side in 58 of 108 lines for the starter and 39 of 90 for the ridge | ![](levels-2/open-platform-flat.png) | `games/start_platform/assets/ridge.level`: the level pieces and the lines `place foe beetle … flat>=7` (259 to 261); RIDGE line 292 | no flat piece longer than about 14 columns; a step, a gap or coins on an arc where a foe stands alone on the flat | middle to high: the starter is the first stage a user sees; an hour. `level many` is silent on it: it speaks only when more than a third of the seeds show a run of over 24 columns, and it takes a foe standing near for something happening (`engine/gen/dull.blood` lines 38 and 82) |
| 2 | **Stages are alike from seed to seed.** The same set pieces come in every stage: the way is told to pass `sight, rest, sight` | alike 4 of 5 from both writers, for starter and ridge, as before the mending. Every ridge takes 26.8 to 27.6 s | sheet above | RIDGE line 156 (`way … via=sight,rest,sight`), the pieces from line 204; the starter's text alike | more pieces `for=sight`, of which a stage shows two or three; a `pick length` short, middle, long | middle; half a day |
| 3 | **Cave and isle: the short way passes most of what was made.** The goal is seldom far, and nothing sends the player round | cave: the way meets one foe or none in 50 of 300, and 2 of 14 foes in the middle; isle: one or none in 35 of 300, 3 of 10. Named by judges in 23 of 54 lines ("the way to the goal skips most of the map") | ![](levels-2/open-cave-short.png) | CAVE lines 317 to 322 (the ways; the text has no `prove way>=`); ISLE line 402 (`prove way>=45`) | a `prove way>=` for the cave; the goal behind the lake or the cavern; or a key in a crystal room, as the crypt has | middle; an hour |
| 4 | **Crypt and rogue starter: long bare corridors.** The map is now filled to its rim, and the corridors grew with it | 40 steps or more with nothing near in 51 of 300 crypts (before: 83) and 30 of 300 rogue floors. Named by judges in 64 of 180 lines. The first agent still wins 4 of 12 pairs | ![](levels-2/open-crypt-corridor.png) | CRYPT line 60 (`join corridor`), `games/start_rogue/assets/crypt.level` | a torch, a niche or a rat every so many steps of corridor (`place … on=corridor apart=`), or rooms laid closer | middle; an hour if `place` can aim at corridors, else the maker |
| 5 | **Isle: the road still breaks** | no unbroken road from start to goal in 102 of 300 | sheet above | ISLE line 393 (`join path`), `engine/gen/build.blood` | draw the path through the places, not up to their boxes | low to middle; half a day |
| 6 | **Foes in a heap** | two foes within two cells of each other: ridge in 166 of 300 stages, starter in 124 of 300 (before: 0 and 13). One judge found two over the only landing between two pits (1 stage of 6) | ![](levels-2/open-ridge-pits.png) | RIDGE lines 291 and 293 (`place foe … each … on=f`, `on=w`); the starter's lines 258, 262, 263 | `apart=3` on the `each` lines; no `w` mark over a landing of two cells | low to middle; minutes |
| 7 | **Crypt: a wing behind the one-way door.** Rooms that end at a door one cannot pass from that side, with a foe and no chest | named by one judge in 3 of 6 crypts; not counted over all seeds | | CRYPT, the lines of the loop and its one-way door | a chest in that wing, or the door the other way | low; minutes |
| 8 | **Cave: small leftovers** | cells nobody reaches in 2 of 300; a loop left out in 3 of 300; no loop in 1 | | CAVE line 322 (`loop way -> goal … if=warren`), `engine/gen/fill.blood` | close what nobody reaches; `rooms=0..` so that a loop without room is not a note | low; an hour |

**Before 0.9 goes out:** nothing must. If an hour is to be had, numbers 1 and 6 are worth it, since they are in the starter a new user plays first and cost a few lines of text. **Can wait:** 2, 3, 4, 5, 7, 8.

## Matters of taste, named as such
- A third of the foes' spots on the ridge lie on or beside a thorn cell (448 of 3,359, in 224 of 300 stages). The piece `dell` means it so ("foes do not get out of it"). Judges called it pointless in 5 of 90 lines.
- The mended stages are larger (216 x 34 and 220 x 32 against 190 x 26 for the rivals, who were asked for that size). The judges were told that size is no merit, and 2 of 198 reasons speak of size or length; but a larger picture may still please more.
- The isle's villages hold nothing to take in 145 of 300; houses are drawn there.

## What was not tested, and what is weak
- **No person played.** All of "judges" is three language models reading pictures, and all three are kin to the agents that wrote the rivals.
- **The stage rivals are weak ground for "beside whom":** two agents and nothing by hand. No free generator of stages ran. The rivals were asked for a weaker hero's stage of 190 x 26.
- **The fresh agent may be weaker than the first.** Its floors are less different from seed to seed (nearest 57 % against 70 %), and the first agent does better against the mended crypt than the fresh one.
- rot.js still gives layouts only; foes and chests in them are the bench's doing.
- **Not judged blind:** farm (counted only), SuperTux and NetHack (left out), the `drawn` text, texts changed by `--pick`.
- **A wrong word to the judges, in both rounds:** the pictures of the ridge said "stronger hero: steps of 5, gaps of 7". `level many` says the ridge's hero gets up steps of 3 cells and over gaps of 4. So the ridges are easier than the judges were told. No judge called a ridge unwinnable, and the planted stages were none of the ridge's; what it did to the votes I cannot say.
- **Not run:** `level check` on the mended texts; BSP, Edgar, wave function collapse, Spelunky's way.
- **Not done:** whether skill pays and whether a second go differs (it needs play), foes that move, time.
- The count of foes "over a landing" could not be made honestly: the bench does not know which foes fly. One judge's sighting stands alone.
- The extra kit against the first agent was added after the first answers were in, because the fresh agent lost every pair. Its levels were taken in the order of the seeds like all others.
- Small slips of the judges: most listed their folder once and so saw that other answer files existed; none opened them, they say. One mended a line of its own JSON.

## Costs
23 sessions of judges and 1 of the rival maker, never more than three at once: Sonnet 5.6 eight, Opus 5.6 seven, Fable 5.2 eight and the maker. Together they read about 900 pictures. As before the harness gave me no count of tokens, so **I cannot say what share of the weekly allowance it was**; whoever can read the account should look.

## The page for people
```sh
OLD_DUMP=… sh tools/research/levels/run2.sh   # once: makes the levels (see the top of that file)
node tools/research/levels/page/serve.mjs     # prints its address; Ctrl-C stops it
```
Two levels, A and B; play both, then say which one again. Now 90 pairs with old, mended and rivals mixed: mended against before for all six texts, against both agents, against rot.js. Sides are thrown, and who made what is shown only after the answer. Keyboard and touch. It listens on one private address of the machine and turns away callers from elsewhere. Answers: `tools/research/levels/page/answers.jsonl`, one line each, with the makers' names ("bones new: crypt", "bones old: crypt", "agent2-floor" …). The page itself is unchanged since round one, where it was tried at desk and phone size; this time only its pairs were made, and it was **not started**.
