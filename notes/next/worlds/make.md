# Houses, villages and castles mended

28 December 2026, branch `v09/town-make` from `v09/worlds-judge`. What section 4 of [worlds.md](worlds.md) found in `town` and `foliage`, mended by the maker, counted with the judge's bench, which was not changed.

## Counts

100 single houses, 24 castles, 24 villages on seeds of their own: the first 31 bits of SHA-256 of `bones town make 0.9 / SET / MAKER / k`, plus one ([seeds.mjs](make/seeds.mjs)). Faults were sought on the set `try`, and three more came to light on `proof` and `last`, so those are not proof; `end` was drawn after all that. Rows: [end.txt](make/rows/end.txt).

| set `end` | 0.8 | now |
| --- | --- | --- |
| Houses: the body gets to the farthest room | 51 of 100 | 100 of 100 |
| Houses: rooms `nav` reaches | 216 of 322 | 319 of 320 |
| Castles: the body gets to the top room of the keep | 0 of 24 | 24 of 24 |
| Castles: rooms reached | 173 of 360 | 429 of 429 |
| Villages: the walk through the village | 21 of 24 | 24 of 24 |
| Villages: rooms reached (cells of 0.15 m) | 261 of 1,994 | 1,792 of 1,970 |
| Stairs steeper than 45 degrees, all three | 272 of 931 | 0 of 949 |

After that the castle with two walls and the one that comes to a point got more forms, and long roads places to rest at. So 24 castles and 24 villages were counted anew on the set `join`: castles 394 of 394 rooms (0.8: 184 of 360), the body on top of the keep in 24 of 24 (0 of 24); villages 1,758 of 1,895 rooms (264 of 1,923); stairs over 45 degrees 0 of 800 (182 of 799). Rows: [join.txt](make/rows/join.txt).

## What `tools/bones world many` says, seeds 1 to 24

| | 0.8 | now |
| --- | --- | --- |
| "river village with a chapel, an inn, a smithy and a market": rooms a body gets into | 1,630 of 2,172 | 2,117 of 2,117 |
| the same: stairs too steep, stairs with something in the way | 290 and 136 of 909 | none |
| the same: seeds with a place nobody gets to | 19 | none |
| the same: how alike two seeds are, in the middle | 59 | 49 |
| "stone castle": rooms | 290 of 360 | 404 of 404 |
| the same: seeds in which something is wrong | 24 | none |
| the same: how alike; different ones among 24 | 94; 1 | 63; 17 |
| "stone house": rooms | 69 of 83 | 76 of 76 |

It still names a road 0.47 m off the ground in 1 of 24 villages, and "one long way without anything on it" in 20 of 24: that is the road off the map, now 200 m long. It has trees, benches, carts and lamps, but the command counts houses, named places and slots only.

![Castles in the sheet of the command, 0.8 on the left, now on the right, seeds 1 to 24](make/many.jpg)

**4.6 is settled: it was mostly the houses.** Doors between rooms were 0.9 m wide with an open leaf in them, some landings too short to turn on, rails lay across the stair above, beds and tables cut rooms in two, and steep stairs shut the storeys above. `Kit.check` had passed it all, for it reckoned with a person 0.45 m wide who squeezes past; it now leaves room for a body of `phys`. The rest is the grid: with cells of 0.1 m `nav` and a body get into 1,074 of 1,075 rooms in twelve villages (six sentences, seeds 851 and 852), with 0.15 m a house that stands askew to the grid loses a few bedrooms.

A first count of mine was too kind: it took a room for reached when any spot of its floor was. One landing was enough. Now two thirds of the free floor have to be; that found shut-off bedrooms in 1 house of 20 and both chambers of every palace.

**A cottage with a gentle stair that lost its bedroom** (the open question of 4.2; looked at with seed 720587455, nordic, 35 degrees): a piece of furniture stood beside the rail at the head of the stair. The body came up, stood on a landing of 3 of the room's 78 spots and could not get past.

## The yards of castles, after the second round of the judge

100 castles, before and after, of the bench of the judge, unchanged. The seeds are new: the first 31 bits of SHA-256 of `bones town make 0.9 / yards-1 / castle / k`, plus one, k from 0 to 99. The plans were tried on another set, `yards-try`.

| of 100 castles | before | now |
| --- | --- | --- |
| a smithy; a barn | 44; 38 | 100; 100 |
| a well; a market stall | 55; 0 | 100; 100 (two stalls in 95) |
| top of the keep reached | 100 | 100 |
| rooms lost | 4 of 1,825 | 0 of 1,798 |
| castles with exactly the outline of another | 68 | 0 |
| pairs less than 0.15 apart | 1,694 of 4,950 | 980 of 4,950 |

Every castle still has a near twin in outline: six plans, and the measure counts the earth of the yard as built. Of 120 villages with a castle, 119 find room for it (before 120), for some castles are wider.

**Cells of `nav`.** `kit` baked every level with cells of 0.25 m. Rooms reached and time of the bake (12 seeds, 4 cores, other work on the machine), without and with `World.finer` of 3 where houses stand: an inn 27 and 74 of 74, 28 and 48 ms; four houses 61 and 141 of 141, 23 and 51 ms; a castle 97 and 209 of 209, 37 and 110 ms. With 2 instead of 3, 5 of the 74 and 5 of the 141 stay lost.

## Pictures

![Castles, 0.8 above, now below, the same seeds](make/castle.jpg)

![Villages, 0.8 above, now below, the same seeds](make/village.jpg)

## Left

- Villages at cells of 0.15 m: 178 of 1,970 rooms are lost, 140 of them bedrooms upstairs in houses that stand askew. `World.finer` where they stand is the way out; `kit` does it, `worlds` does not.
- 2 of 24 villages have a finding of `Town.check` (a road 0.4 to 0.6 m off the ground where two meet on a slope; the other, a lamp post on a bend, is mended since).
- 1 of 320 rooms of single houses: a hall whose table and open front door leave a gap one grid cell wide.
- No ladders: every stair found room for its length.
- Rounds with blind judges and pictures from a graphics card were not made here.
