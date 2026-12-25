# Which package for what

Each entry: what it is for, its dependency line, and the smallest code that works. The functions below compile as they stand; the
package's own `engine/NAME/README.md` has the rest, with measured costs and limits. `tools/bones docs NAME.Symbol` gives exact signatures.

## Which package

| Need | Package |
| --- | --- |
| A whole small game: window, camera, input, menus, heroes, levels | `kit` |
| Meshes, light, shadows, materials, post effects | `gfx`, `geo` |
| Any object, from a text recipe | `model` |
| Models thought up while the game runs, without a stop | `k.model` of `kit`, or `live` |
| Surfaces from words | `mat` |
| Sky, clouds, weather, fog, time of day | `sky` |
| Bounce light and reflections | `gi` |
| Scans with millions of triangles | `vgeo` |
| Particle effects from words | `vfx` |
| A finished valley to walk in, with a hero | `stage` |
| Landscapes · forests and grass · villages · cities | `terrain` · `foliage` · `town` · `city` |
| Dungeons, sewers, mines, bunkers, space stations with keys and doors | `dungeon` |
| A house from a drawing of its floor plan | `floorplan`, `plans` |
| A whole planet, from orbit to the ground | `globe` |
| Sea, rivers, lakes, floating things | `water` |
| Liquid, sand, smoke, fire you can pour | `fluid` |
| Rigid bodies, joints, a walking character | `phys` |
| Cars, boats, aircraft, tanks | `vehicle` |
| Flags, ropes, soft and breaking things | `cloth` |
| Buildings that break, collapse and burn | `ruin` |
| Worlds of blocks | `voxel` |
| People, animals, walking, clips | `anim` |
| Finished characters with faces, clothes and gear: [characters.md](characters.md) | `cast` |
| Paths and crowds | `nav` |
| Saves, replays, actions, guards, quests | `logic` |
| Sounds from words, engines, music | `mixer` |
| Menus, bars, text, touch controls | `ui` |
| Text in 34 scripts, from Arabic to Thai: only the call `k.speak()` before `k.show()`. Several languages with a choice in the settings: `k.texts(TABLE)`, `tools/bones words NAME --lang ar`, steps in `tools/bones guide interface` | `ui` (over `letters` and `lines`) |
| A 2D game | `sprite` |
| Cameras, cutscenes, films | `seq` |
| Playing a film's sounds, voices, clips and effects | `theatre` |
| A level as text | `scene` |
| Files: models, pictures, packs | `asset`, `gltf` |
| A match of 2 to 8 friends; encrypted sessions | `net` |
| The pages before a match, a link and invitations, for up to sixteen | `lobby` |
| A server for a world that strangers share: accounts, saving | `realm` (over `net` and `ws`) |
| Recorded play as training data | `episode`, used by `tools/bones record` |
| Tasks, runs and tables: who plays better | `bench`, used by `tools/bones bench` |
| Programs that play your game or look for faults in it, inside the game too | `pilot`, `tester` |
| Characters with habits and a memory; experimental | `residents` |
| Mods in a closed box, which nobody independent has checked: hosting them · writing them | `graft` · `nerve` (over `wasm`) |
| Modules that a game takes in: weather, fishing, your own | `organ`, and the folder `organs/` |
| Experimental, native only: shadows and reflections traced by the graphics card | `rays` |
| Figures of bones for a 2D game, from text or from DragonBones files: [figures.md](figures.md) | `puppet` (over `sprite`) |
| Figures, moves and models from other programs: `.glb`, `.obj`. **FBX:** versions 6000 to 7700, with skeletons and moves. `tools/bones assets info FILE` says what was left out. Ship .glb: it is smaller and loads faster. | `gltf`, `asset`; "A figure from an FBX file that moves and holds things" in `docs/RECIPES.md` |
| Your own 2D art from files: `.png`, `.gif`, `.webp`, `.jpg`, `.aseprite`, packed sheets, Tiled maps; one picture at most 2046 x 2046; look at it with `tools/bones sprite show FILE` | `art` |
| 2D pictures you make yourself from text, with a clear ground: cards, badges, icons, tiles, whole sheets of them: `tools/bones guide drawings` | `draw` |
| One look for all drawings and models of a game, or for a part of them (comic, cut paper, low poly, your own): `tools/bones guide styles` | `style` (over `draw`, `model`) |

Never guess a signature: `tools/bones api gfx` lists what a package offers, `tools/bones api gfx.Batch` one thing in full. For some packages `games/NAME_demo` is a working scene.

