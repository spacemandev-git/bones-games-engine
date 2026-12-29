# kit: more of it

What fewer games need. The kit itself is in [README.md](README.md).

## Seen from above: what nobody can see
`level.unseen` lists people, doors, chests and things to pick up that a camera from above or from the side never shows; `bones look` and `bones playtest` say the same. The tag `use` adds any other thing. `behind=outline` in an `npc` block shows that person behind walls. What you draw yourself needs a body in the level's world, or it hides people without a line.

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

## Passes of your own
Instead of `show`, call `open_scene`, `cast_shadows`, `solids`, `clear_things`, `close_scene` with yours between them. What you draw between `clear_things` and `close_scene` finds the finished scene in `bones_scene_color` and `bones_scene_depth`. If you draw nothing there and nothing else reads the scene (frosted or bent glass, water, heat, marks, a shader of yours), `close_scene` leaves that pass out: 1.0 to 1.3 ms less of an M4 at 1080p. If what you draw there only blends over the scene and reads none of it, call `k.sheer(c)` right after it: then it counts as nothing.

## The view of the title
`k.follow` and `hero.film` turn slowly about the hero there, beside the words; `k.over` without rows shows the round's time and the best one. The kit tries views from all sides, low and high, and takes the one with most of the place in it: what is large or alone of its kind, people, rivals; not hidden, not cut off, with light from the side. A `Hero` is drawn turned to it, and nothing of the game changes. To choose yourself, put `entity title at=6,3,9` with `camera target=0,2,0 fov=45` into the scene, or set `k.front` to a `gfx.Camera`: that is the title then, and the end still looks for itself. A game that sets `k.view` itself keeps its camera.

## Things that can be pointed at, and a pause of your own
With `KitDesc.right_button: true` a finger that rests for half a second is the right mouse button too.
```
g.k.spot(7, box)                                                       // every tick: thing 7 can be pointed at
if g.k.right_clicked() { if g.k.under() is .Some(u) { g.k.offer(u.id, "Old door", ["Open", "Knock"]) } }   // a menu beside the pointer; the world goes on
if g.k.offered() is .Some((thing, line)) { … }                         // once, before the ticks
```
`KitDesc.pause: .Runs` lets a world shared with others go on behind the pause page. With `.Own` Escape, Start and the pause button press the action `pause`, and the page is yours: `lay_aside(true)`, and `show_settings()` for the kit's settings from there. A camera of your own takes `kit.arm` for its ray: posts, wires and rails do not stop it.

## Films from files
```
k.roll("intro.mp4")                                                                  // in `init`: the opening film; later: a cutscene
let tv = k.screen("news.mp4", kit.Screen { at: math.Vec3.new(0.0, 1.2, -3.0) })      // once; in a scene: `video file=news.mp4 wide=1.6`
if k.clip("jump.webm") is .Some(i) { k.ui.picture(i, 320.0, 180.0) }                 // every frame, in a page
```
`tools/bones video add film.mov my_game` makes the files. In browsers, on Linux and Windows, and written but untried for macOS, iPhone and Android. Which files play, what happens before the first touch, and the rest: [video](../video/README.md).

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

`kit.blueprint(house)` is the text `ruin` builds it from, to change before `wrecks.add`. A castle is 10 to 25 structures side by side (`kit.blueprints`): keep, walls, towers and gates, 11,000 to 25,000 pieces, each of which can fall without the others. Rooms, walls, windows, floors, stairs, hipped roofs and chimneys are those of the house. Its outer doors are shut
until something breaks them in: three blows of 1,000 J or two of 2,000, `wrecks.ruins.hit(mut world, at, dir, joules)`. Curved and broken roofs become straight; porches, dormers and furniture stay behind. A cottage has about 800 pieces and is ready in 0.1 s, a house of three storeys 3,000 in 0.3 s, a castle in 1 s: make them while loading. [`wreck_demo`](https://github.com/spacemandev-git/bones-games-engine/tree/v0.4.0/games/wreck_demo) of v0.4.0 is a street of five, 11,000 pieces: blowing up two in the same tick costs 12 ms in that tick on an M4, a tower of the castle 11 to 14. All houses share one copy of each material. It adds 0.6 MB to the wasm of every game with `kit.Level`, before packing.

## Low-poly hills, coloured fog, cars one can look into
- **`terrain facets=4`** makes the land of flat triangles about 4 m wide, each in one colour. Feet, wheels, water and ways are on the same planes. Along paths the triangles are cut, so a path keeps its edge. It fits models with few, flat faces and `style art=…` of that kind.
- **`sky fog_near=#c8b8a0 fog_far=#5a7898`** gives the fog of `sky fog` two colours: things near by turn to the first, far ones to the second, and sky and land meet in it without an edge. With the weather's sky the two tint its lit fog, so it still follows the sun.
- **`vehicle glass=0.35 gloss=1`**: windows that show seats, wheel and dash (`glass`: 0, as before, is a dark pane, 0.3 tinted, 1 clear), and paint in a deep, even gloss (`gloss` 0 to 1). Truck, bus and motorcycle keep dark panes.

## Light of a scene
`light spot ies=lamps/down.ies` loads a type C photometric profile from the game assets. A scene's `sky bake=hall.bgi` loads one [baked volume](../gi/README.md). The kit reuses it on edits and detaches it when the field goes away. Restart after replacing a file under the same name. The level caches file bytes in addition to the GPU copy. `sun width` and `contact`, `sky roofs` and `mirror` also work with the weather sky. `sky ao` and `ao_radius` control the frame's ambient occlusion. The offline scene tool sets `Level.baking` before loading and takes the static models, placements and lamps with `take_static()`. Normal play keeps no extra model copies.

## For tools
The kit declares everything `tools/bones` needs: goals and pickups as markers, controls, bounds, zones for the profiler (simulate, gather, record, interface, submit), commands `restart` and `menu title|play|pause|settings|over`,
and, when something is wrong, the note `interface`: clipped, overlapping, too small or low-contrast widgets of the present screen.
For [players who are programs](../../docs/PLAYERS.md) it also tells the camera, the people, the words and buttons on the screen, and which walls, doors and things hide what lies behind them (`Level.hides`). It does so only while such a player plays.

**For other programs**: `level.hand_over(k.env)` gives the whole scene as a `gltf.Stage`, with doors, cars, pickups and lamps as they stand at the start, and says what a file of models cannot carry; `bones scene export` does it from a terminal. A figure still looks along -Z in it: to load the file as a `model` of another scene, turn it with `rot=0,180,0`.
**Films**: `kit.Film.open(k, "intro")`, `follow`, then `show` instead of `Hero.film`. To film the game itself from outside, set `k.reel` (a `kit.Reel`: clock, input, camera) before each frame.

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
