# scene

For lighting, `sun width=3 contact=0.3` sets the apparent width in degrees and the contact distance in metres.
`sky ao=0.9 ao_radius=0.6 roofs=0.9` darkens corners and blocks sky under roofs.
For baked bounce put `sky bake=hall.bgi bounce=1` in the scene. See [baking a room](../../docs/uses/games-in-3d.md#lighting-a-room).

Worlds as text that agents write, check and change, and that a running game follows. No editor. `tools/bones guide scenes` has the lines.

```
scene yard min=-15,-1,-13 max=15,14,13
include common.scene                          // prefabs from another file
prefab lamp height=3 power=60                 // parameters; `$height*0.5+1` works in any value
  entity post
    mesh cylinder size=0.1,$height,0.1 color=#2c2e30
  entity bulb parent=post at=0,$height,0
    light point power=$power range=11
end
prefab torch of=lamp height=1.5               // a variant
  set bulb.light.color=#ff9a4a
end
entity fountain at=0,0,0.5 yaw=20 tags=water  // metres, degrees, +y up, yaw 0 looks along -z (north)
  mesh tube size=5,0.6,5
entity lamps of=lamp height=4
  place ring of 8 around fountain radius 6 facing fountain on ground
```

- **Blocks** are data: `Schemas.standard()` has mesh, model, light, sun, sky, body, trigger, spawn, goal, sound, effect, vehicle, water, terrain, camera, path, script. A `camera` block with `wide=18` has no perspective and shows 18 m from the bottom to the top; `kit.Level.camera(name)` gives a game the view. A system adds its own with `schemas.add_text("block door role=...\n  field speed number unit=m/s range=0..9 default=2 doc=...")`. A wrong line is reported with line, reason, fix, and where possible the edit that repairs it.
- **Lamps**: `light` is a point, spot, rect, disc or tube, by `power` or `lumen`, `color` or `kelvin`, with `profile`, `picture`, `groups`, `contact`; `sun contact=0.4` and `sky mirror=1` for the rest. `games/scene_view/assets/lamps.scene` has one of each.
- **`place`** keeps the rule and writes the answer (`at=`, or `spot` lines) into the text: `on ground`, `on top of table`, `here on quay`, `right of door gap 0.2`, `row`, `grid`, `ring`, `along road every 3`, `scatter 40 in x0,z0,x1,z1 avoiding hut,road seed 4`, `facing`, `turn`, `sunk`. Move the fountain and its lamps follow. All phrases: `PLACE_HELP`. To avoid a block of the role `place`, such as a house, `models` is asked for its size by `Block.text()`.
- **Edits** are lines too (`OPS_HELP`): `move lamp1 by 1,0,0`, `set lamp1 power=30`, `rename`, `remove`, `group`, `add entity ...`.

```blood
let d = scene.parse(text, schemas)                       // d.text() gives the same bytes back; d.problems
let e = scene.Editor.new(d, schemas)
let r = e.apply_text("agent7", rev_i_read, "move fountain by 3,0,1")  // refused, with words, if someone changed it since
e.settle({ m => bounds(m) }, { x, z => height(x, z) }, mut problems)  // layout rules, part of the same undo step
let b = e.doc.build(schemas, models, ground)             // flat items with world matrices, solids, walkable floors
let notes = scene.criticise(e.doc, schemas, b, ground, has_file, reachable, scene.Taste {})
e.apply_text("critic", e.rev, scene.fixes_text(notes))
state = scene.delta(old.flat, b.flat).carry(state, { i => fresh(i) })  // running state survives edits, by stable id
```

- **Critic**: overlap, floating, buried, dark, outside, spawn-blocked, unreachable, scale, missing files, broken links, duplicates, counts. Quiet it per entity with `tags=floats`, `sunk`, `soft`, `outside`.
- **Two files, one place**: `d.join(other)` puts the things and prefabs of another file beside these; `kit.Level.also("shop")` does it for a game.
- **By hand**: in a build for trying, F2 stops the round; what one drags changes its own lines of the file and no others. `tools/bones scene edit FILE --say "move crate to 3,0,2.5"` does the same from a terminal.
- **Eyes**: `b.map(...)` (PNG plan with names), `b.ascii(...)`, `b.outline(d)`, `b.near("table", 3)`.
- **Live**: `Watch.poll` returns the file's text when it changed, natively and on the web.

## Numbers
Apple silicon, one thread, other builds running; fastest of several runs. Same bytes back in every run.

| ms | parse | print | flatten | 3 edits | diff | build | critic |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 10 000 entities, 1.2 MB | 7 | 1 | 5 | 1 | 5 | 15 | 15 |
| 100 000 entities, 12.2 MB | 112 | 15 | 72 | 48 | 93 | 89 | 166 |

Demo at 1920x1080 (camp: 909 entities): 0.24 to 0.3 ms CPU a frame. GPU opaque 1.5 to 2.7 ms, late 1.7 to 2.7 ms, post about 1.4 to 3 ms where the timer answered; all of that is `gfx`.
A live edit in a scene of 230 entities, with its layout, takes 1.4 to 3 ms.

## Limits
- A live edit works the whole scene out again, so it costs `flatten` + `build`: fine to about 10 000 entities, a hitch at 100 000.
- `place` is for scene entities, not inside prefabs, and names whole entities, not `lamp1.bulb`.
- The walkable floor is a grid for one walker size (1.8 m tall, 0.45 m steps); jumps, doors and lifts are unknown to it. Pass your own reach function.
- When the file is edited outside, comments changed there do not reach the running document. History lasts as long as the `Editor`.
- No papers used; overlap is the usual separating-axis test.
