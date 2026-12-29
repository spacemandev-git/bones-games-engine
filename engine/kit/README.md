# kit: a game in under 200 lines

The wiring every game shares: window, frame, sky, camera, input on keys and gamepad, sound, effects, menus, settings, and a world read from a
scene file that changes while the game runs. Whole games: `games/start_*` (`tools/bones new NAME --kind KIND` copies one). Every block at once: `games/scene_view/assets/yard.scene`.

```
let k = kit.Kit.open(kit.KitDesc { title: "Mill", assets: "games/mill/assets", camera: "orbit distance 5" })
k.bind("jump", "Jump", app.KEY_SPACE, kit.PAD_A)        // move_x, move_y and looking around are there already
k.ready()                                                // once everything is bound: loads the player's own keys and settings
k.sound("coin", "coin")                                  // presets or words
k.effect("hit", "small burst of golden sparks")
let l = kit.Level.open(k, "village")                     // assets/village.scene
let h = kit.Hero.cast(mut k, mut l.world, "ranger", cast.Options {}, pos, yaw)      // a character of engine/cast; or kit.Ride.new for a car

if !g.k.begin() { return }                               // each frame
if g.level.follow(mut g.k) { g.restart() }               // reads files that changed; true when the level stands
while g.k.tick() {                                       // 60 a second, never in a menu
    g.hero.step(mut g.level.world, g.k.move_world(), g.k.actions.held("run"), g.k.actions.pressed("jump"), true)
    g.level.step(mut g.k, g.hero.body.pos)
}
g.hero.film(mut g.k, g.level.world)                      // or k.follow(subjects) { from, dir, max => first wall }
if !g.k.drawing() { return }                             // a tool only wants the simulation
g.level.draw(mut g.k)
g.hero.draw(mut g.k)                                     // and g.k.batch.push(model, place) for things of your own
g.k.show()
```
### What it does by itself, and how to have it otherwise

