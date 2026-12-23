# The trailer

Two minutes and fourteen seconds, 1920x1080, 30 frames a second. Every picture is a frame of a demo in `games/`, every sound comes from `engine/mixer`. `tools/trailer.sh` films, scores and cuts it from source.

## Treatment

**World.** Low over the tops of the clouds, then blind inside one. On the sixth beat we break out above a sea of cloud with a thunderhead against the sun, and the first chord lands. From here the camera only moves forward, and each cut keeps its speed: a fjord with the sun on the water, a forest from the air, then inside it, a meadow, a beach, a storm. People have been here: a timber street, then a palace that floats. Light goes from gold through storm to clear.

**Words.** Everything stops. Black, a caret, somebody types a sentence: *alpine valley with a lake and snowy peaks*. On the beat, that valley. The next sentence is typed over it: a village. Then a recipe runs down the screen and a windmill grows beside it line by line; the doors open on a room of thirty things made the same way. The last sentence is an explosion, and it starts the third act.

**Life and motion.** Full drums, a cut a bar, motion that runs across the frame: a runner and a dog, horses, a dance, a market, ten thousand walkers, a city, a race, a boat, a plane. Then things break: the ball hits on the beat. Cloth, water, honey, lava, fire.

**Craft and play.** The drums thin out. A furry creature looks at us. How it is made: rocks, and the clusters they are made of; light bouncing in a room; materials. Two small games, an interface, one match seen from two machines, one scene in a window and in a browser.

**Finale.** The city falls from dusk into night. Eight pictures, one a beat. Above the clouds again, higher than we began. The name.

## Rules

- 100 beats a minute: a beat is 18 frames, a bar 72. Every cut is on a beat; acts start on bars. `games/trailer/cut.txt` is the list, `games/trailer/shots` holds a file for each picture.
- A shot is filmed at a fixed step, eight pictures averaged into each frame with the shutter open for half of it. Nothing depends on the clock. `games/film/film.blood` does this for any demo, `tools/film.sh NAME` runs it, `tools/film-web.mjs` does the same in a browser.
- Neighbouring shots differ in scale, and keep the direction of motion or answer it.
- Words are few and true. No claim that a package README does not make.

## Sound

Music and sound are one piece, written to the cut in `games/trailer_score`. Pads and wind under World, a single pulse and typing under Words, all of the band in Life and motion, half of it in Craft and play, then everything, and a long tail. Target -14 LUFS, true peak under -1 dB.
