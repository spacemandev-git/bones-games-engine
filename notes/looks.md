# looks: what the kit gives by itself looks finished

Piece `looks` of the second round, part of 0.6.0. Branch `r2/looks`, base `join/0.5.1`.

## The rule for old games

Nothing changes by itself: a scene without the new words, and a `KitDesc` without `letters`, are drawn as in 0.5.0 (`start_third` with its
old scene: not one pixel differs). The starters and `bones new --empty` say the words, so a new game has them.

## The words

| Where | Word | What it gives |
| --- | --- | --- |
| scene, beside `terrain` | `cover meadow` (`grass lawn dry forest sand snow stones`) | grass that moves and gives way, flowers, small stones, in the ground's own colours; none on paths, under things, in water, on steep ground |
| scene, on a `path` | `path … of=stones` (`cobbles`, `planks`) | a path one can see, over the ground's height |
| scene, beside `terrain` | `vary` (`how=tint`, `vary none`) | copies differ: plants and rocks in size, turn, lean and tint, with their collision; other things in tint only, for a fence has to fit |
| `KitDesc` | `letters: "carved"` | a display face for titles and counters; `Ui.wear` without kit |

## How it is made

- **`engine/kit/cover.blood`**: grass without a compute shader. The vertex shader works out every blade from its number: its place on a grid that
  follows the camera, height, colour and how much grows there from small textures of the land. One pipeline, WebGL2 too, where `foliage.Grass`
  cannot run. `Grass` stays as it is.
- `kit.Level` asks the physics world what lies on the ground and lets nothing grow there.
- `held.greens`: a browser game whose files never say `cover` does not carry the code.
- `vary` leaves everything alone that is made of several pieces, such as a tree house and its ladder. Collision hulls are enlarged, not made anew
  (`phys.World.grown`), so loading takes no longer.
- **Display faces are files** in `engine/ui/packs`, beside the packs of other scripts and found the same way. `tools/web-fonts.mjs` puts the one
  a game names into its build. Until it has come the built-in letters stand in.

## Left out

- **Faces of the `facet` people.** At the distance of a game's camera a face is about 15 pixels high and mostly turned away. The plan's measure is
  blind judging against people that other agents make, and that was not to be had here; a change without it would be a guess.
- `cover` for land of `terrain.Country` and for planets: these have grass of their own.

## Numbers

SpaceSpark, 25 December 2026, by turns with the base (`join/0.5.1`, 424f3324), six times each, median (least to most). The machine was busy
(load 20 to 50), so the times are for comparing only.

| | base | looks |
| --- | --- | --- |
| start_third, GPU, 1920x1080 | 4.16 ms (4.04–4.40) | 4.52 ms (4.48–5.24) |
| start_first, GPU, 1920x1080 | 2.70 ms (2.63–2.87) | 2.76 ms (2.68–2.81) |
| start_third, processor time a frame, 640x360, four times | 1.30 ms (1.13–1.75) | 1.23 ms (1.20–1.32); with its old scene 1.24 ms |
| start_third, level loaded | 675 ms (619–792) | 675 ms (647–987) |
| start_third, `game.wasm`, one thread | 7,812 KB, 3,035 KB packed | 7,870 KB, 3,059 KB packed, and 25 KB for the face |

The first start on a machine makes the pipeline of the grass: 140 to 240 ms, later 7 ms. Of the 57 KB, 5 are the letters.

A trap on the way: the hulls of physics took 43 or 314 microseconds each for the same source, as the compiler made vector code of the loop or not.
That is why `Hull.from_points` now remembers the outermost face of every point.