| | By itself | Otherwise |
| --- | --- | --- |
| **The course of a game** | title → Enter or Play → round → `k.over` or `k.ended` → Enter → next round. Escape pauses. Every screen shows its key | `k.start()` begins a round at once, without the title too. `k.saved = true` after `logic.load` puts Continue and Restart on the title: after Continue `starting()` is false and `ticks` never 1; the end of a round takes it back. Put your things back to the start at `k.ticks == 1` inside a tick, or at `k.starting()` before the ticks: inside one it is false already |
| **The last screen** | `k.over(title, stars, rows)` gives stars; `k.ended(title, sentence, won, rows)` says what happened, without stars. Both say how to go on | Do not draw your own over a round: ask `k.playing()` before `hud` |
| **The hero** | walks 2 m/s, runs 5.4 (`hero.walk`, `hero.run`), is solid, turns to where it goes | another figure: `Hero.cast(…, "ranger", …)`, or `k.actor(name, looks)` moved by you; `hero.hidden = true` and `k.batch.push(model, hero.stand(k.alpha()))` puts any model in its place |
| **Things of your own** | `let m = k.batch.add(model)` once (or `add_mesh`), `k.batch.push(m, place)` each picture before `k.show()`; shadows, fog and lamps come with it. `k.light(gfx.Light { … })` is a lamp for this picture | [passes of your own](MORE.md#passes-of-your-own) |
| **Figures of pixel art** | none until asked for | `standee coat=#a03840 clip=walk` in a scene, or `let g = k.doll(sprite.Doll { … }, 8)` once and `k.stand(g, g.pose("walk", seconds), standee.Standee { at, turn })` before `k.show()`: [standee](../standee/README.md) |
| **On the picture** | `k.hearts`, `k.caption`, `k.ui.scene_text`, `k.ui.bar`, `k.abilities`, `k.wheel`, `k.ui.toast`. Over things of the world, in `step`: `k.prompt_at(feet, place, "use", "Open")`, `k.prompt_else("use")` when nothing in reach has that key, `k.bar_over`, `k.number_at`, `k.marker_at`, `k.says_at` | every widget: `tools/bones api ui` |
| **Sun and sky** | the weather makes light, air and clouds from `KitDesc.sun`, `bearing`, `weather`; `sun azimuth height` of a scene replaces the first two when it is built. `sun color power` and `sky zenith horizon ground fog exposure` then do nothing; `sky look=moonlit` is hour, weather, wet ground and grading by one word ([all of them](../sky/README.md)), and a `sun azimuth height` beside it counts more. A low sun, dusk and night are lit so that one can play in them, and what glows lights the ground round it | `sky black=1`, or `sky look=dark_night`: as dark and hard as before 0.8. `KitDesc.look: "moonlit"` and `k.wear(look)` for code. `KitDesc.sky: false`: `k.env` counts, and with it all of those blocks. Set yours after `level.follow` said true, for it writes them anew |
| **Water** | `water` in a scene, up to 64 of them in one draw. By the shorter side: up to 60 m a pond, from 160 m a sea with swell and surf, between them something of both; from 300 m the surface goes on for 3 km each way, to the horizon | a lake with land behind it that lies lower: keep one side under 300 m. A calm one: `waves` near 0; in code `k.pools.set([kit.Pool { … }])` replaces all, and the next build of the level does so too. Waves that carry boats: `engine/water` |
| **A machine without a graphics card** | `app.Quality` draws smaller, and the frame leaves out or thins what costs the processor most | nothing to do. `rhi.caps().software` tells, if you must |
| **Sound** | starts with the first key or click, through one `AudioWorkletNode` to `destination`. `k.tune(name, text)` plays a [tune written as text](../mixer/README.md#tunes-as-text), `k.layer("danger", true)` turns its voices on, `k.say(file, words, who)` a recorded sentence | a test hears it natively: `tools/bones playtest` names silent sounds, `state` lists what was played with its loudness. |
| **What the game writes** | `app.log(line)` is a line of the page's console, in a worker too | |

**Even motion**: the kit draws the hero, people, cars, lifts, doors and effects between the last two ticks. Do the same with what you move: `was.lerp(now, g.k.ease())`, or take `g.k.back()` seconds off a time that counts in ticks. What a hand holds goes to `hero.stand(g.k.alpha()).mul(hero.look.joint(anim.HAND + anim.RIGHT))`, or to `hero.grip(g.k.alpha())`, after `hero.draw`.
**Without perspective**: `camera: "iso wide 18"` shows 18 m from the bottom to the top of the picture, and so does `wide` with any other rig. It slides by whole pixels, unless `KitDesc.snap` is false. `k.pointer` and all else of the kit know it. `level.camera(name)` is the view of a `camera` block in the scene, for `k.aim` or a map.
**Rules of a game**: `level.also("shop")` adds the things of a second scene file, `level.take(feet, 0.7)` collects pickups, `left()` and `nearest(feet)` (the next one), `at_goal`, `entered` (triggers), `talker`, `way` (walkable route), `spawn_of`, `find`, `tagged` (where all with a tag are now, scripts included), `route`, `reset`.
`tagged` finds hazards and platforms, `slide` moves a gate. `Chaser` is a creature that follows somebody. `Hero.learn`, `learn_whole`, `act`, `stop` and `grip` give a hero gestures, moves of the whole body and a thing to hold; `learn_file` teaches a [recorded move](../../docs/CHARACTERS.md#a-model-from-elsewhere) from a `.bvh`, `.glb` or `.fbx`, `k.recorded` and `k.take` get one for anybody else; `k.actor(name, looks)` makes a character that you move yourself (`settle` after its pose, `show` to draw; `walk` in the tick and `stride` in the picture for one whose hands no rule asks for; `k.expect(name, looks)` for one who comes later), `Actor.reach` and `hold` lead its hands; `k.hearts` and `caption` a simple display.
**Menus**: title, pause, settings and rebinding exist; `k.over(title, stars, rows)` ends a round; while a tool plays, the next one begins at once and the note `last round` tells how it went. `k.hear`, `hear_at`, `burst` (one event), `emit` (goes on until `k.fx.stop`), `light`, `intensity` (of the music). A name that nobody taught the kit does nothing but one line `mistake: …` in the log.
**Models during play**: `let sword = k.model(RECIPE, "seed=${n}")` gives the number of a model at once and makes it over the next frames, without a stop: a sword for every chest, a creature, a house ([live](../live/README.md)). `k.model(RECIPE, "", [], 16)` makes hulls too, and `k.models.hulls(k.batch, sword)` gives them when they are there. `k.batch.remove(sword)` when it is gone. Work of your own that can wait shares the same time: `k.spare`, with [`par.Later`](../par/README.md#work-for-several-frames).
**Marks**: `block decal` lays a picture in a scene. `k.add_decal("hit", text)` or `decal name=hit file=bullet_hole.mat lay=no` teaches one, `k.mark("hit", at, normal, turn)` leaves it (the last 300 stay); `h.track(mut k, "footprint")` and `ride.track(mut k, "tyre_track")` after each `step` leave footprints and tyre marks. `building worn=0.7` puts dirt, moss, cracks and posters on a house. All off unless asked. `tools/bones assets use footprint GAME` fetches a recipe.
**Seen from above**: `hero.look.behind = .Outline` shows a figure behind walls, `k.reveal(hero.at(k.alpha()), 3.0)` right after `film` opens roofs and walls round it, the shadows stay.
**Touch**: once a finger is used there is a pause button at the top middle (boxes of yours up there move below it), a stick wherever the left half is touched, the camera on the right half, and a button with the label of every `bind`. `KitDesc.touch_controls: false` leaves only the pause button, for games played by pointing: [what lies under the pointer, menus beside it, a pause of your own](MORE.md#things-that-can-be-pointed-at-and-a-pause-of-your-own).
**A page of your own** in the title: `KitDesc.more: ["Play together"]` adds an item, `k.picked` is `.Some(0)` when it was chosen, and while `k.aside` is true you draw your page between `begin` and `drawing` (`games/start_coop`, `Game.door`). `KitDesc.more_paused` and `k.picked_paused` do the same for the pause menu. `k.lay_aside(true)` puts your page over a round that is on: the game pauses, and `k.lay_aside(false)` goes on with it.
**Hints** name what the player holds: `"Press ${k.keys("jump")} to jump"` (walking has four names: `forward`, `back`, `left`, `right`) says Space, the sign on the pad's button or Jump (the button's label) after a key, a gamepad or a finger; `k.controls()` is the whole line of the title.
**Screens of your own**, display, inventory, shop: text files in assets, `g.screens.show(mut g.k, "bag", g.bag)`, read anew when saved. A window stops the round, frees the mouse. `tools/bones ui add my_game bag` puts a ready one in with its Blood; words: `tools/bones guide screens`; abilities, wheels, marks in the world: `guide abilities`.

**Languages**: `k.texts(MY_WORDS)` after `open` takes your table (`[en]`, `[ar]` …, see [ui](../ui/README.md#every-language)), starts in the player's language and, when there are several, puts a choice into the settings that is remembered. Labels and titles may be `"@key"`. `k.speak()` before `k.show()` draws every script. The menus speak English until your table has their texts: `tools/bones words GAME --lang ar` lists them.
**Settings** show only what does something: `k.settings.speaks`, `subtitled` and `shakes` add the volume of voices, subtitles and vibration. Voices play on `mixer.SPEECH`.
**Text fields** in play: while one has the focus, letters are no controls, for whoever shares that keyboard. Before you read `k.app.input` yourself, ask `k.writing()`.
**One look for all**: title, menu, settings, counters, hints, pause, end and your own `k.ui` words take letters, colours, frames and movements from one theme. A game that names none gets one that suits its words, camera, art style and light, always the same one; a line of the console says which. `KitDesc.theme: "Timber"` names another of [ui](../ui/README.md)'s 15 or holds the lines of your own. Take colours from `k.ui.theme` for what you draw yourself. `KitDesc.letters` puts one face over the theme's: seldom better.
**Title and end** stand over the scene, which the kit films by itself from the best side; `k.over` without rows shows the round's time and the best one. Your own view: `entity title at=6,3,9` with `camera target=0,2,0 fov=45` in the scene, or `k.front`: [how it chooses](MORE.md#the-view-of-the-title).
**Hits**: `k.hit("heavy", kit.Hit { pos, dir, of: "wood", who })` makes a blow, a shot, a blast, a landing or a pick-up felt: effect, bits of what was hit, lamp, push of the camera, sound, gamepad and mark in one tick, and it gives the ticks that both should stand still. `k.hits(lines)` before `ready` prepares it and changes its tables; `k.flash(who, tint)` and `k.flinch(who)` show who was hit; `hero.landing()` is the hit of the feet. A game that never names `kit.Hit` holds none of it. `tools/bones guide hits`.

**Gamepads** play everything from the title to the results. `k.shake("hit", 1.0)` shakes by name, `k.pads.list` has all eight, `k.mine = .Some(1)` ties the kit to one, `KitDesc.stick_points` lets the left stick move a pointer in games for the mouse. In browsers `k.pads_page()` once a frame adds the settings' page for them. [More](../../docs/CONTROLLERS.md).
**Leaving the window** pauses, except under `tools/dev.sh`, for tools, and with `KitDesc.pause_away: false`, for a match that goes on.
**Quality** finds itself: `k.quality` ([app.Quality](../app/README.md#quality)) begins low in a browser and climbs within seconds where there is time to spare. Where even Low is too much, as on many phones, it takes a step below, unless `KitDesc.lean` is false. The settings offer Automatic, Low, Medium, High and Ultra. It chooses pixels, shadow maps and their distance (`k.shadows` is the distance on High), clouds, and in a `Country` land, trees, grass and sea (`country.grades`). For what else your game can do with less of, ask `k.quality.pick([low, medium, high, ultra])`, or do it once when `k.regrade` is true. 2D games call `k.quality.flat()` and give `k.quality.scale` to `sprite.Camera.share`.
**Antialiasing over time**: `KitDesc.taa: true` has it on every level; slow pans, moving cloth and water get a little softer. `one_sample: true` draws one sample a pixel instead of four, much for a phone, with rougher thin lines: [when to use which](../gfx/README.md#antialiasing-over-time).
**Organs**, modules that extend the engine: `kit.Body.open(mut k, Organs {})` before `ready`, `follow`, `tick` and `show` with the kit's own; [docs/ORGANS.md](../../docs/ORGANS.md) has the six lines. `Kit.words` holds more blocks for scenes, `Kit.air_now` the weather of one picture, `Kit.rebind` another key.

## More
In [MORE.md](MORE.md): [several players at one screen](MORE.md#several-players-at-one-screen) · [further cameras: a monitor, a mirror, a map](MORE.md#further-cameras-a-monitor-a-mirror-a-map) ·
[things that break](MORE.md#things-that-break) · [low-poly hills, coloured fog, clear car windows](MORE.md#low-poly-hills-coloured-fog-cars-one-can-look-into) · [for tools, other programs and films](MORE.md#for-tools) · [light of a scene: photometric lamps, baked volumes](MORE.md#light-of-a-scene) · [numbers](MORE.md#numbers-m4). A whole small game that drives land, hero, sky, a page of its own, chance and quality: [drive.md](../../skills/bones/references/drive.md).

## Blocks added to scene files
`model` (recipe or GLB), `material`, `decal` (recipe or PNG), `building`, `effect`, `sound`, `vehicle`, `npc`, `pickup`, `cover`, `plants`, `vary`, `script` (bob, sway, spin, flicker, lift, slide), beside the standard `mesh`, `light`,
`terrain`, `water`, `path`, `body`, `spawn`, `trigger`, `goal`, `sun`, `sky`. `tools/bones scene blocks` prints every field.
`npc who=witch color=#2c4a63 does=wander say="Good morning!"` is a character of `cast` who lives there; without `who` the seed chooses one.
A recipe brings the recipes that it uses and the pictures that it prints; they lie in the assets of the game too. Two things may come from the library of the checkout by their name alone: `use barrel` (`library/models/barrel.txt`) and `style art=comic-ink`
(`library/styles/comic-ink.style`; the game's own `styles/comic-ink.style` counts before it). `tools/build-web.sh` and `tools/pack.sh` lay them among the files of the game. The name has to stand in the recipe itself, and a scene does not follow `styles.txt`.
A recipe that cannot be built is left out of the scene, and the log says why.
`tools/build-web.sh` and `tools/pack.sh` work out beforehand what recipes of a scene take longest for, the textures of its materials, where one can walk (up to 12 MB of it, and not in a game that uses `Level.also`), and which meshes of its models and houses need no far sides, and lay it beside the scene as SCENE.scene.baked ([kept](../kept/README.md)): nothing to do or to look after, and the same picture without it. Recipes that a game's own code builds are not in it. A scene that `Level.also` adds has such a file of its own.
A GLB with levels of detail (`tools/bones model export X --lods 1,0.3,0.08`) changes level with distance, where the difference is about a pixel.
### Ground that is not bare
A `terrain` covers itself with what suits its colour: a meadow, a forest floor, sand, snow, stones or earth, with changes of tone and worn ways. `cover KIND` names another, **`cover none`** brings back bare ground of two colours, `path points=0,22;0,9 width=3 of=cobbles` lays a way, `plants kinds="oak 2, birch" clear=26` plants a wood round a clearing, and `vary` makes no two trees alike. Everything about them: [GROUND.md](GROUND.md).

An edit, in the file or through `Level.edit`, rebuilds only the entities it changed; a problem leaves the last good world standing and is printed.
In a browser the first build is spread over several frames: until `Level.ready` there is nothing to stand on. `level.pieces = .Some(0.0)` does the same natively.

## Limits
- A house of `Wrecks` does not weigh on the blocks under it: a crust of turf over a cave carries it until the crust falls (`burden`). `Voxels` are no block of scene files.
- A palace stands on terraces and is too large to break; in a scene it stands whole, and the log says so. A castle breaks without its stairs and the houses in its yard. A building with `breaks` has empty rooms and is not `ruined` or `worn`; over WebGL2 it has plain colours.
- Four players at one screen, and a game for several is not one over the network: that is `--kind coop`, and the two are not joined.
- The arrows' keys of a second player are changed only by the game (`bind_right`). Aiming by tilting the gamepad works in games for one.
- With a finger there is one player. The interface shows the pictures of three cameras at most, models of any number. A mirror seen in another mirror or on a monitor is dull glass.
- Without WebGPU a split screen runs over WebGL2, as `start_split` does: experimental, and without what that way leaves out ([the list](../rhi/README.md#browsers-without-webgpu)).
- Pools are flat rippled water that mirrors sky, sun and lamps; waves that carry boats are `engine/water`. Land comes from the small `terrain` block; `engine/terrain` is not a block.
- A `material` covers solids and the ground, not models or houses; weather in its words is painted in, so it does not change in play.
- Rigged models of a scene stand at rest; clips inside model files are not played. Move things with `script`.
- A house has no footprint on the map of `bones scene check`; check around houses with `scene view`.
- Cars of a scene stand until the game drives one with `Ride`. People walk, wait and speak; they do not fight.
- `Level.way` bakes its mesh on the main thread: 10 ms for a yard, more for a big land.
