# crag

A ring of old stones on a high place at low sun, everything in flat facets, and a fight in it: one hero with a sword against an
armoured beast that bites and brings its tail down. Both sides can win. The same set is the stage of five takes of the trailer.

| | Keyboard and mouse | Touch | Gamepad |
| --- | --- | --- | --- |
| Walk, run | W A S D or arrows, Shift | left thumb, all the way out runs | left stick, right trigger |
| Strike | left button or F | sword | X |
| Leap and strike, counts three | right button or E | bolt | Y |
| Roll, cannot be hit | Space | shield | A |
| Look | mouse; turns to the beast by itself | by itself | right stick |

Roll aside when the tail goes up: it follows you for 0.6 s and falls at 0.96 s. The beast has 14 plates, you have 5 hearts.

## The takes
`TAKE=heroes|fight|wings|spirit|looks` plays one instead of the game; `tools/film.sh f_heroes f_fight f_wings f_spirit f_looks` films them.
- `takes.blood` holds the choreography as text: where the hips go, which foot stands where from when to when, pose words, the way of the
  weapon. `role.blood` plays it, and feet never slide unless told to. In `fight` the leap is rehearsed first and moved until
  the blade lies on the plate at 2.4 s: 0.14 mm off. The worst standing foot is 43 mm from its place, as it leaves for the leap.
- `looks.blood` is one walk by six people in step, a foot landing on every beat of 0.6 s, of whom one is seen at a time: low-poly, painted,
  detailed, then other hair, other clothes, another face. Only the words of the recipe differ.

## What it costs
1.35 MB compressed for the browser, no asset files. The game at 1920x1080 on an M4 Max, `BONES_TIMES=1`, other programs running: 2.0 ms of
GPU time at least, 2.5 ms in the middle.

`BOT=1` plays by itself and wins after 21 s with one heart left; who does nothing loses after 17 s. Ticks are fixed, so both repeat exactly.
Limits: the armoured beast, the feathered one and the spirit are simple figures of this folder. The beast does not go round stones.
