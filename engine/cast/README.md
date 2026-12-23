# cast

Finished characters from text recipes: bodies with faces that blink, hands with fingers, hair in locks, clothes with
thickness and hems, gear that is worn at its edges. No files are loaded: every surface is a function of (u, v), and
the skeleton is the one `anim` uses, so every move, gait and clip of `anim` works on them.

```blood
let hero = cast.Actor.new(mut batch, cast.make("ranger", cast.Options {})?)      // cast.names() lists them
let friend = cast.make("explorer", cast.Options { colours: [("main", red)], height: 1.3, without: ["scarf"], seed: 4 })?

// Each 60th of a second. `go` walks, runs and turns; `look` is a point in the world; the rest happens by itself.
hero.tick(cast.Act { go: anim.Move { forward: 1.4 }, look: .Some(there) }, 1.0 / 60.0) { x, z => ground(x, z) }
hero.play("wave", true)?        // any of anim.move_names(); true: chest and arms only, the legs go on walking
hero.stop()                     // ends a looping move
hero.walker.at, hero.walker.yaw // where it stands: set them to place it
hero.joint("hand_r")            // a joint in the world
hero.draw(mut batch, eye)       // between batch.clear() and batch.upload(); picks the level by distance
```

Built over several frames: `let job = cast.begin("ranger", …)?`, each frame `if job.step()? { let c = job.finish()? }`, and
`job.progress()` for a loading picture. `Actor.share(a)` makes a second one with the same models.

**Recipes.** `cast.recipe("ranger")` is the text: one part a line, `part key=value`. `cast.from_text(name, text, options)`
builds your own. `Options.without` leaves parts of it out, `Options.extra` adds lines: both together put your own part in the place of one, `cast.colours(name)` lists the colours to
change. `games/cast_view` takes pictures: `WHO=ranger AT=face|chest|hands|feet TURN=30 MOVE=wave LEVEL=0`.

**Hair.** `hair cut=NAME`: `curtain` (parted in the middle, ears free), `side` (side parting), `crop` (short, rough top), `chin` (one edge at the
chin), `layers` (to the shoulders), `back` (combed back) or `plain`. Every number of a cut can be changed, and so makes a new one:

| | |
| --- | --- |
| `long` `full` `flick` | length, volume, how far tips stand off, in metres for a head of 0.26 |
| `front` `sides` `back` | heights of the hairline over the jaw, `fringe`: the lowest hair over the brows |
| `part` `sweep` `open` | the parting as an angle from the middle of the forehead, how clear it is (0 none, 1), how far aside hair is drawn from the face |
| `over` `short` `layers` | 0 frees the ears, 1 covers them; what is left of length and volume at the sides; 0 cuts all to one edge |
| `rough` `curl` `wisps` | tips that stand every way, waves, loose hairs |
| `wide` `locks` `seed` | half the width of a lock, how many (120), another throw of the same cut |

It is a cap that covers the whole scalp, broad locks in three rows, and narrow ones over them, all cut out of one computed
picture of hairs (no file); the nearest level has 320 narrow ones and 120 single hairs, about 9,000 to 14,000 triangles, the farthest 480. Hats and helmets press it flat.

`hero.repaint(mut batch, other)` dresses an actor in the colours of the same character made again, without new GPU memory.

| | triangles near / middle / far | made in |
| --- | --- | --- |
| ranger | 60,932 / 23,850 / 8,950 | 24 ms |
| explorer | 43,102 / 16,516 / 6,144 | 17 ms |
| knight | 72,110 / 27,950 / 10,474 | 27 ms |
| witch | 57,922 / 22,674 / 8,662 | 27 ms |
| robot | 19,832 / 7,110 / 2,612 | 14 ms |
| fox | 48,068 / 20,560 / 9,422 | 25 ms |
| giant | 40,354 / 17,904 / 9,026 | 25 ms |
| keeper | 49,806 / 19,198 / 7,326 | 22 ms |

Measured natively with all three levels together; `step` cuts it into small pieces. Levels change at `hero.levels`, in heights of the character.

**Cloth.** Cloaks and the skirts of tunics, robes, vests and coats are grids of joints (`cloak_{column}_{row}`,
`skirt_{column}_{row}`) that hang, trail in the wind of walking, and then open until they are clear of legs, trunk, arms, sword
and pack. `drape_tests.blood` skins cloth and body through every way of walking and every move, and measures the deepest crossing:

| mm, on foot / any move | joints swinging on springs | now |
| --- | --- | --- |
| ranger's cloak, tunic | 16 / 88, 6 / 31 | 4 / 3, 0 / 9 |
| knight's cloak, tunic | 21 / 86, 27 / 52 | 4 / 7, 0 / 24 |
| witch's cloak, robe | 13 / 21, 33 / 33 | 3 / 3, 0 / 0 |
| keeper's coat, explorer's coat, fox's vest | 20 / 42, 22 / 22, 2 / 19 | 0 / 7, 0 / 2, 0 / 3 |
| giant's kilt | 136 / 139 | 56 / 121 |

A whole tick takes 47 µs for the ranger, 66 µs for the knight and 74 µs for the witch (native, best of three runs).

**Limits.** A thigh drawn up to the chest, as in getting up, still goes 12 cm into the giant's kilt under the belt, and in a sprint his hand dips into it. Cloth does not meet the ground, other characters or itself. Fingers bend together. Hair swings on springs
and may pass through cloth. Colours are per vertex, so patterns finer than the mesh are not possible.

Parts: body face hair hands torso arms legs feet; ears braids fur tail horns; shirt tunic vest coat robe cloak scarf cowl
trousers boots gloves; belt strap pouch pack flask lantern hat sword; helmet cuirass pauldrons plates; robot.

Sources: S. Worley, "A Cellular Texture Basis Function" (1996), for the grain of leather and horn; J. Kajiya and T. Kay, "Rendering Fur with Three
Dimensional Textures" (1989), and S. Marschner et al., "Light Scattering from Human Hair Fibers" (2003), for the light on hair.
