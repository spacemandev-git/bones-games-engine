# The dullness of the 2D levels, mended

28 December 2026, branch `v09/levels-mend`, after [levels-2.md](levels-2.md): its numbers 1, 3, 4, 6 and 7. Numbers 2, 5 and 8 are untouched.

**All 1,800 levels of six texts on unused seeds are won, by the engine's proof and by the bench's players, and the starter's long bare ground is gone: 1 of 300 stages where 92 had it.**

## Seeds
The first 8 bytes of sha256("bones levels-mend 0.9 WORD seed N"), N = 0..299. WORD `work` was looked at while texts were changed; `proof` was opened once, when they were done. The test of our own checker then found the cave dull (long walks with the key), so the cave changed once more and was proved on `third`. None of the 900 is in the bench's two lists.

## Before and after, 300 unused seeds each
Middle, with the tenth and the ninetieth of a hundred in brackets. The bench's own counting where not said otherwise.

| | Before | After |
| --- | --- | --- |
| Platform starter: 30 columns or more where nothing is asked | 92 | **1** (the longest: 73, now 30) |
| the longest such run, columns | 25 (15..41) | 13 (10..21) |
| two foes within two cells | 95 | **0** |
| a foe over ground of two cells or less | 57 | **0** |
| Ridge: 30 columns or more | 12 | **0** |
| two foes within two cells | 167 | 17 (a bat that a storm brings, beside a crab) |
| a foe over ground of two cells or less | 300 | **0** |
| Crypt: a one-way door whose blocked side has nothing to take (own count) | 300 | **0** |
| 40 steps or more with nothing near | 74 | **7** |
| Rogue starter: the same blocked side | 194 | **0** |
| 40 steps or more with nothing near | 28 | 28 |
| Cave (`third`): the way that wins meets one foe or none | 59 | **13** |
| its length, steps | 58 (42..80) | 119 (79..186) |
| of all foes, met on it | 17 % | 27 % |
| 40 steps or more with nothing near | 1 | 5 |
| Isle: the way that wins meets one foe or none | 43 | **2** |
| its length, steps | 59 (49..76) | 97 (72..126) |
| of all foes, met on it | 27 % | 40 % |

## What was done
- **Stages.** A stone, a step or a pit in the pieces that were flat (`bell`, `rest`, `meadow`, `burrow`, `under`, `balcony`, `drop`); two narrow pieces, `stile` and `rut`, that fit where nothing else does; narrower secrets. `apart=4` on the lines of foes. In the maker: `each` keeps `apart=`, and under a side way on planks, where 14 to 22 columns were bare, there is a dip of one cell.
- **Floors.** `via=cache` on each one-way loop: a room with a chest before the shut door. In `crypt` the corridors have a kind of their own (`join corridor kind=_`), so `place loot coin 4..7 in=passage apart=9` aims at them.
- **Cave and isle.** The goal is locked, its key lies in a crystal room or a camp. A least length alone (`prove way>=60`, `70`) was tried: up to 251 of 300 seeds needed a second try, loops were lost, and the way still passed no more of what there is. The isle's tower has a wall with one gate.
- **The checker.** `level many` names level ground of more than 24 columns where one only walks past foes, when more than a third of the seeds have it. It names the old starter (64 of 100) and none of the texts as they are now.

## Open
- **Rats in corridors want the maker changed**: `Maker.would_do` in `engine/gen/place.blood` keeps every foe out of the cells of a way (`foe && m.g.way[k]`), since one would have to beat it in a pass one cell wide. A line whose `in=` names the corridor's kind could be let through where the corridor is two wide.
- The rogue starter's game knows no small thing to lay into a corridor (an unknown name counts as a key), so its corridors are as bare as before. A coin needs three lines in `games/start_rogue/rules.blood` and a picture.
- In the rogue starter foes of different names still stand together in 181 of 300 floors: `apart=` counts one name only.
- No judge and no person has compared these levels with those before.

## Sheets
The first six unused seeds of each text, old on the left, new on the right, with the way that wins: [platform](levels-mend/platform.png), [ridge](levels-mend/ridge.png), [crypt](levels-mend/crypt.png), [rogue](levels-mend/rogue.png), [cave](levels-mend/cave.png), [isle](levels-mend/isle.png).
The texts in `tools/research/levels/recipes/` are copies of the new ones; those that `levels-2.md` judged are at commit `edafbdf5f`.
