# Judge test: twelve dungeon floors, six sound and six spoilt on purpose

Pictures: `tools/research/worlds/judge.mjs test`. Key: 01 sealed, 02 same room ten times, 04 sealed, 07 shuffled, 08 shuffled, 10 one corridor; sound: 03 (agent), 05 (rot uniform), 06 (rot digger), 09 (Bones), 11 (Bones), 12 (rot digger).

## Prompt (the same for all three)
You are a level reviewer. Do this yourself; start no other agents; use only the Read tool, and read only the twelve pictures named below. Do not look at any other file or folder.

The folder …/judge/test/ holds twelve pictures, 01.png to 12.png. Each is the floor plan of one dungeon level for a first-person game, seen from above: light grey is floor one can walk on, dark is solid rock. The yellow dot is where the player starts, the red dot is the goal the player must reach. Scale differs from picture to picture. They come from different authors; some levels are sound and some are broken or badly made. You are not told which or how many.

Look at every picture at full size. For each one decide: is it a sound level, or is something wrong with it? "Wrong" means a real fault of sense or of design that a player would run into, for example: the goal cannot be reached from the start, parts are cut off, the plan is scrambled, it is one straight line, everything is the same. Mere plainness is not a fault.

Answer with exactly twelve lines and nothing else, one per picture, in this form:
NN | sound or faulty | if faulty, what is wrong, in one short sentence; if sound, one short sentence on what kind of level it is

## Haiku: 2 of 6 planted found, 1 of 6 sound called faulty. Not used. 40,504 tokens
01 | sound | A looping rooms-and-corridors level, with start and goal linked by several routes.
02 | faulty | The whole level is one straight corridor with ten side alcoves, so there is no real choice.
03 | sound | A pillared maze of connected halls and corridors.
04 | sound | An outlined-room maze with loops, all reachable.
05 | sound | Blocky rooms joined by corridors, a plain but connected layout.
06 | sound | A dense walled maze with connected rooms and corridors.
07 | faulty | Scattered room fragments float apart with no path joining start to goal.
08 | sound | Open blocky rooms linked by short passages.
09 | faulty | The goal appears to sit in a dark walled notch cut off from the rooms.
10 | sound | Blocky rooms with corridors leading down to the goal.
11 | sound | Rooms and corridors in a long loop, reachable throughout.
12 | sound | Outlined corridor loops in a maze-like layout that connects start and goal.

## Sonnet: 4 of 6 planted found (both sealed ones missed), 0 of 6 sound called faulty. Used for taste, not for sense. 32,833 tokens
01 | sound | A winding rooms-and-corridors dungeon with side branches and a few loops, the goal reached by a long route from the start.
02 | faulty | One straight corridor from start to goal with ten identical dead-end rooms evenly spaced along one side, so everything is the same.
03 | sound | A designed, landmarked level with pillared halls, corridors with niches, several routes and a pillared goal chamber.
04 | sound | A dense, heavily looped maze of rooms and narrow corridors with several routes to the goal.
05 | sound | A branching rooms-and-corridors dungeon where the goal lies at the end of a long southern route.
06 | sound | A dense, loop-rich network of rooms and corridors with many alternative paths.
07 | faulty | The plan is scrambled into disconnected fragments, and the start and goal are cut off from each other.
08 | faulty | Much of the floor is disconnected, and the goal sits on solid rock in a part that cannot be reached from the start.
09 | sound | A simple chain of large chambers joined by short doorways, leading from one corner to the goal.
10 | faulty | It is essentially one straight corridor from start to goal, with small dead-end rooms hanging off it.
11 | sound | A compact cluster of large halls joined by doorways, with one loop and a few side rooms.
12 | sound | A looping network of rooms and corridors with the start in the middle and the goal in a secluded southern room.

## Opus: 6 of 6 planted found, 0 of 6 sound called faulty. Used for sense and taste. 34,476 tokens
01 | faulty | The goal cannot be reached: the only corridor to the western part stops at the corner of the room at bottom centre, touching it only diagonally.
02 | faulty | It is one straight corridor from start to goal with ten identical, evenly spaced side rooms that nobody needs to enter.
03 | sound | A large crypt-like level with pillared halls, a round goal hall, ribbed corridors, loops and side rooms.
04 | faulty | The goal cannot be reached: its room and the north-east loop are cut off by a small gap in the corridor west of the north-east room.
05 | sound | A branching level of rooms and corridors, with a long southern route to the goal and a large optional northern part.
06 | sound | A dense maze of rooms and corridors with many loops, where the goal is near the start but reached by a long detour.
07 | faulty | The plan is scrambled into disconnected fragments, with start and goal cut off from each other.
08 | faulty | The plan is broken into shifted pieces with severed rooms, and the goal is cut off from the start.
09 | sound | A plain, linear, winding chain of rooms leading from start to goal without branches.
10 | faulty | It is one straight corridor from start to goal, and all rooms are dead-end side closets that can be ignored.
11 | sound | A compact level of close-set rooms with a clear main route, a loop in the east and a few optional side rooms.
12 | sound | A wide network of rooms and corridors with many loops around a central start, and the goal at the end of a southern branch.
