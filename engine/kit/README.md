# kit: a game in under 200 lines

The wiring every game shares, over the other packages: window, frame, sky, camera, input on keys and gamepad, sound, effects, menus, settings, and a world read from a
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
**Lighting**. `light spot ies=lamps/down.ies` loads a type C photometric profile from the game assets. A scene's `sky bake=hall.bgi` loads one [baked volume](../gi/README.md). The kit reuses it on edits and detaches it when the field goes away. Restart after replacing a file under the same name. The level caches file bytes in addition to the GPU copy. `sun width` and `contact`, `sky roofs` and `mirror` also work with the weather sky. `sky ao` and `ao_radius` control the frame's ambient occlusion. The offline scene tool sets `Level.baking` before loading and takes the static models, placements and lamps with `take_static()`. Normal play keeps no extra model copies.

**Even motion**: the kit draws the hero, people, cars, lifts, doors and effects between the last two ticks. Do the same with what you move: `was.lerp(now, g.k.ease())`, or take `g.k.back()` seconds off a time that counts in ticks. What a hand holds goes to `hero.stand(g.k.alpha()).mul(hero.look.joint(anim.HAND + anim.RIGHT))`, or to `hero.grip(g.k.alpha())`, after `hero.draw`.
**Rules of a game**: `level.take(feet, 0.7)` collects pickups, `left()` and `nearest(feet)` (the next one), `at_goal`, `entered` (triggers), `talker`, `way` (walkable route), `spawn_of`, `find`, `tagged` (where all with a tag are now, scripts included), `route`, `reset`.
`tagged` finds hazards and platforms, `slide` moves a gate. `Chaser` is a creature that follows somebody. `Hero.learn`, `learn_whole`, `act` and `grip` give a hero gestures, moves of the whole body and a thing to hold; `k.actor(name, looks)` makes a character that you move yourself (`settle` after its pose, `show` to draw), `Actor.reach` and `hold` lead its hands; `k.hearts` and `caption` a simple display.
**Menus**: title, pause, settings and rebinding exist; `k.over(title, stars, rows)` ends a round; while a tool plays, the next one begins at once and the note `last round` tells how it went. `k.hear`, `hear_at`, `burst`, `light`, `intensity` (of the music).
**Models during play**: `let sword = k.model(RECIPE, "seed=${n}")` gives the number of a model at once and makes it over the next frames, without a stop: a sword for every chest, a creature, a house ([live](../live/README.md)). `k.model(RECIPE, "", [], 16)` makes hulls too, and `k.models.hulls(k.batch, sword)` gives them when they are there. `k.batch.remove(sword)` when it is gone. Work of your own that can wait shares the same time: `k.spare`, with [`par.Later`](../par/README.md#work-for-several-frames).
**Marks**: `block decal` lays a picture in a scene. `k.add_decal("hit", text)` or `decal name=hit file=bullet_hole.mat lay=no` teaches one, `k.mark("hit", at, normal, turn)` leaves it (the last 300 stay); `h.track(mut k, "footprint")` and `ride.track(mut k, "tyre_track")` after each `step` leave footprints and tyre marks. `building worn=0.7` puts dirt, moss, cracks and posters on a house. All off unless asked. `tools/bones assets use footprint GAME` fetches a recipe.
**Touch**: once a finger is used there is a pause button, a stick wherever the left half is touched, the camera on the right half, and a button with the label of every `bind`. `KitDesc.touch_controls: false` leaves only the pause button, for games played by pointing.
**A page of your own** in the title: `KitDesc.more: ["Play together"]` adds an item, `k.picked` is `.Some(0)` when it was chosen, and while `k.aside` is true you draw your page between `begin` and `drawing` (`games/start_coop`, `Game.door`). `KitDesc.more_paused` and `k.picked_paused` do the same for the pause menu. `k.lay_aside(true)` puts your page over a round that is on: the game pauses, and `k.lay_aside(false)` goes on with it.
**Hints** name what the player holds: `"Press ${k.keys("jump")} to jump"` says Space, the sign on the pad's button or Jump (the button's label) after a key, a gamepad or a finger; `k.controls()` is the whole line of the title.
**Languages**: `k.texts(MY_WORDS)` after `open` takes your table (`[en]`, `[ar]` …, see [ui](../ui/README.md#every-language)), starts in the player's language and, when there are several, puts a choice into the settings that is remembered. Labels and titles may be `"@key"`. `k.speak()` before `k.show()` draws every script. The menus speak English until your table has their texts: `tools/bones words GAME --lang ar` lists them.
**Settings** show only what does something: `k.settings.speaks`, `subtitled` and `shakes` add the volume of voices, subtitles and vibration. Voices play on `mixer.SPEECH`.
**Text fields** in play: while one has the focus, letters are no controls, for whoever shares that keyboard. Before you read `k.app.input` yourself, ask `k.writing()`.
**Letters**: `KitDesc.letters: "carved"` puts titles and counters in a display face; [ui](../ui/README.md) lists the eight that come with the engine. Choose one that suits the game: without it every title looks like the default.
**Gamepads** play everything from the title to the results. `k.shake("hit", 1.0)` shakes by name, `k.pads.list` has all eight, `k.mine = .Some(1)` ties the kit to one, `KitDesc.stick_points` lets the left stick move a pointer in games for the mouse. In browsers `k.pads_page()` once a frame adds the settings' page for them. [More](../../docs/CONTROLLERS.md).
**Leaving the window** pauses, except under `tools/dev.sh`, for tools, and with `KitDesc.pause_away: false`, for a match that goes on.
**Own passes**: instead of `show`, call `open_scene`, `cast_shadows`, `solids`, `clear_things`, `close_scene` with yours between them. What you draw between `clear_things` and `close_scene` finds the finished scene in `bones_scene_color` and `bones_scene_depth`. If you draw nothing there and nothing else reads the scene (frosted, bent or thick glass, water, pools, heat, drops, marks, clouds that may stand before a thing, a shader or group of yours), `close_scene` leaves that pass out by itself, and particles go straight into the opaque one: 1.0 to 1.3 ms less of the card at 1080p on an M4, more with several views. If what you draw there only blends over the scene and reads none of it, call `k.sheer(c)` right after it: then it counts as nothing.
**Quality** finds itself: `k.quality` ([app.Quality](../app/README.md#quality)) begins low in a browser and climbs within seconds where there is time to spare. The settings offer Automatic, Low, Medium, High and Ultra. It chooses pixels, shadow maps and their distance (`k.shadows` is the distance on High), clouds, and in a `Country` land, trees, grass and sea (`country.grades`). For what else your game can do with less of, ask `k.quality.pick([low, medium, high, ultra])`, or do it once when `k.regrade` is true. 2D games call `k.quality.flat()` and give `k.quality.scale` to `sprite.Camera.share`. In browsers a game that opens no scene anywhere in its files (`k.show`, `open_scene`, `open_view`) starts without compiling what draws one.
**Antialiasing over time**: `KitDesc.taa: true` has it on every level; it costs as much as half a million pixels more, and slow pans, moving cloth and water get a little softer.
**Organs**, modules that extend the engine: `kit.Body.open(mut k, Organs {})` before `ready`, `follow`, `tick` and `show` with the kit's own; [docs/ORGANS.md](../../docs/ORGANS.md) has the six lines. `Kit.words` holds more blocks for scenes, `Kit.air_now` the weather of one picture, `Kit.rebind` another key.
**Films**: `kit.Film.open(k, "intro")`, `follow`, then `show` instead of `Hero.film`. To film the game itself from outside, set `k.reel` (a `kit.Reel`: clock, input, camera) before each frame.

## Several players at one screen
`KitDesc.players: 4` is all it takes for the window to be shared: side by side, one above the other on an upright screen, two halves and a wide one, quarters. A game to copy: `tools/bones new NAME --kind split`.
```
while g.k.tick() { for p in g.k.players() {
    g.k.turn_to(p)                                     // actions, move_world, view, follow, rumble, keys: those of player p from here on
    g.runners[p].step(g.k.move_world(), g.k.actions.pressed("jump"))
} }
for p in g.k.players() {
    g.k.turn_to(p)
    g.k.follow([g.runners[p].subject()]) { _, _, _ => .None }
}
for p in g.k.players() {
    g.k.hud(p)                                         // widgets lie in that player's part, clear of its edges
    g.hud(p)
    g.k.hud_end()
}
g.k.invite()                                           // "Press A or Enter to join" while there is a free seat
g.k.show()
```
**Who plays**: the first holds what chose Play. A or Start on another gamepad joins; Enter shares the keyboard, left half and arrows (`bind_right` names their keys). Who holds Back for 0.8 s leaves; at the keyboard it is Tab on the left half, Backspace on the right half or with all of it, unless the game binds that key. `ui.join…` and `ui.seat_gone` of `ui.WORDS_EN` are the texts, to translate or to leave empty. A gamepad that goes away pauses for all until it is back or another one presses A. `just_joined`, `just_left`, `join`, `leave`, `seats[p].hands` are there for rules of your own. Menus and pause belong to everybody.
**The window**: `k.split` has the kind (`.Auto`, `.Columns`, `.Rows`), where the lines stand (`across`, `down`), their width and colour, and the seconds they slide. `k.area(p)` is a player's part in pixels, `k.hide_from(p, model)` leaves a model out of one player's view.
**Sound**: each is heard by the player nearest to it, once; rooms and corners follow the first.

## Further cameras: a monitor, a mirror, a map
```
let door = k.add_camera(kit.CameraDesc { w: 480, h: 270 })            // every second frame, small, without occlusion: cheap
let screen = k.camera_mesh(door, kit.monitor(1.6, 0.9), 1.0)          // a model that shows it; 0 instead of 1 is lit like paint
k.aim(door, gfx.Camera { eye, target, fov: 0.9 })
k.batch.push(screen, place)
let glass = k.add_camera(kit.CameraDesc { w: 512, h: 768, every: 1 }) // a mirror: right for each player who looks into it
k.mirror(glass, centre, right, up)
let face = k.camera_mesh(glass, kit.mirror_face(1.0, 1.5), 1.0)
if k.camera_image(map) is .Some(i) { k.ui.picture(i, 160.0, 160.0) }  // the same in the interface; ask before a `let u = g.k.ui`, which borrows the kit
```
`every: 0` is for a portrait: it takes one picture at once, in the first frame after `aim`, and then only after `k.refresh(camera)`. If the level is not built yet, as in a browser, where its files arrive later, that first picture shows sky over grey, so ask again when it stands: `if g.level.follow(mut g.k) { g.k.refresh(portrait) }`. `camera_on(c, false)` costs nothing, keeps the last picture and lasts until `camera_on(c, true)`, whatever `aim` and `mirror` do; `camera_desc` changes size, rate and quality while it runs, in every frame if you like ([`cameras_demo`](https://github.com/spacemandev-git/bones-games-engine/tree/v0.4.0/games/cameras_demo) of v0.4.0). Sides go from 1 to 8192 pixels or what the card can do; other sizes are clamped, and the log says so. A game with passes of its own takes `for v in k.views() { let c = k.open_view(v) … k.close_scene(mut c) }` instead of `show`.

**Who can serve several cameras**

| | in every view | what is not the same |
| --- | --- | --- |
| models, decals, lamps and their shadows, glass, sky, clouds, fog, effects, terrain, pools | yes | clouds of a view that has just opened are coarse for some frames |
| sun shadows | yes | a view has maps of its own; a further camera borrows the main one's unless `shadows` is set, and stands in full sun beyond them |
| exposure, bloom, `taa`, motion blur, lens | each its own | |
| grass (`foliage`) | yes | trodden grass is remembered within 32 m of a camera, and may stand up sooner when players are far apart |
| `water` | yes | wakes, foam and the shore's waves are kept round the first player |
| bounce light (`gi`) | yes | its volume follows the first player; the others and further cameras have it from the volume alone, without detail from the screen |
| `vgeo` | **no** | follows one camera, is left out of the others and says so once in the log |
| organs (`kit.Body`) | yes | they compute once a frame |
| labels and recordings (`tools/bones record`) | **no** | only while the window has one view |

## Things that break
`kit.Voxels` is a world of cells ([voxel](../voxel/README.md)), `kit.Wrecks` buildings that bear their weight and come down ([ruin](../ruin/README.md)). Both bring drawing, collision, dust and noise.
```blood
let land = kit.Voxels.new(mut k, kit.VoxelsDesc { map: voxel.MapDesc { recipe: .Some(voxel.describe("hills with caves", 1).0) } })
land.step(mut world, [me])                               // each tick instead of world.step(); then land.broken, for scores
let _ = land.strike(mut world, eye, dir, 5.0, 1.0)       // one blow of a pick, 5 m far: cracks, chips and a knock; four break stone
let _ = land.blast(mut world, at, 4.0, 9.0)              // metres, and the hardest block it breaks in the middle: hole, cracks, soot, rubble; or dig
let bag = land.gather(mut world, me, 1.7, 3)             // takes in rubble of up to 3 cells nearby; how many of each block
land.draw(mut k, world); land.show(mut k)                // instead of k.show()

let wrecks = kit.Wrecks.new(mut k, mut world, ruin.Options {})
let inn = wrecks.house(mut k, mut world, town.House { kind: "inn", style: "timber", seed: 4 }, pos, yaw)?   // any house of `town`, in pieces
let _ = wrecks.ruins.blast(mut world, at, 4.0, 2000000.0)   // metres, joules; a cannonball is a body with speed
wrecks.step(mut k, mut world)                            // each tick instead of world.step(); or before(mut world), world.step(), after(mut k, mut world)
wrecks.draw(mut k, world)                                // before k.show()
```
Without code, a building of a scene file breaks when it says so: `building kind=house style=brick breaks=yes` (`breaks=open` leaves its doorways free). `Level` then steps and draws it, `Level.reset` puts it up again,
an edit of the file builds only that house anew, and people find the way through a hole in its wall within half a second. Cars and whatever else is heavy and fast break it by themselves; for the rest there are
`level.blast(at, 4.0, 2000000.0)`, `level.hit(at, dir, 1000.0)`, `level.ignite(at, 0.5)` and `level.douse(at, 2.5)`, which do nothing in a scene without such houses. More is in `level.wrecks[0]`.
Wood and thatch burn: `ignite` starts at one place, the fire climbs, eats the roof and goes out by itself, and leaves walls with soot, chimneys and black posts.
Every material cracks, breaks and lands with a sound of its own, deeper for larger pieces and louder for harder blows; what bears too much groans, more rarely the longer nothing breaks. They were tuned by spectrum and loudness, not by ear.

**Houses on blocks**: `wrecks.step_on(mut land, mut k, mut world, [me])` is the tick of both, `wrecks.blast_on(mut land, mut world, at, radius, power)` one blast for both. Dig the ground from under a house and it hangs on to
the rest of itself, cracks, and tips into the hole; powder tears its walls, rubble dents the land, fire crosses over. `SCENE=village` of [`voxel_demo`](https://github.com/spacemandev-git/bones-games-engine/tree/v0.4.0/games/voxel_demo) of v0.4.0 shows it.
`step` is `land.before(mut world, [me]); world.step(); land.after(mut world)`: write it out when something else has a part in the same tick. `burden`, `fires`, `flow` in its `MapDesc` make spans creak, wood burn and
water run ([what each does](../voxel/README.md)); flames, smoke, light, dust and sound come by themselves, and pieces that come to rest straight are land again (`settle: false` leaves them lying); what comes to rest on a player's head breaks up there. Building is `land.map.set`.

`kit.blueprint(house)` is the text `ruin` builds it from, to change before `wrecks.add`. A castle is thirteen structures side by side (`kit.blueprints`): keep, walls, towers and gate, 15,800 pieces, each of which can fall without the others. Rooms, walls, windows, floors, stairs, hipped roofs and chimneys are those of the house. Its outer doors are shut
until something breaks them in: three blows of 1,000 J or two of 2,000, `wrecks.ruins.hit(mut world, at, dir, joules)`. Curved and broken roofs become straight; porches, dormers and furniture stay behind. A cottage has about 800 pieces and is ready in 0.1 s, a house of three storeys 3,000 in 0.3 s, a castle in 1 s: make them while loading. [`wreck_demo`](https://github.com/spacemandev-git/bones-games-engine/tree/v0.4.0/games/wreck_demo) of v0.4.0 is a street of five, 11,000 pieces: blowing up two in the same tick costs 12 ms in that tick on an M4, a tower of the castle 11 to 14. All houses share one copy of each material. It adds 0.6 MB to the wasm of every game with `kit.Level`, before packing.

## Blocks added to scene files
`model` (recipe or GLB), `material`, `decal` (recipe or PNG), `building`, `effect`, `sound`, `vehicle`, `npc`, `pickup`, `cover`, `vary`, `script` (bob, sway, spin, flicker, lift, slide), beside the standard `mesh`, `light`,
`terrain`, `water`, `path`, `body`, `spawn`, `trigger`, `goal`, `sun`, `sky`. `tools/bones scene blocks` prints every field.
`npc who=witch color=#2c4a63 does=wander say="Good morning!"` is a character of `cast` who lives there; without `who` the seed chooses one.
A recipe brings the recipes that it uses and the pictures that it prints; they lie in the assets of the game too.
`tools/build-web.sh` and `tools/pack.sh` work out beforehand what recipes of a scene take longest for, and lay it beside the scene as SCENE.scene.baked ([kept](../kept/README.md)): nothing to do or to look after, and the same picture without it. Recipes that a game's own code builds are not in it.
A GLB with levels of detail (`tools/bones model export X --lods 1,0.3,0.08`) changes level with distance, where the difference is about a pixel.
### Ground that is not bare
Three words, all in the scene, and off without them:
```
entity ground
  terrain size=130 color=#55752f second=#74703c
  cover meadow                                     // meadow, grass, lawn, dry, forest, sand, snow, stones
  vary                                             // no two trees and rocks are alike
entity street
  path points=0,22;0,9;1,-10 width=3 of=cobbles    // stones, cobbles, planks
```
- **`cover`** grows grass that bends in the wind and round whoever walks through it, with flowers, ferns and stones. At the foot it has the colour of the ground, so it fits every ground; `tips` names another colour for the top, and `thick`, `height`, `flowers`, `stones` and `reach` change the rest. Nothing grows on paths, in water, on steep ground, or where something stands or lies less than a metre above.
  It is one pipeline without compute shaders, so it also grows over WebGL2. It throws no shadows. `engine/foliage` has grass for whole countries, with more of everything.
- **`vary`** gives every copy of a plant or rock its own size, turn, lean and tint, with its collision. Other models differ in tint only, for a fence has to fit, and so do models that stand in one entity with others. `vary tint` leaves sizes alone, `vary none` beside one thing leaves it as it is.
- **`path … of=…`** lays stones, cobbles or planks along the points. They are to look at: feet stand on the ground between them, 3 to 6 cm lower.

An edit, in the file or through `Level.edit`, rebuilds only the entities it changed; a problem leaves the last good world standing and is printed.

## For tools
The kit declares everything `tools/bones` needs: goals and pickups as markers, controls, bounds, zones for the profiler (simulate, gather, record, interface, submit), commands `restart` and `menu title|play|pause|settings|over`,
and, when something is wrong, the note `interface`: clipped, overlapping, too small or low-contrast widgets of the present screen.
For [players who are programs](../../docs/PLAYERS.md) it also tells the camera, the people, the words and buttons on the screen, and which walls, doors and things hide what lies behind them (`Level.hides`). It does so only while such a player plays.

## Numbers (M4)
| | |
| --- | --- |
| `yard.scene`: 30 things, house, 6 materials | 1.8 s to build (ground 0.8, things 0.7, models 0.25) |
| `village.scene` after an edit of 2 of its 48 things | 11 ms |
| 1920x1080, CPU, median: third, first, side, top | 1.6, 1.6, 1.5, 1.3 ms |
| the same, triangles with shadows | 2.8, 5.1, 2.2, 6.0 million |
| the same, GPU | **not known**: other programs held 88 to 100 % of the GPU at every try. Measure again on a quiet machine |
| start_split on an RTX 5090, GPU, 1920x1080: 1, 2, 4 views | 1.12, 1.26, 2.00 ms; two cost 1.13 x one. All views together, "any pass" with `BONES_TIMES=1`; `tools/bones profile` times the first view only |
| the same at 3840x2160 | 2.75, 2.62, 3.72 ms |
| the same with its monitor, mirror and map: 1080p; 2160p | 1.18, 1.42, 2.39 ms; 2.79, 2.79, 4.15 ms |
| one further camera of 480x270 in every frame | 0.16 ms |
| recording these views, CPU, median on a busy machine: 1, 2, 4 | 1.5, 3.3, 4.6 ms |
| start_third in the browser | 6 MB with its files |

How long the page of a start kit is busy at a stretch while its world is built, before and after the work on 0.5: Chromium, 1280x720, NVIDIA GB10
(20 arm64 cores, Linux, shared with other work), median of three on four threads, the least on one:

| | four threads | one thread |
| --- | --- | --- |
| start_side | 1736 → 1228 ms | 2107 → 2003 ms |
| start_third | 1438 → 772 ms | 1666 → 1332 ms |
| start_click | 1353 → 577 ms | 1419 → 1113 ms |
| start_world | 1295 → 677 ms | 1372 → 1028 ms |
| start_party | 1158 → 589 ms | 978 → 711 ms |
| start_split | 1069 → 456 ms | 1194 → 852 ms |
| start_top | 1062 → 430 ms | 1228 → 882 ms |
| start_first | 764 → 610 ms | 1049 → 1025 ms |

## Limits
- A house of `Wrecks` does not weigh on the blocks under it: a crust of turf over a cave carries it until the crust falls (`burden`). `Voxels` are no block of scene files.
- A palace stands on terraces and is too large to break; in a scene it stands whole, and the log says so. A castle breaks without its stairs, smithy and barn. A building with `breaks` has empty rooms and is not `ruined` or `worn`; over WebGL2 it has plain colours.
- Four players at one screen, and a game for several is not one over the network: that is `--kind coop`, and the two are not joined.
- The first player's keys can be changed in the settings, the arrows' only by the game (`bind_right`). Aiming by tilting the gamepad works in games for one.
- With a finger there is one player. The interface shows the pictures of three cameras at most, models of any number. A mirror seen in another mirror or on a monitor is dull glass.
- Without WebGPU a split screen runs over WebGL2, as `start_split` does: experimental, and without what that way leaves out ([the list](../rhi/README.md#browsers-without-webgpu)).
- Pools are flat rippled water that mirrors sky, sun and lamps; waves that carry boats are `engine/water`. Land comes from the small `terrain` block; `engine/terrain` is not a block.
- A `material` covers solids and the ground, not models or houses; weather in its words is painted in, so it does not change in play.
- Rigged models of a scene stand at rest; clips inside model files are not played. Move things with `script`.
- A house has no footprint on the map of `bones scene check`; check around houses with `scene view`.
- Cars of a scene stand until the game drives one with `Ride`. People walk, wait and speak; they do not fight.
- `Level.way` bakes its mesh on the main thread: 10 ms for a yard, more for a big land.
