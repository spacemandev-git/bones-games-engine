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
builds your own. `Options.extra` adds lines, `Options.without` leaves parts out, `cast.colours(name)` lists the colours to
change. `games/cast_view` takes pictures: `WHO=ranger AT=face|chest|hands|feet TURN=30 MOVE=wave LEVEL=0`.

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
| ranger's cloak, tunic | 16 / 88, 6 / 31 | 4 / 12, 3 / 3 |
| knight's cloak, tunic | 21 / 86, 27 / 52 | 4 / 7, 3 / 3 |
| witch's cloak, robe | 13 / 21, 33 / 33 | 3 / 3, 14 / 24 |
| keeper's coat, explorer's coat, fox's vest | 20 / 42, 22 / 22, 2 / 19 | 3 / 12, 2 / 2, 2 / 2 |
| giant's kilt | 136 / 139 | 114 / 127 |

A whole tick takes 47 µs for the ranger, 66 µs for the knight and 74 µs for the witch (native, best of three runs).

**Limits.** A thick thigh raised high goes into the giant's kilt under the belt, where it is not seen; the witch's boot tip can pass
her hem in a sprint. Cloth does not meet the ground, other characters or itself. Fingers bend together. Hair swings on springs
and may pass through cloth. Colours are per vertex, so patterns finer than the mesh are not possible.

Parts: body face hair hands torso arms legs feet; ears braids fur tail horns; shirt tunic vest coat robe cloak scarf cowl
trousers boots gloves; belt strap pouch pack flask lantern hat sword; helmet cuirass pauldrons plates; robot.

Source: S. Worley, "A Cellular Texture Basis Function" (1996), for the grain of leather and horn.
