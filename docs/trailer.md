# The trailer

Two minutes and fourteen seconds, 3840x2160, 30 frames a second. Every picture is a frame of a game or demo in `games/`, every sound comes from `engine/mixer`. `KIND=4k tools/trailer.sh` films, scores and cuts it from source, on a machine with a 24 GB GPU; without `KIND` it makes 1920x1080.

## Treatment

**World.** Low over the tops of the clouds, then blind inside one. On the sixth beat we break out above a sea of cloud with a thunderhead against the sun, and the first chord lands. From here the camera only moves forward: a fjord, a glider among floating isles, a forest, a ranger on the path into an autumn valley, a beach, a gale, a village in the sky, a jungle fall.

**Words.** Everything stops. Black, a caret, somebody types a sentence: *alpine valley with a lake and snowy peaks*. On the beat, that valley. The next sentence is typed over it: a village at sunrise. Then a recipe runs down the screen and a treasure chest grows beside it line by line, fills with coins and opens; a lantern and a camera were made the same way. A neon sign bursts alive, and it starts the third act.

**Life and motion.** Full drums, a cut a bar: a courier runs, seven friends wake, a feast, a street in the rain, ten thousand people with lanterns, a knight among pigeons, a temple, a car in the snow. Then things give way: a tower falls on the beat, a beacon catches fire, a window wakes, a gate bursts, a lantern bursts into gold.

**Craft and play.** The drums thin out. A fox and a witch look at us. How it is made: a ruin, and the clusters of triangles it is drawn from; materials; light under a pergola. Two small games, an interface, one match seen from two machines, one flight that crosses from a native window into a browser.

**Finale.** The neon city from above, five beacons burning along the coast. Four pictures, one a beat. A drop falls. The name.

## Rules

- 100 beats a minute: a beat is 18 frames, a bar 72. Every cut is on a beat; acts start on bars. `games/trailer/cut.txt` is the list, `games/trailer/shots` holds a file for each picture.
- A shot is filmed at a fixed step, eight pictures (in 4K sixteen) averaged into each frame. Nothing depends on the clock. `games/film/film.blood` does this for any demo, `tools/film.sh NAME` runs it, `tools/film-web.mjs` does the same in a browser.
- For 4K the camera is calm, the shutter short (0.3 of a frame), and every picture is judged at full size.
- Neighbouring shots differ in scale, and keep the direction of motion or answer it.
- Words are few and true. No claim that a package README does not make.

## Sound

Music and sound are one piece, written to the cut in `games/trailer_score`. Pads and wind under World, a single pulse and typing under Words, all of the band in Life and motion, half of it in Craft and play, then everything, and a long tail. Target -14 LUFS, true peak under -1 dB.
