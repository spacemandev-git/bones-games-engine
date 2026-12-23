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
