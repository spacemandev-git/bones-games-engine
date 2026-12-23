# kit: a game in under 200 lines

The wiring every game shares, over the other packages: window, frame, sky, camera, input on keys and gamepad, sound, effects, menus, settings, and a world read from a
scene file that changes while the game runs. Whole games: `games/start_*` (`tools/bones new NAME --kind KIND` copies one). Every block at once: `games/scene_view/assets/yard.scene`.

```
let k = kit.Kit.open(kit.KitDesc { title: "Mill", assets: "games/mill/assets", camera: "orbit distance 5" })
k.bind("jump", "Jump", app.KEY_SPACE, kit.PAD_A)        // move_x, move_y and looking around are there already
k.ready()                                                // once everything is bound: loads the player's own keys and settings
k.sound("coin", "coin")    k.effect("hit", "small burst of golden sparks")          // presets or words
let l = kit.Level.open(k, "village")                     // assets/village.scene
let h = kit.Hero.cast(mut k, mut l.world, "ranger", cast.Options {}, pos, yaw)      // a character of engine/cast; or kit.Ride.new for a car

if !g.k.begin() { return }                               // each frame
if g.level.follow(mut g.k) { g.restart() }               // reads files that changed; true when the level stands
while g.k.tick() { g.hero.step(…, g.k.move_world(), …)  g.level.step(mut g.k, feet) }          // 60 a second, never in a menu
g.hero.film(mut g.k, g.level.world)                      // or k.follow(subjects) { from, dir, max => first wall }
if !g.k.drawing() { return }                             // a tool only wants the simulation
g.level.draw(mut g.k)    g.hero.draw(mut g.k)    g.k.batch.push(…)    g.k.show()
```
**Even motion**: the kit draws the hero, people, cars, lifts, doors and effects between the last two ticks. Do the same with what you move: `was.lerp(now, g.k.ease())`, or take `g.k.back()` seconds off a time that counts in ticks. What a hand holds goes to `hero.stand(g.k.alpha()).mul(hero.look.joint(anim.HAND + anim.RIGHT))`, or to `hero.grip(g.k.alpha())`, after `hero.draw`.
**Rules of a game**: `level.take(feet, 0.7)` collects pickups, `left()` and `nearest(feet)` (the next one), `at_goal`, `entered` (triggers), `talker`, `way` (walkable route), `spawn_of`, `find`, `tagged` (where all with a tag are now, scripts included), `route`, `reset`.
`tagged` finds hazards and platforms, `slide` moves a gate. `Chaser` is a creature that follows somebody. `Hero.learn`, `learn_whole`, `act` and `grip` give a hero gestures, moves of the whole body and a thing to hold; `k.actor(name, looks)` makes a character that you move yourself (`settle` after its pose, `show` to draw), `Actor.reach` and `hold` lead its hands; `k.hearts` and `caption` a simple display.
**Menus**: title, pause, settings and rebinding exist; `k.over(title, stars, rows)` ends a round; while a tool plays, the next one begins at once and the note `last round` tells how it went. `k.hear`, `hear_at`, `burst`, `light`, `intensity` (of the music).
**Marks**: `block decal` lays a picture in a scene. `k.add_decal("hit", text)` or `decal name=hit file=bullet_hole.mat lay=no` teaches one, `k.mark("hit", at, normal, turn)` leaves it (the last 300 stay); `h.track(mut k, "footprint")` and `ride.track(mut k, "tyre_track")` after each `step` leave footprints and tyre marks. `building worn=0.7` puts dirt, moss, cracks and posters on a house. All off unless asked. `tools/bones assets use footprint GAME` fetches a recipe.
**Touch**: once a finger is used there is a pause button, a stick wherever the left half is touched, the camera on the right half, and a button with the label of every `bind`. `KitDesc.touch_controls: false` leaves only the pause button, for games played by pointing.
**A page of your own** in the title: `KitDesc.more: ["Play together"]` adds an item, `k.picked` is `.Some(0)` when it was chosen, and while `k.aside` is true you draw your page between `begin` and `drawing` (`games/start_coop`, `Game.door`).
**Hints** name what the player holds: `"Press ${k.keys("jump")} to jump"` says Space, A or Jump (the button's label) after a key, a gamepad or a finger; `k.controls()` is the whole line of the title.
**Languages**: `k.texts(MY_WORDS)` after `open` takes your table (`[en]`, `[ar]` …, see [ui](../ui/README.md#every-language)), starts in the player's language and, when there are several, puts a choice into the settings that is remembered. Labels and titles may be `"@key"`. `k.speak()` before `k.show()` draws every script. The menus speak English until your table has their texts: `tools/bones words GAME --lang ar` lists them.
**Settings** show only what does something: `k.settings.speaks`, `subtitled` and `shakes` add the volume of voices, subtitles and vibration. Voices play on `mixer.SPEECH`; `k.rumble` shakes the gamepad.
**Leaving the window** pauses, except under `tools/dev.sh`, for tools, and with `KitDesc.pause_away: false`, for a match that goes on.
**Own passes**: instead of `show`, call `open_scene`, `cast_shadows`, `solids`, `clear_things`, `close_scene` with yours between them.
**Picture**: the quality levels of the settings draw at 0.6, 0.8 and 1 of the screen's size, and on the two lower ones `gfx.Post.taa` fills up what is missing and keeps edges still in motion. `KitDesc.taa: true` has it on every level; slow pans, moving cloth and water then get a little softer.
**Organs**, modules that extend the engine: `kit.Body.open(mut k, Organs {})` before `ready`, `follow`, `tick` and `show` with the kit's own; [docs/ORGANS.md](../../docs/ORGANS.md) has the six lines. `Kit.words` holds more blocks for scenes, `Kit.air_now` the weather of one picture, `Kit.rebind` another key.
**Films**: `kit.Film.open(k, "intro")`, `follow`, then `show` instead of `Hero.film`. To film the game itself from outside, set `k.reel` (a `kit.Reel`: clock, input, camera) before each frame.

## Blocks added to scene files
`model` (recipe or GLB), `material`, `decal` (recipe or PNG), `building`, `effect`, `sound`, `vehicle`, `npc`, `pickup`, `script` (bob, sway, spin, flicker, lift, slide), beside the standard `mesh`, `light`,
`terrain`, `water`, `path`, `body`, `spawn`, `trigger`, `goal`, `sun`, `sky`. `tools/bones scene blocks` prints every field.
`npc who=witch color=#2c4a63 does=wander say="Good morning!"` is a character of `cast` who lives there; without `who` the seed chooses one.
A GLB with levels of detail (`tools/bones model export X --lods 1,0.3,0.08`) changes level with distance, where the difference is about a pixel.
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
| start_third in the browser | 6 MB with its files |

## Limits
- One player and one screen in the kit's own input and camera.
- Pools are flat rippled water that mirrors sky, sun and lamps; waves that carry boats are `engine/water`. Land comes from the small `terrain` block; `engine/terrain` is not a block.
- A `material` covers solids and the ground, not models or houses; weather in its words is painted in, so it does not change in play.
- Rigged models of a scene stand at rest; clips inside model files are not played. Move things with `script`.
- A house has no footprint on the map of `bones scene check`; check around houses with `scene view`.
- Cars of a scene stand until the game drives one with `Ride`. People walk, wait and speak; they do not fight.
- `Level.way` bakes its mesh on the main thread: 10 ms for a yard, more for a big land.
