# Low Tide

Dawn on a northern shore. A ship's bells lie on the sea floor, dry for one low tide. Carry the five of them home to the frame on the quay before
the sea is back. Every bell you carry slows you, so choose: one long round, or several short ones. Water over the chest sweeps you
ashore and keeps one bell. At the end the bells you saved play the tune, with gaps where the others belong, and the lighthouse is lit.

**Play.** WASD, arrows, left stick or a thumb on the left walk; Shift, a trigger or a wide pull run. Drag, right stick or a thumb on the right look.
Walk over a bell to take it and under the frame to hang what you carry. M turns the sound off, Escape, Start or the button on a touch screen opens the pause menu, and Space starts again after the end.

## How it is made

- `rules.blood`: ground, tide, walking, bells. No window and no graphics, so `tools/bones test low_tide` plays whole rounds in a second.
- `recipes.blood`: every model as text for `model`, the wet sand as a surface shader for `mat`, the glimmer over a bell for `vfx`.
- `low_tide.blood`: keys, camera, sound, words and the order of a frame. The keeper is the `explorer` of `cast` in a yellow coat.
- **The tide** moves `sea.level` and calls `Water.set_ground` with a coarse map every 8 cm; the wet line on the sand is a parameter of its shader.
- **The start** makes one model a frame behind a picture of five bells, so something can be seen at once.
- The slipway widens towards the flats, so that a straight walk home from anywhere arrives.

## Settings

| | |
| --- | --- |
| `CALM=1` | the sea stays out, and nothing is baked at the start: `tools/bones playtest low_tide --env CALM=1` |
| `BONES_LIGHT=1` | less grass and smaller baked textures, for phones and weak cards |
| `TOUCH=1` | shows the stick and the words for fingers before the first touch |
| `DEMO=1` | the keeper walks a winning round alone |
| `TIME=90` | starts that many seconds into the tide |
| `X Z YAW PITCH` | where the keeper stands and looks, for pictures |

## What it costs

- 1.4 MB with gzip, nothing else to load. In Chromium the world stood after 1.5 to 3.5 s; on a busy machine up to 8.
- GPU at 1920x1080, full resolution, on an otherwise idle NVIDIA GB10: 2.9 ms (median), of that 1.1 opaque, 0.4 late (sea, clouds, effects).
  With high water about 5.6, measured while others may have used the card. 200 draws, 1.25 million triangles.
- Script in Chromium: 2 to 3 ms a frame, a whole round at 60 frames a second at 1280x720 on a calm machine.

## Limits

- Beside heavy builds and other games on the same machine, browser frames took up to a second, waiting inside WebGPU calls. The cause was not found; on a calm machine it did not happen.
- Not played on a real phone, in Safari or by gamepad: touch was tried with Chromium's emulated fingers. Nobody has listened to the sounds yet.
- `DEMO=1` cannot lose, and the playtester needs `CALM=1`: it does not know that it has to hurry.
