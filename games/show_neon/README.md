# show_neon: a night market in the rain

A narrow street of a city that does not exist, at night. A courier carries three parcels to three dark shops. Each delivery wakes a shop: its sign spits sparks, signs of light fly up, its lamps change the colour of the street, and a fish of light starts to swim above the road. After the third one a great fish swims down the whole street.

- Walk: WASD, the arrow keys, a gamepad stick, or a finger on the left half of the screen.
- Look: hold the mouse button and move, the right stick, or a finger on the right half.
- Run: Shift or Space, a gamepad trigger, or pull the finger farther. M is silence.
- Touch nothing and the courier does the round alone.

## What it shows
- About 370 lamps in every frame (lanterns, signs, umbrellas, drones, a train, parcels), all clustered, four with shadows.
- A mirrored picture of the street for puddles and wet asphalt; people are found in the picture itself, along the mirrored ray.
- Air that is lit by every lamp: haze, steam from the pots and the grates, light cones.
- One bounce of light, taken from a coarse map of the lamps (20 x 12 x 96). It is an approximation, not the `gi` package, and does not know about walls.
- Rain, drops from the awnings, splashes and rings; the script of the signs, 64 letters that mean nothing, drawn by code.
- Ten complete people from `anim`, with coats, a helmet, umbrellas, and a cook who stirs.

## Text recipes
All made from text, in `play.blood`: the effects `steam`, `ignite`, `call` and `spit` (package `vfx`), and the sounds "bright electric spark zap with short echo", "huge soft magic powerup with long echo", "tiny electric spark", "low distant wind", a rain preset and footsteps on asphalt (package `mixer`).

## What it costs
COSTS

## Limits
- The faces are simple, and hands do not close around what they hold.
- Lamps without shadows shine a little through walls.
- Characters are missing from the mirror when they are outside the picture.

`AT=20` starts 20 seconds into the tour, `EYE=x,y,z,tx,ty,tz` fixes the camera, `TIMES=1` prints the cost, `WAIT=1` shows the loading picture without a window.
