# World building in 0.9: is what comes out any good?

28 December 2026. Wanted by the user: "I want to do a bunch of testing on what type of procedural generation we get and then test it against. Does it make sense, is it fun, is it interesting, is it novel, etc."

## What is known
Bones makes levels in 2D (`gen`: crypt, cave, farm, isle, ridge, from above and from the side) and worlds in 3D (`terrain`, `worlds` with islands and endless land, `dungeon`, `town`, `city`, `floorplan`, `pieces`, `foliage`, rules in `scene`). How each works, what others do and what players complain about: [procgen-ways](procgen-ways.md) with its folder, [procgen-2d](procgen-2d.md), [procgen-3d](procgen-3d.md); decisions: [procgen-plan](procgen-plan.md), which hold.
**Tested so far: that it can be won, and that it is the same everywhere. Never tested: whether it is worth playing.** For 3D no tool even shows many seeds beside each other.

## The four questions, and how each is answered
| | By counting | By looking and playing |
| --- | --- | --- |
| **Does it make sense?** | everything reachable by `nav` and by a body in `phys`; no river uphill, door into a wall, road too steep, house in the water, tree in the air or on the road, stair to nowhere, room without a use; rates out of hundreds of seeds | a viewer who is told only "a village by a river" names what is wrong |
| **Is it interesting?** | choices on the way: loops, side ways, secrets, sights, how far between two things that differ; a curve of tension | storyboards of a real playthrough; what would you do next, and why? |
| **Is it novel?** | how far seeds and recipes lie apart in several measures (the range a generator covers), how soon it repeats itself, the same piece within sight | **the oatmeal test**: a viewer sees one level, then must find it again among ten of the same recipe; can they, and by what? Describe each in one sentence: how many sentences differ? |
| **Is it fun?** | does skill pay, does danger matter, how long is nothing going on, is a second go different | blind pairs: which of the two would you rather play again? In the end **people** answer this; see below |

**Held against others:** the same task done by hand (a sound level drawn by a person, freely licensed), by well-known free generators run here (rooms and mazes, BSP, Edgar, wave function collapse, Spelunky's way; licences read first, nothing of theirs committed) and by what an agent writes without Bones. Pictures from published games may be looked at, never kept in the repository.

**The judges are tested first.** Planted bad levels (rooms shuffled, everything in one corridor, loot at random, the same room ten times, a foe at the door) and sound ones go in between, unmarked. A judge who does not find the bad ones, or calls sound ones bad, is not used for that question. The play critic of December found every planted fault and *also* two in sound games. A judge never sees who made what, and never judges what it made or mended itself. Every pair is shown both ways round.

**Fun needs people.** A judge that is a language model only stands in. So one of the results is a small page that runs on this network only: two levels, play both for a minute or two, which one again? The user and whoever they ask can use it; it keeps the answers. Until then the reports say "judges prefer", never "is fun".

## Work
| Branch | What |
| --- | --- |
| `v09/levels-judge` | 2D: `gen` and the starters `rogue`, `platform`, `side`, `tiles` |
| `v09/worlds-judge` | 3D: land, islands, endless land, dungeons, villages, castles, cities, pieces, places by rule |
| `v09/worlds-make` | after the first round of both: mends and makes tools. The only one who changes the makers |

The first round ends with a list: fault or gap, how often of how many seeds, picture, which maker, what would mend it, gain against effort. Then `v09/worlds-make` begins, and the judges judge again blind, old against new.

**Tools wanted in any case**, for people and models who build worlds: one command that shows many seeds of *any* maker beside each other with what failed and how much they differ (`bones level many` does it for 2D), and one that walks a 3D world and says in words what is wrong and what is dull.

## Rules
No language model while a game runs. Same bits everywhere. At most 90 kB packed for `gen`; nothing for games that make no worlds. Rows, prompts, answers, failures and costs are kept: the user will publish a report. Seeds are drawn before looking, and never picked for beauty.
