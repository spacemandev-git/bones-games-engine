# A frame, and how packages combine

A game is a struct, `init`, a fixed `tick`, and a `frame` that draws. **All rules live in `tick`; `frame` only shows.** That is what makes a game
replayable, testable by the playtester, and the same natively and in a browser.

## The order

```
app.begin                         input and time; returns false when there is nothing to do
agent.begin                       lets tools pause, step, film
tick × n                          60 a second: characters, world.step, rules, fx.tick
report                            agent.player, goal, marker, control…; then: if !agent.drawing() { return app.end() }
sky.prepare                       gives the Environment
fx.lights(mut lights)             lights of the effects join yours
Frame.begin(w, h, time, camera, environment, lights)
batch.clear, push…, batch.upload
X.upload or X.sync                every visual package, after Frame.begin
X.compute(frame, mut c)           foliage, grass, gi, vfx, fluid, vgeo: before any pass
for k in frame.shadows()          begin_shadow(mut c, k); X.cast…; c.end()
sky.compute                       after the shadows: fog reads them
begin_opaque                      batch.draw, X.draw…, sky.draw last; c.end()
begin_late                        water first (it writes depth), sky.draw_late, batch.draw_late, fx.draw_late; c.end()
Frame.finish                      bloom, exposure, depth of field, to the screen
ui.finish, painter.draw           over the finished picture
c.submit, app.end
```

- `frame.shadows()` lists the views to draw this frame: sun cascades, some only now and then, and lamps. A package whose `cast` takes a cascade number, such as `foliage` or `vgeo`, needs `0..gfx.CASCADES` instead.
- The order between water and `sky.draw_late` follows from each package's rule; no game in the repository uses both yet, so look at the picture.
- Create GPU objects in `init`, never per frame.

## Joining systems without coupling them

Packages do not know each other. Pass plain values:

| From | To |
| --- | --- |
| `geo.Heights` | ground of `terrain`, `foliage`, `town`, `water`, `nav`, `vfx.set_ground`, `phys.World.heights` |
| <code>&#124;x, z&#124; -> f32</code> | feet of `anim`, a `scene` that drops things on the ground |
| `geo.Hit` from a cast | wheels of `vehicle`, cameras of `seq`, bullets |
| `geo.Model` | made by `model`, `town`, `gltf`, `anim`, `scene`; drawn by `Batch.add`, `vgeo.build`; collided with by `phys` and `nav` |
| `phys.World.transform(id)` | `Batch.push(model, matrix)` |

## A whole small game

Three beacons on the hills at dusk; walk to each to light it, kick crates on the way. It uses `phys sky model vfx mixer ui agent` together, natively and in the browser.
`games/beacons/package.blood`:

```blood
/// `beacons`: walk the hills and light three beacons.
Package {
    name: "beacons"
    entry: "beacons.main"
    caps: [.Scheduler]
    deps: [Dep { name: "agent" }, Dep { name: "app" }, Dep { name: "gfx" }, Dep { name: "geo" }, Dep { name: "model", caps: [.Scheduler] }, Dep { name: "phys", caps: [.Scheduler] }, Dep { name: "sky" }, Dep { name: "vfx" }, Dep { name: "mixer" }, Dep { name: "ui" }, Dep { name: "par", caps: [.Scheduler] }, Dep { name: "rhi", allow_ffi: true }, Dep { name: "math", source: .Blood }]
    ffi: Ffi { symbols: ["bones_start", "bones_frame"] }
}
```

`games/beacons/beacons.blood`:

