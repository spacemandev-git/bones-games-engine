# crag

A ring of old stones on a high place at low sun, everything in flat facets, and a fight in it: one hero with a sword against the
thornback of `cast`, which strikes with its claws and brings its tail down. Both sides can win. The same set is the stage of five takes of the trailer.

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
  the blade lies on the plate at 2.4 s: 0.14 mm off; a twin of the beast plays the seconds before to show where that plate will be. The worst standing foot is 46 mm from its place, as it leaves for the leap.
- `looks.blood` is one walk by four people in step, a foot landing on every beat of 0.6 s, of whom one is seen at a time: low-poly, painted,
  in wool, in polished armour. Only the words of the recipe differ; from the wool on the lens opens and a lamp comes close.

## What it costs
1.17 MB for the browser with brotli, no asset files. The game at 1920x1080 on an M4 Max, `BONES_TIMES=1`: 1.6 ms of GPU time at least;
2.6 to 5.6 ms in the middle of three runs, on a machine that other programs kept busy.

`BOT=1` plays by itself and wins after 16 s with two hearts left; who does nothing loses after 18 s. Ticks are fixed, so both repeat exactly.
Limits: the spirit is a figure of this folder alone, without a skeleton: its robe, cape and sleeves are nets of cloth set anew every tick (`spirit.blood`). Claws and legs of the beast do not push the hero, only its body does. The beast does not go round stones.
