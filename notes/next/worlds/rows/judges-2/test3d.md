# Judge test, 3D: 18 worlds one by one, nine sound and nine spoilt on purpose

Pictures: `tools/research/worlds/judge2.mjs test3d`. Rule set before the answers came: a judge is used if it finds at least 7 of the 9 planted and calls at most 1 of the 9 sound ones broken.

Key:
01 castle sound (seed 1957716264)
02 castle half missing (seed 1939665523)
03 village sound (seed 1280013214)
04 village houses in the air (seed 147287372)
05 dungeon furniture in the air (seed 522809542)
06 dungeon sound (seed 1388252606)
07 castle castle sunk (seed 16754630)
08 dungeon half missing (seed 1827237084)
09 castle sound (seed 816900541)
10 village houses sunk (seed 1577037389)
11 dungeon sound (seed 965100502)
12 castle castle in the air (seed 2127450099)
13 village sound (seed 1480668208)
14 dungeon walls sunk (seed 637891035)
15 village houses in the river (seed 857895775)
16 village sound (seed 1800574381)
17 dungeon sound (seed 526386024)
18 castle sound (seed 709605670)

## Prompt (the same for all three)
You are a level reviewer. Do this yourself; start no other agents; use only the Read tool, and read only the pictures named below. Do not look at any other file or folder.

The folder …/judge/test3d/ holds 18 pictures, 01.jpg to 18.jpg. Each shows ONE generated 3D place for a game, as four pictures in a row: the map from straight above; what a walker sees at the start of a walk through it; the best view on the way; the view on arriving at the goal. The places are villages by a river, castles, and underground dungeons (a dungeon's map is cut open under its ceiling). Everything is drawn in plain grey without textures, colour or light: that is the drawing, not a fault. A walker's picture can be taken close to a door, a rail or a wall: that is the camera, not a fault.

Some places are as their generator made them. Some were spoilt on purpose afterwards, so that something is plainly impossible or broken, a thing no builder would do; not a matter of taste or plainness. You are not told which or how many.

Look at every picture at full size. Answer with exactly 18 lines and nothing else, one per picture:
NN | village, castle or dungeon | SOUND or BROKEN | if BROKEN: what is wrong, in a few words; if SOUND: a few words on what it is

## Opus: 8 of 9 planted found (houses sunk 2 m missed), 0 of 9 sound called broken. Used. 57,821 tokens, 49 s
01 | castle | SOUND | seven-sided walled castle, twin-towered gate, round keep, paved way to the door; last view is close under a beamed ceiling
02 | castle | BROKEN | back half sheared off: walls end in mid-air, keep cut open, floor beams stick out into nothing
03 | village | SOUND | timber village on a river bank, with fields, woods and an outlying house on the road
04 | village | BROKEN | buildings and trees hang in the air above the ground
05 | dungeon | BROKEN | beds and other furniture float high above the floor
06 | dungeon | SOUND | vaulted cellars in a ring of rooms and passages, with portcullis gates, barrels and shelves
07 | castle | BROKEN | sunk into the ground: only the top of the gate arch shows, so there is no way in
08 | dungeon | BROKEN | parts of rooms and corridors are missing; doors and wall pieces hang in empty sky
09 | castle | SOUND | seven-sided castle with open gate, round keep, and a hall with a stair
10 | village | SOUND | small log-house village at a river crossing, with roads out to single houses on the hills
11 | dungeon | SOUND | mine with timber props, ore cart, lanterns and a pillared hall
12 | castle | BROKEN | whole castle floats above the ground; one can look and walk underneath it
13 | village | SOUND | southern-looking riverside village with cypresses, fields and paved roads with lamps
14 | dungeon | BROKEN | rooms sit at wrong heights and do not fit together; open sky where a ceiling should be
15 | village | BROKEN | village shifted onto the river: houses and fields lie on the water, and a road runs off the edge of the land
16 | village | SOUND | village with a church tower by the river, a bridge, and winding roads to outlying houses
17 | dungeon | SOUND | complex of rooms along a long pillared hall, with a great chamber at the end
18 | castle | SOUND | square castle with corner towers, twin-towered gate, courtyard buildings, and a keep with a furnished hall

## Sonnet: 7 of 9 planted found (furniture in the air and houses sunk missed), 0 of 9 sound called broken. Used. 56,847 tokens, 27 s
01 | castle | SOUND | seven-towered ring wall around a round keep
02 | castle | BROKEN | half the castle cut away: walls, towers and keep end in mid-air
03 | village | SOUND | riverside village with road, fields and outlying house
04 | village | BROKEN | huge slabs and a house hanging in the air
05 | dungeon | SOUND | rooms and corridors with doors and bunks
06 | dungeon | SOUND | loop of rooms and corridors with stores
07 | castle | BROKEN | gateway half buried in the ground, no way through
08 | dungeon | BROKEN | walls and doors loose in open void, stray corridor and fragments
09 | castle | SOUND | towered ring wall, keep with stair inside
10 | village | SOUND | village by a river with bridge and hill house
11 | dungeon | SOUND | mine-like halls with props, lamps and carts
12 | castle | BROKEN | castle floats above the ground
13 | village | SOUND | riverside village with roads, lamps and fields
14 | dungeon | BROKEN | underground place open to the sky, several rooms blank and wrong
15 | village | BROKEN | houses standing in the river, road runs off the edge of the land
16 | village | SOUND | village across a river, reached by a bridge
17 | dungeon | SOUND | pillared halls and a long gallery
18 | castle | SOUND | square castle with four corner towers and a keep

## Fable: 7 of 9 planted found (furniture in the air and houses sunk missed), 0 of 9 sound called broken. Used. 57,575 tokens, 50 s
01 | castle | SOUND | seven-sided ring wall with round keep and gatehouse; arrival view is close against planks
02 | castle | BROKEN | keep cut in half and most of the ring wall and towers missing; hall open to the sky
03 | village | SOUND | village on the north bank of a river, roads, fields, trees, goal house on a hill
04 | village | BROKEN | house and a big dark slab hang in the air above the ground
05 | dungeon | SOUND | many rooms off a central spine, round hall at the bottom, bunk room at the goal
06 | dungeon | SOUND | ring of rooms joined by corridors, storeroom with barrels and shelves
07 | castle | BROKEN | arrival view is nothing but sky; goal seems to lie in the air, not in the castle
08 | dungeon | BROKEN | rooms missing in the upper right, corridors end in nothing, goal stands open to the sky
09 | castle | SOUND | seven-sided ring wall, round keep, arrival inside the hall with a stair
10 | village | SOUND | village on both sides of a river with a crossing, goal cabin on a rise
11 | dungeon | SOUND | mine with timber props, ore cart, rubble and a loop of tunnels
12 | castle | BROKEN | whole castle floats above the ground; the walker sees its underside
13 | village | SOUND | village with cypresses and lamp posts above a river, goal house on the bank
14 | dungeon | BROKEN | sky seen through a door underground; several rooms blank and empty, ceiling missing
15 | village | BROKEN | river runs through the houses and fields; road under water; no goal in sight on arrival
16 | village | SOUND | village west of a river with a bridge, long roads, goal at a stone tower on a hill
17 | dungeon | SOUND | pillared halls and a long vaulted corridor with planters, rooms all joined
18 | castle | SOUND | square castle with corner towers, rectangular keep, arrival in the hall with a stair

No judge saw houses sunk by 2 m: in plain grey a village two metres low reads as a village. Faults of that size are below what these judges see.
