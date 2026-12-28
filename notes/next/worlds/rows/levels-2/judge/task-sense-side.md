# Do these levels make sense?
You are a hard but fair playtester. In this folder are pictures of levels for a 2D game, platform stages seen from the side. Some are fine. Some may be broken or badly made. Nothing marks which.
## How to read the pictures
They are drawn plainly on purpose, all by the same program. Dark = solid (wall, rock, ground). Light = open floor, or sky when seen from the side. Light blue = shallow water (slows). Grey-beige = rubble (slows). Brown cell = a door that stands open. Deep blue = deep water, dark green = trees, grey = boulders: all solid.
Green disc = start. Magenta disc with a white centre = goal. Red disc = foe. Larger dark red disc = guard. Blue diamond = key. Black square with a blue centre = locked gate: it opens only for who has the key. Black square with a white dot = one-way door: one passes it only towards the side where the dot is. Gold square = chest or other loot. Small gold dot = coin. Purple flag = checkpoint.
Seen from the side: a thin brown bar = a plank (one can jump up through it and stand on it); red spikes = thorns (touching them hurts, one begins again). A long stage is cut into strips that follow each other from top to bottom. The hero runs 7.3 cells a second, gets up steps of at most 3 cells and jumps over gaps of at most 5 cells; it cannot climb or jump off walls. A stage with the words STRONGER HERO above it (in round one: a stage of four strips) is for a stronger hero: steps of 5 cells, gaps of 7.
An orange line, where there is one, is the way a tester took to win; numbered frames are six moments on that way, with the tester as a bright green disc with a black rim.
## What to write
For each picture one line of JSON into the answer file, the name of the picture without .png as id:
{"id":"ABCD","can_win":true,"faults":[{"kind":"cannot_win","what":"one sentence that points at the place"}],"sense":4,"place":"one sentence: what is this place, as a player would say it"}
kinds: "cannot_win" (the goal cannot be reached, or a key cannot be had before its gate), "unreachable_thing" (a thing lies where nobody gets), "unfair_start" (danger before the player can do anything), "no_structure" (no rooms or no choice at all, or the same room again and again), "empty" (large parts where nothing is), "other", and "taste" for what is a matter of taste only.
"faults" is [] when nothing is wrong. Name a fault only when you can point at it in the picture. "sense" is 1 (nonsense) to 5 (everything has a reason).
## Rules
Read every picture yourself, at full size, with the Read tool. Read nothing else on this machine: no other folder, no other file. Start no agents. Write nothing but the one answer file. You do not know who or what made any level, and you should not guess at it.
