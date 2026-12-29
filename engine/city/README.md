# city

Modern cities: roads, buildings, street furniture and traffic, from a recipe, a map extract or a plan file.
(Villages with houses to walk into are `town`.)

```blood
let ground = geo.Heights.from_fn(1025, 4.0) { x, z => … }
let c = city.generate(city.Recipe { pattern: .Valley, style: .European, radius: 1500.0, water: -4.0 }, ground)
// or: city.City.build(city.read_map(text)?, ground)     OpenStreetMap XML, or the compact format below
let t = city.Traffic.new(c, city.TrafficDesc { cars: 5000, people: 9000 })
let v = city.View.new(frame, c, city.ViewDesc { water: -4.0 })
v.load_all(c, eye)                                      // once, then tiles stream

t.blockers = [city.Blocker { pos: player, vel }]        // traffic brakes for the player
t.tick(c)                                               // 60 times a second
t.send(c, i, node)                                      // car i takes the quickest way there
frame.begin(…); v.update(frame, c, t, night, wet, [my_car])
for k in frame.shadows() { …; if k < gfx.CASCADES { v.cast(mut cmd, k) }; … }
v.draw(mut cmd)   v.draw_late(mut cmd)                  // in the opaque and late passes
```

- **Use `c.ground`, not the heights you passed in**: roads, cuttings and water are cut into it, and it knows asphalt from grass.
- Questions: `c.road_at(x, z)` (lane, kerb, pavement or junction, exact height and normal), `road_below(x, y, z)` under bridges,
  `site_at`, `blocks`, `signal`, `may_turn`, `c.route(a, b)` and `route.line(c)`. `c.collision(lo, hi)` is a mesh for physics.
- **Shops to walk into**: `Site.shops` lists up to two in a building, each with its `door`, the way `inward` and its `till()`;
  `c.shop_at(x, z)` gives the one around a point, with the floor at `door.y`. Collision has the open doorway, shelves and counter.
- Cars drive between `t.goals`, by the quickest route that turn restrictions allow, and count their `trips`. They hold a junction's
  path before they enter it, so two never touch there, and change lane in time for their turn.
- **`c.solids(lo, hi)`** gives what `collision` leaves out, as boxes: parked cars, posts, trunks, benches, bollards, shelters and what stands on roofs, each with its `model`.
  Add them to a physics world as they are.
- For other systems: `c.trees` (turn off `ViewDesc.trees` when foliage draws them), `c.areas`, `c.lamps`,
  `c.lights(eye, n)` for lighting other things at night.
- Maps bring turn restrictions, courtyards (`with_holes` cuts them into any outline) and the driving side: from `driving_side`,
  else from how roundabouts turn, else from the country.
- Plan files (`parse_plan`, `Plan.write`), metres, +x east, +z south. Roads meet where they share a point:

```
region american
road avenue lanes=2+2 name=High_Street : 0 0 120 4 260 0
road street level=1 form=bridge : 60 -80 60 80
building use=office height=40 : 10 20 30 20 30 45 10 45
area park : 40 40 90 40 90 80 40 80
turn no : 60 -80 60 0 120 4
```

  (`turn no`, or `turn only`: where one comes from, the junction, where one may not or must go.)

[`city_demo`](https://github.com/spacemandev-git/bones-games-engine/tree/v0.4.0/games/city_demo) of v0.4.0 shows one: by day and night, from the air, from a car, in a shop.

## Numbers

The whole card at 1080p with 4x MSAA in `city_demo`, on an RTX 5090: a street by day 0.38 ms, by night 0.52, from the air 0.67. On an M4 that some twenty builds shared the opaque pass took 4.7, 8.3 and 8.7 ms, shadows 0.5, glows at night 1.5. [How it became so](https://github.com/spacemandev-git/bones-games-engine/blob/v0.9.0/engine/city/README.md#numbers).

CPU, valley city (733 roads, 4 125 buildings, 50 500 trees), 5 000 cars and 9 000 people: generate 0.2 s and build a tile in about
2 ms (M4 Max); traffic tick 0.76 ms (x86-64); `View.update` 0.7 to 0.9 ms, recording 0.05 ms (M4 Max).

## How

Streets follow a tensor field (Chen et al., *Interactive Procedural Street Modeling*, 2008), spaced as in Jobard and Lefer (1997).
Cars follow the Intelligent Driver Model (Treiber, Hennecke and Helbing 2000). Routes are A* (Hart, Nilsson and Raphael 1968).
Windows ray-trace a box room in the pixel shader (after van Dongen, *Interior Mapping*, 2008). Street lamps and headlights sit in two
16 m grids, so thousands of them light the city. Signs draw their letters from strokes. There are no textures.
Every model has five shapes, from full to a few triangles beyond 450 m; copies are skipped in blocks of 64 m, for each cascade on its own.

## Missing

- Trains, trams, cycle lanes, roundabout markings, painted turn lanes, traffic signs with meaning.
- OpenStreetMap: turn restrictions through a way or at certain hours, a full list of countries that drive on the left (set `Plan.left_hand`), sloped roofs on anything but four-cornered houses, height data.
- An extract without buildings stays empty; only `generate` fills blocks.
- Above and behind its open shops a building is a shell. Open shop fronts have no pane. A courtyard is filled in beyond 900 m. Lamps cast no shadows. Headlights beyond 240 m, or past 600 cars, glow but light nothing.
- Cars in the traffic never crash or park; the parked ones never leave. Where two junctions lie closer than a car's length their bumpers can still overlap. People walk through each other, and not into shops.
- Blocks on ground steeper than `Recipe.steepest` stay empty. River banks have no quays. The ground grid is 4 m,
  so a corner of earth can show at a tunnel mouth.
- Tiles are built on the main thread: a fast flight at street height costs about 2 ms a tile, at most `ViewDesc.budget` a frame.
