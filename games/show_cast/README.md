# show_cast

Eight travellers round a fire in an old forest: ranger, fox, giant, explorer, knight, witch, lighthouse keeper and robot. The camera strolls from one to the next until you take over. Choose somebody, walk them about, let them wave, bow or dance, dye their clothes, look them in the eye. Four of the six lanterns are dark: walk up to one and it lights. Once all six burn, the company cheers. There is nothing to lose.

| | |
| --- | --- |
| Mouse | click somebody to choose, drag to turn, wheel to come closer |
| Keys | 1 to 8 or Q and E choose, WASD or arrows walk, Shift runs, Space jumps, F looks at the face, C next dye, V waves, R walks a lap, G or Esc shows everybody, M sound, H hides the words |
| Touch | tap somebody; left thumb low on the screen walks, a drag turns, two fingers come closer |
| Gamepad | left stick walks, right stick turns, triggers come closer, LB and RB choose, A jumps, X waves, Y face, B everybody, up next dye |

**Cost** at 1920x1080: script 2.9 ms a frame in Chromium (95 % under 4 ms), GPU 0.6 to 0.9 ms on an RTX 5090, 0.9 MB to load. Not measured on an M4 or a phone. `BONES_LIGHT=1` draws fewer pixels, triangles and shadows.

## Text recipes

The characters are text, one part a line, in [`engine/cast`](../../engine/cast/README.md). The explorer begins like this:

```
# A child with a big scarf, off to see what is behind the hill.
colours skin=#e0a47f eyes=#6e4a22 hair=#b4562a lips=#cf8068 main=#d9a23a second=#3f5468 scarf=#b8402f leather=#6e4526 trim=#8a5a24 metal=#c2a35c glow=#ffb347
body height=1.22 head=1.62 legs=0.86 chest=0.88 hips=0.98 limbs=0.98 hands=1.16 feet=1.24 neck=0.45 baby=1
face eye=1.52 nose=0.62 jaw=0.92 chin=0.6 cheeks=1.4 age=-0.4 lip=0.55 brow=0.75 lash=0.2 freckles=1.0 iris=1.12
hair long=0.11 full=0.020 flick=0.020 wide=0.0145 curl=0.25 part=-0.4 front=0.160
hands
coat of=wool color=main low=0.62 open=0.06 flare=0.34 ease=0.022 depth=0.018 pleats=10
trousers color=second ease=0.016 low=0.5
```

A new dye makes the same recipe again with one colour changed, over a few frames. The forest, the fire ring, the lanterns and the sky are code in `glade.blood`; the flames are the `campfire` recipe of `vfx`, the sounds are recipes of `mixer`.
