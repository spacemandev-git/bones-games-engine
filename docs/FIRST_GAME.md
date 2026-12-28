# Your first game

You build **Fallen stars**: gather ten stars on a hill at dusk while a shadow hunts you. It has a goal, controls, a score, sounds, effects, a pause menu, a win and two ways to lose, in about 450 lines.
The finished game is [`games/first_game`](../games/first_game). You need a working checkout: [README, Quick start](../README.md#quick-start). Run every command from its folder.
**No graphics card?** A driver that draws on the processor, as in many virtual machines, takes minutes for a picture. Add `--draw=false` to every `playtest`: it then needs none, and a minute is enough.

![A small figure with a lamp among glowing stars, a dark shape behind](first_game.jpg)

A Bones game grows in this order, and runs after every step:
1. [a new game](#1-a-new-game), 2. [the rules](#2-the-rules-without-a-picture), 3. [a plain picture](#3-a-plain-picture), 4. [sky, effects, sound, words](#4-sky-effects-sound-words), 5. [playtest and release](#5-playtest-and-release).

## 1. A new game

```sh
tools/bones new my_stars
tools/bones screenshot my_stars --play "hold W 1s"
```

This makes `games/my_stars` with five files: `package.blood` lists the engine packages, `my_stars.blood` is the game, `recipes.blood` holds the texts its lantern and lights are made from, `feast.blood` is its ending, and `README.md` waits for your words. The second command prints the name of a picture: open it. You see a traveller in a red cloak on a path between lanterns: a small finished game, which you now replace with your own.
To play it yourself: `tools/blood build my_stars.main -o build/my_stars && build/my_stars`.

## 2. The rules, without a picture

Rules that know nothing about windows and graphics can be tested in a second. They go in a file of their own. All files of a folder share its names, so no imports are needed.

**New file `rules.blood`** (in `games/my_stars`): what exists.

```blood
/// The rules: no window, no graphics card, no sound. The same wishes always give the same game.
namespace my_stars

/// The rules advance in steps of this many seconds, whatever the screen does.
pub const STEP: f32 = 0.016666668
pub const STARS: u64 = 10
/// Seconds until night.
pub const DUSK: f32 = 60.0
/// How far from the middle anyone can walk.
const EDGE: f32 = 25.0
/// Hero and shadow count as touching at this distance.
const REACH: f32 = 1.3

@derive(Copy) pub enum Phase { Play, Won, Caught, Night }
@derive(Copy) pub struct Star { pub at: math.Vec3, pub taken: bool = false }
/// A standing stone: a circle nobody can walk through.
@derive(Copy) pub struct Stone { pub at: math.Vec3, pub r: f32, pub turn: f32 }
/// What the player wants in one tick.
@derive(Copy) pub struct Wish { pub x: f32 = 0.0, pub z: f32 = 0.0, pub dash: bool = false, pub again: bool = false }
/// What just happened, for sounds and effects.
@derive(Copy) pub enum Event { Nothing, Dash, Star(math.Vec3), Won, Lost }

pub struct Rules {
    pub land: geo.Heights
    pub stars: Vec<Star>
    pub stones: Vec<Stone>
    pub hero: math.Vec3
    /// Where the hero looks, in radians; 0 is -Z.
    pub face: f32 = 0.0
    pub shadow: math.Vec3
    pub phase: Phase = .Play
    pub score: u32 = 0
    /// Seconds left before night, of the running dash, and until the next dash.
    pub left: f32 = DUSK
    pub dash: f32 = 0.0
    pub rest: f32 = 0.0
    /// Seconds since the end, so that the last dash does not also start the next game.
    pub over: f32 = 0.0
    /// No hunter and no nightfall: to look around, and for the playtester, which walks straight to its goals.
    pub calm: bool = false
}
```

`Wish` is all that the player can say to the rules, and `Event` is all that the rules say back. Nothing else crosses the border.

**Add to `rules.blood`**: the start of a game. The spiral spreads things evenly without random numbers.

```blood
/// Point `i` of a sunflower spiral: spread evenly, never in rows.
fn spiral(i: u64, from: f32, step: f32) -> (f32, f32) {
    let a = i.to_f32() * 2.3999632 + from
    let r = 6.0 + i.to_f32() * step
    (a.cos() * r, a.sin() * r)
}

fn on(land: geo.Heights, x: f32, z: f32) -> math.Vec3 { math.Vec3.new(x, land.height(x, z), z) }

pub fn Rules.new() -> Rules {
    let land = geo.Heights.from_fn(129, 1.0) { x, z =>
        let rim = std.f32.max((x * x + z * z).sqrt() - 27.0, 0.0)
        (x * 0.16).sin() * (z * 0.13).cos() * 1.1 + (x * 0.05 + z * 0.07).sin() * 1.2 - rim * rim * 0.012
    }
    let stars: Vec<Star> = []
    let stones: Vec<Stone> = []
    for i in 0..STARS {
        let (x, z) = spiral(i, 0.4, 1.75)
        stars.push(Star { at: on(land, x, z) })
        let (u, v) = spiral(i, 2.0, 1.6)
        stones.push(Stone { at: on(land, u, v), r: 0.8 + (i % 3).to_f32() * 0.25, turn: i.to_f32() })
    }
    Rules { hero: on(land, 0.0, 1.0), shadow: on(land, 0.0, -20.0), stars, stones, land }
}
```

**Add to `rules.blood`**: one tick, which runs 60 times a second.

```blood
/// Moves on the ground, keeps inside the edge and slides around stones.
fn Rules.walk(r: Rules, from: math.Vec3, by: math.Vec3) -> math.Vec3 {
    let p = from.add(by)
    p.y = 0.0
    for s in r.stones {
        let off = math.Vec3.new(p.x - s.at.x, 0.0, p.z - s.at.z)
        let gap = s.r + 0.55
        if off.length() < gap { p = math.Vec3.new(s.at.x, 0.0, s.at.z).add(off.normalize_or_zero().scale(gap)) }
    }
    if p.length() > EDGE { p = p.normalize_or_zero().scale(EDGE) }
    p.y = r.land.height(p.x, p.z)
    p
}

pub fn Rules.found(r: Rules) -> u64 { [s for s in r.stars if s.taken].len() }

pub fn Rules.restart(mut r: Rules) {
    let calm = r.calm
    r = Rules.new()
    r.calm = calm
}

/// One sixtieth of a second.
pub fn Rules.tick(mut r: Rules, w: Wish) -> Event {
    if r.phase is .Play {} else {
        r.over += STEP
        if w.again || w.dash && r.over > 0.8 { r.restart() }
        return .Nothing
    }
    let event: Event = .Nothing
    if !r.calm { r.left -= STEP }
    r.dash -= STEP
    r.rest -= STEP
    let go = math.Vec3.new(w.x, 0.0, w.z).normalize_or_zero()
    if w.dash && r.rest <= 0.0 && go.length() > 0.0 {
        r.dash = 0.22
        r.rest = 1.5
        event = .Dash
    }
    if go.length() > 0.0 { r.face = std.f32.atan2(-go.x, -go.z) }
    r.hero = r.walk(r.hero, go.scale(STEP * if r.dash > 0.0 { 17.0 } else { 6.0 }))
    // The shadow comes straight at you, and faster with every star you carry.
    let hunt = r.hero.sub(r.shadow)
    hunt.y = 0.0
    r.shadow = r.walk(r.shadow, hunt.normalize_or_zero().scale(if r.calm { 0.0 } else { STEP * (2.6 + r.found().to_f32() * 0.28) }))
    for i in 0..r.stars.len() {
        let s = r.stars[i]
        if !s.taken && s.at.distance(r.hero) < 1.3 {
            r.stars[i].taken = true
            r.score += 100
            event = .Star(s.at)
        }
    }
    if r.found() == STARS {
        r.phase = .Won
        r.score += r.left.to_u32() * 10
        return .Won
    }
    if !r.calm && r.shadow.distance(r.hero) < REACH {
        r.phase = .Caught
        return .Lost
    }
    if r.left <= 0.0 {
        r.phase = .Night
        return .Lost
    }
    event
}
```

Two things here matter in every game. **After the end a key still does something**: without that the player is stuck, and the playtester reports a soft lock. And **`calm` takes the danger away**,
because the playtester walks straight to its goals and does not know how to flee.

**Add to `rules.blood`**: two tests. The second one plays the whole game.

```blood
test "whoever stands still is caught" {
    let r = Rules.new()
    for _ in 0..(DUSK * 60.0).to_u32() { let _ = r.tick(Wish {}) }
    assert r.phase is .Caught
    let _ = r.tick(Wish { again: true })
    assert r.phase is .Play
    assert r.found() == 0 && r.left == DUSK
}

test "walking from star to star with a dash now and then wins" {
    let r = Rules.new()
    let ticks = 0u32
    while r.phase is .Play && ticks < 3600 {
        let next = r.hero
        for s in r.stars { if !s.taken { next = s.at; break } }
        let d = next.sub(r.hero)
        let _ = r.tick(Wish { x: d.x, z: d.z, dash: r.shadow.distance(r.hero) < 4.0 })
        ticks += 1
    }
    assert r.phase is .Won
    assert r.score > 1000
}
```

```sh
tools/bones test my_stars        # ok: 2 tests pass
```

## 3. A plain picture

**Replace `package.blood`**. It already lists what step 4 needs.

```blood
/// `my_stars`: gather the fallen stars before the shadow or the night gets you.
Package {
    name: "my_stars"
    entry: "my_stars.main"
    deps: [Dep { name: "agent" }, Dep { name: "app" }, Dep { name: "input" }, Dep { name: "gfx" }, Dep { name: "geo" }, Dep { name: "sky" }, Dep { name: "vfx" }, Dep { name: "mixer" }, Dep { name: "ui" }, Dep { name: "plat", allow_ffi: true }, Dep { name: "rhi", allow_ffi: true }, Dep { name: "math", source: .Blood }]
    ffi: Ffi { symbols: ["bones_start", "bones_frame"] }
}
```

The engine has two ready shapes, `geo.box` and `geo.sphere`. The rest you make: here `spiky` builds stars and trees from triangles. For furniture, vehicles or creatures write a [model recipe](../skills/bones/references/recipes.md#models) instead.

**Delete `recipes.blood` and `feast.blood`**, and **replace all of `my_stars.blood`**:

```blood
/// Fallen stars: gather ten of them on a hill at dusk, before the shadow or the night gets you.
namespace my_stars

pub struct Game {
    app: app.App
    agent: agent.Agent
    frame: gfx.Frame
    batch: gfx.Batch
    rules: Rules
    ticks: app.Ticks = app.Ticks {}
    was: math.Vec3 = math.Vec3.ZERO
    dash: bool = false
    look: Look
}

/// Meshes in the batch.
@derive(Copy) struct Look { land: u32, stone: u32, star: u32, tree: u32, trunk: u32, coat: u32, skin: u32, dark: u32, eye: u32, lamp: u32 }
fn v3(x: f32, y: f32, z: f32) -> math.Vec3 { math.Vec3.new(x, y, z) }

/// A ring of `n` points, every second one at `inner`, closed by a tip above and one below. Stars and trees are made of it.
fn spiky(n: u32, outer: f32, inner: f32, up: f32, down: f32) -> geo.Mesh {
    let m = geo.Mesh {}
    let ring = [v3((i.to_f32() * std.f32.TAU / n.to_f32()).sin(), 0.0, (i.to_f32() * std.f32.TAU / n.to_f32()).cos()).scale(if i % 2 == 0 { outer } else { inner }) for i in 0..n + 1]
    for i in 0..n.to_u64() {
        for tip in [up, -down] {
            let c = v3(0.0, tip, 0.0)
            let (a, b) = if tip > 0.0 { (ring[i], ring[i + 1]) } else { (ring[i + 1], ring[i]) }
            let flat = b.sub(a).cross(c.sub(a)).normalize_or_zero()
            let (p, q, t) = (m.add(a, flat, 0.0, 0.0), m.add(b, flat, 1.0, 0.0), m.add(c, flat, 0.5, 1.0))
            m.tri(p, q, t)
        }
    }
    m
}

fn paint(r: f32, g: f32, b: f32) -> geo.Material { geo.Material { albedo: v3(r, g, b), rough: 0.85 } }
fn glow(r: f32, g: f32, b: f32) -> geo.Material { geo.Material { albedo: v3(r, g, b).scale(0.1), emissive: v3(r, g, b) } }

pub fn init() -> Game needs { rhi.Host, plat.Plat } {
    let a = app.App.open("my_stars", 1280, 720)
    let f = gfx.Frame.new()
    let b = gfx.Batch.new(f)
    let rules = Rules.new()
    rules.calm = app.env("CALM") is .Some(_)
    let ball = geo.sphere(1.0, 32)
    let look = Look {
        land: b.add_mesh(rules.land.mesh(), paint(0.13, 0.16, 0.08))
        stone: b.add_mesh(geo.box(v3(1.0, 1.0, 1.0)), paint(0.30, 0.29, 0.27))
        star: b.add_mesh(spiky(10, 0.55, 0.24, 0.16, 0.16), glow(9.0, 5.6, 1.4))
        tree: b.add_mesh(spiky(18, 1.0, 0.8, 1.0, 0.1), paint(0.03, 0.10, 0.05))
        trunk: b.add_mesh(geo.box(v3(0.3, 1.0, 0.3)), paint(0.16, 0.09, 0.05))
        coat: b.add_mesh(ball, paint(0.70, 0.16, 0.06))
        skin: b.add_mesh(ball, paint(0.85, 0.60, 0.42))
        dark: b.add_mesh(ball, geo.Material { albedo: v3(0.012, 0.008, 0.025), rough: 0.45 })
        eye: b.add_mesh(ball, glow(14.0, 0.7, 0.3))
        lamp: b.add_mesh(ball, glow(12.0, 7.0, 2.4))
    }
    Game { agent: agent.Agent.open(), app: a, frame: f, batch: b, rules, look }
}

/// One sixtieth of a second.
fn Game.tick(mut g: Game) {
    let i = g.app.input
    let w = Wish { x: i.axis(app.KEY_A, app.KEY_D), z: i.axis(app.KEY_W, app.KEY_S), dash: g.dash }
    g.dash = false
    let _ = g.rules.tick(w)
}

/// What tools and the playtester may see.
fn Game.report(mut g: Game) {
    g.agent.player(g.rules.hero, g.rules.face)
    for (name, key) in [("left", app.KEY_A), ("right", app.KEY_D), ("forward", app.KEY_W), ("back", app.KEY_S), ("dash", app.KEY_SPACE)] { g.agent.control(name, key) }
    for i in 0..g.rules.stars.len() {
        g.agent.marker("star ${i + 1}", g.rules.stars[i].at)
        g.agent.goal("star ${i + 1}", g.rules.stars[i].taken)
    }
    g.agent.goal("won", g.rules.phase is .Won)
    g.agent.entity("shadow", g.rules.shadow, if g.rules.calm { "asleep" } else { "hunting" })
    g.agent.probe("score", g.rules.score.to_f32())
    g.agent.probe("seconds left", g.rules.left)
    g.agent.bounds(v3(-30.0, -20.0, -30.0), v3(30.0, 30.0, 30.0))
}

fn at(p: math.Vec3, size: math.Vec3, turn: f32) -> math.Mat4 { math.Mat4.from_scale_rotation_translation(size, math.Quat.from_axis_angle(math.Vec3.Y, turn), p) }

/// Tells the batch what stands where, and adds the lamps.
fn show(mut b: gfx.Batch, r: Rules, look: Look, t: f32, mut lights: Vec<gfx.Light>) needs { rhi.Host } {
    b.clear()
    b.push(look.land, math.Mat4.IDENTITY)
    for s in r.stones { b.push(look.stone, at(s.at.add(v3(0.0, 0.9, 0.0)), v3(s.r * 1.3, 2.4 + s.r, s.r * 0.8), s.turn)) }
    for i in 0..90u64 {
        let a = i.to_f32() * 2.3999632
        let d = 28.0 + (i * 7 % 23).to_f32() * 0.8
        let (x, z, h) = (a.cos() * d, a.sin() * d, 1.0 + (i % 5).to_f32() * 0.2)
        let foot = v3(x, r.land.height(x, z), z)
        b.push(look.trunk, at(foot, v3(h, 2.0, h), a))
        for k in 0..3u32 {
            let n = k.to_f32()
            b.push(look.tree, at(foot.add(v3(0.0, (0.8 + n * 1.1) * h, 0.0)), v3(1.7 - n * 0.4, 2.1, 1.7 - n * 0.4).scale(h), a + n))
        }
    }
    for i in 0..r.stars.len() {
        let s = r.stars[i]
        if s.taken { continue }
        let p = s.at.add(v3(0.0, 1.1 + (t * 2.0 + i.to_f32()).sin() * 0.15, 0.0))
        let upright = math.Mat4.from_rotation_y(t * 1.5 + i.to_f32()).mul(math.Mat4.from_rotation_x(std.f32.PI * 0.5))
        b.push(look.star, math.Mat4.from_translation(p).mul(upright))
        lights.push(gfx.Light { pos: p, range: 6.0, color: v3(4.5, 3.2, 1.7), shadow: false })
    }
    // The hero: coat, head, hat and a lamp held out in front.
    let me = math.Mat4.from_translation(r.hero).mul(math.Mat4.from_rotation_y(r.face))
    b.push(look.coat, me.mul(at(v3(0.0, 0.55, 0.0), v3(0.42, 0.58, 0.38), 0.0)))
    b.push(look.skin, me.mul(at(v3(0.0, 1.28, 0.0), v3(0.29, 0.29, 0.29), 0.0)))
    b.push(look.coat, me.mul(at(v3(0.0, 1.5, 0.05), v3(0.31, 0.17, 0.31), 0.0)))
    b.push(look.lamp, me.mul(at(v3(0.35, 0.85, -0.5), v3(0.12, 0.15, 0.12), 0.0)))
    lights.push(gfx.Light { pos: me.transform_point3(v3(0.4, 1.3, -1.0)), range: 11.0, color: v3(12.0, 7.5, 4.0) })
    // The shadow leans towards you, breathing.
    let d = r.hero.sub(r.shadow)
    let it = math.Mat4.from_translation(r.shadow).mul(math.Mat4.from_rotation_y(std.f32.atan2(-d.x, -d.z)))
    let breath = 1.0 + (t * 5.0).sin() * 0.06
    for (x, y, z, s) in [(0.0f32, 0.8f32, 0.0f32, 0.95f32), (0.0, 1.55, -0.2, 0.62), (0.0, 0.45, 0.7, 0.6), (0.0, 0.3, 1.3, 0.34)] { b.push(look.dark, it.mul(at(v3(x, y * breath, z), v3(s, s * breath, s), 0.0))) }
    for x in [-0.22f32, 0.22] { b.push(look.eye, it.mul(at(v3(x, 1.68 * breath, -0.74), v3(0.09, 0.06, 0.05), 0.0))) }
    b.upload()
}

/// Runs the ticks that are due, tells the tools what happened, and draws.
pub fn frame(mut g: Game) needs { rhi.Host, plat.Plat } {
    if !g.app.begin() { return }
    if !g.agent.begin(mut g.app) { return }
    if g.app.input.hit(app.KEY_SPACE) { g.dash = true }
    if g.agent.command("restart") { g.rules.restart() }
    let due = g.ticks.due(g.app)
    if due > 0 { g.was = g.rules.hero }
    for _ in 0..due { g.tick() }
    g.report()
    // A picture may lie between two ticks. Camera and models show the same moment, or the hero would shiver.
    let hero = g.ticks.mix(g.was, g.rules.hero)
    let cam = g.agent.view(gfx.Camera { eye: hero.add(v3(0.0, 5.0, 9.5)), target: hero.add(v3(0.0, 1.6, -5.0)) })
    if !g.agent.drawing() { return g.app.end() }

    let lights: Vec<gfx.Light> = []
    let (t, fresh) = g.ticks.between()
    g.batch.between(t, fresh)
    show(mut g.batch, g.rules, g.look, g.ticks.time(g.app).to_f32(), mut lights)
    g.frame.begin(g.app.w, g.app.h, g.app.time, cam, gfx.Environment {}, lights)

    let c = rhi.Cmd.new()
    for k in g.frame.shadows() {
        g.frame.begin_shadow(mut c, k)
        g.batch.cast(mut c)
        c.end()
    }
    g.frame.begin_opaque(mut c)
    g.batch.draw(mut c)
    c.end()
    g.frame.begin_late(mut c)
    g.batch.draw_late(mut c)
    c.end()
    g.frame.finish(mut c)
    g.agent.count(c)
    let _ = c.submit()
    g.app.end()
}

pub fn main() -> u8 {
    provide { rhi.Host, plat.Plat } {
        let g = init()
        while !g.app.quit { frame(mut g) }
        app.log("gpu ms: opaque ${rhi.timing(1)} late ${rhi.timing(2)} post ${rhi.timing(3)}")
        0
    }
}
@export("bones_start") pub fn web_start() -> u64 { provide { rhi.Host, plat.Plat } { std.hot.box_new(init()) } }
@export("bones_frame") pub fn web_frame(h: u64) {
    provide { rhi.Host, plat.Plat } {
        let g: Game = std.hot.box_take(h)
        frame(mut g)
        std.hot.box_put(h, move g)
    }
}
```

`main` runs the game natively, the two exports in a browser. `frame` is always the same three parts: run the ticks that are due, `report` to the tools, draw. A screen that shows more or less than 60 pictures a second falls between two ticks; `g.ticks` then draws everything on the way from one to the next, so that walking looks even. `show` takes `g.rules` as a parameter, which lends it. `let r = g.rules` would move the rules out of the game, and the compiler refuses.

```sh
tools/bones check
tools/bones screenshot my_stars --play "hold W+D 1s"
tools/bones playtest my_stars --env CALM=1       # walks to every star; CALM is the setting that init reads
```

## 4. Sky, effects, sound, words

Effects and sounds come from words. `vfx.Effect.describe` and `mixer.Sfx.describe` take a sentence and follow fixed rules: a word they do not know is skipped.
The first try at this game asked for a “golden” burst and got a purple one. So log what was not understood, as `effect` does below. `preset` takes a name; `tools/bones api mixer.PRESETS` lists the sounds.

**Replace `pub struct Game` in `my_stars.blood`**:

```blood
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
    rules: Rules
    ticks: app.Ticks = app.Ticks {}
    was: math.Vec3 = math.Vec3.ZERO
    dash: bool = false
    again: bool = false
    pause: ui.Pause = ui.Pause {}
    /// Where a thumb pushes on a touch screen.
    stick: (f32, f32)
    look: Look
    play: Play
}
```

**Add above `pub fn main` in `my_stars.blood`**: the handles of sounds and effects, and the words on the screen.

```blood
/// Sounds and effects.
@derive(Copy) struct Play { star: mixer.Sound, dash: mixer.Sound, won: mixer.Sound, lost: mixer.Sound, spark: vfx.Known, puff: vfx.Known, party: vfx.Known, gloom: vfx.Known }

/// An effect from words. It says which words it did not know: "golden" is one, "gold" is not.
fn effect(mut fx: vfx.Vfx, words: str) -> vfx.Known needs { plat.Plat } {
    let said = vfx.Effect.describe(words)
    if said.unknown.len() > 0 { app.log("${words}: ${said.report()}") }
    fx.define(said.effect)
}

/// Stars, score and time; then the end of the game. True when the player wants another go.
fn hud(mut u: ui.Ui, r: Rules) -> bool {
    u.open("hud", ui.Area { anchor: .TopLeft, dx: 24.0, dy: 24.0, gap: 8.0 })
    u.scene_text("Stars ${r.found()} of ${STARS}   Score ${r.score}", 26.0)
    u.bar("dusk", r.left / DUSK, .Clock, if r.left < 10.0 { .Danger } else { .Warn }, "${r.left.to_u32()} s", 260.0)
    u.close()
    if r.left > DUSK - 6.0 && r.phase is .Play {
        u.open("help", ui.Area { anchor: .Bottom, dy: 40.0 })
        let keys = if u.touch { "Left thumb walks, the button dashes." } else { "WASD to walk, Space to dash." }
        u.scene_text("$keys Do not let the shadow touch you.", 22.0)
        u.close()
    }
    let title = match r.phase { .Play => "", .Won => "Every star is home", .Caught => "The shadow got you", .Night => "Night fell" }
    if title == "" { return false }
    let rows = [ui.Score { label: "Stars", value: "${r.found()} of ${STARS}" }, ui.Score { label: "Score", value: "${r.score}" }]
    u.results_screen(title, (r.found() * 3 / STARS).to_u32(), rows, [if u.touch { "Play again" } else { "Play again (Space)" }]) is .Some(_)
}
```

**Replace `pub fn init` in `my_stars.blood`**:

```blood
pub fn init() -> Game needs { rhi.Host, plat.Plat } {
    let a = app.App.open("Fallen stars", 1280, 720)
    let f = gfx.Frame.new()
    let s = sky.Sky.new(mut f, sky.SkyDesc {})
    let b = gfx.Batch.new(f)
    let rules = Rules.new()
    rules.calm = app.env("CALM") is .Some(_)
    let ball = geo.sphere(1.0, 32)
    let look = Look {
        land: b.add_mesh(rules.land.mesh(), paint(0.13, 0.16, 0.08))
        stone: b.add_mesh(geo.box(v3(1.0, 1.0, 1.0)), paint(0.30, 0.29, 0.27))
        star: b.add_mesh(spiky(10, 0.55, 0.24, 0.16, 0.16), glow(9.0, 5.6, 1.4))
        tree: b.add_mesh(spiky(18, 1.0, 0.8, 1.0, 0.1), paint(0.03, 0.10, 0.05))
        trunk: b.add_mesh(geo.box(v3(0.3, 1.0, 0.3)), paint(0.16, 0.09, 0.05))
        coat: b.add_mesh(ball, paint(0.70, 0.16, 0.06))
        skin: b.add_mesh(ball, paint(0.85, 0.60, 0.42))
        dark: b.add_mesh(ball, geo.Material { albedo: v3(0.012, 0.008, 0.025), rough: 0.45 })
        eye: b.add_mesh(ball, glow(14.0, 0.7, 0.3))
        lamp: b.add_mesh(ball, glow(12.0, 7.0, 2.4))
    }
    let fx = vfx.Vfx.new(f, vfx.VfxDesc {})
    fx.set_ground(rules.land)
    let m = mixer.Mixer.new()
    let play = Play {
        star: m.add_recipe(mixer.Sfx.preset("sparkle", 1) ?? mixer.Recipe {})
        dash: m.add_recipe(mixer.Sfx.preset("whoosh", 2) ?? mixer.Recipe {})
        won: m.add_recipe(mixer.Sfx.preset("powerup", 3) ?? mixer.Recipe {})
        lost: m.add_recipe(mixer.Sfx.describe("low growl with long echo"))
        spark: effect(mut fx, "small gold sparkle burst")
        puff: fx.define(vfx.preset("dust_puff") ?? vfx.Effect {})
        party: fx.define(vfx.preset("fireworks") ?? vfx.Effect {})
        gloom: effect(mut fx, "dark purple smoke burst")
    }
    Game { agent: agent.Agent.open(), ui: ui.Ui.new(), paint: ui.Painter.new(), pad: ui.Pad.new(), app: a, frame: f, sky: s, batch: b, fx, mix: m, stick: (0.0, 0.0), rules, look, play }
}
```

**Replace `fn Game.tick` in `my_stars.blood`**: the rules decide, sounds and effects answer.

```blood
/// One sixtieth of a second: the rules decide, then sounds and effects answer.
fn Game.tick(mut g: Game) {
    let i = g.app.input
    // A gamepad's stick never rests at exactly zero.
    let (px, pz) = if std.f32.hypot(g.pad.lx, g.pad.ly) > 0.25 { (g.pad.lx, g.pad.ly) } else { g.stick }
    let w = Wish { x: i.axis(app.KEY_A, app.KEY_D) + px, z: i.axis(app.KEY_W, app.KEY_S) + pz, dash: g.dash, again: g.again }
    g.dash = false
    g.again = false
    let at = g.rules.hero
    let up = vfx.Place { pos: at, seed: g.rules.found().to_u32() + 1 }
    match g.rules.tick(w) {
        .Nothing => {}
        .Dash => {
            let _ = g.fx.play(g.play.puff, up)
            let _ = g.mix.play(g.play.dash, mixer.Play { gain: 0.5 })
        }
        .Star(p) => {
            let _ = g.fx.play(g.play.spark, vfx.Place { pos: p.add(v3(0.0, 1.0, 0.0)), seed: up.seed })
            // Every star rings a little higher than the one before.
            let _ = g.mix.play(g.play.star, mixer.Play { pitch: 1.0 + g.rules.found().to_f32() * 0.06 })
        }
        .Won => {
            let _ = g.fx.play(g.play.party, up)
            let _ = g.mix.play(g.play.won, mixer.Play {})
        }
        .Lost => {
            let _ = g.fx.play(g.play.gloom, up)
            let _ = g.mix.play(g.play.lost, mixer.Play {})
        }
    }
    let _ = g.fx.tick()
}
```

**Replace `pub fn frame` in `my_stars.blood`**. The order of the calls is fixed; [frame.md](../skills/bones/references/frame.md#the-order) explains it.
`ui.Pause` opens at Escape, when the player goes to another window, and from a button on a touch screen; `stick` and `touch_word` are there only for fingers.

```blood
/// Runs the ticks that are due, tells the tools what happened, and draws.
pub fn frame(mut g: Game) needs { rhi.Host, plat.Plat } {
    if !g.app.begin() { return }
    if !g.agent.begin(mut g.app) { return }
    if g.agent.command("restart") { g.rules.restart() }
    g.pad.read()
    // While the pause menu is open no time passes, and Space belongs to it.
    if !g.pause.on {
        if g.app.input.hit(app.KEY_SPACE) || g.pad.hit[ui.PAD_A.to_u64()] { g.dash = true }
        let due = g.ticks.due(g.app)
        if due > 0 { g.was = g.rules.hero }
        for _ in 0..due { g.tick() }
    }
    g.report()
    // A picture may lie between two ticks. Camera and models show the same moment, or the hero would shiver.
    let hero = g.ticks.mix(g.was, g.rules.hero)
    let cam = g.agent.view(gfx.Camera { eye: hero.add(v3(0.0, 5.0, 9.5)), target: hero.add(v3(0.0, 1.6, -5.0)) })
    if !g.agent.drawing() { return g.app.end() }

    // The sun sinks as the time runs out.
    let sun = sky.Heavens.angles(2.0 + 9.0 * g.rules.left / DUSK, 335.0)
    let air = sky.Weather.FAIR
    air.fog = 0.002
    let env = g.sky.prepare(g.app.w, g.app.h, sky.View { time: g.app.time, eye: cam.eye, heavens: sun, weather: air })
    let lights: Vec<gfx.Light> = []
    let (t, fresh) = g.ticks.between()
    g.batch.between(t, fresh)
    show(mut g.batch, g.rules, g.look, g.ticks.time(g.app).to_f32(), mut lights)
    g.fx.lights(mut lights)
    g.frame.begin(g.app.w, g.app.h, g.app.time, cam, env, lights)
    g.fx.look_back(g.ticks.back())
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
    g.ui.begin(g.app.input, g.pad, g.app.w, g.app.h, g.app.dt)
    if hud(mut g.ui, g.rules) && !g.pause.on { g.again = true }
    if g.rules.phase is .Play {
        // These two show themselves once a finger touches the screen.
        g.stick = g.ui.stick("walk", .BottomLeft, 36.0, 36.0, 170.0)
        if g.ui.touch_word("Dash", .BottomRight, 48.0, 60.0, 96.0) { g.dash = true }
    }
    if g.pause.step(mut g.ui, ["Start again"]) is .Some(_) { g.rules.restart() }
    g.ui.finish()
    if !g.agent.bare() { g.paint.draw(mut g.ui.canvas, mut c, .None) }          // a recorded picture shows the world alone
    g.agent.count(c)
    let _ = c.submit()
    g.mix.pump(g.app.dt)
    g.app.end()
}
```

Now judge the light with a picture that draws every frame. Sky and menus need a few to fill in, and `tools/bones screenshot` films the first one it draws:

```sh
tools/bones check
tools/shot.sh my_stars build/my_stars.png 60
```

This game looked wrong twice before it looked right. The first camera looked down so steeply that no sky was visible. Then the land rose at the rim, hid the low sun, and all was grey.
Letting the land fall away gave the sunset and the long shadows. Change one thing, take one picture.

## 5. Playtest and release

```sh
tools/bones playtest my_stars --env CALM=1       # reaches all ten stars and "won"
tools/bones playtest my_stars --seconds 20       # the real game; if the shadow wins too soon, it goes on with CALM=1 and says so
tools/build-web.sh my_stars && node tools/web-shot.mjs my_stars build/web.png    # must say "gpuErrors":0
python3 -m http.server -d build/web/my_stars     # play it at http://localhost:8000
tools/pack.sh my_stars "Fallen stars"            # an app, and a zip for any web host
```

Tools cannot hear and cannot tell whether it is fun. Play it with the sound on.

**Where to go next**: a hero and a hunter from [recipes](../skills/bones/references/recipes.md#models), music with `mixer.compose`, a menu with `Ui.title_screen`, the best score kept with `logic.save`, grass and woods from [`foliage`](../engine/foliage/README.md).
