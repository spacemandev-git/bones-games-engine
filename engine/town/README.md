# town

Buildings one can walk through, villages that follow the land, and islands that float: plain data from a few words and a seed.

```blood
let r = town.Town.describe("river village with a chapel")     // or Recipe.parse(text); r.text() prints it back
let t = r.build(land)                                          // land: geo.Heights, left unchanged
t.terrace(mut land)                                            // apply t.edits, then mesh the ground
for s in t.check(.Some(land)) { app.log(s) }                   // blocked doors and roads, buried doors
for l in t.left_out { app.log(l.why) }                         // buildings that found no room, and what would help
let v = town.View.new(frame, t, town.ViewDesc {})              // textures, levels of detail, glass and doors
v.update(frame, open)                                          // after Frame.begin; how far each door stands open, 0..1
v.cast(mut cmd, k)   v.draw(mut cmd)   v.draw_late(mut cmd)    // in the shadow, opaque and late passes
```

`View` draws a building in full within `full` metres, plainer to `plain`, then as a shell; its rooms only within `inside` metres or
through an open door. Collide with `d.solid(open)`. To draw with `gfx.Batch` instead, without any of this: `t.pack(48.0)`, then
`batch.add` for `t.models` and `push_tinted` for `t.placed` and `d.at(open)` of each door.

`Town` also has `solids` (boxes), `hulls` (convex), `meshes` (islands), `walks`, `rooms`, `slots` (furniture), `lamps`,
`places` (named), `roads` (polylines), `waters`. All share the 12 materials of `materials()`; colour is in the vertices.

`t.wear(0.7, seed)` says where dirt, moss, cracks, water stains and posters would sit on the outer walls, clear of doors and windows: places for decals of
`library/decals`, which `building worn=0.7` of `kit` lays. An inn has 70 of them at 1.

A recipe, one field a line; mistakes are answered with the line and the closest word:

```
village Thornbrook
style alpine
houses 20
river yes
wall yes
building inn "The Gilded Goose" storeys 3 with balcony flowers
building chapel style stone
```

`Recipe.keep` holds rectangles of ground for the game's own use, such as a quay: no house or street stands there and streets end at the
edge. `Pen.paving` lays worn setts there.

Styles: timber, stone, alpine, mediterranean, temple, adobe, sky. `islands 6` puts it on floating islands. Kinds: `KINDS_OF_HOUSE`; one alone: `House { kind: "inn", seed: 4 }.build()`.

A new building from parts (`PARTS` lists 47). `check()` names floating or intersecting parts, blocked doors, unreachable
rooms, and says what to change:

```blood
let k = town.Kit.new("mill", style, 7)      // style: town.Style, from Style.named("stone")
let hall = k.room("hall", "hall", 0, 0.0, 0.0, 5.5, 5.0)       // name, use, storey, x0 z0 x1 z1
let loft = k.room("loft", "bedroom", 1, 0.0, 0.0, 5.5, 5.0)
k.door(hall, .South, 1.2)
k.window(hall, .South, 3.6)
k.stairs(town.Flight { from: hall, to: loft, climb: .East, x: 1.1, z: 0.7 })
let top = k.roof_over([loft])
let attic = k.attic("attic", "attic", top)        // a room under the slopes; lead a Flight to it
k.furnish()
for s in k.check() { app.log(s) }
let t = k.build()
```

Or draw the floor plan: a letter is a room, a dot is outside, north is up, a cell is 0.5 by 1 m. Doors, stairs, windows,
roofs and furniture find their places; errors name the line. `PLAN="…"` shows it in `games/town_demo`.

```blood
let k = town.Kit.sketch(text)?      // then k.check() and k.build(), or change it by code first
```
```
style stone
floor
|hhhhhhhhhhhkkkkkkk|
|hhhhhhhhhhhkkkkkkk|
|hhhhhhhhhhhkkkkkkk|
|hhhhhhhhhhhkkkkkkk|
|hhhhhhhhhhh.......|
floor
|bbbbbbbbbbb|
|bbbbbbbbbbb|
|bbbbbbbbbbb|
|bbbbbbbbbbb|
|bbbbbbbbbbb|
room h hall
room k kitchen
room b bedroom "Miller's room"
door h south
door h k
stairs h b
```

A storey is also a `plans.Plan`, the plan `floorplan` reads from pictures, so the two work on each other's houses:

```blood
let p = k.plan(0)                                         // for floorplan.critique, floorplan.build or your own map
let k = town.Kit.from_plan("Lodge", drawing.plan, style, 7)?   // rooms, doors and windows from a drawing, furnished and roofed
```

## Numbers

1080p, 4x MSAA, `town_demo`, before textures and levels of detail against `View` now, on the same engine. RTX 5090, median of 200 frames, best of 3 runs:

| GPU ms, RTX 5090 | sun shadows | opaque | late | all passes | with lamp shadows, new |
|---|---|---|---|---|---|
| street | 0.50 → 0.25 | 0.56 → 0.37 | 0.05 → 0.01 | 1.18 → 0.69 | 0.87 |
| village from above | 0.43 → 0.16 | 0.49 → 0.28 | 0.05 → 0.01 | 1.05 → 0.53 | 0.50 |
| palace on islands | 0.22 → 0.07 | 0.30 → 0.21 | 0.02 → 0.01 | 0.62 → 0.36 | 0.39 |
| inn, inside | 0.50 → 0.23 | 0.48 → 0.60 | 0.02 → 0.01 | 1.07 → 0.91 | 1.15 |

Textures make a room's opaque pass dearer; the engine's lamp shadows (`Frame.shadows`) add the rest. The last column also skips sun
cascades that did not change. M4, shared with many builds, so an upper bound: the street took 16.2 ms in all passes, now 9.8 to 10.3.
CPU to update and record a frame: 0.4 to 0.7 ms. Building the 25-house village: 0.3 s.

## Limits

- Stairs in houses are straight. Dormers and a palace's small turrets cannot be entered; its great tower and wider towers can. Interiors have no light bounce.
- The far shell is still geometry, there are no flat impostors.
- Drawn rooms are rectangles; walls run along the two axes. `from_plan` makes one storey, and flat roofs when the outline is no rectangle.
- One river at most, on its own course; it does not join water the land already has.
- Wall walks and gates cannot be climbed or closed.

Textures are baked at the start from the package's own stones, boards and tiles seen square on. Papers: Galin et al. 2010, *Procedural Generation of Roads* (streets as cheapest paths over slope and water); Emilien et
al. 2012, *Procedural Generation of Villages on Arbitrary Terrains* (plots by interest and terrain); Chaikin 1974 (corner cutting).
