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
| ranger | 56,700 / 22,194 / 8,390 | 26 ms |
| explorer | 41,502 / 15,940 / 5,944 | 23 ms |
| knight | 67,686 / 26,222 / 9,894 | 30 ms |
| witch | 52,922 / 20,766 / 8,022 | 27 ms |
| robot | 19,832 / 7,110 / 2,612 | 16 ms |
| fox | 45,380 / 19,588 / 9,082 | 28 ms |
| giant | 38,626 / 17,292 / 8,806 | 27 ms |
| keeper | 46,926 / 18,154 / 6,966 | 24 ms |

Measured natively with all three levels together; `step` cuts it into small pieces. Levels change at `hero.levels`, in heights of the character.

**Limits.** Cloth follows the bones and does not collide: long skirts and coats can fold through a leg in a wide step. Fingers bend
together. Hair and cloaks swing on springs. Colours are per vertex, so patterns finer than the mesh are not possible.

Parts: body face hair hands torso arms legs feet; ears braids fur tail horns; shirt tunic vest coat robe cloak scarf cowl
trousers boots gloves; belt strap pouch pack flask lantern hat sword; helmet cuirass pauldrons plates; robot.

Source: S. Worley, "A Cellular Texture Basis Function" (1996), for the grain of leather and horn.
