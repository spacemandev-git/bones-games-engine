# The Beacons

Dusk on a highland coast. A keeper in a hooded cloak climbs from tower to tower and lights five beacons. Every fire lights the
land around it and wakes something: gulls, the lamps of a village, boats, ponies, and at last answers from far away.
Touch nothing and the keeper walks alone. Nothing can be lost.

**Play.** WASD, arrows, left stick or a thumb on the left walk (a gentle push strolls, a full one jogs); Shift, a trigger or a wide pull run. Drag, right stick or a thumb on
the right look. Walk up to a tower to light it. M or the button turns the sound off.

## What it costs

- 1.5 MB compressed, nothing else to load.
- In Chromium the loading picture shows after 0.6 s and the world stands after 3.3 s, built in 13 steps, one a frame.
- Script: 3 ms a frame at rest. GPU at 1920x1080 on an M4 Max: opaque 2.4 to 4.4 ms, late 1.5 to 2.2, clouds 0.5 to 1.0,
  post up to 0.6. The resolution gives way when a frame takes longer than 11 ms.

## Text recipes

- `things.blood`: `TOWER`, `RUNES`, `TORCH`, `COTTAGE`, `WINDOWS`, `BOAT`, `LANTERN` for `model`.
- `keeper.blood`: `KEEPER` for `cast`; the cloak is one woven cloth, pinned to head and chest, that cannot rise over the shoulders.
- `fires.blood`: `TORCH_FIRE`, `BEACON_FIRE`, `FAR_FIRE` for `vfx`.
- `land.blood` is a formula for heights that `terrain` paints; `words.blood` holds the song and every sound.

For pictures: `LIT=0..5` starts with that many fires, `WARP=seconds` lets time pass first, `YAW`, `PITCH` and `FAR` place the camera.
