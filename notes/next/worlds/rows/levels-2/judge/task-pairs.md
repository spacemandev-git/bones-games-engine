# Which of the two would you rather play again?
In this folder each picture shows two levels for the same kind of 2D game, A on the left and B on the right. Of each you see the whole map with the way a tester took to win, and below it six moments on that way. Imagine you have played both for two minutes.
## How to read the pictures
They are drawn plainly on purpose, all by the same program. Dark = solid (wall, rock, ground). Light = open floor, or sky when seen from the side. Light blue = shallow water (slows). Grey-beige = rubble (slows). Brown cell = a door that stands open. Deep blue = deep water, dark green = trees, grey = boulders: all solid.
Green disc = start. Magenta disc with a white centre = goal. Red disc = foe. Larger dark red disc = guard. Blue diamond = key. Black square with a blue centre = locked gate: it opens only for who has the key. Black square with a white dot = one-way door: one passes it only towards the side where the dot is. Gold square = chest or other loot. Small gold dot = coin. Purple flag = checkpoint.
Seen from the side: a thin brown bar = a plank (one can jump up through it and stand on it); red spikes = thorns (touching them hurts, one begins again). A long stage is cut into strips that follow each other from top to bottom. The hero runs 7.3 cells a second, gets up steps of at most 3 cells and jumps over gaps of at most 5 cells; it cannot climb or jump off walls. A stage with the words STRONGER HERO above it (in round one: a stage of four strips) is for a stronger hero: steps of 5 cells, gaps of 7.
An orange line, where there is one, is the way a tester took to win; numbered frames are six moments on that way, with the tester as a bright green disc with a black rim.
## What to write
For each picture one line of JSON into the answer file, the name of the picture without .png as id:
{"id":"ABCD","again":"A","sure":2,"why":"one sentence","more_to_find":"B","fault_A":"","fault_B":"a fault you can point at, or empty"}
"again": which one you would rather play again. "sure": 1 (a coin toss) to 3 (clearly). "more_to_find": which one has more worth exploring off the tester's way.
Judge the level, not the drawing: both are drawn by the same plain program. Size alone is no merit.
## Rules
Read every picture yourself, at full size, with the Read tool. Read nothing else on this machine: no other folder, no other file. Start no agents. Write nothing but the one answer file. You do not know who or what made any level, and you should not guess at it.
