# The trailer

About four minutes in five sections, 1920x1080 and 2560x1440, 60 frames a second. Every picture is a frame of a game, demo or tool of this repository, every sound comes from `engine/mixer`. `tools/trailer.sh` films, scores and cuts it from source.

## Treatment

The film asks one question, **"What do you want to make?"**, gives five answers, and asks again.

**Opening.** Out of a cloud into the light, then one picture for each kind of use, a beat or two each. Black, a caret, the question.

Every section has two or three pictures that breathe. Between them every feature is seen once, for a beat or two or four, with its name small at the foot.

**1 Games in 3D.** Low through a canyon. Then somebody types *alpine valley with a lake and snowy peaks*: bare land, rain cuts valleys into it, snow and woods settle. Four hours and weathers in four beats, water in three shapes, a forest. *River village with a chapel*: houses rise street by street. A drawing becomes a house, a street wakes in the rain. A fire is described, turns blue, turns into a storm of sparks, and a keeper lights a beacon. A wall, a chest, sunlight let into a room, marks and a lamp on a wet street, cars, a boat, a plane, cloth, fluids, a tower that breaks, ten thousand walkers, a camera that pulls its focus, a word spoken, the music itself. People in any style; one is knocked down and gets up. Heroes and beasts end it.

**2 Games in 2D.** A platformer, a flight, a crypt, a town, a game of clicks. The engine plays a level by itself and ticks what it reaches; then a player finishes the same level, and its beacon burns. The tester played with `CALM=1`, as its report says: glooms hurt it but take no heart, for it is no fighter.

**3 Worlds for many.** A market at dusk, a trade, one world in a window and in a browser, a circle of stones built together, a server that stops and comes back with everything in its place, a match of two, a friend who is invited. The lanterns are lit, and the camera rises until the whole square is in the picture, with the number of simulated players that were connected.

**4 Worlds to learn from.** One world in a hundred variants, the layers of one picture, actions and rewards, one moment with eight futures, the same seed twice, the few lines that read it all. Then who lives and works there: players that test, a bench, and residents who remember.

**5 Worlds that others change.** One game. A graft is switched on, and the world is another; then a second one; then one typed line gives a game its weather. At last everything at once.

**Close.** One flight in a native window and in a browser. Down from orbit to a coast, without a cut. A drop falls. The name, what it is, and the question again.

## Rules

- 100 beats a minute: a beat is 36 frames, a bar 144. Every cut is on a beat; sections start on bars. `games/trailer/cut.txt` is the list, `games/trailer/shots` holds a file for each picture.
- Every section opens the same way: its number and name, large, at the same place, typed over its first moving picture, with the same struck chord. Then a small mark stays in the upper left: five strokes, one lit, and the name, in the colour of the section. Only these five lines are large. Every section ends on its strongest picture.
- The words are those of the page: Games in 3D, Games in 2D, Worlds for many, Worlds to learn from, Worlds that others change. The names of features are two to five words, small at the foot (`name` in the cut, filmed in one take, `names`). No claim that a package README does not make, no number that was not measured; players that were programs are called simulated.
- A shot is filmed at a fixed step, eight pictures averaged into each frame, with the shutter open for half of it. Nothing depends on the clock. `games/film/film.blood` does this for any demo, `tools/film.sh NAME` runs it, `tools/film-web.mjs` does the same in a browser.
- For all pictures: no black, empty or half-loaded frames, nothing that flickers, the subject clear at the size of a phone. The words stand in the lower left (from 5 % of the width, 80 to 91 % of the height), the mark in the upper left corner: keep both calm. In the first picture of a section nothing decides itself in the first three seconds.
- What is shown is what the engine does with exactly those words.
- Neighbouring shots differ in scale, and keep the direction of motion or answer it.

## Sound

Music and sound are one piece, written to the cut in `games/trailer_score`, each passage tied to its picture. The orchestra has the first section, small synthetic voices in double time the second, plucked strings with a lilt the third, glass the fourth, and in the fifth a plain tune changes its players with every switch. Target -14 LUFS, true peak under -1 dB.
