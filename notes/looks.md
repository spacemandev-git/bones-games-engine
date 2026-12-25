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
