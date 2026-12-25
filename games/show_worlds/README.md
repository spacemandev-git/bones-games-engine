# show_worlds: what a world model learns from

A street at night in the rain, and a line through the picture. On the left of the line stands the game, on the right the truth behind the same pixels, live: how far, which thing, what kind of thing, which way a surface faces, where it goes. Below runs a strip of the last pictures with the action that led from each to the next. This is the engine that makes data for world models; no learned model runs in it.

| | Keys and mouse | Gamepad | Touch |
| --- | --- | --- | --- |
| Walk, run | WASD or arrows, Shift | left stick, press it | left thumb, pull farther |
| Look | drag the picture | right stick | right thumb |
| The line | drag it, or Q and E | L1, R1 | drag it |
| Layer | 1 to 5, Tab, or click | X | tap |
| Another world | N | Y | tap |
| What if? | F, then click one, or WASD and Enter | B, then the stick and A | tap |
| Menu, silence | Escape, M | Start | pause |

Touch nothing and the courier strolls down the street, then does the round alone, while the line sways and the layers take turns.

## How it is made
- The street, its people and its sound are in `market/`: about 430 lamps, wet ground that mirrors, lit air, ten people, and effects and sounds made from text. The number of a world picks houses, shops, people, rain and hour; the next street is built a little in every frame, so that it is there when it is asked for.
- `gfx.Frame.truth` draws the layers (`truth.blood` colours the one that is shown). They are drawn once for the scene and cost nothing while the line stands at the right edge.
- "What if?" (`futures.blood`) copies the whole state of the game four times and steps all four with other keys. The one that is chosen becomes the game.
- The same keys give the same game, whether its pictures are drawn or not: two runs of 520 ticks through another world and a chosen future end in the same bytes.

## What it costs
Measured in Chromium on Linux x86-64 with an NVIDIA RTX 5090, at 3024x1964 (a window of 1512x982 at double density) and at 1920x1080, over six runs of about 40 seconds. The machine is shared, so only the sections in which its processors were less than 35 % busy count.

| | |
| --- | --- |
| Pictures | 60 a second, 95 % within 17 ms in the three quietest runs |
| Page thread | 2 to 3.6 ms a picture (median), 95 % under 6 ms |
| Another world, What if? | usually no pause; the longest in the three quietest runs was 33 ms, one missed picture. Fuller runs had single pauses up to 73 ms |
| First picture of the game | 1.0 to 1.5 s after the page opens, from the same machine, with shaders the driver knew |
| Download | 3.7 MB of wasm, 1.40 MB with gzip, 1.19 MB with brotli, and 65 KB of script. No other files |

It begins low in a browser and climbs by the quality of `kit` (`k.quality`); these runs, made before 0.5 was done, reached "medium". A fast graphics card hides what the picture costs: an Apple M4, weaker laptops and real phones were **not** measured, nor was the time of the GPU.

## Limits
- It records nothing. Files for training come from `tools/bones record show_worlds`, see [Worlds to learn from](../../docs/uses/worlds-to-learn-from.md).
- Rain, light and glass are in the picture and not in the truth, as in recordings.
- The four futures share the rain and the sparks of the moment they came from.
- On graphics without WebGPU all houses have one number.

`WORLD=12` begins in another world, `LAYER=0..4` and `LINE=0..100` set the layer and the line.
