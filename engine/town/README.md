# town

Buildings one can walk through, villages that follow the land, and islands that float: plain data from a few words and a seed.

```blood
let r = town.Town.describe("river village with a chapel")     // or Recipe.parse(text); r.text() prints it back
let t = r.build(land)                                          // land: geo.Heights, left unchanged
t.terrace(mut land)                                            // apply t.edits, then mesh the ground
for s in t.check(.Some(land)) { app.log(s) }                   // blocked doors and roads, buried doors
t.pack(48.0)                                                   // merge single-use models per 48 m cell
let ids = [batch.add(m) for m in t.models]
for p in t.placed { batch.push_tinted(ids[p.model.to_u64()], p.at, p.tint.extend(1.0)) }
for d in t.doors { batch.push(ids[d.model.to_u64()], d.at(open)) }   // open 0..1; collide with d.solid(open)
```

`Town` also has `solids` (boxes), `hulls` (convex), `meshes` (islands), `walks`, `rooms`, `slots` (furniture), `lamps`,
`places` (named), `roads` (polylines), `waters`. All share the 12 materials of `materials()`; colour is in the vertices.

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
let _ = k.roof_over([loft])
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

`games/town_demo`, M4, 1920x1080, best of 8 runs while about 25 other builds shared the machine (load 30), so upper bounds:

| View | Triangles in scene | opaque ms | late ms | CPU to record a frame |
|---|---|---|---|---|
| street | 1.81 M | 12.0 | 8.6 | 0.69 ms |
| village from above | 1.81 M | 9.5 | 6.2 | 0.51 ms |
| palace on islands | 1.22 M | 6.6 | 4.2 | 0.46 ms |
| inn | 1.81 M | 7.2 | 4.0 | 1.14 ms |

Least times seen on the same scenes: opaque 6.0 ms, building the 25-house village 0.31 s, packing it 0.16 s.

## Limits

- No textures and no levels of detail: a house is about 40 000 triangles, inside included, and every shadow cascade draws it.
- Drawn rooms are rectangles; walls run along the two axes. `from_plan` makes one storey, and flat roofs when the outline is no rectangle.
- Stairs are straight; attics, dormers and palace towers cannot be entered. Interiors have no light bounce.
- Buildings that find no room on the land are left out: compare `t.buildings` with the recipe.
- One river at most, on its own course; it does not join water the land already has.
- Wall walks and gates cannot be climbed or closed.

Papers: Galin et al. 2010, *Procedural Generation of Roads* (streets as cheapest paths over slope and water); Emilien et
al. 2012, *Procedural Generation of Villages on Arbitrary Terrains* (plots by interest and terrain); Chaikin 1974 (corner cutting).
