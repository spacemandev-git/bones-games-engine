# starter

An evening walk along a path through an autumn valley. Seven stone lanterns stand beside it. A sleeping one glimmers and rings softly from afar. Come within four metres and it wakes, with sparks, a bell and a little more music. After the seventh a light runs back along the path, fountains of sparks rise at every lantern, the camera shows the valley and dusk falls. There is nothing to lose.

WASD or arrow keys, Shift to run, drag to look, M for silence. Left stick and right stick, or two thumbs on a touch screen. Escape, Start, another window or the button on a touch screen pauses.

## Text recipes

It is also the template: `tools/bones new NAME` copies this folder. `starter.blood` is the game, `feast.blood` its end, `recipes.blood` holds the texts for the lantern (`model`) and its lights (`vfx`). Land, sky, trees and steering come from [`engine/stage`](../../engine/stage/README.md).

## Numbers

1920x1080 on an NVIDIA RTX 5090, a lantern burning: 0.72 ms of GPU time for all timed passes, of that 0.36 for everything solid, 0.12 for clouds, 0.08 for shadows, 0.01 for sparks. In Chromium 1.1 ms of script for a picture (median). The build for browsers is 2.8 MB, 1.1 MB with gzip. There the first picture came after 3 to 5 seconds, the trees within two more.
