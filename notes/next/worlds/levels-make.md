# The 2D levels made worth playing (28 December 2026)

What the maker did with the list in [levels.md](levels.md). The maker drew these pictures and read these numbers; whether the levels are liked is for the judge to say, in a second round.

## Counted
The judge's own counting (`tools/research/levels/count.mjs`, a row for each level in `rows/levels-make`), 300 seeds of each text that nobody had used: the first 8 bytes of the SHA-256 of `bones levels-make 0.9 proof seed N`, N from 0 to 299. While the work went on, only 60 other seeds were looked at (`… looking seed N`). "Old" is the text and the maker of 0.8. Three numbers are the middle and, in brackets, the tenth and the ninetieth of a hundred. All 4200 levels can be won.

| From above | crypt | rogue starter | cave | isle | farm |
| --- | --- | --- | --- | --- | --- |
| ways round, old | 1 (1..1) | 1 (1..1) | 1 (1..1) | 6 | 10 |
| new | 2 (1..2) | 1 (1..2) | 2 (1..3) | 8 | 11 |
| levels whose way meets no foe, old → new | 2 → 0 | 0 → 0 | 300 → 9 | 232 → 0 | peaceful |
| levels with a side way that has nothing in it | 254 → 28 | 58 → 6 | 136 → 65 | 38 → 50 | 288 → 281 |
| levels with ground nobody can reach | 0 → 0 | 0 → 0 | 0 → 1 | 139 → 0 | 300 → 0 |
| steps to the goal, old | 72 (59..84) | 56 (47..70) | 57 (46..67) | 31 (23..40) | 80 |
| new | 93 (66..118) | 83 (64..106) | 57 (42..81) | 59 (47..76) | 74 |
| longest stretch of nothing, old | 28 (10..59) | 24 (9..48) | 58 (47..68) | 14 (7..27) | 62 |
| new | 27 (16..49) | 22 (13..40) | 18 (10..27) | 23 (11..44) | 60 |
| how far the nearest other seed is | 0.53 → 0.71 | 0.51 → 0.71 | 0.53 → 0.71 | 0.27 → 0.41 | 0.24 → 0.24 |
| fields of the range that 300 seeds reach | 41 → 43 | 39 → 35 | 10 → 29 | 4 → 16 | 26 → 32 |

| From the side | platform starter | ridge |
| --- | --- | --- |
| columns that ask nothing | 55 % → 43 % | 42 % → 37 % |
| longest run of them | 28 (18..41) → 26 (14..39) | 24 (16..30) → 19 (11..29) |
| the same without coins either | 19 (10..27) → 14 (10..21) | 17 (13..24) → 11 (8..14) |
| columns with a high and a low way | 10 % → 20 % | 11 % → 18 % |
| rows between the lowest and the highest place of the way | 6 → 15 | 9 → 15 |
| pictures that come again in the same stage | 45 % → 14 % | 77 % → 13 % |
| in the next seed | 57 % → 32 % | 85 % → 42 % |
| how far the nearest other seed is | 0.50 → 0.63 | 0.30 → 0.59 |
| fields of the range | 18 → 45 | 10 → 26 |

## Seen
Old above, new below, the first six (from the side two) of the 300 seeds: ![](levels-make/crypt.png) ![](levels-make/rogue.png) ![](levels-make/cave.png) ![](levels-make/isle.png) ![](levels-make/farm.png) ![](levels-make/platform.png) ![](levels-make/ridge.png)

## Not better, and why
- **Isle: longer stretches of nothing** (14 → 23 steps). The way is twice as long now, for the places lie apart.
- **Side ways with nothing in them** are left in one cave of five and one isle of six. They are no end rooms, which all have their thing, but dents and beaches beside the way.
- **Farm:** the way is still two thirds meadow. It is a farm: there is nothing to meet, and its text says so by having no `place foe`. Seeds lie no farther apart: the yard, the lawn and the gate are fixed by the designer.
- **Platform starter: the longest run without a jump or a foe** hardly moved. What is left are the bell and the foot of a cliff, meant as rests; with coins counted it fell from 19 to 14.
- **No new sorts of play**: no secret walls, no lifts, no ladders. The judge's pairs against drawn games may still be lost by that.