```blood
/// Three beacons on the hills at dusk. Walk to each to light it.
namespace beacons

const STEP: f32 = 0.016666668
const WALK: f32 = 5.0
@derive(Copy) struct Beacon { at: math.Vec3, lit: bool = false }

pub struct Game {
    app: app.App
    agent: agent.Agent
    frame: gfx.Frame
    batch: gfx.Batch
    sky: sky.Sky
    fx: vfx.Vfx
    mix: mixer.Mixer
    ui: ui.Ui
    paint: ui.Painter
    pad: ui.Pad
    // Rules: only `tick` changes these.
    land: geo.Heights
    world: phys.World
    hero: phys.Character
    crates: Vec<u32>
    beacons: Vec<Beacon>
    jump: bool = false
    carry: f32 = 0.0
    // Things to show.
    m_land: u32
    m_hero: u32
    m_crate: u32
    m_post: u32
    fire: vfx.Known
    whoosh: mixer.Sound
}

fn v3(x: f32, y: f32, z: f32) -> math.Vec3 { math.Vec3.new(x, y, z) }

/// Recipes are text. One that does not compile says why, and a box stands in for it.
fn brazier(mut b: gfx.Batch) -> u32 needs { rhi.Host, rhi.Plat, std.tasks.Tasks } {
    try { b.add(model.build_text("""
        model brazier
        foot: cylinder 0.42 0.16 at=(0,0.08,0) round=0.03 mat=stone
        stem: cylinder 0.16 0.8 at=(0,0.55,0) mat=stone
        bowl: lathe [(0,0.9),(0.3,0.95),(0.46,1.2),(0.4,1.2),(0.26,1.02),(0,1)] mat=iron
        """, "")?.finish(model.Bake {})) } catch { model.Bad { text } => {
        app.log("brazier: ${text}")
        b.add_mesh(geo.box(v3(0.6, 1.2, 0.6)), geo.Material {})
    } }
}

pub fn init() -> Game needs { rhi.Host, rhi.Plat, std.tasks.Tasks } {
    let a = app.App.open("Beacons", 1280, 720)
    let f = gfx.Frame.new()
    let s = sky.Sky.new(mut f, sky.SkyDesc { sun_light: v3(9.0, 7.0, 4.8) })
    let b = gfx.Batch.new(f)
    let land = geo.Heights.from_fn(129, 1.0) { x, z => (x * 0.13).sin() * (z * 0.11).cos() * 1.6 + (x * 0.05 + 1.0).sin() * 2.0 }
    let w = phys.World.new()
    let _ = w.add(phys.BodyDesc { shape: w.heights(land), kind: .Static })
    let box = w.box(math.Vec3.splat(0.8))
    let crates = [w.add(phys.BodyDesc { shape: box, pos: v3(1.0 + i.to_f32() * 0.1, land.height(1.0, -4.0) + 0.6 + i.to_f32() * 0.9, -4.0), density: 60.0 }) for i in 0..4u32]
    let hero = w.character(phys.CharacterDesc { pos: v3(0.0, land.height(0.0, 6.0), 6.0) })
    let fx = vfx.Vfx.new(f, vfx.VfxDesc {})
    fx.set_ground(land)
    let mix = mixer.Mixer.new()
    let skin = geo.Material { albedo: v3(0.65, 0.12, 0.05), rough: 0.6 }
    Game {
        agent: agent.Agent.open(), frame: f, sky: s, ui: ui.Ui.new(), paint: ui.Painter.new(), pad: ui.Pad.new()
        beacons: [Beacon { at: v3(x, land.height(x, z), z) } for (x, z) in [(-9.0f32, -6.0f32), (8.0, -12.0), (0.0, -22.0)]]
        m_land: b.add_mesh(land.mesh(), geo.Material { albedo: v3(0.13, 0.19, 0.06), rough: 0.95 })
        m_hero: b.add_mesh(w.shape_mesh(w.shape_of(hero.body)), skin)
        m_crate: b.add_mesh(geo.box(math.Vec3.splat(0.8)), geo.Material { albedo: v3(0.45, 0.27, 0.12), rough: 0.8 })
        m_post: brazier(mut b)
        fire: fx.define(vfx.Effect.describe("fire with sparks").effect)
        whoosh: mix.add_recipe(mixer.Sfx.describe("soft fire whoosh"))
        app: a, batch: b, fx, mix, land, world: w, hero, crates
    }
}

/// One sixtieth of a second. The same input always gives the same game.
fn Game.tick(mut g: Game) needs { std.tasks.Tasks } {
    let i = g.app.input
    let go = v3(i.axis(app.KEY_A, app.KEY_D), 0.0, i.axis(app.KEY_W, app.KEY_S)).normalize_or_zero().scale(WALK)
    let hero = g.hero
    hero.step(mut g.world, phys.Walk { go, jump: g.jump })
    g.hero = hero
    g.jump = false
    g.world.step()
    for n in 0..g.beacons.len() {
        let b = g.beacons[n]
        if !b.lit && g.hero.pos.sub(b.at).length() < 1.6 {
            g.beacons[n].lit = true
            let top = b.at.add(v3(0.0, 1.2, 0.0))
            let _ = g.fx.play(g.fire, vfx.Place { pos: top, seed: n.to_u32() + 1 })
            let _ = g.mix.play_at(g.whoosh, top)
        }
    }
    let _ = g.fx.tick()
}

pub fn frame(mut g: Game) needs { rhi.Host, rhi.Plat, std.tasks.Tasks } {
    if !g.app.begin() { return }
    if !g.agent.begin(mut g.app) { return }
    if g.app.input.hit(app.KEY_SPACE) { g.jump = true }
    g.carry = std.f32.min(g.carry + g.app.dt, 0.1)
    while g.carry > STEP * 0.99 {
        g.tick()
        g.carry -= STEP
    }
    let lit = [b for b in g.beacons if b.lit].len()
    g.agent.player(g.hero.pos, 0.0)
    for (name, key) in [("left", app.KEY_A), ("right", app.KEY_D), ("forward", app.KEY_W), ("back", app.KEY_S), ("jump", app.KEY_SPACE)] { g.agent.control(name, key) }
    for n in 0..g.beacons.len() {
        g.agent.marker("beacon ${n + 1}", g.beacons[n].at)
        g.agent.goal("beacon ${n + 1}", g.beacons[n].lit)
    }
    g.agent.bounds(v3(-64.0, -20.0, -64.0), v3(64.0, 40.0, 64.0))
    if !g.agent.drawing() { return g.app.end() }

    let at = g.hero.pos
    let cam = g.agent.view(gfx.Camera { eye: at.add(v3(0.0, 4.5, 9.0)), target: at.add(v3(0.0, 1.2, -2.0)) })
    let env = g.sky.prepare(g.app.w, g.app.h, sky.View { time: g.app.time, eye: cam.eye, heavens: sky.Heavens.angles(16.0, 285.0), weather: sky.Weather.FAIR })
    let lights: Vec<gfx.Light> = []
    g.fx.lights(mut lights)
    g.frame.begin(g.app.w, g.app.h, g.app.time, cam, env, lights)
    g.batch.clear()
    g.batch.push(g.m_land, math.Mat4.IDENTITY)
    g.batch.push(g.m_hero, g.world.transform(g.hero.body))
    for id in g.crates { g.batch.push(g.m_crate, g.world.transform(id)) }
    for b in g.beacons { g.batch.push(g.m_post, math.Mat4.from_translation(b.at)) }
    g.batch.upload()
    g.fx.upload()

    let c = rhi.Cmd.new()
    g.fx.compute(g.frame, mut c, true)
    for k in g.frame.shadows() {
        g.frame.begin_shadow(mut c, k)
        g.batch.cast(mut c)
        g.fx.cast(mut c)
        c.end()
    }
    g.sky.compute(g.frame, mut c)
    g.frame.begin_opaque(mut c)
    g.batch.draw(mut c)
    g.fx.draw(mut c)
    g.sky.draw(mut c)
    c.end()
    g.frame.begin_late(mut c)
    g.sky.draw_late(mut c)
    g.batch.draw_late(mut c)
    g.fx.draw_late(mut c)
    c.end()
    g.frame.finish(mut c)

    g.pad.read()
    g.ui.begin(g.app.input, g.pad, g.app.w, g.app.h, g.app.dt)
    g.ui.open("hud", ui.Area { anchor: .TopLeft, dx: 24.0, dy: 24.0, gap: 8.0 })
    g.ui.title(if lit == 3 { "All three lit." } else { "Beacons lit: ${lit} of 3" })
    g.ui.close()
    g.ui.finish()
    g.paint.draw(mut g.ui.canvas, mut c, .None)
    g.agent.count(c)
    let _ = c.submit()
    g.mix.listener = mixer.Listener { pos: cam.eye, forward: cam.target.sub(cam.eye).normalize_or_zero() }
    g.mix.pump(g.app.dt)
    g.app.end()
}

pub fn main() -> u8 {
    provide { rhi.Host, rhi.Plat, std.tasks.PoolTasks } {
        let g = init()
        while !g.app.quit { frame(mut g) }
        app.log("gpu ms: opaque ${rhi.timing(1)} late ${rhi.timing(2)} post ${rhi.timing(3)}")
        0
    }
}
@export("bones_start") pub fn web_start() -> u64 { provide { rhi.Host, rhi.Plat, par.Web } { std.hot.box_new(init()) } }
@export("bones_frame") pub fn web_frame(h: u64) {
    provide { rhi.Host, rhi.Plat, par.Web } {
        let g: Game = std.hot.box_take(h)
        frame(mut g)
        std.hot.box_put(h, move g)
    }
}
```

## Your own pass

Need a look no package has? `games/contract/contract.blood` is the model to copy: 120 lines with a WGSL shader in all three passes, lit by the same light,
shadows and fog through `gfx.PRELUDE`. Bind group 0 is the frame's; yours start at 1.