## Dependency lines

**Dependency lines** go in `games/NAME/package.blood`. Most need only a name; these need more:

| Package | Line |
| --- | --- |
| `rhi`, `plat` | `Dep { name: "rhi", allow_ffi: true }, Dep { name: "plat", allow_ffi: true }` |
| `math` | `Dep { name: "math", source: .Blood }` |
| threaded: `phys ruin nav anim cast model live terrain vgeo par` | `Dep { name: "phys", caps: [.Scheduler] }` |
| threaded and with own GPU code: `foliage cloth logic stage` | `Dep { name: "foliage", caps: [.Scheduler], allow_ffi: true }` |
| `net` | `Dep { name: "net", allow_ffi: true }` |
| `realm` | as in `games/realm_demo/package.blood` for a server, `games/realm_visitor/package.blood` for a player: it needs the rights of a server on both sides |
| all others | `Dep { name: "water" }` |

A threaded package also needs `caps: [.Scheduler]` in your `Package`, `Dep { name: "par", caps: [.Scheduler] }`, and the service
`std.tasks.Tasks`: see "Threads" in [blood.md](blood.md).

**Contents:** [a whole game](#a-whole-game) · [pictures](#pictures) · [worlds](#worlds) · [things that move](#things-that-move) · [people and minds](#people-and-minds) · [sound, text, 2D, film](#sound-text-2d-film) · [several players](#several-players)

## A whole game

### kit: window, camera, input, menus, heroes and levels in one
`tools/bones new NAME --kind KIND` copies a game built on it; read that one rather than starting here. Its world is a scene file. `Dep { name: "kit", caps: [.Scheduler] }`.
```blood
fn open_mill() -> kit.Kit needs { rhi.Host, plat.Plat } {
    let k = kit.Kit.open(kit.KitDesc { title: "Mill", assets: "games/mill/assets", camera: "orbit distance 5" })
    k.bind("jump", "Jump", app.KEY_SPACE, kit.PAD_A)     // moving and looking are there already
    k.ready()
    k
}
```

## Pictures

### gfx, geo: meshes, light, materials
Always there. The ready shapes are `geo.box` and `geo.sphere`, stretched by the matrix you push; any other shape is a `model` recipe or your own triangles (`Mesh.add`, `Mesh.tri`; see `spiky` in `games/first_game`). `Batch` draws models and meshes; `Frame.post` holds exposure, bloom, depth of field and `target_ms` for dynamic resolution.
```blood
fn red_ball(mut b: gfx.Batch) -> u32 needs { rhi.Host } {
    b.add_mesh(geo.sphere(0.5, 48), geo.Material { albedo: math.Vec3.new(0.7, 0.05, 0.03), rough: 0.35, clearcoat: 1.0 })
}
fn lamp(at: math.Vec3) -> gfx.Light { gfx.Light { pos: at, range: 9.0, color: math.Vec3.new(30.0, 18.0, 8.0) } }   // give these to Frame.begin
```

### model: any object, from a text recipe
The language: `build/model_demo guide TOPIC`. How to work with it: [recipes.md](recipes.md#models).
```blood
fn stool(mut b: gfx.Batch) -> u32 needs { rhi.Host, std.tasks.Tasks } fails { model.Bad } {
    let k = model.build_text("""
        model stool
        seat: cylinder 0.2 0.04 at=(0,0.5,0) round=0.012 mat=oak
        ring i 3 r=0.13
          leg: cylinder 0.018 from=(0,0,0) to=(-0.03,0.49,0) mat=walnut
        """, "")?
    b.add(k.finish(model.Bake {}))
}
```

### live: models thought up during play, without a stop
`model.build_text` and `finish` hold the picture for 5 to 200 ms: right while the game starts, a stop in play. `k.model` gives the number at once and makes the model over the next frames.
```blood
/// Another sword for every chest.
const SWORD: str = """
    model sword
    param long=0.8 wide=0.05 stone=0
    blade: box (wide,long,0.012) at=(0,long/2+0.1,0) mat=steel bevel=0.005
    guard: box (0.2,0.03,0.04) at=(0,0.09,0) mat=brass round=0.01
    grip: cylinder 0.016 0.16 at=(0,0,0) mat=leather
    pommel: ball 0.028 at=(0,-0.09,0) mat=gem color=at([red,teal,cream,gold],stone)
    """
/// When the chest opens. Show it with `k.batch.push(sword, place)` from this frame on: it is seen when its shape is there, mostly at once, and gets its shade in corners some frames later.
fn forge(mut k: kit.Kit, chest: u32) -> u32 needs { rhi.Host, plat.Plat, std.tasks.Tasks } {
    k.model(SWORD, "long=${0.6 + (chest % 7).to_f32() * 0.08} wide=${0.04 + (chest % 3).to_f32() * 0.01} stone=${chest % 4}")
}
/// Sold: its memory goes back. Before it was done, no more work is done for it.
fn sell(mut k: kit.Kit, sword: u32) needs { rhi.Host } { k.batch.remove(sword) }
```
Something to walk into needs a body: `k.model(HOUSE, "", [], 24)`, and `if k.models.hulls(k.batch, id) is .Some(solids) { … }` in each frame until they are there. Its size and place are rules of your game: they must not wait for the model.
In a `Stage`, `world.build(SWORD, "stone=2")` does the same; without either, see [live](../../../engine/live/README.md). For other long work, such as a maze: `par.Later` with `k.spare` ([par](../../../engine/par/README.md)).

### mat: surfaces from words, 66 ready ones, screen effects
Names, and how to write a surface shader: `engine/mat/README.md`. Never make shaders from text that came from a player, a graft or a room.
```blood
fn wall_material(mut paint: mat.Painter) -> u32 needs { rhi.Host } fails { mat.Bad } {
    let baker = mat.Baker.new()
    let m = mat.Material.describe("old mossy brick, wet")?
    paint.material(baker.bake(m.program()?, 1024, .Fine, 0), false)
}
```

### sky: sun, moon, clouds, fog, weather
Returns the `gfx.Environment` that matches, so everything lit by `gfx` follows it.
```blood
fn evening(mut s: sky.Sky, a: app.App, cam: gfx.Camera) -> gfx.Environment needs { rhi.Host } {
    let sun = sky.Heavens.angles(12.0, 230.0)                          // degrees above the horizon, bearing
    s.prepare(a.w, a.h, sky.View { time: a.time, eye: cam.eye, heavens: sun, weather: sky.Weather.FAIR })
}   // once: sky.Sky.new(mut frame, sky.SkyDesc {}); each frame: compute after the shadows, draw last in opaque, draw_late first in late
```

### gi: bounce light and reflections
For rooms and polished things. Medium costs about 5.6 ms at 1080p on an M4, Low 2.2 ms.
```blood
fn bounce(mut g: gi.Gi, mut f: gfx.Frame, room: u32, mut c: rhi.Cmd) needs { rhi.Host } {
    g.clear()
    g.push(room, math.Mat4.IDENTITY)                                   // room = g.add(model), once; push all that blocks or bounces light
    g.upload(mut f)                                                    // after Frame.begin
    g.compute(f, mut c)                                                // before begin_opaque
}
```

### vgeo: scans and sculptures of millions of triangles
```blood
fn statue(mut v: vgeo.Vgeo, m: geo.Model) -> u32 needs { rhi.Host, std.tasks.Tasks } {
    let kind = v.add(vgeo.build(m))
    v.place(kind, vgeo.Place { pos: math.Vec3.new(0.0, 0.0, -8.0), scale: 2.0 })
}   // each frame: upload, compute, cast(c, k) in each cascade, draw in opaque
```

### vfx: particle effects from words
Ready ones for `vfx.preset(name)`: `fire campfire smoke_column explosion sparks dust_puff footstep_dust rain snow hit_flash muzzle_flash magic_charge magic_burst portal sword_slash lightning shockwave fireworks water_splash waterfall leaves fireflies healing_aura tyre_smoke jet_exhaust`.
`describe` skips words it does not know, and then the colour or shape is wrong: “golden” gives purple, “gold” works. Log `said.unknown`, or list the words with `VFX_DO=list build/vfx_demo`.
```blood
fn load_boom(mut fx: vfx.Vfx) -> vfx.Known needs { rhi.Host } { fx.define(vfx.Effect.describe("blue ice explosion with lingering mist").effect) }
fn boom(mut fx: vfx.Vfx, boom: vfx.Known, at: math.Vec3) { let _ = fx.play(boom, vfx.Place { pos: at, seed: 7 }) }   // then tick() once per 60 Hz step
```

## Worlds

### stage: a finished valley, and a hero to walk in it
```blood
fn valley(window: app.App) -> (stage.Stage, stage.Hero) needs { rhi.Host, plat.Plat, std.tasks.Tasks } {
    let world = stage.Stage.new(stage.Scene { path: [(0.0, 60.0), (4.0, 0.0), (-6.0, -80.0)], hills: 5.0 })
    let hero = stage.Hero.new(mut world, "ranger", cast.Options {}, 0.0, 9.0, 0.0)
    (world, hero)
}   // each frame: world.begin(app); hero.play(mut world, app); hero.show(mut world); let c = world.draw(app, hero.camera(world)); c.submit()
```
The `starter` game is made with it. It draws the frame itself: use it instead of `terrain`, `foliage` and `sky`, not beside them.

### terrain: landscapes from words or steps
```blood
fn alpine() -> terrain.Map needs { std.tasks.Tasks } fails { terrain.Bad } {
    terrain.build(terrain.Recipe.describe("alpine valley with a lake and snowy peaks")?)?      // .heights is the ground for everything else
}
```
Landforms it knows: valley, gorge, canyon, mesas, buttes, badlands, karst, plateau, dunes, oasis, savanna, swamp, delta, meanders, waterfall, sea cliffs, stacks, fjord, island, archipelago, atoll, volcano, craters, tundra.
The same words choose the plants, with their season: `foliage.Wild.describe(words, site)`, then `wild.water(m.heights, m.damp())` (recipe "A land and its plants from one sentence").

### foliage: forests, grass, flowers
```blood
fn wood(f: gfx.Frame, land: geo.Heights) -> (foliage.Forest, foliage.Scatter) needs { rhi.Host, std.tasks.Tasks } {
    let kinds = [foliage.oak(), foliage.birch(), foliage.fern()]
    let plan = foliage.Planting { seed: 3, kinds: [r.kind() for r in kinds], rules: [
        foliage.Rule { species: [foliage.Share { species: 0, weight: 1.0 }, foliage.Share { species: 1, weight: 0.7 }], spacing: 5.0 }
        foliage.Rule { species: [foliage.Share { species: 2, weight: 1.0 }], spacing: 0.9, near: 0, near_max: 6.0 }
    ] }
    let scatter = foliage.Scatter.new(move plan, land)
    let forest = foliage.Forest.new(f, kinds, foliage.ForestDesc {})
    forest.place(mut scatter)
    (forest, scatter)
}
```

### town: houses to walk into, villages, floating islands
```blood
fn village(mut land: geo.Heights) -> town.Town {
    let t = town.Town.describe("river village with a chapel").build(land)
    t.terrace(mut land)                                                // then make the ground mesh
    t
}   // draw t.placed with t.models; collide with t.solids; t.doors open
```
Styles: timber, stone, alpine, mediterranean, temple, adobe, sky, nordic, colonial, brick. `describe` also hears "ruined", "abandoned" and "castle"; one building: `town.House { kind: "chapel", style: "stone", ruined: 0.6 }.build()`. `house.kit().structure()` lists walls, openings and floors as numbers.

### city: streets, blocks, traffic
```blood
fn downtown(ground: geo.Heights) -> (city.City, city.Traffic) {
    let c = city.generate(city.Recipe { pattern: .Grid, radius: 600.0 }, ground)
    let t = city.Traffic.new(c, city.TrafficDesc { cars: 400, people: 800 })
    (c, t)
}   // from now on the ground is c.ground
```
Collide with `c.collision(lo, hi)` (streets and buildings) and `c.solids(lo, hi)` (boxes: parked cars, posts, trunks, benches).

### dungeon: crypts, sewers, mines, bunkers, space stations
Rooms, corridors, stairs, locked doors with keys that can always be had, foes, chests, lamps, furniture. Draw `s.parts[p.part]` for each of `d.placed`, and the leaves of `d.doors`. `engine/dungeon/README.md` shows doors and lamps, `games/together/dungeon_tests.blood` walking.
```blood
fn below(seed: u32) -> (dungeon.Dungeon, dungeon.Shape) {
    let d = dungeon.Recipe { style: "crypt", rooms: 16, storeys: 2, locks: 2, seed }.build()    // or Recipe.describe("a big dark mine")
    let s = d.shape(dungeon.Look {})                                 // s.model to draw; s.solid for phys and nav, with d.boxes
    (d, s)
}   // d.start, d.goal, d.keys, d.foes, d.chests say where; d.map(0) prints a storey in letters
```

### floorplan, plans: a drawing of a floor plan becomes a house
Reads walls, doors, windows and rooms from a PNG, crooked scans included; one storey, no stairs.
```blood
fn house(png: Vec<u8>) -> floorplan.House fails { floorplan.Unreadable } {
    let r = floorplan.read(png, floorplan.Read { width: 12.5 })?     // the building's width in metres
    floorplan.build(r.plan, floorplan.Build {})
}
```

### globe: a whole planet, from orbit to the ground
From a seed or from map data in files. Copy the frame of [`globe_demo`](https://github.com/spacemandev-git/bones-games-engine/tree/v0.4.0/games/globe_demo) (v0.4.0): the world's origin moves with the camera (`Frame.rebase`). No plants or rivers of its own; near the ground use `terrain` or `city`.
```blood
fn planet() -> globe.Planet { globe.Planet.new(globe.PlanetDesc { seed: 1 }) }
```

### water: sea, shores, rivers, lakes, floating
```blood
fn bay(f: gfx.Frame, land: geo.Heights) -> water.Water needs { rhi.Host } {
    let w = water.Water.new(f, water.WaterDesc { weather: water.Weather.breeze() })
    w.set_ground(land, .None)
    w
}
fn wave_height(w: water.Water, x: f32, z: f32, t: f64) -> f32 { w.surface(x, z, t).height }
```

### scene: a level as text that agents edit
```blood
fn yard(text: str) -> scene.Doc { scene.parse(text, scene.Schemas.standard()) }       // .problems says what is wrong and how to fix it
```

## Things that move

### phys: rigid bodies, joints, casts, a walking character
```blood
fn physics() -> (phys.World, phys.Character) {
    let w = phys.World.new()
    let _ = w.add(phys.BodyDesc { shape: w.box(math.Vec3.new(50.0, 1.0, 50.0)), kind: .Static, pos: math.Vec3.new(0.0, -0.5, 0.0) })
    let _ = w.add(phys.BodyDesc { shape: w.box(math.Vec3.ONE), pos: math.Vec3.new(0.0, 4.0, 0.0), density: 400.0, events: true })
    let hero = w.character(phys.CharacterDesc { pos: math.Vec3.new(0.0, 0.0, 8.0) })
    (w, hero)
}
fn physics_tick(mut w: phys.World, mut hero: phys.Character, go: math.Vec3, jump: bool) needs { std.tasks.Tasks } {
    hero.step(mut w, phys.Walk { go, jump })                           // characters first, then the world
    w.step()                                                           // exactly 60 times a second
}
```

### vehicle: cars, karts, boats, aircraft, tanks
No physics engine needed; it returns a force and torque if you have one.
```blood
fn drive(mut car: vehicle.Car, mut body: vehicle.Body, i: app.Input, land: geo.Heights) {
    let d = vehicle.Drive { throttle: if i.held(app.KEY_W) { 1.0 } else { 0.0 }, brake: if i.held(app.KEY_S) { 1.0 } else { 0.0 }, steer: i.axis(app.KEY_A, app.KEY_D) }
    car.step(mut body, d, vehicle.TICK) { from, dir, max => land.ray(from, dir, max) }
}   // vehicle.Car.new(vehicle.rally_car()), car.desc.body(position, heading)
```

### voxel: worlds of blocks to dig, build and blow up
In a kit game `kit.Voxels` does everything (`games/start_blocks`); this is the bare package. Words for land: `voxel.known_words()`; forms for buildings: engine/voxel/README.md.
```blood
fn diggings(at: math.Vec3) -> voxel.Map needs { std.tasks.Tasks } fails { voxel.Bad } {
    let m = voxel.Map.new(voxel.MapDesc { recipe: .Some(voxel.describe("green hills with caves and a lake", 3).0), burden: 1.0, fires: 150, flow: 40 })   // weight counts, wood burns, water runs
    let _ = m.follow(at, 6, 1000)                                      // every tick with 1: a column at a time
    let _ = m.sketch("box brick at=0,0,0 size=8,4,6 hollow=1\nbox air at=3,1,-0.5 size=2,2,2", at)?
    let _ = m.dig(at, 3.0, 9.0)                                        // metres, hardest block it takes in the middle; stone is 4
    m.tick()                                                           // every tick; m.news: what creaks, snaps, goes off
    let _ = m.chip(m.cell_at(at), 1.0)                                 // one blow of a pick: cracks first, then breaks
    for p in m.loose() { let _ = p.kilograms }                         // what nothing holds now, out of the map
    m
}
```

### ruin: buildings that break, bear their weight and come down
```blood
fn cottage(mut w: phys.World, mut b: gfx.Batch) -> (ruin.Ruins, ruin.View, u32) needs { rhi.Host } fails { ruin.Bad } {
    let r = ruin.Ruins.new(mut w, ruin.Options {})
    let plan = ruin.build("room stone from 0 0 to 5 4 high 2.4 thick 0.4\ndoor south at 2 wide 1 high 2")?   // or ruin.COTTAGE; ruin.help() lists the words
    let id = r.add(mut w, plan, math.Vec3.ZERO, math.Quat.IDENTITY)?
    let view = ruin.View.new([plan], id, [])                           // what draws it, with the chips of what breaks
    let model = b.add(view.model())
    (r, view, model)
}
fn cottage_tick(mut r: ruin.Ruins, mut w: phys.World, mut b: gfx.Batch, mut view: ruin.View, model: u32, shot: math.Vec3, dir: math.Vec3) needs { std.tasks.Tasks, rhi.Host } {
    let _ = r.hit(mut w, shot, dir, 60000.0)                           // joules; heavy bodies break it by themselves
    r.step(mut w)                                                      // instead of w.step(); then r.events for dust and sound, r.changed for nav
    for f in view.update(r) { b.remesh(model, f.mesh, view.rubble[f.look], f.from, f.from_idx) }
    b.push_skinned(model, math.Mat4.IDENTITY, view.joints(r, w, 1.0))
}
```

A kit game takes `kit.Wrecks`: materials, dust, noise, and `wrecks.house(mut k, mut w, town.House { kind: "inn" }, pos, yaw)?` for any generated house. A scene file says it in a word: `building kind=house style=brick breaks=yes`; then `level.blast(at, 4.0, 2000000.0)`, `level.hit(at, dir, 1000.0)`, `level.ignite(at, 0.5)`, `level.douse(at, 2.5)`.

### cloth: flags, ropes, soft bodies, things that shatter
```blood
fn flag(at: math.Vec3) -> cloth.World {
    let w = cloth.World { air: cloth.Air { wind: math.Vec3.new(7.0, 0.0, 1.0), gust: 0.4 } }
    let f = cloth.Body.grid(cloth.Sheet { w: 2.4, h: 1.5, at }, cloth.FLAG)
    f.pin_where { p => p.x < at.x + 0.01 }
    w.add(move f)
    w
}   // w.tick(colliders) each step; draw with cloth's `drape`
```

### fluid: liquid, sand, smoke, fire, fur
```blood
fn honey(f: gfx.Frame, solids: fluid.Solids) -> fluid.Liquid needs { rhi.Host } {
    let pool = fluid.Liquid.new(f, solids, fluid.LiquidDesc { matter: fluid.Matter.honey(), cell: 0.02 })
    pool.emitters = [fluid.Source { pos: math.Vec3.new(0.0, 1.0, 0.0), size: math.Vec3.splat(0.05), vel: math.Vec3.new(0.0, -1.0, 0.0), rate: 0.005 }]
    pool
}
```

## People and minds

### anim: people, animals, walking, clips, IK
```blood
fn person(mut b: gfx.Batch) -> (u32, anim.Character) needs { rhi.Host } {
    let c = anim.HumanDesc { height: 1.7, hair_style: .Ponytail }.make()
    (b.add(c.model), c)
}
fn walk(mut w: anim.Walker, rig: anim.Rig, speed: f32, mut pose: Vec<anim.Xf>, mut world: Vec<anim.Xf>, land: geo.Heights) {
    w.tick(rig, anim.Move { forward: speed }, 1.0 / 60.0, mut pose, mut world) { x, z => land.height(x, z) }
}   // start pose and world from rig.rest.clone(); draw: rig.palette(world, mut skin); b.push_skinned(model, w.place().to_mat4(), skin)
```

### cast: finished characters with faces, clothes and gear
```blood
fn ranger(mut b: gfx.Batch, red: math.Vec3) -> cast.Actor needs { rhi.Host, std.tasks.Tasks } fails { cast.Bad } {
    cast.Actor.new(mut b, cast.make("ranger", cast.Options { colours: [("cloak", red)] })?)        // cast.names() lists them
}   // each tick: hero.tick(cast.Act { go: anim.Move { forward: 1.4 } }, 1.0 / 60.0) { x, z => land.height(x, z) }; draw: hero.draw(mut b, eye)
```

### nav: paths and crowds
```blood
fn walkable(land: geo.Heights, crate: geo.Mesh, at: math.Mat4) -> nav.Mesh needs { std.tasks.Tasks } {
    let w = nav.World.new()
    w.ground(land)
    let _ = w.add(crate, at)
    nav.Mesh.bake(w, nav.Bake {})
}
fn way(m: nav.Mesh, a: math.Vec3, b: math.Vec3) -> nav.Path {
    let s = nav.Search.new()
    m.path(mut s, a, b, nav.Filter {})
}
```

### logic: state, input actions, saves, replays, guards, quests
`@derive(logic.State)` on the game's state makes it savable, hashable and replayable. `games/same/errand/sim.blood` uses most parts.
```blood
fn actions() -> logic.Actions {
    let a = logic.Actions.new()
    a.add("jump", "Space PadA TouchR")
    a
}
```

## Sound, text, 2D, film

### mixer: effects from words, engines, music, 3D sound
52 ready sounds: `mixer.Sfx.preset("coin", 1)`, names from `tools/bones docs mixer.PRESETS`. `Sfx.explain(words)` tells how each word of a description was taken.
```blood
fn sounds(mut m: mixer.Mixer) -> mixer.Sound { m.add_recipe(mixer.Sfx.describe("heavy metal door slam with long echo")) }
fn slam(mut m: mixer.Mixer, door: mixer.Sound, at: math.Vec3) { let _ = m.play_at(door, at) }
fn hear(mut m: mixer.Mixer, cam: gfx.Camera, dt: f32) needs { plat.Plat } {
    m.listener = mixer.Listener { pos: cam.eye, forward: cam.target.sub(cam.eye).normalize_or_zero() }
    m.pump(dt)                                                         // once a frame
}
```

### ui: menus, bars, text, touch controls
```blood
fn hud(mut u: ui.Ui, a: app.App, pad: ui.Pad, health: f32) {
    u.begin(a.input, pad, a.w, a.h, a.dt)
    u.open("vitals", ui.Area { anchor: .TopLeft, dx: 24.0, dy: 24.0, gap: 10.0 })
    u.bar("health", health, .Heart, .Danger, "", 260.0)
    u.close()
    u.finish()
}   // pad: ui.Pad.new() once, pad.read() each frame; draw after Frame.finish: paint.draw(mut u.canvas, mut c, .None)
```

### sprite: whole 2D games
Its own frame: no `gfx.Frame`. Start from "A platform game in pixels" in `docs/RECIPES.md`, or from `games/show_sprites`, whose pictures and maps are files.
```blood
fn hero(mut b: sprite.Batch) -> u32 { b.sheet.add(sprite.Art.from_text([".r.", "rrr"], [("r", 0xd04040)])) }
```

### seq: gameplay cameras, cutscenes, films
```blood
fn chase() -> Option<seq.Rig> {
    let .Ok(desc) = seq.RigDesc.parse("chase distance 8 speed_fov 20") else { return .None }
    .Some(seq.Rig.new(desc))
}   // rig.tick([hero], input, dt, { from, dir, max => cast(from, dir, max) }) returns the view
```

### theatre: a film's sounds, voices, clips and effects, by name
`seq` says what a film wants, `theatre` plays it with `mixer`, `vfx` and `anim`. Example: "A cutscene" in `docs/RECIPES.md`.
```blood
fn queen(mut st: theatre.Stage, mut mix: mixer.Mixer, film: seq.Script) {
    let .Some(voice) = mixer.Talker.preset("woman", 7) else { return }
    st.voice(mut mix, film, "queen", voice, mixer.Play {})   // she speaks her subtitles
}
```

### asset, gltf: files
Models, pictures and level text by name, loaded in the background. Files live in `games/NAME/assets`.
```blood
fn rock(mut store: asset.Store) -> asset.Handle { store.load("rock.glb") }        // store.tick() each frame; store.model(h) when ready
```

## Several players

### net: rollback for 2 to 8, or a host for more
Rollback needs a deterministic tick and three functions, `save`, `load` and `tick`. Copy `games/same/arena/arena.blood`; try it with
`tools/net-two.sh GAME "120 20 5"`. Across the internet: an invitation by chat with no server (`Online.invite`, pages in `games/start_coop/invite.blood`), or a relay you run yourself (`tools/relay`), with direct lines where they are possible (`RoomDesc.direct`).
A room is for people who trust each other. For strangers use `realm`.

### realm: a world on a server, for hundreds of strangers
The server decides everything, keeps accounts and saves the world. Copy `games/realm_demo` (the world and its server) and `games/realm_visitor` (the player). [shared-worlds.md](shared-worlds.md) says what to do in which order.
```blood
@derive(Copy) pub struct Stroller { x: f32 = 0.0 }
impl net.Mover for Stroller {                                    // the one rule that both sides share
    fn step(mut s: Stroller, input: u64) { s.x += (input & 3).to_f32() * 0.2 }
    fn correct(mut s: Stroller, fields: [i32]) { s.x = net.unquant(fields[0], 0.01) }
}
/// The player's side, once a frame. `v` comes from `realm.Visit.open`. Gives the others: number and place.
fn stroll(mut v: realm.Visit, mut me: Stroller, input: u64, now_ms: u64) -> Vec<(u32, f32)> needs { plat.Net } {
    v.pump(now_ms)
    for _ in 0..v.steps() { v.client.drive(mut me, v.uid, input) }
    let others: Vec<(u32, f32)> = []
    for e in v.client.present() { if e.0 != v.uid { if v.client.sample(e.0) is .Some(f) { others.push((e.0, f[0] * 0.01)) } } }
    v.flush(now_ms)
    others
}
```

## Figures in 2D

### puppet: heroes, beasts and crowds of bones, drawn with `sprite`
Text makes the figure; [figures.md](figures.md) has the language. Its feet follow from how `x` changes.
```blood
fn herd(mut b: sprite.Batch) -> Vec<puppet.Player> fails { puppet.Bad } {
    let fox = puppet.figure("fox")?                 // keep it: every later call needs it
    let _ = fox.pack(mut b.sheet)
    [{ let q = puppet.Player.new(fox); let _ = q.go(fox, 0.0); q.x = i.to_f32() * 60.0; q } for i in 0..5u32]
}   // every tick q.x += …; q.tick(fox, 1.0 / 60.0); every picture q.draw(fox, mut b)
```

### art: your own 2D pictures and maps, from files
`Dep { name: "art", allow_ffi: true }` beside `sprite`. The whole of a hero in a level is a recipe: "A hero and a level from your own files" in `docs/RECIPES.md`. Look first: `tools/bones sprite show FILE`.
```blood
pub struct Pictures { pub shelf: art.Shelf, pub hero: u64, pub level: u64 }
pub fn Pictures.ask(folder: str) -> Pictures {
    let s = art.Shelf.new()
    Pictures { hero: s.look("${folder}hero.aseprite"), level: s.map("${folder}level.tmx"), shelf: s }
}
/// Every frame. False until all is there; afterwards it follows files that are saved.
pub fn Pictures.ready(mut p: Pictures, mut b: sprite.Batch) -> bool needs { plat.Plat } { p.shelf.tick(mut b.sheet) }
```

### draw: cards, badges, icons from a text recipe
`Dep { name: "draw", caps: [.Scheduler] }`. Mostly you need no code: `tools/bones sprite draw FILE --save games/NAME/assets/cards.png`, then load `cards.json` with `art.Shelf`. The language: `tools/bones sprite guide`. In code, for pictures that depend on the game:
```blood
pub fn badge(n: u32) -> sprite.Art fails { model.Bad } {
    let d = draw.pictures("""
        picture badge view=(40,40) size=80
        param n=1
        back: star 8 19 16 at=(20,20) round=2 gold stroke=brown width=1.5 edge=inside
        t: text n at=(20,20) size=18 fit=22 font=heavy brown
        """, "n=$n")?
    sprite.Art { w: d.pictures[0].w, h: d.pictures[0].h, px: d.pictures[0].px.clone() }
}
```

### style: one look for drawings and models
`Dep { name: "style" }`. Mostly you need no code: `style art=comic-ink` in a recipe, `--style NAME` on `tools/bones sprite draw` and `tools/bones model`, or `games/NAME/assets/styles.txt` for a whole game. In code, for a tool or an editor of yours; `lines` is the text of a .style file:
```blood
pub fn card_in(lines: str, recipe: str) -> draw.Drawing fails { model.Bad, style.Bad } {
    let c = style.Choice {}
    c.add(style.parse(lines)?)
    c.command = style.pick("comic-ink main=#bc3541")?
    draw.paint_in(draw.read(recipe)?, "size=512", c)?
}
```
`model.build_text_with(recipe, "", [], c)?` does the same for a model, and `model.ink_of(art, 512)` gives the lines and steps of light for `model.View { ink }`.
