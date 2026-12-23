# show_neon: a night market in the rain

A narrow street of a city that does not exist, at night. A courier carries three parcels to three dark shops. Each delivery wakes a shop: its sign spits sparks, signs of light fly up, its lamps change the colour of the street, and a fish of light starts to swim above the road. After the third one a great fish swims down the whole street.

- Walk: WASD, the arrow keys, a gamepad stick, or a finger on the left half of the screen.
- Look: hold the mouse button and move, the right stick, or a finger on the right half.
- Run: Shift or Space, a gamepad trigger, or pull the finger farther. M is silence.
- The next dark shop has a blinking parcel and a thread of light over its door; an arrow at the edge points to it when it is out of the picture. The count is at the top left.
- Touch nothing and the courier does the round alone.

## What it shows
- About 430 lamps in every frame (lanterns, signs, umbrellas, drones, a train, parcels), all clustered, four with shadows.
- A mirrored picture of the street for puddles and wet asphalt; people are found in the picture itself, along the mirrored ray.
- Air that is lit by every lamp: haze, steam from the pots and the grates, light cones.
- One bounce of light, taken from a coarse map of the lamps (20 x 12 x 96). It is an approximation, not the `gi` package, and does not know about walls.
- Rain, drops from the awnings, splashes and rings; the script of the signs, 64 letters that mean nothing, drawn by code.
- Ten complete people from `anim`, with coats, a helmet, umbrellas, and a cook who stirs.

## Text recipes
All made from text, in `play.blood`: the effects `steam`, `ignite`, `call` and `spit` (package `vfx`), and the sounds "bright electric spark zap with short echo", "huge soft magic powerup with long echo", "tiny electric spark", "low distant wind", a rain preset and footsteps on asphalt (package `mixer`).

## What it costs
Measured on a shared Linux arm64 machine with an NVIDIA GPU, 1920x1080 at full resolution, 4x MSAA, 427 lamps, opening view, without the words on top. The GPU numbers are the lowest seen for each pass over 250 frames, in the quietest of four runs; the other three gave 4.7 to 6.2 ms.

| GPU pass | ms |
| --- | --- |
| Solid things | 2.63 |
| Wet ground, rain, signs, steam | 0.40 |
| Lit air | 0.33 |
| Exposure | 0.17 |
| Resolve | 0.14 |
| Mirrored street | 0.11 |
| Ambient occlusion | 0.11 |
| Lamp cells, tone, final, bloom, effects | 0.17 |
| **All** | **4.04** |

- An Apple M4 was not measured. At three times these numbers it needs about 12 ms, which is the whole budget; the resolution drops by itself when the GPU takes longer than 11 ms.
- Script: 1.2 to 3.3 ms a frame natively, 2.1 ms (median) in a browser.
- Street: 615,318 vertices, 593,254 triangles, built by code at the start in 0.4 to 1 s.
- Download: 2.04 MB of wasm, 0.80 MB with gzip. No other files.

## Limits
- The faces are simple, and hands do not close around what they hold.
- Lamps without shadows shine a little through walls.
- Characters are missing from the mirror when they are outside the picture.

`AT=20` starts 20 seconds into the tour, `EYE=x,y,z,tx,ty,tz` fixes the camera, `HUD=0` leaves out the words, `TIMES=1` prints the cost, `ROOFS=1` builds the roofs and blocks behind the street for pictures from above, `WAIT=1` shows the loading picture without a window.
