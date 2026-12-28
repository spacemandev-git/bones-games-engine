# Two level generators, half an hour

Write two procedural level generators in plain Node.js (no packages, no network), one file each, in this folder. You have 30 minutes of work in all; stop then and say what is unfinished. Do not look at any other folder on this machine and do not use any game engine or library: this is a test of what you write by yourself.

## 1. `floor.mjs`: a dungeon floor seen from above
`node floor.mjs SEED` prints one JSON object. SEED is a decimal number of up to 20 digits (treat it as a string or BigInt); the same seed must give the same level.

The wish, as a game designer would put it: one floor of a crypt for a roguelike, 64 x 40 cells. Stairs up (start) and stairs down (goal). A main way of 5 to 7 rooms from start to goal, a second way round of 3 to 5 rooms so that there is a loop, 2 or 3 side branches that end in a treasure room. The room of the goal is behind a locked gate; its key lies in one of the treasure rooms. 4 to 8 rats in rooms on the way, none close to the start; one guard in the goal room; 3 chests; 8 to 14 torches on walls. Sometimes part of the floor is flooded (shallow water that slows) or strewn with rubble. It must be winnable: key reachable before the gate, everything reachable.

## 2. `stage.mjs`: a platform stage seen from the side
`node stage.mjs SEED` prints one JSON object, 190 x 26 cells, row 0 at the top. The hero runs 7.3 cells a second, gets up steps of at most 3 cells and jumps over gaps of at most 5 cells (level ground to level ground); it cannot jump off walls or climb. Start at the left, goal at the right. Ground with gaps, steps, hills, planks one can jump up through, thorns that hurt in pits and on the ground, rests between the tests, getting harder and easing off in waves. 20 to 35 coins, mostly along the arcs of jumps; 3 to 6 foes on flat ground, none near the start; 1 or 2 secret places off the way with a gem. It must be winnable without being hurt.

## Output format (both)
```
{ "view": "top" or "side", "w": 64, "h": 40,
  "rows": ["####…", …],            // h strings of w letters
  "start": [x, y], "goal": [x, y],  // cells; from the side: the cell the hero stands in (ground is below it)
  "things": [["foe", x, y], ["guard", x, y], ["key", x, y], ["gate", x, y], ["loot", x, y], ["coin", x, y], ["light", x, y]] }
```
Letters: `#` solid (wall, ground), `.` open (floor, air), `~` shallow water (slow), `,` rubble (slow), `+` a door (open to walk through; a locked one is also listed as "gate"), `=` plank (side view: holds from above only), `^` thorns (hurt). Nothing else. x grows to the right, y downwards.

When done, run each with seeds 1 to 200 to see that none throws, and end with a short note: what you built, how you know the levels can be won, what is weak, and how many minutes you used.
