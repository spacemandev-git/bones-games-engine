# show_isle

Floating islands over a sea of clouds, in flat facets. A day passes in four and a half minutes, each hour with its own hand-picked palette.
Run, jump and glide from isle to isle, ring the four bells and gather the lights: flowers open around a bell that has rung, the mill turns
faster, villagers wave, and after the fourth paper lanterns rise. Nothing can be lost: the clouds throw you back.

| | Keyboard and mouse | Touch | Gamepad |
| --- | --- | --- | --- |
| Run | W A S D or arrows | drag on the left half | left stick |
| Look | drag; wheel for distance | drag on the right half | right stick |
| Jump, glide | Space; hold it in the air | tap on the right half; tap and hold | A; hold |
| Ring a bell | walk up to it; E rings it again | walk up to it | X |
| Next hour | T | tap the top right corner | Y |
| Sound | starts with the first click, M turns it off | starts with the first touch | |

Until the first input the camera tours the islands.

## The recipe
All shapes, people, movements, sounds and colours come from the code in this folder; there are no asset files. Three texts carry the look:
- "Every triangle has one normal and one colour. Light is worked out per corner, the sun per face; the pixel only adds shadow."
- "Each hour names its colours: sun, shadow, sky, haze, cloud. Shadows are never grey: they take the violet, blue or green of the hour."
- "Everyone has something to do: selling, sweeping, hanging washing, fishing, herding, waiting for a friend."

## What it costs
650 KB compressed, one draw call per shape, no textures of its own, no late pass, the sky captured only when the hour has moved on.
On the machine it was built on (a desktop NVIDIA GPU) 1920x1080 takes 1.3 to 1.8 ms of GPU time, day or night, and about 1 ms of script time.
Up to 410,000 triangles stand in the world; far grass is thinned. Resolution follows the measured time.

Limits: villagers walk set paths, the glider has one speed, and the people have no fingers.
Settings: `HOUR=0..1`, `CAM=ex,ey,ez,tx,ty,tz`, `HERO=x,y,z,yaw`, `RUNG=1` (flowers open) or `RUNG=4` (lanterns too).
