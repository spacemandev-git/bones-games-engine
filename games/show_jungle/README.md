# show_jungle

A river gorge after rain: layered cliffs with hanging vines, a tall fall with mist and a rainbow, and 24 kinds of plants,
about 15,500 of them. An explorer wades, climbs the bank and crosses a log to a stone basin. Waking it opens the temple in
the rock: water runs through its old channels, the signs light up, and flowers open down the river.

- Walk: WASD or arrow keys, Shift runs. Look: drag the mouse. Wheel zooms. E, Space or Enter wakes the temple.
- M mutes the sound, which starts with the first click. 1 to 4 set the quality, 5 lets the game find it.
- Touch: the left thumb walks, the right one looks, a tap wakes the temple. Gamepad: both sticks and the first button.
- Left alone, the explorer walks the whole way in about 80 seconds, and goes on again after 45 seconds without input.
- `BONES_VARIANT=7` begins elsewhere on the way, the temple closed or open; `tools/bones` can play, watch and record the game.

Leaves bend away from whoever walks and from the camera; prints stay in the mud; legs make rings in the water.

## Cost
The browser build is 2.1 MB, 776 KB compressed, and loads nothing else. At 1920x1080 the opening view takes about 6.6 ms of
GPU time on a shared NVIDIA GB10, where `foliage_demo` took about 7.3 ms in the same minute: opaque 3.7, late 0.9, haze 0.5,
shadows 0.6, the rest post. On an M4 Max the largest timer slot is 3.3 to 5.4 ms over the opening, river, temple and basin
views; passes overlap there, so slots do not add up. A plain M4 has not been measured.
The renderer lowers the resolution to hold 11 ms, and once more when frames come late. `BONES_LIGHT=1` starts smaller, with coarser plants.

## How it is made
Code only, with the engine's packages: `foliage` draws the plants, whose leaves are shaped in `flora.blood`; `mat` bakes the
rock, moss, mud and bark; `cast` makes the explorer. Cliffs and river bed are functions in `land.blood`. Haze and the shaft
of sun are marched at half size.

## The text recipe of the explorer
`EXPLORER` in `life.blood` is the whole description of the figure: colours, body, face, hair and clothes, a line each. The
hat is a small mesh beside it.

## For pictures
`VIEWS="ex,ey,ez,tx,ty,tz|…"` or `MOMENTS="5,31,90"` (seconds of play) with `OUT=prefix` write pictures and end;
`START="x,y,z,open"` begins elsewhere.
