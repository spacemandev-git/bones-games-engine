# Recipes

Short answers to things people ask for. Made by `node tools/recipes.mjs` from `games/recipes`: change the code there, not here.

Copy a snippet into a file of your game under its own `namespace` line, and add the packages it names to `package.blood` (each engine's README and
`games/recipes/package.blood` show how). The game around it has the shape of `games/starter`. "Every tick" means 60 times a second: `logic.Clock`
counts ticks for you. For `needs { std.tasks.Tasks }`, `main` provides `std.tasks.PoolTasks` and the web exports `par.Web`. Look at one with `RECIPE=door tools/shot.sh recipes build/door.png 120`, or play with it: `RECIPE=car build/recipes`.

**Things in the world:** [a door that opens when I come near](#a-door-that-opens-when-i-come-near), [a lamp that flickers and casts a shadow](#a-lamp-that-flickers-and-casts-a-shadow), [coins to collect, with a score](#coins-to-collect-with-a-score), [a flag in the wind](#a-flag-in-the-wind), [smoke from a chimney](#smoke-from-a-chimney), [crates that fall over when I throw something](#crates-that-fall-over-when-i-throw-something), [a house that breaks where I hit it](#a-house-that-breaks-where-i-hit-it), [a house of the town that comes down when I blow it up](#a-house-of-the-town-that-comes-down-when-i-blow-it-up), [any model of mine that breaks and falls like a building](#any-model-of-mine-that-breaks-and-falls-like-a-building), [an explosion that throws things about](#an-explosion-that-throws-things-about), [marks that stay where something hit](#marks-that-stay-where-something-hit).

**Land, sky and weather:** [a world of blocks to dig and blow up](#a-world-of-blocks-to-dig-and-blow-up), [mountains made from a sentence](#mountains-made-from-a-sentence), [a forest with a clearing](#a-forest-with-a-clearing), [a land and its plants from one sentence](#a-land-and-its-plants-from-one-sentence), [a village I can walk through](#a-village-i-can-walk-through), [day and night](#day-and-night), [rain that wets the ground](#rain-that-wets-the-ground).

**Space:** [a planet with air, clouds, lit towns and a moon](#a-planet-with-air-clouds-lit-towns-and-a-moon), [a gas giant with rings](#a-gas-giant-with-rings), [flying through an asteroid belt](#flying-through-an-asteroid-belt), [a nebula and a sky full of stars](#a-nebula-and-a-sky-full-of-stars).

**Moving about:** [a character that walks on hills](#a-character-that-walks-on-hills), [a player that jumps and cannot walk through walls](#a-player-that-jumps-and-cannot-walk-through-walls), [a camera that follows me](#a-camera-that-follows-me), [a gamepad that shakes, turns the camera and shows its own signs](#a-gamepad-that-shakes-turns-the-camera-and-shows-its-own-signs), [a car that drives](#a-car-that-drives), [a boat on the sea](#a-boat-on-the-sea).

**Others:** [a guard that notices me](#a-guard-that-notices-me), [enemies that find their way round walls](#enemies-that-find-their-way-round-walls), [somebody to talk to](#somebody-to-talk-to), [two players over the net](#two-players-over-the-net), [a world on a server that a thousand players share](#a-world-on-a-server-that-a-thousand-players-share), [a figure from an FBX file that moves and holds things](#a-figure-from-an-fbx-file-that-moves-and-holds-things), [two to four players at one screen](#two-to-four-players-at-one-screen).

**Screen, sound and story:** [a platform game in pixels](#a-platform-game-in-pixels), [painted pixel art](#painted-pixel-art), [pixel figures in a 3D world](#pixel-figures-in-a-3d-world), [a 2D figure that walks and changes clothes](#a-2d-figure-that-walks-and-changes-clothes), [a picture that bends where its pins move it](#a-picture-that-bends-where-its-pins-move-it), [a health bar](#a-health-bar), [a pause menu](#a-pause-menu), [save the game](#save-the-game), [music that follows the danger](#music-that-follows-the-danger), [footsteps that fit the ground](#footsteps-that-fit-the-ground), [a cutscene](#a-cutscene), [a line in any script, with a caret that never cuts a letter](#a-line-in-any-script-with-a-caret-that-never-cuts-a-letter), [a menu in several languages, from right to left too](#a-menu-in-several-languages-from-right-to-left-too), [a hero and a level from your own files](#a-hero-and-a-level-from-your-own-files).

## A door that opens when I come near
Packages: `geo` `gfx` `math` `rhi`
```blood
pub struct Door { pub at: math.Vec3, pub near: f32 = 2.5, pub open: f32 = 0.0, leaf: u32 = 0 }
/// `at` is the middle of the threshold.
pub fn Door.new(mut b: gfx.Batch, at: math.Vec3) -> Door needs { rhi.Host } {
    Door { at, leaf: b.add_mesh(geo.box(math.Vec3.new(1.0, 2.1, 0.06)), geo.Material { albedo: math.Vec3.new(0.35, 0.14, 0.05), rough: 0.5 }) }
}
/// Every tick. True while the way is free: until then, treat the doorway as a wall.
pub fn Door.tick(mut d: Door, player: math.Vec3) -> bool {
    let want: f32 = if d.at.distance(player) < d.near { 1.0 } else { 0.0 }
    d.open += (want - d.open).clamp(-0.025, 0.025)
    d.open > 0.7
}
pub fn Door.draw(d: Door, mut b: gfx.Batch) {
    let hinge = math.Mat4.from_translation(d.at.add(math.Vec3.new(-0.5, 1.05, 0.0)))
    let swing = math.Mat4.from_rotation_y(std.f32.smoothstep(0.0, 1.0, d.open) * 1.7)
    b.push(d.leaf, hinge.mul(swing).mul(math.Mat4.from_translation(math.Vec3.new(0.5, 0.0, 0.0))))
}
```
Change `near` for the distance, 0.025 for the speed (1/40 of the way per tick) and 1.7 for the angle in radians; negative opens the other way.

## A lamp that flickers and casts a shadow
Packages: `gfx` `math`
```blood
/// Give it to `Frame.begin` in the list of lights, and draw the shadow passes with `for k in g.frame.shadows()`, as games/starter does.
pub fn flicker_lamp(at: math.Vec3, time: f64, seed: f32) -> gfx.Light {
    let t = time.to_f32() + seed * 17.0
    // Sines whose periods never meet look like chance; now and then both of the last two are high, and the contact fails.
    let breath = 0.86 + 0.08 * (t * 9.0).sin() + 0.06 * (t * 23.7).sin()
    let fault: f32 = if (t * 1.3).sin() * (t * 7.1).sin() > 0.6 { 0.15 } else { 1.0 }
    gfx.Light { pos: at, range: 14.0, color: math.Vec3.new(1.0, 0.55, 0.22).scale(45.0 * breath * fault), shadow: true }
}
```
Change `color` and 45 for hue and strength, 0.6 for how often it fails (1 never does); `spot: true` with `dir` and `angle` makes it a street lamp.

## Coins to collect, with a score
Packages: `geo` `gfx` `logic` `math` `rhi`
```blood
pub struct Coins { pub left: Vec<math.Vec3>, pub score: logic.Score = logic.Score {}, model: u32 = 0 }
pub fn Coins.new(mut b: gfx.Batch, move at: Vec<math.Vec3>) -> Coins needs { rhi.Host } {
    Coins { left: at, model: b.add_mesh(geo.sphere(0.3, 24), geo.Material { albedo: math.Vec3.new(1.0, 0.70, 0.20), rough: 0.22, metal: 1.0 }) }
}
/// Every tick: how many were picked up just now, for a sound. Quick ones in a row count double, triple and so on.
pub fn Coins.tick(mut c: Coins, player: math.Vec3) -> u64 {
    c.score.step()
    let before = c.left.len()
    c.left = [p for p in c.left if p.distance(player) > 1.0]
    for _ in c.left.len()..before { let _ = c.score.add(10) }
    before - c.left.len()
}
pub fn Coins.draw(c: Coins, mut b: gfx.Batch, time: f64) {
    let spin = math.Mat4.from_rotation_y((time * 3.0).to_f32()).mul(math.Mat4.from_scale(math.Vec3.new(1.0, 1.0, 0.15)))
    for p in c.left { b.push(c.model, math.Mat4.from_translation(p.add(math.Vec3.new(0.0, 0.6, 0.0))).mul(spin)) }
}
```
Change 1.0 for the reach, 10 for the worth, `logic.Score { window: 5.0 }` for the seconds a row may pause; `score.points` goes on the screen.

## A flag in the wind
Packages: `cloth` `gfx` `math` `rhi`
```blood
pub struct Flag { pub world: cloth.World, pub drape: cloth.Drape }
/// `top` is the top of the pole. The left edge is tied to it, the rest is free.
pub fn Flag.new(f: gfx.Frame, top: math.Vec3) -> Flag needs { rhi.Host } {
    let drape = cloth.Drape.new(f)
    let flag = cloth.Body.grid(cloth.Sheet { w: 2.4, h: 1.5, at: top }, cloth.FLAG)
    flag.look = drape.look(cloth.Look { color: math.Vec3.new(0.65, 0.04, 0.04), second: math.Vec3.new(0.85, 0.7, 0.3), pattern: .Hem, w: 2.4, h: 1.5, scale: 0.1 })
    flag.pin_where { p => p.x < top.x + 0.01 }
    let world = cloth.World { air: cloth.Air { wind: math.Vec3.new(7.0, 0.0, 1.5), gust: 0.4 } }
    let _ = world.add(move flag)
    Flag { world, drape }
}
pub fn Flag.tick(mut f: Flag) needs { std.tasks.Tasks } { f.world.tick([]) }
/// Once a frame, before the passes. Then `drape.cast(mut c)` in each shadow pass and `drape.draw(mut c)` in the opaque pass.
pub fn Flag.upload(mut f: Flag, eye: math.Vec3) needs { rhi.Host, std.tasks.Tasks } {
    f.world.pose(1.0, eye)
    f.drape.clear()
    f.drape.push(f.world, 1.0)
    f.drape.upload()
}
```
Change `wind` and `gust` for the weather, `w` and `h` for the size, `pattern` for the design; a `cloth.Collider` in `tick` lets things push it.

## Smoke from a chimney
Packages: `math` `vfx`
```blood
const CHIMNEY: str = """
effect chimney
duration 4
loop yes
layer smoke sprites
  rate 9
  shape disc 0.12
  look smoke
  speed 0.8..1.2
  life 4..6
  size 0.35..0.5
  grow 0:0.7 1:4
  spin -15..15
  noise 0.4 1
  wind 0.3
  color 0:#6a6460 1:#a5a5a8
  alpha 0:0 0.1:0.4 1:0
"""
/// Lights every chimney; `mouths` are their openings. `engine/town` lists its own in `places`, with the kind "chimney".
/// Keep the answers to `stop` one when the fire goes out.
pub fn smoke_from(mut fx: vfx.Vfx, mouths: [math.Vec3]) -> Vec<vfx.Playing> {
    let smoke = fx.define(vfx.parse(CHIMNEY).effect)
    [fx.play(smoke, vfx.Place { pos }) for pos in mouths]
}
```
Change `rate` and `alpha` for thicker smoke, `wind` for how far it leans, `color` (young:old) for what burns.

## Crates that fall over when I throw something
Packages: `math` `phys`
```blood
pub struct Yard { pub world: phys.World, pub crates: Vec<u32> = [], pub balls: Vec<u32> = [], ball: u32 }
pub fn Yard.new() -> Yard {
    let w = phys.World.new()
    let _ = w.add(phys.BodyDesc { shape: w.box(math.Vec3.new(80.0, 1.0, 80.0)), kind: .Static, pos: math.Vec3.new(0.0, -0.5, 0.0) })
    let (cube, ball) = (w.box(math.Vec3.ONE), w.sphere(0.25))
    let crates: Vec<u32> = []
    for y in 0..5u32 { for x in 0..5 - y {
        let at = math.Vec3.new((x.to_f32() - (4 - y).to_f32() * 0.5) * 1.05, y.to_f32() + 0.5, 0.0)
        crates.push(w.add(phys.BodyDesc { shape: cube, pos: at, density: 120.0 }))
    } }
    Yard { world: w, crates, ball }
}
pub fn Yard.throw(mut y: Yard, from: math.Vec3, dir: math.Vec3) {
    y.balls.push(y.world.add(phys.BodyDesc { shape: y.ball, pos: from, vel: dir.scale(25.0), density: 3000.0 }))
}
/// Every tick. Draw each body with `b.push(model, world.transform(id))`.
pub fn Yard.tick(mut y: Yard) needs { std.tasks.Tasks } { y.world.step() }
```
Change 25 for the speed of the throw, `density` for the weight (wood 600, steel 7800), `friction` and `restitution` for slip and bounce.

## A house that breaks where I hit it
Packages: `gfx` `math` `phys` `rhi` `ruin`
```blood
const COT: str = "room stone from 0 0 to 5 4 high 2.4 thick 0.4\ndoor south at 1.5 wide 1 high 2\nwindow south at 3.7 wide 0.9 high 0.9 sill 1 glass\nroof tile from 0 0 to 5 4 up 2.4 high 2 over 0.3 along x gables stone"
pub struct Wreck { pub world: phys.World, pub ruins: ruin.Ruins, view: ruin.View, house: u32 }
pub fn Wreck.new(mut b: gfx.Batch, pos: math.Vec3) -> Wreck needs { rhi.Host } fails { ruin.Bad } {
    let w = phys.World.new()
    let _ = w.add(phys.BodyDesc { shape: w.box(math.Vec3.new(80.0, 1.0, 80.0)), kind: .Static, pos: math.Vec3.new(0.0, -0.5, 0.0) })
    let (r, plan) = (ruin.Ruins.new(mut w, ruin.Options {}), ruin.build(COT)?)
    let _ = r.add(mut w, plan, pos, math.Quat.IDENTITY)?
    let view = ruin.View.new([plan], 0, [])
    Wreck { house: b.add(view.model()), ruins: r, view, world: w }
}
/// A shot along `dir`, wherever it lands. Heavy bodies of the same world break the house by themselves.
pub fn Wreck.shoot(mut h: Wreck, from: math.Vec3, dir: math.Vec3) {
    if h.world.ray(from, dir, 100.0, phys.Filter {}) is .Some(at) { let _ = h.ruins.hit(mut h.world, at.pos, dir, 60000.0) }
}
/// Every tick, instead of `world.step()`. Then `ruins.events` says where to puff dust and what to play, `ruins.changed` which boxes ways must avoid.
pub fn Wreck.tick(mut h: Wreck) needs { std.tasks.Tasks } { h.ruins.step(mut h.world) }
pub fn Wreck.draw(mut h: Wreck, mut b: gfx.Batch) needs { rhi.Host } {
    // The chips of what broke since the last frame, then all of it.
    for f in h.view.update(h.ruins) { b.remesh(h.house, f.mesh, h.view.rubble[f.look], f.from, f.from_idx) }
    b.push_skinned(h.house, math.Mat4.IDENTITY, h.view.joints(h.ruins, h.world, 1.0))
}
```
Change the text for other buildings (`ruin.help()` lists the words, `ruin.TOWER`, `BRIDGE` and `HALL` are ready), 60000 for the joules of a shot: a hammer has 500, a cannonball 100000.

## A house of the town that comes down when I blow it up
Packages: `kit` `math` `phys` `plat` `rhi` `ruin` `town`
```blood
pub struct Street { pub k: kit.Kit, pub world: phys.World, pub houses: kit.Wrecks }
/// Generated houses in a row, whole until something breaks them.
pub fn Street.new(kinds: [str], style: str) -> Street needs { rhi.Host, plat.Plat } fails { ruin.Bad } {
    let k = kit.Kit.open(kit.KitDesc { title: "Street" })
    let w = phys.World.new()
    let _ = w.add(phys.BodyDesc { shape: w.box(math.Vec3.new(200.0, 1.0, 200.0)), kind: .Static, pos: math.Vec3.new(0.0, -0.5, 0.0) })
    let houses = kit.Wrecks.new(mut k, mut w, ruin.Options {})
    for i in 0..kinds.len() {
        let house = town.House { kind: kinds[i].clone(), style: style.clone(), seed: i.to_u32() + 1 }
        let _ = houses.house(mut k, mut w, house, math.Vec3.new(i.to_f32() * 13.0, 0.0, 0.0), 0.0)?
    }
    Street { k, world: w, houses }
}
/// A barrel of powder: metres, and joules. A cannonball is a body with speed: `world.add` one, and it breaks what it hits.
pub fn Street.blast(mut s: Street, at: math.Vec3) { let _ = s.houses.ruins.blast(mut s.world, at, 4.0, 2500000.0) }
/// Every tick, in place of `world.step()`, dust and noise included.
pub fn Street.tick(mut s: Street) needs { std.tasks.Tasks } { s.houses.step(mut s.k, mut s.world) }
/// Every frame, before `k.show()`.
pub fn Street.draw(mut s: Street) needs { rhi.Host } { s.houses.draw(mut s.k, s.world) }
```
Change the style: stone, timber, brick, nordic, colonial, mediterranean, alpine, adobe. `houses.add(mut k, mut w, ruin.TOWER, pos, yaw)` puts up a structure of your own words.

## Any model of mine that breaks and falls like a building
Packages: `cloth` `geo` `ruin`
```blood
/// Cuts a closed mesh with `cloth.fracture`. What touches the ground at y = 0 is held by it.
pub fn breakable(m: geo.Mesh, stuff: ruin.Stuff, pieces: u32) -> ruin.Plan {
    let kind = match stuff { .Wood => cloth.Break.Wood, .Glass => cloth.Break.Glass, _ => cloth.Break.Stone }
    let b = cloth.fracture(m, cloth.Fracture { kind, pieces })
    let p = ruin.Plan { name: m.name.clone() }
    for q in b.pieces { let _ = p.chunk(stuff, q.mesh, q.fresh, q.at, q.volume, q.at.y + q.mesh.bounds().min.y < 0.02) }
    for k in b.bonds { p.join(k.a, k.b, k.area, k.at, k.n) }
    p
}
```
Change `pieces` for finer rubble. Then `ruins.add(mut world, plan, pos, rot)` and a `ruin.View`, as for a house that breaks where I hit it.

## An explosion that throws things about
Packages: `math` `mixer` `phys` `vfx`
```blood
pub struct Bang { boom: vfx.Known, sound: mixer.Sound }
pub fn Bang.new(mut fx: vfx.Vfx, mut m: mixer.Mixer) -> Bang {
    Bang { boom: fx.define(vfx.preset("explosion") ?? vfx.Effect {}), sound: m.add_recipe(mixer.Sfx.describe("huge deep explosion with long echo")) }
}
/// Fire, light and debris, a shove for every body near, the sound, and how much it hurts somebody at `ear`: 0 to 100.
pub fn Bang.go(b: Bang, at: math.Vec3, ear: math.Vec3, mut fx: vfx.Vfx, mut w: phys.World, mut m: mixer.Mixer) -> f32 {
    let _ = fx.play(b.boom, vfx.Place { pos: at, scale: 1.5 })
    w.blast(at, 8.0, 900.0)
    let _ = m.play_at(b.sound, at)
    let near = (1.0 - ear.distance(at) / 8.0).clamp(0.0, 1.0)
    near * near * 100.0
}
```
Change 8 for the reach in metres and 900 for the force. `fx.lights(mut lights)` lights the scene with it, `eye.add(fx.shake(eye))` shakes the camera.

## Marks that stay where something hit
Packages: `gfx` `mat` `math` `rhi`
```blood
const BURN: str = """
size = 1.6
r = pow((u-0.5)*(u-0.5) + (v-0.5)*(v-0.5), 0.5)*2
burnt = 1 - smooth(r + (fbm(7, octaves=5)-0.5)*0.9, 0.2, 0.8)
color = #0c0a09
rough = 0.95
opacity = burnt
"""
pub struct Marks { burn: gfx.Decal, ring: u32 }
/// Bakes the picture and makes room for the last 100 marks; the oldest fade. Two dozen ready recipes are in `library/decals`.
pub fn Marks.new(mut f: gfx.Frame) -> Marks needs { rhi.Host } fails { mat.Bad } {
    let baker = mat.Baker.new()
    Marks { burn: baker.decal(mut f, mat.compile(BURN, [], 1)?, 256), ring: f.decals.ring(100) }
}
/// `normal` is that of the ground or wall. Whatever stands in the box, 0.3 m to both sides of `at`, wears it, light and shadow included.
pub fn Marks.leave(m: Marks, mut f: gfx.Frame, at: math.Vec3, normal: math.Vec3, size: f32) {
    let _ = f.decals.mark(m.ring, gfx.Decal { at, facing: normal, turn: at.x * 7.0, size: m.burn.size.scale(size), ..m.burn })
}
```
Change `life: 20.0` into the decal to let each mark fade after 20 seconds; `f.decals.add` lays one that stays, such as a poster or a puddle.

## A world of blocks to dig and blow up
Packages: `kit` `math` `phys` `plat` `rhi` `voxel`
```blood
pub struct Digging { pub k: kit.Kit, pub world: phys.World, pub land: kit.Voxels, pub eye: math.Vec3 }
/// Land from a sentence, one metre a block. Spans that are too long come down, wood burns, 150 blocks at a time, and lakes run into holes. It loads around `eye`.
pub fn Digging.new(words: str, seed: u32) -> Digging needs { rhi.Host, plat.Plat, std.tasks.Tasks } {
    let k = kit.Kit.open(kit.KitDesc { title: "Digging", camera: "first" })
    let recipe = voxel.describe(words, seed).0
    let land = kit.Voxels.new(mut k, kit.VoxelsDesc { map: voxel.MapDesc { recipe: .Some(recipe), burden: 1.0, fires: 150, flow: 40 } })
    let foot = recipe.start(land.map.palette, 0, 0)
    let eye = math.Vec3.new(foot[0].to_f32(), foot[1].to_f32() + 9.0, foot[2].to_f32())
    land.arrive(eye)
    Digging { k, world: phys.World.new(), land, eye }
}
/// Every tick, in place of `world.step()`: what nothing holds any more falls, and breaks where it lands.
pub fn Digging.tick(mut d: Digging) needs { std.tasks.Tasks } { d.land.step(mut d.world, [d.eye]) }
/// Takes out what lies ahead: 9 breaks stone (4) almost to the rim. `blast` in place of `dig` throws it about.
pub fn Digging.dig(mut d: Digging, dir: math.Vec3, radius: f32) {
    if d.land.ray(d.world, d.eye, dir, 60.0) is .Some(h) { let _ = d.land.dig(mut d.world, h.pos, radius, 9.0) }
}
/// One blow of a pick, about four a second: cracks come first. Dirt takes one, stone four. Gives the name of a block that broke.
pub fn Digging.strike(mut d: Digging, dir: math.Vec3) -> str {
    if d.land.strike(mut d.world, d.eye, dir, 5.0, 1.0) is .Some(b) && b.broke { d.land.map.palette.blocks[b.block.to_u64()].name.clone() } else { "" }
}
pub fn Digging.draw(mut d: Digging) needs { rhi.Host, plat.Plat, std.tasks.Tasks } {
    d.land.draw(mut d.k, d.world)
    d.land.show(mut d.k)
}
```
Change the words: "snowy mountains with caves", "floating islands", "desert canyon". `land.map.sketch("box brick at=0,0,0 size=8,3,6 hollow=1", at)` builds, `map.save()` keeps what was changed.

## Mountains made from a sentence
Packages: `gfx` `math` `rhi` `terrain`
```blood
/// Takes a second or more: call it while loading. In the frame: `view.update(mut map, frame)` after `Frame.begin`, `view.compute(mut c, 0)`
/// before the passes, `view.cast(mut c, k)` in shadow pass `k` and `view.draw(mut c)` in the opaque pass.
pub fn make_land(f: gfx.Frame, words: str) -> (terrain.Map, terrain.View) needs { rhi.Host, std.tasks.Tasks } fails { terrain.Bad } {
    let map = terrain.build(terrain.Recipe.describe(words)?)?
    let view = terrain.View.new(f, map, terrain.ViewDesc {})
    (map, view)
}
/// Where to stand: the ground as drawn, small bumps included.
pub fn on_ground(m: terrain.Map, x: f32, z: f32) -> math.Vec3 { math.Vec3.new(x, m.surface(x, z), z) }
```
Change the words: "desert canyon", "volcanic island with a crater"; lakes and rivers come as data in `map.water`, for `engine/water` to draw; `terrain.Recipe.describe(words)?.print()` is the same land as text to fine-tune.

## A forest with a clearing
Packages: `foliage` `geo` `gfx` `rhi`
```blood
/// Oaks and birches, ferns below them, none within 9 m of the middle. In the frame, after `Frame.begin`: `forest.sync(mut scatter)`,
/// `forest.compute` before the passes, `forest.cast(mut c, k)` in shadow pass `k`, `forest.draw(mut c)` in the opaque pass.
pub fn plant_forest(f: gfx.Frame, land: geo.Heights, seed: u32) -> (foliage.Forest, foliage.Scatter) needs { rhi.Host, std.tasks.Tasks } {
    let kinds = [foliage.oak(), foliage.birch(), foliage.fern()]
    let plan = foliage.Planting { seed, kinds: [k.kind() for k in kinds], rules: [
        foliage.Rule { species: [foliage.Share { species: 0, weight: 1.0 }, foliage.Share { species: 1, weight: 0.7 }], spacing: 5.5, scale_min: 0.7, scale_max: 1.3 }
        foliage.Rule { species: [foliage.Share { species: 2, weight: 1.0 }], spacing: 1.2, density: 0.7, near: 0, near_max: 6.0 }
    ], clearings: [foliage.Clearing { x: 0.0, z: 0.0, radius: 9.0 }] }
    let scatter = foliage.Scatter.new(move plan, land)
    let forest = foliage.Forest.new(f, kinds, foliage.ForestDesc {})
    forest.place(mut scatter)
    (forest, scatter)
}
```
Change the species (pine, spruce, palm, willow, cherry, bush, reeds, flowers …) and `spacing`; `scatter.trunks(x, z, 3.0)` gives the trunks to bump into.

## A land and its plants from one sentence
Packages: `foliage` `gfx` `rhi` `terrain` `water`
```blood
/// Say "autumn forest with a waterfall" or "desert oasis with palm trees": land, species, season and where each kind stands
/// come from the same words. Draw the land as in `mountains` and the plants as in `forest`; `wild.recipes` holds the species.
pub fn wild_land(f: gfx.Frame, words: str) -> (terrain.Map, foliage.Forest, foliage.Scatter) needs { rhi.Host, std.tasks.Tasks } fails { terrain.Bad } {
    let m = terrain.build(terrain.Recipe.describe(words)?)?
    let wild = foliage.Wild.describe(words, foliage.Site { size: m.recipe.size, sea: m.water.sea, snow: m.recipe.snow_line() })
    wild.water(m.heights, m.damp())
    let scatter = foliage.Scatter.new(wild.plan, m.heights)
    let forest = foliage.Forest.new(f, wild.recipes, foliage.ForestDesc {})
    forest.place(mut scatter)
    (m, forest, scatter)
}
```
Change the words (`LAND="…" build/terrain_demo` shows them), or `wild.plan.rules` before planting. Ferns and flowers keep to `Site.reach` metres round `Site.x`, `z`.

## A village I can walk through
Packages: `geo` `gfx` `math` `rhi` `town`
```blood
pub struct Village { pub town: town.Town, ids: Vec<u32>, pub open: Vec<f32> }
/// Builds from everyday words and shapes `land` to fit: make the ground's mesh afterwards.
pub fn Village.new(mut b: gfx.Batch, mut land: geo.Heights, words: str) -> Village needs { rhi.Host } {
    let t = town.Town.describe(words).build(land)
    t.terrace(mut land)
    t.pack(48.0)
    Village { ids: [b.add(m) for m in t.models], open: Vec.filled(t.doors.len(), 0.0f32), town: t }
}
/// Every tick: doors open for whoever stands near.
pub fn Village.tick(mut v: Village, player: math.Vec3) {
    for k in 0..v.open.len() {
        let near = v.town.doors[k].hinge.distance(player) < 2.2
        v.open[k] = (v.open[k] + (if near { 0.04 } else { -0.03 })).clamp(0.0, 1.0)
    }
}
pub fn Village.draw(v: Village, mut b: gfx.Batch) {
    for p in v.town.placed { b.push_tinted(v.ids[p.model.to_u64()], p.at, p.tint.extend(1.0)) }
    for k in 0..v.open.len() { b.push(v.ids[v.town.doors[k].model.to_u64()], v.town.doors[k].at(v.open[k])) }
}
```
Change the words: "small walled desert town, 12 houses", "alpine village with an inn and a river". `town.solids` are the walls to collide with.

## Day and night
Packages: `app` `gfx` `math` `rhi` `sky`
```blood
pub struct Day { pub sky: sky.Sky, pub hour: f64 = 8.0, pub minutes: f64 = 10.0 }
pub fn Day.new(mut f: gfx.Frame) -> Day needs { rhi.Host } { Day { sky: sky.Sky.new(mut f, sky.SkyDesc {}) } }
/// Once a frame: moves the sun, moon and stars, and returns the light to give to `Frame.begin`.
pub fn Day.light(mut d: Day, a: app.App, eye: math.Vec3) -> gfx.Environment needs { rhi.Host } {
    d.hour += a.dt.to_f64() * 24.0 / (d.minutes * 60.0)
    let h = sky.Heavens.at(sky.When { month: 6, day: 21, hour: d.hour, latitude: 47.0, longitude: 0.0 })
    d.sky.prepare(a.w, a.h, sky.View { time: a.time, eye, heavens: h, weather: sky.Weather.FAIR })
}
/// True when lamps should be lit.
pub fn Day.dark(d: Day) -> bool { d.hour % 24.0 < 4.5 || d.hour % 24.0 > 19.8 }
```
Change `minutes`, the real minutes a day lasts. In the frame: `sky.compute` after the shadows, `sky.draw` last in the opaque pass, `sky.draw_late` first in the late pass.

## Rain that wets the ground
Packages: `gfx` `math` `vfx`
```blood
pub struct Rain { pub wet: f32 = 0.0, drops: vfx.Known, falling: Option<vfx.Playing> = Option.None }
pub fn Rain.new(mut fx: vfx.Vfx) -> Rain { Rain { drops: fx.define(vfx.preset("rain") ?? vfx.Effect {}) } }
/// Every tick, before `Frame.begin` gets `env`. Rain follows the eye; the ground soaks it up and dries again.
pub fn Rain.tick(mut r: Rain, mut fx: vfx.Vfx, eye: math.Vec3, on: bool, mut env: gfx.Environment) {
    let here = vfx.Place { pos: math.Vec3.new(eye.x, 0.0, eye.z) }
    match r.falling {
        .Some(p) => if on { fx.move_to(p, here) } else {
            fx.stop(p)
            r.falling = .None
        }
        .None => if on { r.falling = .Some(fx.play(r.drops, here)) }
    }
    r.wet = (r.wet + (if on { 1.0 / 900.0 } else { -1.0 / 3600.0 })).clamp(0.0, 1.0)
    env.wetness = r.wet
    if on {
        env.sun_color = env.sun_color.scale(0.15)
        env.zenith = math.Vec3.new(0.20, 0.23, 0.27)
        env.horizon = math.Vec3.new(0.30, 0.33, 0.36)
    }
}
```
Change 900 and 3600, the ticks until soaked and until dry; the preset "snow" falls the same way (then leave `wetness` at 0).

## A planet with air, clouds, lit towns and a moon
Packages: `kit` `math` `plat` `rhi` `space`
```blood
/// Once, while loading. A line for each thing, in the words of a scene: the ground and its sky go, and open space is there.
pub fn homeworld(mut k: kit.Kit) needs { rhi.Host, plat.Plat } {
    // Where the sun stands, also from below. Low beside the planet it shows a night side.
    k.env.sun_dir = math.Vec3.new(0.85, 0.25, 0.45)
    k.space("""
planet earthlike seed=4 radius=300 clouds=0.5 air #6fa8ff night_lights day=900
moon craters seed=5 radius=60 orbit=560 month=900 turn=20
stars milky_way=0.4
""")
}
/// Every tick: does this ship touch a world? Nothing stops it by itself.
pub fn crashed(k: kit.Kit, ship: math.Vec3, size: f32) -> bool {
    for id in 0..2u64 { if k.cosmos[0].space.planet(id) is .Some(p) { if p.at.distance(ship) < p.radius + size { return true } } }
    false
}
```
Change `earthlike` to `ocean`, `desert`, `rock`, `ice`, `lava`, `gas` or `toxic`, or to a name such as `mars`; another `seed` is another world. In a scene file the same lines stand in an entity.

## A gas giant with rings
Packages: `kit` `math` `plat` `rhi` `space`
```blood
/// Once, while loading. The rings take the planet's shadow and throw their own.
pub fn ringed(mut k: kit.Kit) needs { rhi.Host, plat.Plat } {
    k.env.sun_dir = math.Vec3.new(0.7, 0.45, 0.6)
    k.space("""
planet gas storm bands=11 seed=3 radius=300 tilt=21 lean=25 day=500
rings #efe6d6 inner=1.32 outer=2.35
moon ice cracks seed=2 radius=26 orbit=860 month=900 turn=200
""")
}
/// While the game runs: the same planet in other colours, for a menu in which players make their own. New bands are made aside and come when they are ready.
pub fn repaint(mut k: kit.Kit, color: math.Vec3, seed: u32) {
    if k.cosmos[0].space.planet(0) is .Some(p) { k.cosmos[0].space.change(0, space.Planet { color, seed, ..p }) }
}
```
Change `bands`, `inner` and `outer` (in radii of the planet), or take `saturn`, `jupiter`, `uranus` or `neptune` instead of `gas`. `dense=0.1` makes the rings a breath of dust.

## Flying through an asteroid belt
Packages: `app` `kit` `math` `plat` `rhi`
```blood
/// Once, while loading: a belt round a dead world. `asteroids field` is a cloud of them to fly into instead.
pub fn rocks(mut k: kit.Kit) needs { rhi.Host, plat.Plat } {
    k.env.sun_dir = math.Vec3.new(0.6, 0.35, 0.7)
    k.space("""
planet rock craters seed=2 radius=160
asteroids belt n=900 radius=480 wide=190 high=36 size=11 seed=3
""")
}
/// Every tick: the rock that a ship of this size touches, for a crash, a shot or a drill.
pub fn struck(k: kit.Kit, ship: math.Vec3, size: f32) -> Option<u32> {
    let belt = k.cosmos[0].belts[0]
    for i in 0..belt.n {
        let rock = belt.stone(i, k.sky_time + k.app.time)
        if rock.at.distance(ship) < rock.radius + size { return .Some(i) }
    }
    .None
}
```
Change `n` (up to 5000), `size` (the largest; most are far smaller) and `day`, the seconds for one round. `radius` is where the belt is densest.

## A nebula and a sky full of stars
Packages: `kit` `math` `plat` `rhi` `space`
```blood
/// Once, while loading. It lies behind everything and lights the ships a little in its colours.
pub fn nebula(mut k: kit.Kit) needs { rhi.Host, plat.Plat } {
    k.env.sun_dir = math.Vec3.new(-0.5, 0.3, 0.8)
    k.space("""
nebula #a8506a #5a98b8 dense=0.6 bright=1.1 dust=1.2 azimuth=-10 height=8 seed=2
stars milky_way=0.5 many=1.4
""")
}
/// A jump to another star: another sky with every seed. Until it is ready the old one stays.
pub fn jump_to(mut k: kit.Kit, star: u32) {
    let s = k.cosmos[0].space.sky
    s.seed = star
    k.cosmos[0].space.set_sky(s)
}
```
Change the two colours (thin gas, and gas near young stars), `dense` for how much of the sky it fills and `dust` for the dark lanes; `azimuth` and `height` say where it is thickest.

## A character that walks on hills
Packages: `anim` `app` `geo` `gfx` `math` `rhi`
```blood
pub struct Hiker { pub walker: anim.Walker = anim.Walker {}, rig: anim.Rig, model: u32, pose: Vec<anim.Xf>, world: Vec<anim.Xf>, skin: Vec<math.Mat4> }
pub fn Hiker.new(mut b: gfx.Batch, d: anim.HumanDesc) -> Hiker needs { rhi.Host } {
    let c = d.make()
    let n = c.rig.len()
    Hiker { model: b.add(c.model), pose: Vec.filled(n, anim.Xf {}), world: Vec.filled(n, anim.Xf {}), skin: Vec.filled(c.rig.skin.len(), math.Mat4.IDENTITY), rig: c.rig.clone() }
}
/// Every tick. W and S walk, A and D turn, Shift runs. The feet find the slope by themselves.
pub fn Hiker.tick(mut h: Hiker, i: app.Input, land: geo.Heights) {
    let pace: f32 = if i.held(app.KEY_LSHIFT) { 4.0 } else { 1.5 }
    let go = anim.Move { forward: i.axis(app.KEY_S, app.KEY_W) * pace, turn: i.axis(app.KEY_D, app.KEY_A) * 2.0 }
    h.walker.tick(h.rig, go, 1.0 / 60.0, mut h.pose, mut h.world) { x, z => land.height(x, z) }
    h.rig.palette(h.world, mut h.skin)
}
pub fn Hiker.draw(h: Hiker, mut b: gfx.Batch) { b.push_skinned(h.model, h.walker.place().to_mat4(), h.skin) }
```
Change `pace` for the speeds in metres per second and `HumanDesc` for the person; `style: anim.Style.of(.Sad)` in `Move` changes the gait.

## A player that jumps and cannot walk through walls
Packages: `app` `math` `phys`
```blood
pub struct Hero { pub body: phys.Character, pub yaw: f32 = 0.0 }
pub fn Hero.new(mut w: phys.World, feet: math.Vec3) -> Hero { Hero { body: w.character(phys.CharacterDesc { pos: feet, jump_height: 1.2 }) } }
/// Every tick, before `World.step`. WASD goes where the camera looks: `view` is its angle about +Y, 0 looks along -Z.
pub fn Hero.tick(mut h: Hero, i: app.Input, jump: bool, view: f32, mut w: phys.World) {
    let want = math.Vec3.new(i.axis(app.KEY_A, app.KEY_D), 0.0, i.axis(app.KEY_W, app.KEY_S)).normalize_or_zero()
    let go = math.Quat.from_rotation_y(view).mul_vec3(want).scale(if i.held(app.KEY_LSHIFT) { 6.5 } else { 4.0 })
    h.body.step(mut w, phys.Walk { go, jump })
    if go.length() > 0.1 { h.yaw = (-go.x).atan2(-go.z) }
}
/// Under the player's model, which faces -Z and stands on its origin.
pub fn Hero.place(h: Hero) -> math.Mat4 { math.Mat4.from_rotation_translation(math.Quat.from_rotation_y(h.yaw), h.body.pos) }
```
Change `jump_height` in metres and the two speeds; `step` and `max_slope` in `CharacterDesc` say what it can climb. `jump` is true in one tick only.

## A camera that follows me
Packages: `app` `gfx` `math` `phys` `seq`
```blood
pub struct Follow { pub rig: seq.Rig }
pub fn Follow.new() -> Follow { Follow { rig: seq.Rig.new(seq.RigDesc { distance: 6.0, height: 1.5, ..seq.RigDesc.new(.Orbit) }) } }
/// Once a frame, after the player moved. The mouse looks around, the wheel zooms, and walls push the camera in, never through.
pub fn Follow.camera(mut f: Follow, a: app.App, feet: math.Vec3, vel: math.Vec3, w: phys.World) -> gfx.Camera {
    let look = seq.RigInput { look_x: a.input.mouse_dx * 0.003, look_y: -a.input.mouse_dy * 0.003, zoom: a.input.wheel }
    let who = [seq.Subject { name: "player", pos: feet, vel }]
    // Only things that stand still count as walls, or the player's own body would.
    let _ = f.rig.tick(who, look, a.dt) { from, dir, max => w.ray(from, dir, max, phys.Filter { movers: false }) }
    f.rig.out().camera()
}
```
Change `.Orbit` to .Shoulder, .Chase, .First, .Top, .Iso or .Side, and any field of `RigDesc`; `f.rig.shake.add(0.5)` shakes it, `f.rig.heading()` turns stick input. `RigDesc { wide: 18.0, ..seq.RigDesc.new(.Iso) }` is the view of isometric games: no perspective, 18 m from the bottom to the top.

## A gamepad that shakes, turns the camera and shows its own signs
Packages: `app` `plat` `ui`
```blood
/// What a game of your own keeps for gamepads. A game on `kit` has it all: `k.shake("hit", 1.0)`, `k.keys("jump")`.
pub struct Hands { pub pads: app.Pads, pub pad: ui.Pad, pub turn: f32 = 0.0, shaker: app.Shaker, look: app.Look = app.Look {} }
pub fn Hands.new() -> Hands { Hands { pads: app.Pads.new(), pad: ui.Pad.new(), shaker: app.Shaker.new() } }
/// Once a frame after `App.begin`; then give `pad` to `Ui.begin`. `hit`: how hard you were just hit, 0 to 1. The motors rest while `paused` is true.
pub fn Hands.step(mut h: Hands, hit: f32, paused: bool, dt: f32) needs { plat.Plat } {
    h.pads.read()
    h.pad.take(h.pads)
    if hit > 0.0 { let _ = h.shaker.play("hit", h.pads.lead, hit) }
    h.shaker.step(dt, paused)
    // Two sticks and two triggers, then the buttons, of the pad that was used last. `h.pads.list[1]` is the second player's.
    let me = h.pads.list[h.pads.lead]
    let (right, _) = h.look.step(me.v[2], me.v[3], me.feel, dt)
    if !paused { h.turn += right }
}
/// `Space jumps`, or the sign of the pad in the hand: a cross on one, A or B on others.
pub fn jump_words(u: ui.Ui) -> str { "${if u.pad { ui.pad_sign(u.family, ui.PAD_A) } else { "Space" }} jumps" }
```
Change "hit" to tap, land, shot, blast, engine or heartbeat; the last two go on until `shaker.stop`. More in docs/CONTROLLERS.md.

## A car that drives
Packages: `app` `geo` `gfx` `math` `rhi` `vehicle`
```blood
pub struct Ride { pub car: vehicle.Car, pub body: vehicle.Body, shell: u32, wheel: u32 }
pub fn Ride.new(mut b: gfx.Batch, ground: math.Vec3) -> Ride needs { rhi.Host } {
    let car = vehicle.Car.new(vehicle.rally_car())
    let axle = car.desc.axles[0]
    Ride { body: car.desc.body(ground, 0.0), shell: b.add(vehicle.car_model(car.desc, vehicle.Paint {})), wheel: b.add(vehicle.wheel_model(axle.radius, axle.width, 6)), car }
}
/// Every tick. W and S drive and brake, A and D steer, Space is the handbrake.
pub fn Ride.tick(mut r: Ride, i: app.Input, land: geo.Heights) {
    let pedals = i.axis(app.KEY_S, app.KEY_W)
    let drive = vehicle.Drive { throttle: pedals.max(0.0), brake: (-pedals).max(0.0), steer: i.axis(app.KEY_A, app.KEY_D), hand: if i.held(app.KEY_SPACE) { 1.0 } else { 0.0 } }
    r.car.step(mut r.body, drive, vehicle.TICK) { from, dir, max => land.ray(from, dir, max) }
}
pub fn Ride.draw(r: Ride, mut b: gfx.Batch) {
    b.push(r.shell, r.body.matrix())
    for k in 0..r.car.wheels.len() { b.push(r.wheel, r.car.wheels[k].matrix(r.car.specs[k], r.body)) }
}
```
Change `rally_car` to `city_car`, `sports_car`, `truck`, `off_road` or `bus`; `r.car.desc` holds mass, gears, springs and tyres as plain numbers.

## A boat on the sea
Packages: `app` `gfx` `math` `rhi` `vehicle` `water`
```blood
pub struct Sail { pub boat: vehicle.Boat, pub body: vehicle.Body, hull: u32, time: f64 = 0.0 }
pub fn Sail.new(mut b: gfx.Batch) -> Sail needs { rhi.Host } {
    let boat = vehicle.Boat.new(vehicle.speedboat())
    let hull = b.add(vehicle.boat_model(boat.desc, boat.middle, vehicle.Paint {}))
    Sail { body: boat.desc.body(math.Vec3.ZERO, 0.0), boat, hull }
}
/// Every tick. `sea` is `water.Water.new(frame, water.WaterDesc { weather: water.Weather.breeze() })`. W and S are the throttle, A and D the wheel.
pub fn Sail.tick(mut s: Sail, mut sea: water.Water, i: app.Input) {
    s.time += 1.0 / 60.0
    let t = s.time
    sea.tick(t)
    let helm = vehicle.Helm { throttle: i.axis(app.KEY_S, app.KEY_W), steer: i.axis(app.KEY_A, app.KEY_D) }
    s.boat.step(mut s.body, helm, 0.0, math.Vec3.ZERO, vehicle.TICK) { x, z, ahead => sea.sea.height(x, z, t + ahead.to_f64()) }
    let (p, d) = (s.body.pos, s.body.forward())
    sea.hull(water.Wake { x: p.x, z: p.z, dir_x: d.x, dir_z: d.z, half_length: 2.8, half_beam: 1.0, speed: s.body.speed() })
}
pub fn Sail.draw(s: Sail, mut b: gfx.Batch) { b.push(s.hull, s.body.matrix()) }
```
Change `breeze` to `calm` or `gale`, `speedboat` to `trawler`. In the frame: `sea.upload`, `sea.compute` before the passes, `sea.draw_late` first in the late pass.

## A guard that notices me
Packages: `logic` `math` `phys`
```blood
pub struct Guard { pub pos: math.Vec3, pub facing: math.Vec3, pub alert: logic.Alert = logic.Alert {}, pub last_seen: math.Vec3 = math.Vec3 { x: 0.0, y: 0.0, z: 0.0 } }
/// Every tick. `light` is how well lit the player is, 0..1. Suspicion grows faster the clearer the view, and fades slowly.
pub fn Guard.tick(mut g: Guard, player: math.Vec3, light: f32, w: phys.World) {
    let eye = g.pos.add(math.Vec3.new(0.0, 1.6, 0.0))
    let chest = player.add(math.Vec3.new(0.0, 1.2, 0.0))
    let seen = logic.Sight { range: 14.0, half_angle: 0.6 }.sees(eye, g.facing, chest, light)
    // Nothing solid may stand between; the ray ends just before the player's own body.
    let blocked = w.ray(eye, chest.sub(eye).normalize_or_zero(), eye.distance(chest) - 0.5, phys.Filter {}) is .Some(_)
    let clear: f32 = if blocked { 0.0 } else { seen }
    let _ = g.alert.step(clear)
    if clear > 0.0 { g.last_seen = player }
    if g.alert.mood != .Calm { g.facing = g.facing.lerp(g.last_seen.sub(g.pos).normalize_or_zero(), 0.08).normalize_or_zero() }
    if g.alert.mood == .Alarmed { g.pos = g.pos.add(g.facing.scale(3.0 / 60.0)) }
}
```
Change `range` and `half_angle` for the eyes, 3.0 for the speed of the chase; `logic.Alert { rise: 1.5 }` is a sleepy guard.

## Enemies that find their way round walls
Packages: `geo` `math` `nav`
```blood
pub struct Pack { pub crowd: nav.Crowd, mesh: nav.Mesh, pub ids: Vec<u32> = [], goal: math.Vec3 = math.Vec3 { x: 1.0e6, y: 0.0, z: 0.0 } }
/// `walls` are boxes: middle and full size.
pub fn Pack.new(land: geo.Heights, walls: [(math.Vec3, math.Vec3)], starts: [math.Vec3]) -> Pack needs { std.tasks.Tasks } {
    let w = nav.World.new()
    w.ground(land)
    for b in walls { let _ = w.place(w.mesh(geo.box(b.1)), math.Mat4.from_translation(b.0), nav.BLOCKED, true) }
    let mesh = nav.Mesh.bake(w, nav.Bake {})
    let crowd = nav.Crowd.new()
    let ids = [crowd.add(mesh, s, nav.Body { speed: 3.0 }) for s in starts]
    Pack { crowd, mesh, ids }
}
/// Every tick. They look for a new way when the prey has moved a metre, and never walk into each other.
pub fn Pack.tick(mut p: Pack, prey: math.Vec3) needs { std.tasks.Tasks } {
    if p.goal.distance(prey) > 1.0 {
        p.goal = prey
        for id in p.ids { p.crowd.go(id, prey) }
    }
    p.crowd.tick(p.mesh)
}
```
Change `speed` in metres per second; draw each at `p.crowd.pos(id)`, turned to `p.crowd.facing(id)`.

## Somebody to talk to
Packages: `logic` `ui`
```blood
const MIRA: str = """
@start
[met] Mira: Back again?
[!met] Mira: You there. Keep your voice down. {met}
? Where is the key? -> key
? [gold >= 3] Take these coins. {gold -= 3, trust += 1} -> thanks
? Goodbye. -> end
@key
Mira: Under the third barrel.
-> start
@thanks
Mira: Bless you.
"""
pub struct Chat { lines: logic.Dialogue = logic.Dialogue.parse(MIRA), pub talk: logic.Talk = logic.Talk {} }
pub fn Chat.start(mut c: Chat, mut f: logic.Facts) { c.talk.begin(c.lines, "start", mut f) }
/// Between `Ui.begin` and `Ui.finish`; load the ready words once, as the pause menu does. `f` holds the story's numbers: gold, met, trust.
pub fn Chat.show(mut c: Chat, mut u: ui.Ui, mut f: logic.Facts) {
    if !c.talk.open { return }
    c.talk.step()
    let offers = c.talk.offers(c.lines, f)
    let replies: Vec<str> = [o.text.clone() for o in offers]
    let pick = u.dialogue(c.talk.who, c.talk.text, replies, c.talk.age.to_f32() * 0.6)
    if pick is .Some(n) { if offers.is_empty() { c.talk.next(c.lines, mut f) } else { c.talk.choose(c.lines, mut f, n) } }
}
```
Change the text: `[…]` is a condition, `{…}` what it changes, `-> part` where it goes on; `lines.problem` names a mistake and its line.

## Two players over the net
Packages: `app` `math` `net` `plat`
```blood
/// The whole match. Both machines run it and only keys travel, so `tick` must use nothing but its own fields and the inputs.
pub struct Duel { pub at: [math.Vec3; 2] = [math.Vec3 { x: -3.0, y: 0.0, z: 0.0 }, math.Vec3 { x: 3.0, y: 0.0, z: 0.0 }] }
impl net.Game for Duel {
    fn save(d: Duel, mut to: net.Saver) { for p in d.at { to.f32s([p.x, p.y, p.z]) } }
    fn load(mut d: Duel, mut from: net.Loader) { for p in mut d.at { p = math.Vec3.new(from.f32(), from.f32(), from.f32()) } }
    fn tick(mut d: Duel, inputs: [net.Input]) {
        for s in 0..std.num.min(inputs.len(), 2) {
            let b = inputs[s].bits // left, right, away, near
            let (x, z) = ((b >> 1 & 1).to_f32() - (b & 1).to_f32(), (b >> 3 & 1).to_f32() - (b >> 2 & 1).to_f32())
            d.at[s] = d.at[s].add(math.Vec3.new(x, 0.0, z).scale(5.0 / 60.0))
        }
    }
}
pub fn duel_room() -> net.Online needs { plat.Net, plat.Plat } { net.Online.open(net.RoomDesc { game: "duel", rollback: net.RollbackDesc { players: 2 } }) }
/// Once a frame.
pub fn Duel.frame(mut d: Duel, mut o: net.Online, i: app.Input) needs { plat.Net, plat.Plat } {
    let keys: u64 = 0
    for k in [app.KEY_S, app.KEY_W, app.KEY_D, app.KEY_A] { keys = keys * 2 + (if i.held(k) { 1 } else { 0 }) }
    let dt = o.begin()
    // Begins as soon as both are here. Only the host can start, and only once: every other call does nothing.
    if o.room.present() == 2 { let _ = o.room.start(1) }
    let _ = o.room.step(mut d, dt, keys)
    o.end()
}
```
Change what `tick` does, and put every field it touches into `save` and `load`; try it with `tools/net-two.sh GAME`, then `BONES_NET=lan-host`.

## A world on a server that a thousand players share
Packages: `net` `realm`
```blood
/// Both sides move by this rule: the player at once, the server when the input comes. Bits of an input: left, right, away, near, dash.
@derive(Copy) pub struct Settler { pub x: f32 = 0.0, pub z: f32 = 0.0 }
impl net.Mover for Settler {
    fn step(mut h: Settler, b: u64) {
        let far: f32 = if b >> 4 & 1 == 1 { 3.0 } else { 0.2 }
        h = Settler { x: h.x + ((b >> 1 & 1).to_f32() - (b & 1).to_f32()) * far, z: h.z + ((b >> 3 & 1).to_f32() - (b >> 2 & 1).to_f32()) * far }
    }
    fn correct(mut h: Settler, n: [i32]) { h = Settler { x: net.unquant(n[0], 0.01), z: net.unquant(n[1], 0.01) } }
}
/// The server's side. `presses` names the bits that must not get lost when the line stutters: here the dash.
pub fn town_desc() -> realm.RealmDesc { realm.RealmDesc { game: "town", server: net.ServerDesc { fields: 2, radius: 60.0, presses: 16 } } }
pub struct Town { settlers: Vec<(u32, Settler)> = [], last: u32 = 0 }
impl realm.World for Town {
    fn admit(mut t: Town, mut store: realm.Store, who: realm.Login) -> Result<u32, str> { t.last += 1; .Ok(t.last) }
    fn enter(mut t: Town, mut s: net.Server, mut store: realm.Store, uid: u32) { t.settlers.push((uid, Settler {})) }
    fn leave(mut t: Town, mut s: net.Server, mut store: realm.Store, uid: u32) { t.settlers.retain({ h => h.0 != uid }); s.remove(uid) }
    fn mail(mut t: Town, mut s: net.Server, mut store: realm.Store, uid: u32, m: net.Mail) {}
    fn tick(mut t: Town, mut s: net.Server, mut store: realm.Store, tick: u32) {
        for h in mut t.settlers {
            net.Mover.step(mut h.1, s.input(h.0) ?? 0)
            s.put(h.0, 1, h.0, h.1.x, h.1.z, [net.quant(h.1.x, 0.01), net.quant(h.1.z, 0.01)])
            s.look(h.0, h.1.x, h.1.z)
        }
    }
}
```
Change `step` and what `put` sends to have more than dots; `mail` gets their words, which go with `s.tell` to those near, never to all. The player's side, once a frame: `v.pump(now)`, `for _ in 0..v.steps() { v.client.drive(mut me, v.uid, keys) }`, `v.flush(now)`, with `v` from `realm.Visit.open`; draw the others where `v.client.sample(id)` says. The server is a package of its own, as `games/realm_demo`. [engine/realm](../engine/realm/README.md) says the rest.

## A figure from an FBX file that moves and holds things
Packages: `anim` `app` `asset` `geo` `gfx` `gltf` `math` `plat` `rhi`
```blood
pub struct Figure { name: str, file: asset.Handle, tried: bool = false, pub moves: Vec<anim.Anim> = [], pub rig: anim.Rig = anim.Rig {}, id: u32 = 0, m: geo.Model = geo.Model { name: "" }, pose: Vec<anim.Xf> = [], world: Vec<anim.Xf> = [] }
/// Every frame, until it is true. `files` is an `asset.Store`, `name` "hero.fbx" and `file` `files.load(name)`, with `kit` `files.load(k.path(name))`. `files.tick()` belongs right after `k.begin()`, before any `return`.
pub fn Figure.ready(mut f: Figure, files: asset.Store, mut b: gfx.Batch) -> bool needs { rhi.Host, plat.Plat } {
    if f.tried || files.model(f.file) is .None { return f.pose.len() > 0 }
    f.tried = true
    if files.model(f.file) is .Some(m) { f.m = m.to_owned() }
    for w in files.warnings(f.file) { app.log("asset: ${f.name}: warning: $w") }    // Such as a picture that is not beside the file: then the figure is white.
    gltf.turn(mut f.m)    // Files look to +Z, the engine to -Z.
    try {
        f.rig = anim.Rig.from_model(f.m, 0)?
        for i in 0..f.m.clips.len() { f.moves.push(anim.Anim.from_clip(f.m, i, f.rig, anim.Import {})?) }
        f.id = b.add(f.m)
        f.world = f.rig.world.clone()
        f.pose = f.rig.rest.clone()
    } catch { anim.Bad { why } => app.log("asset: ${f.name}: ${if gltf.unseen(f.m).is_empty() { why } else { "it ${gltf.unseen(f.m)}" }}") }
    f.pose.len() > 0
}
/// Every frame: move `which` at `t` seconds, standing at `place`. `tint` colours this one figure, `math.Vec4.splat(1.0)` leaves it as it is.
pub fn Figure.push(mut f: Figure, which: u64, t: f32, place: math.Mat4, tint: math.Vec4, mut b: gfx.Batch) {
    f.moves[which].sample(t, mut f.pose)
    anim.to_world(f.rig, f.pose, mut f.world)
    b.push_posed_tinted(f.id, place, f.rig.nodes(f.world, f.m), [], tint)    // `nodes` takes along what hangs on a bone.
}
/// Where a bone is after `push`: `b.push(sword, f.hold("hand_r", place))`. The name is the one in the file: `tools/bones assets info hero.fbx` lists them.
pub fn Figure.hold(f: Figure, bone: str, place: math.Mat4) -> math.Mat4 { if f.rig.find(bone) < 0 { place } else { place.mul(anim.Xf { s: 1.0, ..f.world[f.rig.find(bone).to_u64()] }.to_mat4()) } }
```
Change `which`: `moves[i].name` is what the take is called in the file. A figure that is white or missing says why in the log, and in `tools/bones screenshot`. In `package.blood`, `anim` needs `Dep { name: "anim", caps: [.Scheduler] }` and `rhi` needs `allow_ffi: true`; for the others the name is enough. A thing held lies along the bone; turn it with one more matrix behind `hold`. For a hero who walks by himself, looks round and holds things, `bones character adopt hero.fbx` is the better way: see [characters](CHARACTERS.md). A file of moves alone has no figure to load here.

## Two to four players at one screen
Packages: `geo` `kit` `math` `plat` `rhi` `seq`
```blood
pub struct Tag { pub k: kit.Kit, pub at: Vec<math.Vec3>, body: u32 }
pub fn Tag.open() -> Tag needs { rhi.Host, plat.Plat } {
    let k = kit.Kit.open(kit.KitDesc { title: "Tag", players: 4, camera: "orbit distance 6" })
    k.ready()
    let body = k.batch.add_mesh(geo.box(math.Vec3.new(0.4, 0.9, 0.4)), geo.Material {})
    Tag { k, at: [math.Vec3.new(p.to_f32() * 2.0, 0.9, 0.0) for p in 0..4], body }
}
/// Every frame. After `turn_to` the kit's `move_world`, `actions`, `follow` and `rumble` are that player's.
pub fn Tag.frame(mut g: Tag) needs { rhi.Host, plat.Plat } {
    if !g.k.begin() { return }
    while g.k.tick() { for p in g.k.players() {
        g.k.turn_to(p)
        g.at[p] = g.at[p].add(g.k.move_world().scale(5.0 / 60.0))
    } }
    for p in g.k.players() {
        g.k.turn_to(p)
        g.k.follow([seq.Subject { name: "player", pos: g.at[p] }]) { _, _, _ => .None }
        g.k.batch.push(g.body, math.Mat4.from_translation(g.at[p]))
    }
    if g.k.drawing() { g.k.invite(); g.k.show() }
}
```
Change `g.k.split.kind` to .Rows or .Columns. Others join with A on a gamepad or Enter; a display for each goes between `g.k.hud(p)` and `g.k.hud_end()`. A whole game: `tools/bones new NAME --kind split`.

## A platform game in pixels
Packages: `app` `rhi` `sprite` `ui`
```blood
const CAVE: [str; 9] = ["................", "................", "...........===..", "................", "......===.......", "g..............g", "#..............#", "#..........ggggg", "#gggggggggg#####"]
pub struct Cave { pub me: sprite.Walker, pub map: sprite.Tiles, batch: sprite.Batch, hero: u32, eye: sprite.Camera = sprite.Camera { min_h: 144.0, bounds: ui.rect(0.0, 0.0, 256.0, 144.0) } }
pub fn Cave.new() -> Cave {
    let b = sprite.Batch.new()
    let hero = b.sheet.add(sprite.Art.from_text(["..rrrr..", ".rrrrrr.", ".rwkwkr.", ".rwwwwr.", "..bbbb..", ".bbbbbb.", ".b.bb.b.", "..k..k.."], [("r", 0xd8402f), ("w", 0xf4d6b0), ("k", 0x1c1a24), ("b", 0x3f7fd0)]))
    let map = sprite.Tiles.new(16, 9, .Square, 16.0, 16.0)
    for t in [("#", [(0i32, 16i32, 0x6b4632u32), (6, 1, 0x5a3a2a)]), ("g", [(0, 16, 0x6b4632), (0, 4, 0x63b04a)]), ("=", [(0, 3, 0xc08a4a), (3, 1, 0x7d5328)])] {
        let a = sprite.Art.new(16, 16)
        for s in t.1 { a.rect(0, s.0, 16, s.1, ui.rgb(s.2)) }
        map.fill_text(CAVE, [(t.0.clone(), map.add(sprite.Kind { cells: [b.sheet.add(a)], solid: if t.0 == "=" { .Top } else { .Full }, opaque: t.0 != "=" }))])
    }
    Cave { me: sprite.Walker { x: 32.0, y: 100.0, w: 6.0, h: 8.0 }, map, batch: b, hero }
}
/// Every tick.
pub fn Cave.tick(mut c: Cave, i: app.Input) {
    c.me.step(c.map, [], sprite.Feel {}, sprite.Wish { move_x: i.axis(app.KEY_A, app.KEY_D), jump: i.hit(app.KEY_SPACE), hold: i.held(app.KEY_SPACE) }, 1.0 / 60.0)
}
/// Every picture. `paint` comes from `sprite.Painter.new()`; submit the commands afterwards.
pub fn Cave.draw(mut c: Cave, mut paint: sprite.Painter, w: u32, h: u32, mut cmd: rhi.Cmd) needs { rhi.Host } {
    c.batch.begin(c.eye.view(w, h))
    for k in 0..9u32 { c.batch.rect(ui.rect(0.0, k.to_f32() * 16.0, 256.0, 16.0), ui.rgb(0x2b3a67).mix(ui.rgb(0xf0a070), k.to_f32() / 8.0), -1, 1.0) }
    c.batch.tiles(c.map, 0, false)
    c.batch.put(sprite.Sprite { cell: c.hero, x: c.me.x, y: c.me.y, layer: 1 })
    paint.draw(mut c.batch, sprite.Sky {}, mut cmd)
}
```
Change the map, a sign for each square of 16 pixels, and `sprite.Feel { jump: 70.0 }` for higher jumps. In a larger map, `c.eye.follow(c.me.x, c.me.y, 5.0, 1.0 / 60.0)` in every tick. Pictures and maps from files: `games/show_sprites`. With menus and a goal: `tools/bones new NAME --kind tiles`.

## Painted pixel art
Packages: `sprite`
```blood
pub struct Grove { batch: sprite.Batch, land: u32, look: sprite.Look, me: sprite.Actor, pub x: f32 = 100.0 }
/// Once. A painter takes a ramp: the colours of one stuff from dark to light, here out of a palette.
pub fn Grove.new() -> Grove {
    let p = sprite.palette("meadow") ?? sprite.Palette { name: "" }
    let (green, wood, stone, red) = (p.ramp(0x58a048, 6), p.ramp(0xa87040, 5), p.ramp(0x8890a0, 5), p.ramp(0xd85848, 4))
    let (a, things, b) = (sprite.Art.new(256, 144), sprite.Art.new(256, 144), sprite.Batch.new())
    a.bands(110, p.ramp(0x4c94d0, 6)[3..], 0.8)
    a.cloud(190.0, 40.0, 70.0, 18.0, p.ramp_with(0xfffbe8, 4, sprite.Shift { dark: 0.6 }), 2)
    a.hills(116, 40.0, 60.0, green, 7)
    things.trunk(60, 116, 44, 5, wood)
    things.crown(60.0, 58.0, 70.0, 46.0, green, 3); things.crate(150, 116, 18, wood, 1)
    things.rim(-1.0, -1.0, 0.8); a.stamp(things, 0, 0)
    a.bricks(0, 117, 256, 27, stone, sprite.Course { w: 16, h: 9 }, 2); a.to_palette(p, 0.0)
    let look = sprite.Doll { tall: 24, head: 0.4, coat: red.clone(), hat: red.clone(), brim: 0.7, peak: 0.5, only: p.colors.clone() }.look(mut b.sheet, 1)
    Grove { land: b.sheet.add(a), look, me: sprite.Actor.new("idle"), batch: b }
}
/// Every picture; `go` from -1 to 1. Then `paint.draw(mut grove.batch, sprite.Sky { exact: true }, mut cmd)` with a `sprite.Painter`.
pub fn Grove.show(mut g: Grove, go: f32, dt: f32, w: u32, h: u32) {
    if go != 0.0 { g.me.flip = go < 0.0 }
    g.x = (g.x + go * 70.0 * dt).clamp(8.0, 248.0)
    g.me.play(if go == 0.0 { "idle" } else { "run" }); g.me.tick(g.look, dt)
    g.batch.begin(sprite.Camera { x: 128.0, y: 72.0, min_w: 256.0, min_h: 144.0 }.view(w, h))
    g.batch.put(sprite.Sprite { cell: g.land, px: 0.0, py: 0.0, glow: 1.0 })
    g.batch.put(sprite.Sprite { x: g.x.round(), y: 117.0, layer: 1, glow: 1.0, ..g.me.sprite(g.look) })
}
```
Change the name of the palette (`handheld`, `8-bit`, `dusk`), the last numbers, which are seeds, and the doll.

## Pixel figures in a 3D world
Packages: `app` `kit` `math` `rhi` `sprite` `standee`
```blood
pub struct Watch { who: standee.Kin, tree: standee.Kin }
/// Once, while loading: a doll from eight sides, and a picture of your own that never turns round.
pub fn Watch.new(mut k: kit.Kit) -> Watch needs { rhi.Host } {
    let doll = sprite.Doll { coat: sprite.ramp(0xa03840, 5), hat: sprite.ramp(0x708090, 4), tool: sprite.ramp(0xb0b8c8, 4), reach: 0.5 }
    let a = sprite.Art.new(40, 56)
    a.trunk(20, 56, 26, 3, sprite.ramp(0x8a5a3a, 5))
    a.crown(20.0, 18.0, 38.0, 34.0, sprite.ramp(0x58a048, 6), 3)
    a.rim(-1.0, -1.0, 0.8)
    Watch { who: k.doll(doll, 8), tree: k.standee("still", [a], 1.0, 0) }
}
/// Every picture, before `k.show()`: forty of them walk in a ring round a tree, seen from the side they show.
pub fn Watch.draw(w: Watch, mut k: kit.Kit) {
    let t = k.app.time.to_f32()
    for i in 0..40 {
        let a = i.to_f32() / 40.0 * std.f32.TAU + t * 0.2
        let at = math.Vec3.new(a.cos() * 6.0, 0.0, a.sin() * 6.0)
        k.stand(w.who, w.who.pose("walk", t + i.to_f32() * 0.13), standee.Standee { at, turn: std.f32.PI - a })
    }
    k.stand(w.tree, w.tree.pose("still", 0.0), standee.Standee { high: 3.2 })
}
```
Change `hat`, `coat` and `tool`, or give `cape`, `hood`, `beard`. In a scene the same without code: `standee coat=#a03840 clip=walk`.

## A 2D figure that walks and changes clothes
Packages: `puppet` `sprite`
```blood
const KEEPER: str = """
figure keeper
plan person tall=120 skin=#e9b18a
hair tail colour=#3a2418
tunic long colour=#7a3b2e trim=#e0b050
boots colour=#4a3024
skin guard
armour colour=#a9b8cc
cloak colour=#2c5a6c
sword
"""
pub struct Keeper { pub kind: puppet.Puppet, pub me: puppet.Player }
/// Once, with the `sheet` of the game's `sprite.Batch`.
pub fn Keeper.new(mut sheet: sprite.Sheet) -> Keeper fails { puppet.Bad } {
    let kind = puppet.figure(KEEPER)?
    if !kind.pack(mut sheet) { fail puppet.Bad { why: "the sheet is full" } }
    Keeper { me: puppet.Player.new(kind), kind }
}
/// Every tick. `move_x` goes from -1 to 1; the feet follow by themselves. `dress` puts the armour on or off.
pub fn Keeper.tick(mut k: Keeper, move_x: f32, dress: bool) {
    let _ = k.me.go(k.kind, 0.1)
    if move_x != 0.0 { k.me.x += move_x * 1.5; k.me.left = move_x < 0.0 }
    if dress { if k.me.wears(k.kind, "guard") { k.me.take_off(k.kind, "guard") } else { let _ = k.me.wear(k.kind, "guard") } }
    k.me.tick(k.kind, 1.0 / 60.0)
}
```
Change words and colours of the text; every line under `skin guard` is worn only with it. `tools/bones puppet show FILE` paints a sheet of it, `check` says what does not fit. In every picture, between `begin` and `draw` of the batch: `k.me.draw(k.kind, mut batch)`. A blow while it walks: `k.me.act(k.kind, "attack", ["chest"], 0.08)`. `k.me.point(k.kind, "hand")` is where the hand is. `puppet.recipe("fox")` gives the text of a ready figure (knight, fox, dragon, spider, imp, wolf).

## A picture that bends where its pins move it
Packages: `puppet` `sprite`
```blood
/// Places in pixels of the picture, 100 x 120; moves in hundredths of its height.
const PINS: str = """
picture flag tall=90 at=6,118
pin foot 6 112
pin pole 6 10
pin low 6 58
pin mid 50 34 on=pole stiff=0.12
pin tip 94 34 on=mid stiff=0.08
move wave 1.6 loop: 0 mid up 3 tip down 1; 0.4 tip up 4; 0.8 mid down 3 tip up 1; 1.2 tip down 4; 1.6 mid up 3 tip down 1
"""
pub struct Pennant { pub kind: puppet.Puppet, pub me: puppet.Player }
/// Once, with your picture and the `sheet` of the game's `sprite.Batch`.
pub fn Pennant.new(mut sheet: sprite.Sheet, move picture: sprite.Art) -> Pennant fails { puppet.Bad } {
    let kind = puppet.bent(move picture, PINS)?
    if !kind.pack(mut sheet) { fail puppet.Bad { why: "the sheet is full" } }
    let me = puppet.Player.new(kind)
    let _ = me.play(kind, "wave", 0.0)
    Pennant { me, kind }
}
/// Every tick. `held` is where somebody pulls at the tip, in the world.
pub fn Pennant.tick(mut f: Pennant, held: Option<(f32, f32)>) {
    if held is .Some(h) { f.me.put(f.kind, "tip", h.0, h.1, 1.0) }
    f.me.tick(f.kind, 1.0 / 60.0)
}
```
Change the picture and the pins: one where it stands, one where it bends, one where a limb starts, one at each end. A picture from a file: `let flag = art.Png.ask(k.path("flag.png"))` once, and every frame `if flag.take() is .Some(a) { … Pennant.new(mut b.sheet, a) }`. Text in `flag.txt` with `flag.png` beside it: `tools/bones puppet show flag.txt` paints a strip of each move. In every picture, between `begin` and `draw` of the batch: `f.me.draw(f.kind, mut batch)`. `f.me.x`, `y`, `angle` and `left` move the whole.

## A health bar
Packages: `logic` `ui`
```blood
/// Between `Ui.begin` and `Ui.finish`. `hp` is part of your player: `hp.hurt(20.0)`, `hp.heal(5.0)`, and `hp.step()` every tick.
pub fn health_bar(mut u: ui.Ui, hp: logic.Health) {
    let part = hp.now / hp.max
    u.open("vitals", ui.Area { anchor: .TopLeft, dx: 24.0, dy: 24.0, gap: 6.0 })
    u.bar("health", part, .Heart, if part < 0.3 { .Danger } else { .Good }, "${hp.now.round().to_u32_sat()}", 260.0)
    if hp.dead() { u.text("<bad>You died</>") }
    u.close()
}
```
Change `anchor` for the corner and 260 for the width; `logic.Health { max: 50.0, regen: 2.0, armour: 0.3 }` heals by itself and softens hits.

## A pause menu
Packages: `app` `plat` `ui`
```blood
@derive(Copy, Eq) pub enum Asked { Nothing, Restart, Quit }
/// Once, after `Ui.new`: the words on the ready screens. Your own go behind them in the same form.
pub fn ready_words(mut u: ui.Ui) needs { plat.Plat } { match ui.Strings.parse(ui.WORDS_EN) {
    .Ok(w) => { u.strings = w }
    .Err(why) => app.log(why)
} }
/// Between `Ui.begin` and `Ui.finish`, with a `ui.Pause` that your game keeps. While its `on` is true, run no ticks.
/// It opens at Escape, at Start on a gamepad, from a button on touch screens, and when the player goes to another window.
pub fn pause_menu(mut p: ui.Pause, mut u: ui.Ui) -> Asked needs { plat.Plat } {
    match p.step(mut u, ["Restart", "Quit"]) {
        .None => .Nothing
        .Some(n) => if n == 0 { .Restart } else { .Quit }
    }
}
```
Change the look with `u.set_look(ui.themes()[1], ui.Access {})`; build a menu of your own from `u.dialog(…)`, `u.button("Resume")` and `u.close()`.

## Save the game
Packages: `app` `logic` `math` `plat`
```blood
/// Everything worth keeping. The derive writes and reads it; fields you add later start at their default in old saves.
@derive(logic.State) pub struct Progress {
    pub level: u32 = 1
    pub gold: u32 = 0
    pub pos: math.Vec3 = math.Vec3 { x: 0.0, y: 0.0, z: 0.0 }
    pub bag: Vec<str> = []
}
/// "" when it was written, otherwise what went wrong: show it to the player.
pub fn Progress.keep(p: Progress) -> str needs { plat.Plat } { logic.save("slot1", p, 1) }
/// The saved game, or a new one when there is none.
pub fn Progress.resume() -> Progress needs { plat.Plat } {
    let p = Progress {}
    let got = logic.load("slot1", mut p)
    if got.problem != "" { app.log("starting anew: ${got.problem}") }
    p
}
```
Change the fields to your own; more slots are "slot2" and so on, and `keep` belongs to a checkpoint, not to every tick. With `kit`, `k.saved = true` after loading puts "Continue" on the title, which leaves what you loaded as it is: only "Restart" makes `k.starting()` true. `got.away` says how many seconds the game was closed; try it with `--env AWAY=3600`.

## Music that follows the danger
Packages: `math` `mixer`
```blood
pub struct Tension { song: mixer.Voice, pub heat: f32 = 0.0 }
/// Composes the song, which takes up to a second: call it while loading.
pub fn Tension.new(mut m: mixer.Mixer) -> Tension {
    Tension { song: m.play_music(mixer.Player.new(mixer.compose(mixer.SongDesc { mood: .Tense, key: 2, seed: 7 }))) }
}
/// Every tick; `Mixer.pump` runs once a frame. Heat comes in three seconds and goes in ten, so the music does not twitch.
pub fn Tension.tick(mut t: Tension, mut m: mixer.Mixer, player: math.Vec3, foes: [math.Vec3]) {
    let want: f32 = 0.0
    for f in foes { want = want.max(1.0 - f.distance(player) / 25.0) }
    t.heat += (want - t.heat).clamp(-1.0 / 600.0, 1.0 / 180.0)
    m.intensity(t.song, t.heat)
}
```
Change 25 for the metres at which a foe is felt, and `mood` to .Calm, .Mystery, .Action or .Epic; more instruments join at the next bar.

## Footsteps that fit the ground
Packages: `anim` `geo` `mixer`
```blood
pub struct Steps { sounds: Vec<mixer.Sound> = [], was: u8 = 3, count: u64 = 0 }
/// Three takes for each of the twelve kinds of ground; makes them all, so call it while loading.
pub fn Steps.new(mut m: mixer.Mixer) -> Steps {
    Steps { sounds: [m.add_recipe(mixer.Sfx.footstep(k / 3, 0.5, k)) for k in 0..36u32] }
}
/// Every tick, after the walker moved: a sound whenever a foot comes down. Set `m.listener` once a frame.
pub fn Steps.tick(mut s: Steps, mut m: mixer.Mixer, w: anim.Walker, land: geo.Heights) {
    let landed = w.contacts & (3 - s.was)
    s.was = w.contacts
    if landed == 0 || w.go.forward.abs() < 0.2 { return }
    s.count += 1
    let _ = m.play_at(s.sounds[land.kind(w.at.x, w.at.z).to_u64() * 3 + s.count % 3], w.at)
}
```
Change 0.5, the weight of the walker from 0 to 1; `geo.Heights.ground` says what lies where, such as `geo.SNOW`, `geo.GRAVEL` or `geo.WOOD`.

## A cutscene
Packages: `geo` `gfx` `seq`
```blood
const MEETING: str = """
sequence meeting 9
shot
  0   "wide shot of the hero from the left, slow crane down"
  3   "medium two shot of the hero and the friend, slow dolly in" blend 0.5
  6   "close-up of the friend, slightly low angle, f2"
"""
pub struct Cutscene { film: seq.Script = seq.Script {}, player: seq.Player = seq.Player {} }
/// `cast` are the people and things the shots name, here "hero" and "friend". A mistake in the film is answered in a sentence.
pub fn Cutscene.new(cast: [seq.Subject]) -> Result<Cutscene, str> {
    match seq.Script.parse(MEETING, cast) {
        .Ok(film) => .Ok(Cutscene { film })
        .Err(why) => .Err(why)
    }
}
/// The camera for this frame, or nothing once it is over and the player has the controls again.
pub fn Cutscene.camera(mut c: Cutscene, dt: f32, cast: [seq.Subject], land: geo.Heights) -> Option<gfx.Camera> {
    let _ = c.player.tick(c.film, dt)
    if !c.player.playing { return .None }
    .Some(c.film.at(0, c.player.time, cast) { x, z => land.height(x, z) }.view.camera())
}
```
Change the shots: a time, then plain film words; wrong words are answered with the nearest right one. `say`, `move` and `sound` blocks go below.

## A line in any script, with a caret that never cuts a letter
Packages: `letters`
```blood
/// Glyphs from left to right in ems, whatever way the script runs. Keep one `letters.Shaper` for the game: known lines cost nothing.
pub struct Line { glyphs: Vec<letters.Shaped>, width: f32, bytes: u64, rtl: bool }
pub fn Line.new(mut s: letters.Shaper, face: letters.Face, text: str, script: str, rtl: bool) -> Line {
    let glyphs: Vec<letters.Shaped> = []
    s.shape(face, text, 0, text.len(), letters.script(script), rtl, "", mut glyphs)
    let width = 0.0f32
    for g in glyphs { width += g.advance }
    Line { glyphs, width, bytes: text.len(), rtl }
}
/// Where the caret stands before the letter at `byte`; at the end of the text for `bytes`.
pub fn Line.caret(l: Line, byte: u64) -> f32 {
    let x = 0.0f32
    for g in l.glyphs { if (g.cluster.to_u64() < byte) != l.rtl { x += g.advance } }
    x
}
/// The place in the text nearest to `x`, for a click: always the start of a letter, or the end.
pub fn Line.hit(l: Line, x: f32) -> u64 {
    let best = l.bytes
    for g in l.glyphs { if (l.caret(g.cluster.to_u64()) - x).abs() < (l.caret(best) - x).abs() { best = g.cluster.to_u64() } }
    best
}
```
Change `"Arab", true` into `"Deva", false` for Hindi, and give a font that has its letters; multiply by the size of the text for metres or pixels.

## A menu in several languages, from right to left too
Packages: `app` `plat` `ui`
```blood
const GREETING: str = """
[en]
hello = Good evening, {who}!
fish = {n} fish | {n} fish
[ar]
hello = مساء الخير يا {who}!
fish = لا سمك | سمكة واحدة | سمكتان | {n} سمكات | {n} سمكة | {n} سمكة
[ja]
hello = {who}さん、こんばんは！
fish = 魚{n}匹
"""
/// Once, after `Ui.new`: the words, in the language of the player's system or browser. With `kit`, `k.texts(GREETING)` does this.
pub fn learn(mut u: ui.Ui) needs { plat.Plat } { match ui.Strings.parse(GREETING) {
    .Ok(w) => { u.strings = w; let _ = u.strings.choose(app.languages()) }
    .Err(why) => app.log(why)
} }
/// Between `begin` and `finish`. After `finish` call `u.canvas.speak()`, with `kit` `k.speak()` before `k.show()`: it brings the fonts and turns the screen.
pub fn greet(mut u: ui.Ui, who: str, fish: i64) {
    u.panel("greet", ui.Area { anchor: .Center, w: .Px(360.0) })
    u.label(u.strings.fill("hello", [("who", who.clone())]))
    u.label(u.strings.plural("fish", fish))
    if u.button("العربية") { let _ = u.strings.use_language("ar") }
    if u.button("English") { let _ = u.strings.use_language("en") }
    u.close()
}
```
Change `GREETING` for your own words; `ui.check_languages` in a test names every letter without a font and every text that is too long.

## A hero and a level from your own files
Packages: `app` `art` `plat` `rhi` `sprite`
```blood
pub struct Walk { files: art.Shelf, map: u64, look: u64, pub me: sprite.Walker, pub show: sprite.Actor, batch: sprite.Batch, eye: sprite.Camera = sprite.Camera { min_h: 176.0 }, seconds: f32 = 0.0 }
pub fn Walk.new(folder: str) -> Walk {
    let f = art.Shelf.new()
    Walk { map: f.map("${folder}village.tmx"), look: f.look("${folder}hero.aseprite"), files: f, me: sprite.Walker { x: 420.0, y: 150.0, w: 12.0, h: 34.0 }, show: sprite.Actor.new("idle"), batch: sprite.Batch.new() }
}
/// Every tick. Gives the events on the frames, such as "step", for sounds. A file that is saved while the game runs is read again.
pub fn Walk.tick(mut w: Walk, i: app.Input) -> Vec<str> needs { plat.Plat } {
    if !w.files.tick(mut w.batch.sheet) { return [] }
    let x = i.axis(app.KEY_A, app.KEY_D)
    w.me.step(w.files.maps[w.map].rules, [], sprite.Feel {}, sprite.Wish { move_x: x, jump: i.hit(app.KEY_SPACE), hold: i.held(app.KEY_SPACE) }, 1.0 / 60.0)
    if x != 0.0 { w.show.flip = x < 0.0 }
    w.show.play(if !w.me.ground { "jump" } else if x != 0.0 { "run" } else { "idle" })
    w.show.tick(w.files.looks[w.look], 1.0 / 60.0)
    w.eye.bounds = w.files.maps[w.map].bounds()
    w.eye.follow(w.me.x, w.me.y, 5.0, 1.0 / 60.0)
    w.seconds += 1.0 / 60.0
    w.show.cues.clone()
}
/// Every picture; `paint` and `cmd` as in "A platform game in pixels".
pub fn Walk.draw(mut w: Walk, mut paint: sprite.Painter, wide: u32, high: u32, mut cmd: rhi.Cmd) needs { rhi.Host } {
    w.batch.begin(w.eye.view(wide, high))
    w.files.maps[w.map].draw(mut w.batch, 0, w.seconds)
    w.batch.put(sprite.Sprite { x: w.me.x, y: w.me.y, layer: 20, ..w.show.sprite(w.files.looks[w.look]) })
    paint.draw(mut w.batch, sprite.Sky {}, mut cmd)
}
```
Change the folder, which ends with a stroke (with `kit` it is `k.path("")`), and the pictures: the clips are the tags in the .aseprite file, and a tile with the property `solid` or `plank` carries. `tools/bones sprite show FILE` pictures both. Single pictures cut by a grid: write a `.clips` file, see [art](../engine/art/README.md). With lamps, beasts and sounds: `games/show_sprites`.
