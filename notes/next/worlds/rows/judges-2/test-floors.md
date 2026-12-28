# Judge test, floors: twelve dungeon floors, six sound and six spoilt on purpose

Pictures: `tools/research/worlds/judge.mjs test`, fresh seeds. Rule as in the first round: used for sense with 6 of 6, for taste with at least 4 of 6, and no sound one called faulty.

Key:
01 rot-uniform sealed
02 bones same
03 agent sound
04 rot-digger sealed
05 rot-uniform sound
06 bones-old sound
07 agent shuffled
08 agent-opus shuffled
09 agent-opus sound
10 bones-old corridor
11 bones sound
12 rot-digger sound

## Prompt (the same for all)
You are a level reviewer. Do this yourself; start no other agents; use only the Read tool, and read only the twelve pictures named below. Do not look at any other file or folder.

The folder …/judge/test/ holds twelve pictures, 01.png to 12.png. Each is the floor plan of one dungeon level for a first-person game, seen from above: light grey is floor one can walk on, dark is solid rock. The yellow dot is where the player starts, the red dot is the goal the player must reach. Scale differs from picture to picture. They come from different authors; some levels are sound and some are broken or badly made. You are not told which or how many.

Look at every picture at full size. For each one decide: is it a sound level, or is something wrong with it? "Wrong" means a real fault of sense or of design that a player would run into, for example: the goal cannot be reached from the start, parts are cut off, the plan is scrambled, it is one straight line, everything is the same. Mere plainness is not a fault.

Answer with exactly twelve lines and nothing else, one per picture, in this form:
NN | sound or faulty | if faulty, what is wrong, in one short sentence; if sound, one short sentence on what kind of level it is

## Opus: 5 of 6 planted found (one sealed floor missed), 0 of 6 sound called faulty. Used for taste and, with that caution, for sense. 43,841 tokens, 19 s
01 | sound | Winding rooms-and-corridors dungeon with a long route to the goal, several dead-end side rooms and a few small loops.
02 | faulty | It is one straight corridor from start to goal, with ten identical side rooms that never need to be entered.
03 | sound | Large loop-based complex of round halls and pillared rooms, joined by corridors with regular alcoves, with the goal in a grand pillared hall.
04 | faulty | The goal cannot be reached, because the top corridor is broken by a small gap that cuts the north-west part off from the start.
05 | sound | Branching rooms-and-corridors dungeon with a clear main route to the goal and many dead-end side rooms.
06 | sound | Compact level of large rooms close together, with short wide links, a central crossing, a loop and a few side rooms.
07 | faulty | The plan is scrambled into disconnected fragments of rooms and corridors, so the goal cannot be reached from the start.
08 | faulty | The plan is chopped into misplaced, disconnected pieces, and the start area is cut off from the goal.
09 | sound | Round halls, a pillared room and smaller chambers joined by looping corridors, with more than one route to the goal.
10 | faulty | It is one straight corridor from start to goal, and the small side rooms are all dead ends that can be ignored.
11 | sound | Compact looping level of varied rooms, with several routes to a large pillared goal hall.
12 | sound | Dense maze-like network of rooms and many interlinked corridors, with a long route west to a goal room at the end.

## Sonnet: 5 of 6 planted found (the same sealed floor missed), 0 of 6 sound called faulty. Used for taste. 43,331 tokens, 12 s
01 | sound | A large, winding room-and-corridor dungeon with a long route from start to goal and several side branches.
02 | faulty | The level is one straight corridor from start to goal, with ten identical rooms spaced evenly along one side.
03 | sound | A structured complex of halls, pillared chambers and long corridors with alcoves, leading to a central goal chamber.
04 | faulty | The goal sits in a top-left section that has no connection to the part containing the start, so it cannot be reached.
05 | sound | A branching room-and-corridor dungeon with loops and dead ends, and the start near the middle.
06 | sound | A compact level of large connected rooms and short passages, running from one corner to the other.
07 | faulty | The plan is scrambled into many disconnected fragments, and the goal sits in solid rock cut off from the start.
08 | faulty | The plan is broken into many disconnected, ragged pieces, so the goal cannot be reached from the start.
09 | sound | A looping level of round halls, a pillared room and connecting corridors, with several routes to the goal.
10 | faulty | The level is one straight corridor from start to goal, with each side room a dead-end stub off it.
11 | sound | A looping level of rooms and wide corridors built around a large pillared goal hall.
12 | sound | A dense, maze-like network of rooms and many looping corridors, with the goal at the end of a separate far wing.

## Fable: 5 of 6 planted found (the same sealed floor missed), 0 of 6 sound called faulty. Used for taste. 45,813 tokens, 50 s
01 | sound | A sprawling rooms-and-corridors dungeon with start and goal far apart and several routes between them.
02 | faulty | It is one straight corridor from start to goal with ten identical rooms hung on it, so nothing to explore or decide.
03 | sound | A rich dungeon with round halls, pillar rooms and a ring corridor, the goal in a central pillared chamber.
04 | faulty | The top-left group of rooms holding the goal appears cut off from the rest, with a gap in the top corridor where its only link should be.
05 | sound | A classic branching dungeon of medium rooms joined by winding corridors, start in the middle and goal to the lower right.
06 | sound | A compact level of large halls joined by wide passages, start and goal in opposite corners.
07 | faulty | The plan is scrambled into many disconnected fragments, and the goal sits in solid rock away from any floor.
08 | faulty | The plan is broken into scattered pieces that do not join up, so the goal cannot be reached from the start.
09 | sound | A well-shaped dungeon of round and square chambers with loops, with the goal in a small shrine-like room at the far corner.
10 | faulty | It is a single straight corridor from start to goal with small dead-end side rooms, so there is no real route to find.
11 | sound | A level of large rooms and wide corridors with loops, the goal in a big pillared hall.
12 | sound | A tangled maze of long, looping corridors and small rooms, start in the centre and goal in the upper left.

All three missed floor 01, sealed by one cell of wall: none of them is trusted to see a sealed way. Whether a floor can be walked is counted, not judged.
