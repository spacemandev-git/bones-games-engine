# One sentence for each level
In this folder are ten levels that one level generator made from ten seeds. A friend will later get the same ten pictures under other names and in another order, and must find each one by your sentence alone.
## How to read the pictures
They are drawn plainly on purpose, all by the same program. Dark = solid (wall, rock, ground). Light = open floor, or sky when seen from the side. Light blue = shallow water (slows). Grey-beige = rubble (slows). Brown cell = a door that stands open. Deep blue = deep water, dark green = trees, grey = boulders: all solid.
Green disc = start. Magenta disc with a white centre = goal. Red disc = foe. Larger dark red disc = guard. Blue diamond = key. Black square with a blue centre = locked gate: it opens only for who has the key. Black square with a white dot = one-way door: one passes it only towards the side where the dot is. Gold square = chest or other loot. Small gold dot = coin. Purple flag = checkpoint.
Seen from the side: a thin brown bar = a plank (one can jump up through it and stand on it); red spikes = thorns (touching them hurts, one begins again). A long stage is cut into strips that follow each other from top to bottom. The hero runs 7.3 cells a second, gets up steps of at most 3 cells and jumps over gaps of at most 5 cells; it cannot climb or jump off walls. A stage with the words STRONGER HERO above it (in round one: a stage of four strips) is for a stronger hero: steps of 5 cells, gaps of 7.
An orange line, where there is one, is the way a tester took to win; numbered frames are six moments on that way, with the tester as a bright green disc with a black rim.
## What to write
For each picture one line of JSON into the answer file, the name of the picture without .png as id:
{"id":"ABCD","sentence":"what a player would remember of this level and not of the other nine"}
Write as a player remembers a place ("the one with the lake between start and key"), not as a surveyor: no counting of cells, no coordinates, no "third room from the left". Then add one last line: {"id":"ALL","alike":3,"why":"one sentence"} where "alike" is 1 (ten different places) to 5 (ten bowls of the same oatmeal).
## Rules
Read every picture yourself, at full size, with the Read tool. Read nothing else on this machine: no other folder, no other file. Start no agents. Write nothing but the one answer file. You do not know who or what made any level, and you should not guess at it.
