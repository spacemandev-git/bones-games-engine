# looks: what the kit gives by itself looks finished

Piece `looks` of the second round. Base `join/0.5.1`, branch `r2/looks`. Everything here is for the version after 0.5.1.

## The rule for old games

Nothing changes by itself: a scene without the new words is drawn as in 0.5.0, and `KitDesc.style` is empty by default. The starters and
`bones new --empty` say the words, so a new game has them. An old game gets each part by one word of its own.

## The words

| Where | Word | What it gives |
| --- | --- | --- |
| scene, beside `terrain` | `cover` (`cover meadow`, `cover dry` …) | grass that moves, flowers, small stones; in the ground's own colours; none on paths, in houses, under things, in water, on steep ground |
| scene, on a `path` | `path … of=stones` (`cobbles`, `gravel`, `planks`) | a path one can see, laid along the points and over the ground's height |
| scene, on `terrain`'s entity or on one thing | `vary` (`vary none`) | copies of a model differ a little: plants in size, turn, lean and tint, other things in tint only, for a fence has to fit |
| `KitDesc` | `style: "low-poly"` … | colours of the menus and a display face for titles and counters that belong to the style |
| `cast` | (settled after the first pictures) | faces that read at the distance of a game's camera |

## How packages work together

- **`foliage.Lawn`, a new file in `engine/foliage`**: grass without a compute shader. The vertex shader works out every blade from its number: place by hash on
  a grid that follows the camera, height, normal, colour and how much grows there from three small textures of the land. So it needs one pipeline and
  runs over WebGL2 too, where `foliage.Grass` (three compute pipelines, 20 MB) cannot. `Grass` stays as it is, for `Country`.
- The colour at the foot of a blade is that of the ground below it, so cover melts into any ground, green or not.
- `kit.Level` fills the texture that says where it grows, after the things stand: it asks the physics world what lies on the ground.
- `held.greens`: a browser game whose files never say `cover` does not carry the code.
- **Faces of letters are files** (`engine/ui/faces/NAME.ttf`, each with its licence). `tools/web-fonts.mjs` puts those into a build that the game's style names;
  the page asks for them beside the scene. Until one has come (or never comes) the built-in letters stand in.
