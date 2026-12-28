# Changelog

What changed for people who make games with Bones, newest first. Each version is a tag (`v0.1.0`) and a
[release](https://github.com/spacemandev-git/bones-games-engine/releases). `tools/bones version` tells which one you have.

Versions are MAJOR.MINOR.PATCH. While MAJOR is 0: MINOR goes up for new features, and for changes that ask you to change your game;
PATCH goes up when things are only repaired or made faster. Entries that ask something of you stand under **Changed** or **Removed** and say what to do.

## [Unreleased]

Bones 0.9 brings games to iPhone and Android, gives people faces, and makes a screen, a film or a suit of armour a matter of a few lines.

**Your game as an app**
- `tools/bones phone` makes an app for iPhone, iPad and Android from any game, tries it in the simulator, films it, and writes the file for the shop. You do the upload. Tried in simulator and emulator, not yet on a real phone.
- The interface keeps clear of notch and home bar, "back" does what people expect, and text fields bring up the keyboard only when they are used.

**People, animals and fine models**
- Low-poly people have new heads, faces, hair and bodies. Child and old, strong and slim are told apart from afar, and moods can be read. Animals are new too.
- `tools/bones sculpt`: finely detailed figures, ships and buildings from a text, as a light model with painted maps. They stand by one word, `stance ease`, and `cloth loose` lets a coat fall and fold by itself. Fine models of other programs keep their own skeleton, clips and relief.
- Clothes, armour and weapons change while the game runs: `hero.equip(mut g.k, "steel helmet")`. A window for it is ready to take.
- `style art=low-poly` builds models with few faces, about a quarter of what they had.

**More to show**
- Special effects are redone, look right in every art style, and now show in browsers without WebGPU too. `k.hit("heavy", …)` makes a blow felt with one call.
- Films: `k.roll("intro.mp4")` in browsers, on Windows, macOS, Linux and phones, or on a television in the scene.
- Planets, moons, rings and nebulae from a few words: `planet earthlike seed=4 clouds=0.5`.
- Levels, dungeons, villages and castles differ in kind and not only in detail, one can walk into every room, and a tool says what is dull about them.

**Screens as text files**
- An inventory, a shop, a skill tree, abilities with waiting times, bars over foes: a `.ui` file and one line of code, for mouse, touch, keys and gamepad. `tools/bones ui add my_game bag`.

**Playing together**
- Shots are judged by what the shooter saw. What only some players may know is sent only to them.
- Browsers get a direct line to the server by themselves, so a lost packet holds nothing up.
- A server writes down a session and plays it again to the tick where something went wrong.

**Easier for language models**
- `bones go` checks, tests, plays and photographs a game in one call. The page a model reads first is less than half as long, and answers name the line to write.

**What you have to do**
- `git pull`, `tools/fetch-native.sh`, then build your game again. Upload all files of a build together. The compiler stays Blood 0.0.25.
- Record replays again, and raise `version` in `RoomDesc` and `RealmDesc`: 0.8 and 0.9 do not go together.
- A seed gives another level, dungeon, village and castle than in 0.8. Count seeds in old saves as gone.
- Look at your people once: `drawn as=0.8` in a recipe keeps the earlier body, face and hair.
- If you made normal maps by the look of Bones' own, turn their green round: green says up now, as in glTF.
- Exported people face +Z now, as other programs expect.

**How fast it is**
- The untouched starters start as fast as with 0.8.0 and cost the graphics card the same. Eight of twelve are smaller to download, by up to 7 %, four larger, by up to 6 %.
- Browsers without WebGPU: the graphics card needs about half. The game runs in a worker there too, in Chrome and Edge.
- Physics takes a quarter to a half less time than in 0.8. On one thread no engine that is released for browsers was faster in any of our scenes on an M5 Max, and one of them in one scene of 20 on a PC with Linux. The slowest single ticks are still behind in a few.
- Safari 26.2 on a Mac runs games on four threads again.

**Repaired**: flickering shadows near lamps, a night that began too bright, surfaces that fought each other on castles, houses and in dungeons.

**What it cannot do**: consoles. Apps and films were not tried on real phones. The faces of fine figures do not move. Browsers without WebGPU go without fluids and bounced light, and have fewer particles. The [list](skills/bones/references/limits.md).

## [0.8.0] - 2026-12-27

Bones 0.8 makes a new game look finished sooner, builds worlds by itself, and starts faster with many different things.

**New worlds**
- Levels from a text and a seed: roguelikes and platformers in 2D, each played by the engine before you get it. `tools/bones new my_crypt --kind rogue`, `--kind platform`.
- A land without an end, with regions, roads and places, to dig in and to fell trees: `games/show_endless`. An island with village, road and crypt on one map: `games/isle_demo`.
- Dungeons with rooms you draw in letters, and a gate that leads in from a hillside.
- Towns, castles and stations from pieces that fit, which players build on.

**New looks**
- A whole running game in one of 24 art styles or through one of 7 cameras, by one line: `style art=cel`. `games/show_styles` changes from look to look while it runs.
- Title, menus and counters in one of 14 themes: `theme: "Timber"`.
- Grass, leaves, plants, paths and nights that one can play in, as words in a scene: `cover leaves`, `plants say="autumn birch forest"`, `sky look=moonlit`.
- People with better shoulders, cloaks and hats; people with the heads of animals, golems, small round ones. Models look used.

**Better to play**
- Stacks and chains stand. Edges stay calm in motion with `taa: true`.
- Pages start sooner on their second visit. Thousands of things that all differ start up to a fifth sooner and need a third of the memory on the card. Games that need much memory start sooner in browsers on Windows.
- A game in a frame of another site, such as a portal for games, may use several threads in Chrome and Edge, from the second visit on. Not yet tried on a real portal.
- A second match in the same room no longer ignores its guests. A mouse that the browser refused is asked for again at the next key.
- `tools/bones look at my_game` films your game and says what to mend first.

**What you have to do**
- `git pull`, `blood toolchain install 0.0.25`, `tools/blood pkg fetch`, then build your game again.
- Record replays again, and raise `version` in `RoomDesc` and `RealmDesc`: 0.7 and 0.8 do not go together.
- Look at your game once. What shall stay as it was takes one word each; the change log names them.
- **Look through performance reports that you have shown to others.** The report that the measuring panel copies could hold what stood in a script's address, such as a token or an invitation. 0.7.0 has this fault; 0.8 leaves it out.

**How fast it is**
- Beside 0.7: the untouched starters are as fast as before, not faster (DGX Spark, Chromium); the page's thread takes up to a tenth longer, and `start_top` starts later. A game over the line is mostly 4 to 7 % larger. A start with 64,000 different things in Edge on Windows takes 6.4 s, where it took 26 s and more.
- Beside three.js, driven the best way we know: ahead in some scenes, level or behind in others. Behind: the first picture on a slow line, panes that blend on an RTX 5090, sparks on an M4. A small page of three.js is half as large and mostly starts sooner.
- Two statements about speed in the papers of 0.7 were wrong or lacked their source. They are corrected, and the change log says which.

**What it cannot do**: consoles; phones are untried; the full light shader is trimmed in Chromium browsers only; browsers without WebGPU go without fluids and bounced light. The [list](skills/bones/references/limits.md).

### Changed
- This version is made for Blood 0.0.25. In your checkout: `git pull`, `blood toolchain install 0.0.25`, then `tools/blood pkg fetch`. A project in a folder of its own: `blood toolchain use 0.0.25`, then `blood pkg lock` and `blood pkg fetch`. Then build your game again, for browsers too.
- **Recordings, replays and rooms of 0.7 do not go on in this version.** Contacts and joints of `phys` take another course, and `sin`, `cos` and the `atan2` of `f64` round better since Blood 0.0.24, so the same inputs lead elsewhere. Record replays and demos anew, and raise `RoomDesc.version` of your rooms and `RealmDesc.version` of your realm, so that players with an older copy are told so. A snapshot of a `phys` world of 0.7 cannot be read; one of bodies that lie on each other is up to a quarter larger. Within this version all is as it was: the same bits on every machine, with any number of threads, natively, in browsers and after a rollback.
- Blood refuses some code that keeps a borrowed value without saying so (`view_escapes`): where your game or organ has `organ.Place { ..s.places[i] }`, write `s.places[i].clone()`.
- `par.Web` is a bundle now, no longer a layer. `provide { par.Web }` stays as it is.
- The picture that a page shows while it loads has the hour and weather of the game: a build takes them from `sky look=…` of a scene or `sky.Look.named("…")` in the code (night, dawn, day, grey, snow, sand). Every game showed the same sunset before; one that names no look still does.
- **A page built with `tools/build-web.sh GAME` leaves out the tool link.** If a program of yours drives that page with `BONES_LINK`, build it with `BONES_AGENT=1 tools/build-web.sh GAME`. `tools/bones` builds its own copy with the link; native games, `agent.Inside` and the profiler of the browser work as before.
- Grafts: `graft.toml` may hold only the eight keys that its page shows, each with a text in quotes on one line, a list of such texts, or a whole number. Anything else of TOML is refused with its line and the reason, where some of it was read before.
- `SCENE.scene.baked` is now made for scenes with houses or .glb models too, not only for those with recipes. Build the game again to have it; files made before serve as they did. What a game wrote with `kept.write` to files of its own and that holds a `geo.Mesh` has to be written again.
- **`dungeon`: every seed gives another level than before.** A level that has to stay as it was wants to be kept as data. `Kind` has one more case, `.Mouth`: a `match` over it needs a line for that.
- `show_sprites`: the frog croaks. Its sound was a wooden knock, for no words of the kit make a frog; the recipe `library/sounds/frog_croak.sfx` stands in the game now.
- `start_boat`: the two lamps of the jetty light its planks, the boat and the water.
- **`kit`: a `terrain` covers itself.** What grows or lies there suits its colour (meadow, forest floor, sand, snow, stones, earth), its tone changes over tens of metres, ways are worn from the player's start to people, goals and doors where the scene has no `path`, and it is wet and bare where water meets it. Made floors (`material` of bricks, tiles, asphalt …) and hills with `facets` stay as they were. `cover none` under the `terrain` brings back the old ground, `cover KIND tones=0 ways=no` the old cover.
- **Nights and low suns are lighter.** Things get more light of the sky and the moon, shadows of a low sun are softer, the night sky is darker than the land, and by day the shade is 15 % lighter. A `mesh` with `glow` and no `light` of its own lights the ground round it at night, and figures near the eye have a faint light of their own. `sky black=1` in the scene, `Weather.black: 1.0` in code, brings back the old light. `sky.Look.named("night")` is brighter too; the old one is `dark_night`.
- `kit`, `water`: water no longer glows in its own colour at dusk and at night; by day it is the same. That was a fault, so no word brings it back.
- `kit`: `plants kinds=` without a `season` have that of the look: colours in `autumn`, bare and white in `winter` and `snowfall`, light green in `spring`. `season=summer` brings back green.
- `kit`: a `light` in one entity with a `mesh` no longer throws the shadow of that mesh from within 35 cm: no black disc round the foot of a lamp post.
- `gfx`: ground with `rough` 1 drinks the rain, with few puddles where it was flooded before. 0.95 is as it was.
- `kit`: on High four fifths of the blades of `cover` are drawn, a little wider; on Ultra all of them. Flowers, ferns and stones end at half its `reach`, before at 0.65 of it.
- `bones new --empty`: grass, a trodden path, trees and bushes round a clearing, and the hour in one word, `sky look=fair`.
- `nav` reads a `geo.Heights` as the flat triangles that `phys` stands on, and gives banks as much room as walls. Ways that led up banks where a body stopped are gone: on 400 rough lands one way in ten was such, now none of 4,565. Meshes baked from height maps differ a little from before; steep land has less ground to walk on.
- **Title, pause and closing screen look otherwise in every game of `kit` and `ui` that uses them.** `KitDesc.theme: "old"`, or `"old Parchment"` and so on, brings the look of 0.7 back; without the kit `ui.Theme.named("old")` does. The title stands in the letters of the theme on the scene, with a soft dark behind the words only, and the view turns slowly about the hero; an entity `title` with a `camera` in the scene, or `k.front`, chooses another view. At the end the scene stays sharp, darker after a defeat, with what was reached in a panel at the side or at the foot; the best time of a won round is kept in the store under `best_time`. Before, the closing screen blurred and darkened the picture and stood over its middle. Hearts have a rim, the caption of `Hud` stands on a plate, and buttons make a small sound.
- **A game that names no theme gets one that suits its words, camera, art style and light**, the same at every start; a line of the console says which. Until now it was always Midnight: `KitDesc.theme: "Midnight"` keeps it. `KitDesc.letters` left empty, and `u.wear("")`, now mean the letters of the theme.
- `ui`: a game with an interface grows by some 10 KB of WebAssembly before packing.
- `kit`: a native game on a machine without a graphics card (Mesa's lavapipe, SwiftShader) draws plainer by itself, as a browser does there: simpler light, clouds and shadows, thinner grass. One line on the console says so. Pictures that tools take on such a machine change too; `BONES_GPU=card tools/shot.sh GAME build/a.png` gives the full ones, or that word in front of the built game. With a graphics card nothing changes.
- **Models made from words look used by themselves**: wood is boards with knots and sawn ends, iron is forged, rust dark and patchy, colour words washed out, corners hold dirt. `style new` makes them new. `model NAME materials=1` brings back exactly what a recipe without `materials=` was before; recipes that say `materials=2` stay as they were.
- Thin cloth in a recipe hangs between what holds it. `sag=0` keeps it flat, `sag=4` lets it hang most.
- Wheels, pots and other round shapes of a recipe have more sides unless `detail=` says how many.
- **`cast`: people with a `look` line are drawn anew**: sloping shoulders, leaner frames, cloaks that hang broad from the shoulders with uneven folds, deeper folds in long skirts, arms close to the body, hands half closed. Clothes, bones and moves keep their names. Your people as they were: `drawn as=0.7` in the recipe, or `Options { extra: "drawn as=0.7" }`. The oldest ready characters, which have no `look` line, are as before.
- `cast.described`: the same sentence and seed give another recipe than in 0.7, and nobody gets a tool, a bag or a hat that was not asked for, unless a trade brings it. A recipe you saved stays as it is.
- `anim`: `wave` waves beside the head, no longer before the brow, and `Walker.wide` holds arms as far off as before.
- `bones screenshot`, `sheet`, `playtest` (also `--web` and `--keys`) and `bones look at` end their answer with every `PROBLEM mistake:` line of the run, each once with how often it came; `look at` told only the first, `playtest` only those of the run it drew. A playtest with such a line fails.
- `bones check` also reads a person's recipe in the source that begins with its `look` line, and finds parts that this look does not build.
- `bones playtest GAME --keys "…"` takes settings: `--env START=boss` goes into the address of the page. One way to a late moment for all tools: a setting of your own, read where the round begins ([how](skills/bones/references/drive.md#what-is-asked-most)).
- `bones guide third`, `first` and `side` are each one page with a whole running game that uses what a small 3D game needs, each once and under its true name: walking and looking, keys pressed and held, things to take and to carry, a door, lamps, sounds once and in a loop, another person who walks, stands and waves, a hound that follows, words and a note on the picture, winning, losing, starting again, a best time that is kept, a decal, and dusk that turns to night. Below it stand the words for hours, lamps, people, animals, moves, poses, sounds, keys and things, and a person of your own from a few lines. `node skills/bones/game.mjs third NAME` writes the game. The page comes in one answer and is all a maker reads before writing; the ten edits it had before are gone.
- `bones api kit.Hero` tells a type as one writes with it, without `--more`: its fields with their defaults and a sentence each, and the calls on it, those that games use most first. One call is one reading: a type takes at most 2,700 letters, a call of several names such as `bones api kit.Level.take kit.Hero ui.Area` about 4,300 in all, a package with `--more` 5,000 and with `--all` 6,500, where it was up to 58,000. What does not fit is named, and what `bones guide third`, `first` and `side` show in use is named as being on that page. A field by its name, `bones api kit.KitDesc.theme`, is told whole with all its choices. Comments that only say the name again are left out. The questions that six makers asked before their first line take 178,000 letters now where they took 446,000.
- `bones scene blocks` is a table that fits one reading, 8,000 letters where it had 16,000: every block with a line to copy and every field as `name=default` with its choices, range and unit. `bones scene blocks --name light,decal` gives the fields of those blocks in sentences, as before.
- A plan from `bones guide "your idea"` ends with the one page to read next, for a game in first or third person, from the side or from above, a race, a game of tiles, of blocks or on a board. `bones guide top`, `race`, `tiles`, `blocks` and `board` print the whole game that their first command writes, between the commands and the ten changes that made it: one page, and no file to open before writing.
- `bones check GAME` also reads the game's `.level`, `.pieces` and `.style` files, the models that `use` other recipes or name an art style, and the model files among its assets. A mistake is told with its file and line, that of the used recipe too.
- `bones api kit` maps the package. Ask for one name for its signature, example and nearby calls, use `--more` for details or `--all` for the complete list. `bones api --find` looks up uses such as setting the time of day, and a misspelled name brings three suggestions.
- `bones screenshot` and `bones sheet` try a game's own shaders by the rules of a browser after a native run. A shader that runs on your card and would fail for players is named with its file, its line and what to write instead; what only follows from it is counted.
- What the engine could not take of a scene, a recipe, a material, a person, a decal, a camera or letters begins with `mistake:` in the log, and `bones playtest` reports missing and white models as well. A scene says why a recipe cannot be built, not only that it cannot.
- `terrain.Builder.step` takes shorter steps on large maps: alpine of 1024 samples 258 → 118 ms for the longest. The land is the same.

### Added
- `gltf.coded`, `Coded.decode`, `gltf.read_with` and `gltf.read_any_with` decode the pictures of a model where and when you like.
- `rhi.ready(p)`: whether a pipeline can be drawn with without waiting; in a browser asking for it has it made before those that nobody waits for. `rhi.part_likely`, `part_spared` and `part_there` do the like for a part of a shader. `app.Quality.ready` and `gfx.Frame.tiers_ready` are for games with a frame of their own that change quality by themselves.
- `model.Made.dyed`, `model.undyed` and `Weaves.dye_again` keep a finished model without the pixels of its patterns and bring them back to the same bits.
- `app.App.shown` tells a game of your own whether its first picture stands.
- **A camera without perspective**: `gfx.Camera.wide` and `gfx.parallel(target, from, metres)`, `iso wide 18` in `KitDesc.camera` and `seq.RigDesc`, `wide=18` in a scene's `camera` block. Light, shadows, fog, reflections, `taa`, culling, picking with the mouse, land, water, plants and effects all know it. `Camera.snap` (on in `kit`) slides such a picture by whole pixels, so nothing in it swims. Shaders of your own that should work with both kinds of camera use `bones_to_eye`, `bones_range`, `bones_deep` and `bones_eye_of`; `Camera.ray` and `View.ray` are for picking.
- `gfx.Post.flat`, or `picture flat 1` in a look: a whole picture whose colours come out as they are written, to 1 in 255, without exposure and tone curve. For palettes, paper, posters and pixels.
- `geo.Paint.Written`, `written(color)` in shaders of `mat` and `bones_written(color)` in your own: one surface that keeps its colour in a picture that is lit like any other.
- Scenes: `sky fog_near=… fog_far=…` gives fog two colours, near and far, and the sky ends in the same fog. In code `gfx.Environment.fog_hues`, `fog_near`, `fog_far`.
- `Level.camera(name)` gives a game the view of a `camera` block in its scene.
- `gfx`: `frame.time_effect(id, 4)` measures an effect of your own on the graphics card.
- `dungeon.Piece` and `Recipe.pieces`: rooms drawn by hand, a sign for a metre, with doors, chests, foes and furniture, "far from the entrance", "exactly here" or one of several. In the text of a recipe they are lines too. What cannot be had is told in `Dungeon.notes`.
- `dungeon.GateDesc` and `Recipe.gate`: a way in from outside, a door in a slope or a stair down from open ground. `Mouth.put` sets the level into the world, `Dungeon.opening` says what the land leaves open.
- `dungeon.Recipe.builder`: the level of `build` in steps of about a millisecond, for `par.Later`, so that no picture is late.
- `tools/bones sprite draw` paints in gouache, ink, watercolour, pencil, cut paper or enamel. Give the picture a light, join silhouettes, taper strokes and recolour eight ready parts with `use brush`. Start with `tools/bones sprite guide paint`.
- `sprite`: pixel art from few calls. `sprite.ramp(colour, n)` gives a stuff its colours from shadow to light; `sprite.palette("8-bit")` and nine others say what may be used, and `Art.to_palette` brings a picture into them. `Art` paints trees, rocks, clouds, bricks, crates, water, flames and more, `sprite.ground_tiles` tiles with edges and corners, `rim` an outline that follows the light. `Kind.auto` takes several sets of 47 tiles and mixes them.
- `sprite.Doll`: figures from a few colours and measures, with eight movements (`idle walk run jump strike hurt fall creep`), from one side, four or eight. Movements of your own are a few lines of numbers.
- `standee`, and in `kit` `k.doll`, `k.standee`, `k.stand` and the block `standee` of a scene: pixel figures that stand in 3D, lit, with shadows, from the side the eye sees. Hundreds are one draw call.
- `tools/bones sprite check FILE --with "palette=handheld size=16x24"`: colours that do not belong, lonely points and wrong sizes, each with its place and what to do; `--with screen` looks at a screenshot for points of mixed size.
- `mat.Screen.flat()`: screen effects over 2D games. New effects "glass tube" and "dither", and `mat.palette_effect(colours)`, which leaves only those in the picture; all three follow the points of the art.
- `sprite.Sky { exact: true }` shows every colour as it was painted; without it light ones bend towards white.
- Scene: `sky look=moonlit` gives hour, weather, wet ground and grading together; `KitDesc.look` and `Kit.wear` do it from code. New looks: `dawn`, `spring`, `moonlit`, `misty_night`, `dark_night`, `snowfall`, `autumn`, `tropical` and `dust`.
- `kit`: `cover leaves` and `cover earth`, `cover tones` and `ways`, `plants clear=26` for a clearing.
- `gfx`: `Environment.skylight`, light of the sky on things without a brighter sky; `Light.near`, what a lamp's shadow leaves out; `Light.hazy: false` for a point light that mist does not show.
- `nav.Walker.of(body.d.stride(), speed)`: the walker for one very body of `phys`, with its radius, height, step, slope and how high and far it leaps, so that the two cannot differ. `Walker.hop` and `run` set the leap by hand.
- `nav.World.finer(center, half, times)`: smaller voxels in one place of a large land, for a door, a stair or a narrow bridge.
- `nav`: `Mesh.open`, `roam` and `update_some`: a mesh that is a window on a larger land and goes along; `World.add_ground`, `swap_ground` and `swap_shape`.
- `geo.Heights.facet(x, z)`: height and normal of the flat triangle under a point.
- `phys.World.reheight` gives a height field other heights without a new shape; `phys.World.raise` is ground that comes up under crates and characters and carries them.
- `ui`: nine more themes, 14 in all: Lagoon (glass and gel), Timber (carved wood), Brass, Neon, Chalk, Blocks (toy bricks), Comic, Arcade (pixels) and Plain. Each has its own letters, frame, buttons, counters, way of moving and sound, drawn without pictures; a page fetches only the letters of the one it wears, 32 to 53 KB. `KitDesc.theme` takes a name or the lines of a theme of your own.
- `ui`: faces for screens, drawn for Bones: `pixel5` and `pixel8`, which stay on whole pixels, `terminal` and `typewriter` of one width, `seven` and `fourteen` of bars. `u.canvas.face("comic")` gives any face for any text, several at once.
- `ui`: text set free. `Canvas.free` turns, bends and rims a text, `Canvas.along` lays it along a way, `Canvas.letters` moves each letter by a rule of yours, `Ui.free` puts such a title into a panel. Five dances are ready: `ui.Dance.Hop`, `Wave`, `Swing`, `Shake`, `Arrive`.
- `letters`: two pixel faces as points, `letters.dots(letters.PIXEL5)` and `PIXEL8`, for sprite sheets, maps of cells and boards of lamps.
- `ui`: `Theme.named`, `Look.Dusk`, `Ui.big_title`, `Ui.closing_screen`, `Ui.felt` (the sound of a menu), `Ui.counter`, `Ui.icon_rimmed` (an icon that reads over any scene), `Paint.gloss`.
- **Levels for 2D games from a short text and a seed**: package `gen`, seen from above or from the side. Rooms with a purpose, keys before their locks, one-way loops, drawings by hand, caves, farms, islands, platform levels that follow a wanted tension. Every level is played before you get it, in every order of keys, or from the side by the hero of your game; wishes that found no room are named, with what would help. `tools/bones guide levels` has the way.
- `tools/bones level`, also over MCP: begins, checks, shows and tries out such texts. A fault comes with its line and the closest word; `many` makes hundreds of seeds and says how different they are and which failed.
- **Two new kinds to begin from**, small complete 2D games whose levels come from a text and a seed: `tools/bones new NAME --kind rogue`, five floors of a crypt with keys, gates, foes and chests, and `--kind platform`, a goat that climbs a ridge in four stages made for its own jump. Both have an empty version (`--empty`).
- `sprite.Jumper`: the hero of a platform game for `gen`, so that levels are measured and proved with the very `Walker`, `Feel` and size that play them. `Tiles.solids_of` makes the ground of a level.
- `seed`: one seed for a whole game and a tree of seeds below it, by name, number or place (`root.of("floor", 3)`), words as seeds, and dice that decide with whole numbers. A new part of a game changes no other.
- `mat`: `Painter.place` puts down for good what never moves, as `gfx.Batch.place` does, and `unplace` takes it away; `Painter.push_all` pushes thousands of things that all move from several threads; `Painter.free` gives back all its memory of the card. `sent_bytes` and `sent_material_bytes` say what the last `upload` sent.
- `geo.Mesh.settle`, `geo.Model.settle` and `gfx.Batch.know` settle ahead whether anybody can see the far side of a triangle of a mesh, for games with many meshes of their own; `gfx.Batch.far_sides_left_out` tells what the batch knows. `tools/far_sides FILE` tries a recipe or a `.glb` of yours and names a mesh that would lose a side one can see.
- `gfx.Batch.own_lists`: how many placed lots have a list of their own on the card.
- `fewer.Chain.of_all` makes the levels of one mesh for several surfaces.
- The words `new`, `clean`, `used` and `old`, on a part of a recipe or on `style`.
- Walls of plaster, concrete, stone, darkstone and sandstone lie in patches of a size that suits the part, so that a wall has no cracks as long as a person nor the same crack side by side; `cracks=0..1` says how many there are, `scale_tex` how large a patch is. Steel, aluminium, gunmetal, brass and copper have fine lines.
- `bones model export`: `--most 20000` keeps a file to a number of triangles, or says what to do; `--shade corners` cuts no flat face for the baked shade, so that a box has its 12 triangles, and `--shade none` bakes none; `--parts lid,handle` makes these parts nodes with one mesh for each material and joins the rest; `--unturned` leaves the top node unturned. `model.Bake.most` is the same limit in Blood.
- Model recipes: `sides=` on a ball, from 8 (coarse) up.
- A recipe in a scene may be in an art style (`style art=comic-ink`) and may use models of the library by name (`use barrel`). Browser builds and packed games bring those files along.
- `mat.Painter` uses the colours in a mesh's vertices: a model of many colours is one mesh and one draw. They reach shaders in `in.tint`; meshes without colours look as before. `Painter.meshes(model)` takes a whole model so, a recipe's in one line.
- Cars: `vehicle glass=0.6 gloss=1` in a scene, `vehicle.Paint { glass, gloss }` and `kit.Ride.painted` in code: windows one can look through, with seats, wheel and dashboard behind them. Dark windows stay the rule.
- `cast`: `headwear kind=` with nineteen hats, caps, helmets and cloths; `animal_head kind=` with fourteen heads of animals; `golem` for somebody built from boulders, with `moss`; `body proportions=round` for small, round people with large eyes. In a sentence: "frog man in a cloak", "stone golem with moss on its shoulders", "small and round".
- `cast.described` knows bare chests, arms and feet, hats by their kind, undertakers, nomads, maids, bards, spirits, robots and more.
- Characters from other programs can have living skin, shining hair and wet eyes: a line `skin = auto` in the table beside the model (`bones character adopt`), or `skin=auto` in the `model` block of a scene, finds the materials by their usual names; `skin`, `hair` and `eyes` with names decide by hand. Without the line a figure looks as before.
- `tools/bones character film`: `stand`, `turn`, `set_off` and `halt` show somebody who stands about, turns on the spot, sets off and stops.
- `phys.BodyDesc.steady`: for heavy loads on light things, cranes and chains. This body, and all that hangs together with it, is worked out in smaller steps: a load 100 times as heavy as the box under it sinks in 8 mm instead of 39, and a chain with such a load gives way by 8 cm instead of 31. That group takes about twice the time; all others stay as they were.
- `par.crew` and `par.hands`: one long job of many short passes that the threads share out among themselves, in browsers too. `par.chunks` stays the way for pieces of a list.
- `gfx`: `Post.one_sample`, and `KitDesc.one_sample` in the kit, beside `taa`: the scene is drawn with one sample a pixel instead of four. It saved 16 to 20 % of the graphics card's time on an RTX 5090; thin bright lines flicker 3.5 times as much while the camera turns, as much as without `taa`, and a little while it stands. For dense scenes on weak cards, not for wires, blades of grass or thin bright bars. Off by default, and no quality level switches it on. Cut-outs of your own with `alpha_to_coverage` need a part `//#single` in their shader to keep soft edges there.
- **A running game in an art style, with one line**: `style art=cel` in a scene, `KitDesc.style`, or `k.draw_as("cel")` while it runs, natively, with WebGPU and with WebGL2. There are 24 looks: `cel`, `comic-ink`, `halftone`, `clear-line`, `pencil`, `ink-wash`, `one-bit`, `woodcut`, `two-tints`, `folded-paper`, `flow-bands`, `glow-grid`, `old-rpg`, `early-console`, `watercolour`, `oil`, `gouache`, `haze`, `cut-paper`, `clay`, `yarn`, `leaded-glass`, `silhouette` and `vaporwave`. Paint, stitches and dots belong to the things and walk along with them. The README of `engine/style` says what each can be told and what looks poor in it; `games/show_styles` shows them in a yard, a valley and a hall.
- **A game filmed by a camera that is not perfect**, in the same way: `fish-eye`, `body-camera`, `night-vision`, `tape`, `old-phone`, `security-camera` and `old-film`, each with settings from nothing to too much. One look and several cameras go together: `k.draw_as("cel + tape slip=0.3")`.
- Looks of your own are two text files, `NAME.style` and `NAME.wgsl`; `library/styles/hand.wgsl` and `strokes.wgsl` have marks to share. Styles obey `Reduced motion`. `gfx.Batch.is_ground` says that a model is the ground, for looks that draw ground otherwise than things.
- `Kit.towards(x, y)` and `Kit.pixel_of(point)` go from a pixel into the world and back, through a bent lens too. `Kit.pointer` does so by itself.
- `bones style list` names the looks and cameras; `bones style list --what looks` says what each is. `SHOW_TIMES=all build/show_styles` tells what each look costs on your card.
- `rhi.dress` puts WGSL into every shader with the light of `gfx.PRELUDE`, and `gfx.Frame.wear` draws with it: for games without `kit`.
- `bones check GAME` finds names that point to nothing, without running the game: sounds, effects, marks, gestures, looks, fonts, people, plants, cars, places of a scene, files (loops, pictures, portraits, models) and materials in words, in code and in scenes, also through your own functions and lists. It gives file and line and the nearest names that exist, or the command that makes or fetches it. A name put together while the game runs is not guessed at.
- `bones check`: for habits from other languages (use after a move, a number without a type, `Vec.remove` left unhandled, `??` on a `Result`, `total_cmp` on an `f32`), and for a field that is put back though it was only looked at or read beside the one a call changes (`live_view`, `view_escapes`, `call_aliases`), it writes your own line put right, `write it like this: …`, or two short patterns where it is not certain. The first rows of the Blood page in the skill are the same.
- `bones model check` and `look` say when the numbers of a part were most likely meant otherwise: a radius for a width, half a height for the whole, a middle for a foot, a radius and a length the wrong way round, centimetres for metres. The line says what was read and what to write. `bones model guide` ends with one line for each basic shape that says what its numbers are.
- Ordinary words for clothes, hats, jewellery, tools, hair and beards in the recipe of a person: where the look has no such part, `bones character`, `bones check` and the mistakes of a run give the line to write instead, `"hood": nothing builds "hood" in this look; write in look real: headwear kind=hood`, the nearest there is, or the socket for a model of your own. `bones character words sunglasses` answers for one word, `describe` for each word it could not use. The words stand in `library/words/wear.txt`.
- `agent.note("lever by", "hold use 3s")` beside `goal` and `marker` tells `bones playtest` what completes a goal that it cannot guess: the goal's name and `by`, then any input of `--play`, with the names of controls for keys.
- `bones screenshot GAME --menus --play "press Enter, …"` plays as a player has it, from the title to the closing screen and its buttons.
- Lamps by a word, on the pages `guide third`, `first` and `side` and in `bones scene blocks`: candle 1, hand lantern 8, torch 20, fire in a bowl 40, lamp on a post 120, street lamp 300 candela, with the range of each and the rule that tells whether a place reads as lit.
- On the pages `guide third`, `first` and `side` the hound of the game sits down beside the hero (`b.play("sit")`), wags (`b.knob[i] = 1.0` for the knob `wag`) and gives voice when the gate opens (`b.play("roar")` and its mark `roar`), and one line each tells how a cat, a recorded meow or bark, ready smoke and dust come into a game.
- `tools/bones look at GAME` plays a game and puts the pictures on one sheet with up to five things to mend. Also `--web` and the MCP tool `review`. See [Look at a game](docs/EYE.md).
- `tools/bones playtest GAME --keys "Enter, hold W 2s, Space, shot finish"` plays the delivered page in a fresh browser with real keys and mouse, a timed console log and pictures. `playtest --folder DIR` tries a folder as it is. Errors and requests outside the folder fail the test. `visit(dir)` in `tools/browser.mjs` is the same for a tester of your own.
- `bones guide third`, `first`, `side`, `top`, `race`, `tiles`, `blocks` and `board` each give a playable game and ten edits. `bones guide build`, `publish`, `html` and `hosting` lead to the browser guide, and `bones NAME guide` is taken as `bones guide NAME`. Long guides give the command for the next page.
- Sounds from words: where two words name two sounds and only one is heard, as in "sword whoosh", or a word means nothing and another decides, as in "bow shot" (a gunshot), `bones check`, `bones sound render` and a game that runs natively say so and name the words. The sounds themselves are what they were.
- `app`: a constant for every letter, digit and function key, for Shift, Ctrl, Alt and Command on both sides, and for Insert, Delete, Home, End and the page keys; scripts of `bones play` know them by the same words. One table has them all: `engine/input/README.md`.
- `rhi.refused(why)`: for a package that draws something else in the place of a shader that will not do.
- Windows: `tools/bones playtest --folder FOLDER --keys ...` plays a finished page there with real keys, as elsewhere. Native games still have no link on Windows.
- **`worlds.Endless`: a land without an end** from a seed and plain rules (`worlds.Rules`): hills, mountains, fens, moors and table land, rivers, woods, villages, roads and bridges. It takes at most 2 ms of a frame, is forgotten behind the eye and comes back the same, natively, in browsers and with any number of threads. `dig`, `fell`, `log.text()` and `load` keep what players change as a short text; `worlds.Footing` and `worlds.Ways` bring the ground for `phys` and `nav` along; `Endless.attend` makes land without a card, for servers. `games/show_endless` is a whole game of it.
- **`worlds.Chart`: one map of a finite land that every maker reads and writes.** `chart.find(Wish { … })` gives a place, or says which part of the wish to loosen; `Chart.road` lays the cheapest way that nowhere climbs more than it may, with bridges; `Chart.town` and `town.Recipe.build_on` put villages on land that others have shaped; `worlds.lid` closes the land over a pit with rooms in it. `games/isle_demo` makes a whole island from one seed so.
- **`pieces`: towns, castles and stations from pieces that fit together**, written as text. A plan with a way to the top comes first, so everything built can be walked; players add and take away storeys, ways and gardens. `tools/bones pieces` checks a set, draws a sheet of it and shows what a seed builds. Two sets to begin with: `harbour` and `station`.
- Scenes: `plants` grows trees, bushes and flowers of `foliage` from the scene's text, by kinds (`plants kinds="oak 2, birch, fern"`) or by words (`say="autumn birch forest"`), all over the land or round one place. They keep off paths, water, houses and starting places, and their trunks stop people and cars.
- `foliage.Woods`: plants for a land without an end. Any rectangle is planted alone, in any order and on any thread, and fits its neighbours; what is felled or planted by hand stays so. `Forest.follow` shows them, `foliage.Turf.rolling` has grass that goes with the eye. In a kit game `Kit.grows` puts the grass, flowers and stones of a scene's `cover` on ground of your own.
- `terrain`: `mountains x= z= reach= long= angle=` puts one massif where you want it; `flatten over=1` makes a dry pad beside a river; `Map.left_out` and `Recipe.doubts` say when `rivers` give none, and which `catchment` would; `Builder.part(samples)` builds in smaller pieces while somebody plays.
- `town.Town.plots` and `gardens`: the ground of each house, and of each fenced garden.
- Scenes: `terrain facets=4` makes the ground of flat triangles, for low-poly hills. Feet, wheels, water and ways are on the same planes.

### Faster
- A flat game that never opens a 3D scene is smaller: it leaves the shaders of `kit` for one out, `start_tiles` 0.68 instead of 0.76 MB with gzip. A plain build leaves the tool link at home, and every page is 13 KB smaller, for the comments of its scripts stay at home too (`BONES_COMMENTS=1` keeps them). **Most 3D games are larger all the same**: see Known limits.
- **The first picture in a browser waits for less.** Shaders leave out what the first picture does not need: the sun, lamps with shadows, a sky that is the same in every direction, coats, cloth and glass of your own materials that name none. It comes as soon as something needs it, and a running game does not wait for it. A game no longer waits for a `game.pack` that is not there, and `mat.Painter` has its first shaders compiled while the first models are on their way.
- **The second visit starts sooner.** Patterns of textures are kept once and no longer with every model, so nearly all models are worth keeping. And a page whose first picture needs no shadows of lamps no longer begins with a shader that the first visit never made: on a Mac with an M4 a page with a sun and eighty boxes was there after 0.53 s, and is now after 0.08 s.
- In Chrome and Edge on a PC with eight threads or more, what the first picture does without for a moment, such as glass, is made beside what it needs and no longer after it. A room full of panes was whole after 0.97 s and not 1.36, `dogfight` after 3.7 s and not 5.9; the first picture of `dogfight` came 0.15 s later for it (RTX 5080, Windows).
- The pictures of a `.glb` or `.gltf` are decoded apart from the model, on several threads where there are some. The helmet of the glTF example of three.js, five pictures of 2048 px, is whole in a browser after 433 ms where it took 504. Without threads a model that a running game asks for is decoded one picture in a tick, so the game no longer stops for all of them at once.
- `gfx` and `ui` ask for memory of the card when something needs it: a scene without refraction saves up to 22 MB at 1920 x 1080, one without frosted glass 2.8 MB.
- Without a graphics card a native game shows its first picture much sooner: `start_third` after 9 s instead of 21, `start_top` after 8 instead of 13 (SwiftShader, 10 cores, 589 x 331).
- Games that need much memory start sooner in browsers on Windows, and where a page has no threads: the page sets memory aside by the lot, where the game asked for 64 KB at a time. In Edge 159 on Windows the way to 224 MB took 0.7 to 0.8 s and takes 4 ms, to 900 MB 11 to 14 s and takes 0.05 s.
- `dungeon`: a level is made in about half the time.
- **Thousands of different things, each with a mesh of its own, are at full speed almost at once.** Bones looked at each mesh while the game drew, for 2.75 s with 4,000; now it is through within half a second (0.75 ms a picture over the first three seconds instead of 3.0; Chromium, Linux, RTX 5090). Placed by the hundred, single things share their buffers: 90,000 of them asked the browser for 91,494 buffers and now for 1,029, and start after 8.4 s where they took 10.6; on Direct3D 12, where every small buffer takes 64 KB of the card, such a scene took 84 s.
- `mat.Painter` sends only what changed since the picture before: of 100,000 things of three kinds of which few move, 0.01 MB in each picture instead of 8. With thousands of materials their numbers lie together: 4,000 things with a material each take 1.1 to 1.2 ms a picture where they took 1.8 to 2.4 (RTX 5090, Chromium 148).
- A plain loop that pushes thousands of copies, `for x in all { b.push_tinted(id, x.placed(time), x.tint) }`, only writes down where they are, and `upload` packs them, in a browser on several threads. `push_all` also shares out what the game works out for each copy, and stays the fastest way.
- `gfx`: models that have the same mesh and differ in their material alone get their coarser meshes together, for the work of one: nine models of one dancer of 28,000 triangles have theirs after 230 pictures instead of 1,740.
- `gfx`: a lit shader in a browser has lamps, fog, the shadow of clouds and occlusion only where the scene has had them: 2 to 9 % off the scene pass of scenes without them on an RTX 5090, up to 18 % on an M4 with panes of glass. In Chrome and Edge, with WebGPU and a graphics card only; a scene that has all four, as every starter has, gains nothing.
- `gfx`: blended things such as glass read the sun's shadow in one cascade with four looks at fixed places, where up to 32 were taken before, and flat panes are drawn with one call instead of two. The near, soft shadows of `Post.soft_sun` stay as they were.
- `gfx`: a shadow map that would show what it shows already is not drawn again. A page of cascaded shadows takes 0.58 ms of the graphics card instead of 0.91 at 1080p on an NVIDIA GB10; while the camera walks a few pixels at the edge of a far shadow may differ.
- `gfx`: a plain look with one effect of `mat` takes two passes instead of four.
- `mat`: a solid surface of your own that says nothing of `alpha` can no longer drop a pixel, so that Apple's cards leave out what something nearer covers.
- `vfx`: sparks and other round glowing sprites with `soft 0` are drawn by a leaner shader, and effects keep the depth of the last picture only if one of them has `collide scene`.
- `phys`: heaps, stacks and rubble, for contacts are kept while nothing moves. A tick of a settling heap of 5,000 mixed bodies takes 11 ms on one thread where it took 17, and 4.1 on ten where it took 5.2; 4,000 bodies on a triangle mesh 10.5 ms where it took 26; a pyramid of 5,050 boxes 7.8 ms where it took 10.3 (Linux arm64, Cortex-X925).
- `phys`: ragdolls, chains, bridges and everything else on joints. A pile of 160 ragdolls takes 2.9 ms a tick on one thread where it took 4.7, a chain or a bridge half (the same machine). They hold as well as before.
- `phys` in a browser with several threads: contacts and joints were solved on one, however many the page had. In Chrome with four threads 10,780 boxes in many small pyramids take 6.8 ms a tick where they took 15.3, 5,000 bodies in a heap 6.5 where they took 8.7 (Linux arm64). A page without threads takes as long as before.
- **A game in a frame of another site, such as a portal for games, may use several threads**, whatever the site around it sends. It works in Chrome and Edge, from version 137 on a desktop and 146 on Android, and from the second visit on; the game needs no change, and scripts of the portal still load, though without cookies. Until now such a game had one thread. Firefox and Safari know no such way yet, and there it still has one. Not yet tried on a real portal. See `docs/WEB_THREADS.md`.
- `gfx`: `Post.taa` costs less, with nothing to change in a game. The passes of a still room with ambient occlusion and `taa` take 1.3 ms at 1080p instead of 1.8 on an NVIDIA GB10 in Chrome, and `taa` in `start_third` and `start_race` a fifth less than before; where no smoke, rain or glass is in the picture it takes another fifth less and holds 17 MB less at 1080p. A late pass that writes depth, as water does, costs one more copy.
- `kit`: with `taa` the clouds before the scene are drawn only where a cloud can stand before something: `start_race` with `taa` needs 14 % less of the graphics card (3.68 to 3.17 ms at 1080p on a GB10). A game that shows glass or other blended things gains nothing by it.
- `tools/build-web.sh GAME --quick` builds a preview in `build/try/GAME`. It keeps the program across scene edits and skips baking and the second wasm unless asked for threads. Also `--quick` with `bones build`, `screenshot` and `playtest --keys`. For delivery run `tools/build-web.sh GAME`.

### Fixed
- **In a browser a key, button or touch that came while the page still loaded was lost.** The game now hears everything once and in order; what was let go of meanwhile does not stick.
- `kit`: on a slow machine a browser game no longer plays unseen. Until its first picture stands it plays half a second and waits. Not in a game that talks to others, and never for more than 30 s after the last shader was made.
- In Chrome on a Mac a first visit stood still for moments soon after the title, while shaders for later were compiled. They are made one by one now, with rests. The quality changes in a browser only when the shaders for it are there, and in Chrome and Edge a running game no longer stands still when its first lamp with a shadow lights up.
- Browsers: a loop that waits for its file with `app.load_now` no longer hangs the page. Where a loop can never end, the page says so and stops.
- Browsers that have WebGPU but find no graphics card for it: after some seconds the picture froze. The game goes on by WebGL2 now.
- Browsers on Linux with an NVIDIA card: when the graphics process dies before the first picture stood, as driver 620.85 sometimes does, the page loads itself anew, once, in place of "The GPU was reset"; and what keeps the driver from it works at every visit, not only at the first.
- In browsers a shader that a game compiles itself (`rhi.try_shader`, and so every `mat.Painter` shader of a game's own) no longer brings `bad handle: shader … is gone, or never was`.
- **Corrections to the papers of 0.7.0.** In `docs/PERFORMANCE.md` the row of `mesh_batch` on an RTX 5080 said "0.56 with 0.6.0" behind a ratio, and it was milliseconds: 0.7 took 0.44 ms against 0.37 of three.js (0.84 times), 0.6.0 took 0.56 (0.65 times). `engine/rhi/README.md` said that `show_sprites` in three.js shows a picture 0.9 s late on a busy machine, without the browser and the day; it was not seen again in Chrome 159 in a window, where three.js was at most 0.24 s behind in another scene, so the sentence is gone. And "three.js in its fastest way" was too much: three quick ways of r188 were not tried then. With them 500 lamps are level on that card, where the table said 1.10 times, and so are 100,000 copies, where it said 1.23, if a grainier far field is taken in return.
- `dungeon`: the vault over an opening had undersides that were seen from above only, and in mines there were cracks in the corner of a room beside a door.
- `dungeon`: seeds 7919 apart gave levels that began alike.
- Drawings: `frame walk-1` is the frame walk-1, as `frame walk 1` is; it was refused as a calculation. Between two numbers `-` is still minus.
- `sky`: when the sun jumps by more than two degrees from one picture to the next, as in a cut to another hour, the next picture no longer shows clouds of both hours in squares.
- `water`: foam on waves and in rapids breaks into fine bubbles and curved streaks, at the same cost.
- `nav`: no side of a piece of walkable ground cuts more than 0.8 of a voxel into a wall.
- `phys`: a character that walked down a slope along the foot of a bank too steep for it stood still for good. It now follows the foot of the bank.
- `Actions.pressed` and `Actions.released` tell of a key, mouse button, pad button or touch that was let go and pressed again between two ticks, and of a tap that follows another at once: a quick second jump was lost. Recordings keep it. (#6)
- A tap shorter than a tick goes the way of its key: with `-A +D` a very short A moved to the right for one tick. The same for a pad's button, a touch and the wheel.
- `ui`: outlined and glowing text no longer has a faint dark box round every letter, and `TextStyle.outline` goes up to half the size, as thick at every size; beyond a tenth of it large letters used to get a box instead of a rim.
- `rhi`: in a browser, a game that the graphics card cannot draw at the full pace of the screen comes at even steps, and answers sooner. Before, a picture that took one and a half beats of the screen came after one beat and after two by turns. In Chrome on a Mac such a game no longer stops for a picture about once a second.
- `rhi`: in a browser that waits for no screen, as in a benchmark, a game whose pictures took 5 to 7 ms could wait for every second beat of a screen that is not there, and drew half as many for seconds. On a screen nothing changes.
- A machine without a graphics card that needs a second for a picture draws fewer pixels after five pictures instead of eleven.
- `gfx`: a small mesh that is folded through itself, such as the coarsest level of a cloth, is not taken for a closed one any more, and where the processor draws a coarser mesh is asked for itself: both lost sides that one could see.
- `gfx`: the far pictures of a model that is hidden keep its shadow, as the model itself does, and those of a model with `casts: false` cast none. `Batch.add_levels` with far pictures as large as the model's own maps no longer fails with "conflicting usages".
- `phys`, `nav`, `ws`: what two threads write side by side now lies at least 128 bytes apart, as 0.7 did for `gfx` and `sprite`. No time was measured for it.
- A stone or plaster wall with a broken size no longer keeps a build running for ever.
- Model recipes: a material of your own keeps its name in files and for games (`wall` could come out as `plaster_wall`), and one that is made further down in the recipe is reported as that, with its line.
- Model recipes: `bevel=0` on a strap (`pipe … flat=(w,h)`) leaves its edges sharp. On an `edit` line, where it comes too late, `check` and `look` say where to write it.
- Model recipes: `uv=cylinder` goes straight round the axis the part is round about and meets itself at the seam; on a thin ring or a cone it was askew. `grain=y` still names another axis.
- `bones model export` says how many of its triangles are cuts for the baked shade, which `look` does not count, and that the top node is turned by 180 degrees.
- `bones model view RECIPE --save FILE.png` keeps a single picture, as it kept a sheet of many; `look`, `sheet` and `lods` too. It was passed over in silence.
- Pictures of round things from `bones model` no longer show a hard edge where the light ends.
- `gfx`: a material with `skin` keeps its colour texture and its normal map; a scanned head turned white. `gltf`: materials of FBX files keep their names.
- `cast`: a shirt no longer shows between the leather panels over it, the corners of a cloak no longer come out through the hood that lies on it, and a knife or a blade at a belt (`at=on_belt…`) hangs with its point down.
- `cast.described`: a shirt lies under the apron that was named with it, and no coat of the dice comes through it.
- `phys`: tall stacks stand. Towers of 20 and of 50 boxes leaned over and fell within a few seconds when their bodies were not allowed to sleep, and so did five light boxes under one that weighs 100 times as much.
- `World.joint_load`: a motor or spring that was switched off no longer counts with the push it had last.
- `net`: in the second match of a room whose host decides (`Server`, `Client`) guests could hardly steer. What they had said last in the match before was still there, and their first inputs of the new one passed for old: of about 200 the host heard 6. A match now begins without them.
- In a browser a guest who came into a match by the host's press got no mouse until they clicked. Any key but Escape asks for it again.
- **The report of the measuring panel (Ctrl+Alt+C) keeps the page's secrets to itself.** Where a script held the page up, the report told the script's whole address, and for the page's own script that is the page's, with a `BONES_TOKEN` or an invitation in it. What stands behind `?` is left out now. 0.7.0 had it, too: look through reports that you have shown to others.
- `gfx`: `Post.taa` softened and unsettled fine patterns of a single hue, such as gravel, grey cloth or a grating. Standing pictures are up to a third closer to one drawn at twice the size, and flicker less.
- `kit`: with `taa`, or with glass or water in view, outlines before an open sky with clouds are smoother by a hair.
- `bones playtest` said "nothing the player can press completes it" of levers, valves and people who need help. It now turns to the marker, and from other sides too, holds each action up to 4 s and remembers for the next goal what worked. When nothing helps it names what it tried and how to give it a hand. A key that only does something when held is no longer called dead.
- `bones screenshot` and `bones play`: a click, Enter or a gamepad button of your input now presses the buttons of pages that a game draws itself. If the round had ended before, where tools leave out the closing screen, the answer says so.
- A game that ends in `bounds_check in ui:ui.Ui.add` calls its interface in a picture that is not drawn: the tools now say so, and where the calls belong.
- `bones new GAME --idea "…"` names the words that it could not match and says that this is no fault.
- `bones playtest` calls a key dead only when nothing in the game asks for it. A key that works at certain places is a note: the tester did not come there, and a goal with a marker leads it there.
- `CAMERA JUMPS` speaks only of what a player sees and says what else changed in that frame. A hop of a few centimetres is a note.
- `bones check` knows every move of the engine: it called `nod`, `sit`, `sit_down`, `stand_up`, `crouch`, `kneel`, `guard`, `shiver`, `carry`, `pick_up` and `shake_head` missing in `learn_whole`, though they are there and play.
- The pages `guide third`, `first` and `side` name the verbs of a pose by the part that takes them, and the whole poses; `head back` and the like, which the old line seemed to allow, are no verbs.
- `bones test` of a game that has no tests yet says so and shows where a first one goes, instead of "does not compile"; for `--name` with a title that no test has, it lists those there are.
- `bones playtest`, `profile` and `screenshot --web` with a game that has `kit` or `agent` in its `package.blood` but never opens it waited up to ten minutes for an answer. They say at once what is missing; a picture is taken all the same.
- `bones screenshot --web` waits until the shaders on their way are made; `bones screenshot` no longer calls a picture in two colours flat, and says so when a program ends without a picture.
- `Level.open_with`: files that only its edits name are loaded, and so are those of an edit made while the game runs.
- Messages that did not name their cause do now: a box with a side of 0 m; `arm-tree` as a name in a model recipe, where `-` means minus (write `arm_tree`); `bones sound render door.wav`, where the file belongs behind `--save`; a shader file that is not there; a game without letters of its own.
- `app`: an app took every fault of the graphics card out of `rhi.take_error` as soon as its picture was shown, so a test that draws with an app or the kit never saw one. They stay there now.
- `BONES_DRAW=0`: a game that takes models away while it runs stopped with `integer_overflow` after some seconds.
- The measurements of a page (`BONES_PROFILE=1`, Ctrl+Alt+P) named the graphics card although WebGL2 drew. They say "no WebGPU" now.
- `tools/bones` hands `BONES_GPU` on to the game, as the line in the console advises; before, only `tools/shot.sh` did.
- `tools/bones guide` knows more words: `themes`, `menus`, `cloak`, `golem`, `cel`, `plants`, `night`, `endless` and others.
- `page.screenshot` of a page from `visit` or `launch` (`tools/browser.mjs`) shows the game on Linux without a window, too. It was black there, and only `shoot` gave the picture.
- `tools/bones test my_game` said "does not compile" when the compiler lost track of the game's tests while other games were built at the same moment. It asks a second time now.
- Two commands of `tools/bones` that build in one checkout at the same moment cancelled each other ("source was superseded by a newer owner"). The older one waits for the newer now and then has its turn.
- A game that was deleted or written at the moment another one was built stopped that build ("cannot read this file"). It is tried again now.
- A game that stops in a browser says only `unreachable` there. `bones playtest` and `screenshot --web` now add what that means, how to get the file and the line, and what to look at if only the browser stops.

### Known limits
- Most games in 3D are larger than with 0.7: 4 to 7 % more over the line. [Every starter](docs/PERFORMANCE.md#bytes-of-080).
- The first visit in Safari stays slow. In its engine on a Mac mini M4 `start_third` shows its first picture after 12 to 17 s, nearly all of it for making shaders ready, with 0.7.0 as with 0.8. Later visits take 1.0 s.
- `net`: a host who begins the next match in the very moment the last one ends, sooner than word of it reaches a guest, still misses most of what that guest does in it. Show a result or a countdown of a second between matches.
- On Apple's cards a picture of `gfx.parallel` that slides by whole pixels (`Camera.snapped`) is not quite the same picture moved: at the edges of what the view cuts off some points differ, 121 in the picture of the test. It was so in 0.7 too.

## [0.7.0] - 2026-12-26

0.7.0 makes games start sooner and draw faster without a change to them, puts Bones beside three.js scene by scene, and lets your agent find faults in models, cameras and files by itself. Build your game again and it has the first part:

* shaders compile in about half the time, so the first picture of a first visit comes sooner: `starter` after 1.26 instead of 1.49 s, `show_players` after 1.15 instead of 1.36 (Chromium, Linux, RTX 5090), and a plain page with one glTF helmet after 0.53 instead of 0.90;
* the graphics card draws solid things nearest first and leaves out the far sides of closed models: an NVIDIA GB10 has two fifths less work with `start_top`, a sixth less with `start_third`, an eighth less with `start_first`, and as much as before with `starter`;
* many copies of a fine model get their levels of detail by themselves: with 100,000 copies the card has 1.07 instead of 2.88 ms of work for a picture (Chromium, Linux, RTX 5090);
* what is new in the picture, such as a first effect, no longer costs a picture when its shader is ready in time;
* the camera of `kit` no longer jumps to the player's back at a wall: 3 jumps instead of 53 in twelve minutes of random walking through `start_third`;
* in the twelve games of `tools/bones new`, untouched, the card has 6 to 25 % less work in eight, the late picture in the first seconds is gone in four, and the first picture of a first visit comes 4 to 16 % sooner. The thread that draws has more to do in the first 4 seconds of `start_first` (1.53 instead of 1.00 ms), `start_coop` (1.43 instead of 1.07), `start_top` and `start_side` (DGX Spark, Chromium).

New to work with: a whole scene as one file for Blender or three.js (`bones scene export`), promises in model recipes that are measured (`must leg on ground`), models cut open and at any moment of a clip, a check of the shape of files from elsewhere, rock with flat faces, two looks for models that are no toys, a playtester that watches the camera, motion capture from `.bvh` files on every figure, and flat pictures that bend where pins move them.

What it costs:

* `game.wasm` grows, for the solid shapes of models can do more: packed 2 to 5 % in the starters (`start_third` 2.99 → 3.08 MB). `show_sprites` gets 13 % smaller, `show_isle` 2 %. A game that reads a `.bvh` gets 90 KB larger over the line, one with a bent picture 63 KB; one that uses neither 0.4 KB.
* Rounding an edge after a cut takes about 3.4 ms a part instead of 0.9, and hollowing a part with cuts about 21 instead of 0.8. Both used to spoil shapes: of 300 made-up parts with cuts, 15 had holes after rounding and 263 passed through themselves after hollowing; now none does.
* `bones model check` takes about a fifth longer, for it looks for more.
* What the levels of detail take off the card they ask in part of the thread that draws: with 40,000 large things that stand still it needs 0.69 instead of 0.44 ms a picture, the card 0.66 instead of 1.13.
* In a browser the ground turns wet, and a new kind of effect shows, a moment later when this first happens in play.

**Beside three.js** (r188, WebGPU, both drawing the same, three.js in its fastest way). The aim was 1.2 times as many pictures a second in every scene; **it is not reached everywhere**. three.js is ahead:

* on an RTX 5090 under Linux with 4,000 things that each have a material of their own (0.41 times), only in the first seconds; with panes that blend, from some sides (0.74); with 500 moving lamps (0.81); and at times with moving things sent in a plain loop (0.66, later level). Its own small examples are level there in pictures a second, but start sooner (0.19 against 0.28 s for `instance_mesh` and `mesh_batch`), are half as large (0.25 against 0.55 MB), and hold more things at 60 pictures a second: with `mat.Painter` Bones shows a twelfth of its batch, 0.75 times its heads and with `gfx.Batch` 0.86 times its skinned figures;
* on a Mac mini M4 with 200,000 sparks (0.65), with panes that blend (0.87 over a whole circle of the camera), in `show_players` in motion (0.89), and in seven of twelve of its own examples: `postprocessing_ao` smoothed over time (0.53), `meshlets_city` (0.67), `skinning_instancing` (0.67), `shadowmap_csm` (0.70), `loader_gltf` (0.77), `performance_renderbundle` with as many materials (0.89), `instance_mesh` (0.89);
* on an Apple M5 Max with the sparks (0.63), with panes that blend, from some sides (0.65), and in `show_players` (0.92);
* on an RTX 5080 under Windows with 4,000 things of their own in the first three seconds (0.40), with moving things sent in a plain loop (0.72), with panes that blend, from some sides (0.86), in the example `mesh_batch` (0.84), and in the first picture of that and of `shadowmap_csm`. The card has more work with Bones in `meshlets_city`, `postprocessing_ao`, `lights_clustered_city` and `shadowmap_csm`, too; that card hides it (1.04 to 1.39 times as many pictures), an M4 shows it;
* in the memory of the card in four of five games on an RTX 5080 (`show_players` 551 against 326 MB, `show_sprites` 129 against 75), in the start of `show_players` there (at rest after 2.69 against 1.90 s), at the second visit of `show_sprites` (0.27 against 0.20 s), which also sends more (1.28 against 0.90 MB), and in the longest gap of a first visit in three of four games on the M4 and two of five on the RTX 5080.

Bones is ahead, on the RTX 5090 at the moment 20 s after a scene is ready and on the M4 over the whole way of its camera, with 100,000 copies (1.32 and 2.71 times), 20,000 moving things with `Batch.push_all` (1.64, 1.88), 40,000 large things (1.94, 1.75; from some places on the M4 only 0.86), a crowd (1.44, 1.37), 50,000 2D pictures (2.32, 1.16). On the RTX 5080 it is so with the same five (1.23 to 2.43) and in four of three.js's examples (`ocean` 2.11, `lights_clustered_city` 1.31, `generator_city` 1.30, `meshlets_city` 1.23). It is ahead, too, in whole games in motion: in all five on the RTX 5090 (1.22 to 2.6) and on the RTX 5080 (1.47 to 2.96, both on the page), in four on the M4 (about 1.2 to 1.44) and in four on the M5 Max (1.12 to 1.97). We saw these scenes before we changed 0.7; the numbers of 0.6.0 are the untouched first try. `show_worlds`, `show_isle` and `dogfight` send a fourth to a fifth of what three.js sends, and `dogfight` never stands still for more than 0.02 s at a first visit, where three.js does for 0.57. [All of it, the losses first](docs/PERFORMANCE.md#beside-threejs).

[Before and after, with machine and browser](docs/PERFORMANCE.md#070-beside-060).

A game written for 0.6.0 needs no change to build. What may look or behave otherwise stands first.

### Changed
- **How to update your checkout**: `git pull`, then `tools/blood check`. The compiler stays Blood 0.0.23, and no library changed. Coming from an older version, read [how](README.md#updating) and what stands under 0.6.0 first. Then build your game again, for browsers too.
- **Friends who play together must have the same build.** Solids that are made from a model with cuts have other corners now, so a throw or a bump can end differently. If your game uses `rollback`, or bodies made from such models, raise `version` in its `net.RoomDesc` before you put the new build out, and record replays again.
- **Wide `water` in a scene is a sea.** It takes effect by the shorter of its two sides: below 60 m it looks as before; from there swell, breaking crests and surf along the shore come in, and are full from 160 m. From 300 m the water goes on for 3 km in every direction, to the horizon. If a lake of yours is that large and land lies behind it lower than its surface, make it narrower than 300 m on one side.
- Ground with `cover` and no `material` looks grown over between the blades and beyond them. A path stays bare earth. For the old look give the ground a `material`: yours counts as before.
- In a browser the ground turns wet, a roof keeps off the light of the sky, and an effect shows a look that no effect had before, a moment later when this first happens in a running game: the shaders for it are made then, and the picture goes on meanwhile. Natively only a new look makes the picture wait, once. To have it at once, say `rhi.part_gently("wet")` or `rhi.part_gently("roofs")` at the start, or define the effect there.
- **`bones model check` finds more, so a recipe of yours that was sound may now have a `!` line.** It always had the fault, and the model is built as before. `bones preflight` only warns of it.
- `bones assets check` ends with exit code 1 when the shape of a file has a fault, not only its format. If a script of yours counts on the old meaning, take `tools/assets.sh check --format`.
- `bones model look` draws 1120 x 868 pixels instead of 1680 x 1302, about 1,300 instead of 2,900 tokens for an agent that reads it, with as many rays a pixel as before. In 20 recipes, 16 of them with a planted fault, the large picture showed nothing that the small one hid. `--large` gives the old size.
- **13 models of the library look different**, listed under Fixed. A copy in your game stays as it is until you copy it again.
- **Moves from files hold the feet.** With `Cast.learn` and `bones character film WHO --move FILE` a foot that stands in the file stands still on the new body too; before, it slid with the difference between the two pairs of legs. Hips and knees of such a move are up to a few centimetres elsewhere than before, so look at moves that must reach something. `Anim.retargeted` is as it was.
- `gltf.read` gives the lights of a file in `Import.lights`, which was empty before. A game that lights those itself must not do it twice.
- What a game in a worker writes appears once on the console of its page, also for tools that listen over the browser's debugging protocol.
- Shaders of your own: `bones_lamps_crowded`, which no paper named, is gone; `bones_lamps` does its work.
- What an agent reads first comes back in one answer: `packages.md` has two pages of examples beside it, the README of `kit` a second one, [MORE.md](engine/kit/MORE.md). No page of the skill is over 20,000 characters; the suite `docs` sees to it.
- `web.md`, `AGENTS.md` and the skill name `bones playtest NAME --web`, which plays the browser build, and `app.log`, a line of the page's console.
- `gfx`: a frame of your own that ends with `skip_late` no longer copies its depth when nothing is known to read it, and on GPUs that draw tile by tile the depth then stays in the tile. Games of the kit keep the copy, for their particles fall on what the last picture showed. Whatever reads it is noticed by itself, from its first picture on. Only something that comes in the middle of a game and at once wants the depth of the picture before finds that of an older picture, once; set `Frame.keep_depth` for that.
- In a browser the first lamp with a shape, decal, contact shadow or mirror of a running game shows a moment later: its shaders are made while the picture goes on. Natively the picture waits once, as before. Whoever wants it at once has one in the first frame, or says `rhi.part("shaped")`, `"decals"`, `"contact"` or `"mirror"` while loading; `rhi.more()` still joins all of them.
- **For makers of shaders:** a shader of your own that calls `bones_shaped` between `//#more` and `//#end` should call it between `//#shaped` and `//#end` now. `gfx` no longer says `rhi.more()` when the first lamp with a shape comes, so without the change such lamps can be missing on what your shader draws. In the same way `bones_decals` belongs under `//#decals`, `bones_contact` under `//#contact`, and the mirror's functions under `//#mirror`. A shader that only calls `bones_light` needs no change.
- A spot with `inner` that throws no shadow is a plain lamp now. It also lights what only plain lamps light: fog, water, fluids and strands. On surfaces it looks as before but for the edge of its glint on polished metal (by at most 11 of 255 on some 20 pixels in the test).
- `gltf`: a solid material of a glTF file that does not say `doubleSided` is now drawn from the front only, as the format asks and other viewers do. A model with holes, through which one sees the inside of its far wall, loses that wall: set `doubleSided` for that material in the file ("Backface Culling" off in Blender), or write `for i in 0..m.materials.len() { m.materials[i].sides = .Any }` after loading. Packs made before keep both sides until they are made again.

### Added
- **Your scene in other programs**
  - `bones scene export GAME --save level.glb`: the whole scene as one file for Blender, three.js or another engine. Every entity is a node with its name, pivot and parent, in the places of the scene file; doors, cars, pickups, ground and paths are in it, lamps and the sun as lights (KHR_lights_punctual). A model that stands often is there once, and so are equal materials. `--light` takes fewer bytes. It is read back before it is saved, and says what it leaves out: sky, grass, water, people, effects, sounds. Khronos' validator finds no error in a village of 1,543 nodes.
  - In code: `kit.Level.hand_over` gives a game the same, `gltf.Stage` puts any models on a stage and writes them, `gltf.write_lit` writes lights, and `gltf.within_white` fits colours brighter than white into what a file can hold.
- **Models that do what you asked**
  - Promises in recipes: `must seat.top < 0.5`, `must leg on ground`, `must gap(lid,box) > 0.002`, `must open clear`. `bones model look` and `check` measure them on the finished model and say what is, what was wanted and by how much. The model stays the same to the bit, and a game does not judge them. `bones model guide promises` has them all.
  - `bones model check` runs every clip through its whole length and says which part goes into which, how deep and when; hinges, axles and sockets that are sunk into each other at rest are let be. It also names, each with its line or place: pieces that hang in the air while others are held, a bevel wider than its part allows, a cut that touches nothing, a missing height (1 m is taken), a part inside others where nobody sees it, one that lies twice in one place, and one that is folded over or lies inside out.
  - `bones model look --clip "open 0.8"` shows the model at that moment of a clip, `--clip open` twelve moments of it. `--cut x` (or `y`, `z`, `y=0.4`) shows it cut open: what is hollow, how thick walls are, what is inside. Both work with `view` too, and together.
  - One page that is enough to begin: `bones model guide` and `bones sprite guide` without a topic print it, with every word that most models of the library use. An agent reads about 2,300 tokens before its first model where it was 4,900. `guide shapes,changes` prints several topics. Over MCP the tools `model` and `sprite` carry the first half of their page.
  - An error in a recipe ends with a corrected line that was tried: `write: a: cylinder 0.1 2`. It knows slips of the pen, the words of other programs (`radius= fillet= rotate=`), `for` lines, parts used before they are made, and single lines of OpenSCAD, CadQuery, Blender and three.js. All mistakes come in one answer. Your file is never changed. In a tool of yours: `model.mended`.
- **New shapes and looks in recipes**
  - `chips=0.3` on a `blob` breaks flat faces out of it, so that rock looks like rock and not like dough, with fewer triangles; `chips=(0.3,20)` says how many faces. See `bones model guide blobs`. `boulders` of the library has it: 1,976 triangles instead of 3,368.
  - `round=(0.1,6,upright)`, and `bevel=` with the same word, take only the edges that go up, as at a table top, a phone or a tray; `top` and `bottom` take the rim of that side. Without a word it is every edge, as before.
  - Two art styles for models that shall not look like toys: `style art=used` (dark worn wood, dull metal, patchy colour) and `style art=real` (new things in quiet colours). Both take strong colours back and give round shapes their sides by size, with new settings that any style can use: `worn=(edges, patches)`, `tone=(colour, light)` and `within=` metres. They are chosen, not usual: a model without a style is the same byte for byte. A barrel takes 10,444 instead of 7,772 triangles with them.
- **Files from elsewhere**: `bones assets check` judges the shape of a finished file and not only its format, in every kind that comes in: glb, gltf, fbx, obj, stl and ply. It names holes that one looks into, bodies turned inside out, two colours in one plane and a size that is a unit off, each with its place, and notes what hangs in the air, lies twice in one place, is never seen or lies on its back.
- **Motion capture**
  - A `.bvh` file plays on every figure, built from a recipe or loaded from a `.glb`, like any other move. With `kit`: `hero.learn_file(mut k, "dance", "dance.bvh", kit.Take { looped: true })`, then `hero.act("dance")` and `hero.stop()`. Skeletons of the CMU collection, Mixamo and Blender are known; unit, way up, front and frame rate are found out, and a faulty file is told with its line ([how](docs/CHARACTERS.md#a-model-from-elsewhere)).
  - `Hero.learn_file` takes a clip of a `.glb` or `.fbx` as well; `Kit.recorded` and `Kit.take` give a recorded move for anybody else; `Hero.stop` ends a move softly.
  - Without the kit: `Anim.grounded` puts a recording on another body with its feet held, `Anim.part` cuts a stretch out of a clip, `Anim.looping` finds a loop in a recording; `gltf.read_bvh`, and `.bvh` in `read_any`; `cast.learn_on` for a body of which there is only the skeleton.
- **Flat pictures that bend**: `puppet.bent(art, PINS)` puts pins into a picture, a flag, a fish, a plant, one line each, and moves, springs or the game move them. `Player.put` holds a pin to a place, `art.Png` loads the picture, `bones puppet show flag.txt` paints its moves ([how](docs/RECIPES.md#a-picture-that-bends-where-its-pins-move-it)).
- **Playing and testing**
  - `bones playtest` watches the camera and names one that jumps, stands behind a wall or loses its player, each with a picture and a replay; a jump shows the frame before it and its own side by side. Games on `kit` need nothing for it. Others are watched through `agent.view` and `agent.player`, and may tell more with `agent.films`.
  - `bones play` and the link: `camera` in the state, where the camera is and how far from the player.
- **Endings and buttons**
  - `k.ended(title, sentence, won, rows)` closes a round with a sentence that says what happened, without stars; `ui.ending_screen` is the same without the kit.
  - The main button of the title, the pause and the last screen shows the key that takes it, Enter or the gamepad's sign. `Button.main` does it for a button of yours.
  - A table in the guide of [kit](engine/kit/README.md) says what a game has without a line of its own, and how to have it otherwise.
- `bones model export` needs no graphics driver any more: in a fresh checkout it works after `tools/blood pkg fetch`, as `look` and `check` did. What does need it says so, and names `sh tools/fetch-native.sh` instead of a C compiler's error.
- **For shaders and frames of your own**
  - `bones_fog_solid(light, world)` in the opaque pass: the picture of `bones_fog`, and quicker to compile. `bones_fog` stays as it is, and is the right one for glass, water and particles.
  - `bones_far_light`: a shader that lights what is far away in fewer steps shares lamps, rain and decals with `bones_light` ([how](engine/gfx/README.md)).
  - `Batch.expect` asks for the plain scene shader early, so that a browser makes it while the game builds its world. A game with `Kit` has it already.
  - `rhi`: a part of a shader between `//#if WORDS` and `//#end if` is in it only when the shader says one of the words elsewhere; `rhi.part_gently` joins a part while the game runs on. `PipelineDesc.until` names a pipeline that draws in the place of another while a browser still makes that one.
- `bones check NAME` reads the recipes of a game too, in its source and its assets: land, models, people, moves, sounds, effects, materials and scenes. A wrong word is told with file, line and the words that exist. Before, `noise kind=hills` gave flat land and no error.
- `app.mistake(text)`: a line of the log that begins with `mistake:`, for what the author has to mend. `bones screenshot`, `look`, `preflight` and `playtest` repeat such lines with their answers.
- `kit` tells once when a game plays a sound or an effect by a name that it has not given, and when nothing in the words of a sound was understood, which is then a wooden knock.
- `Kit.seed`: the seed for a game's chance, another one at every start and 1 for tools, so that two playtests are the same game. `SEED=4` before the command, or `?SEED=4` in a browser, asks for one.
- [How to drive the pieces](skills/bones/references/drive.md): one whole small game with a land, a hero on it, a page of its own, sky, chance, quality, a stored function and the console, in the order of its calls. The suite `docs` compiles it.
- [Light, water, mist, glow, and shaders of your own](skills/bones/references/pictures.md): the line for each, and two shaders that compile. `web.md` says what a page weighs, beside three.js, and what a browser without WebGPU does and does not draw.
- `rhi`: `Cmd.at_last` draws something behind everything at the end of a pass, and `Pipeline.solid` says what hides it.
- `gfx.Batch.push_all`: pushes thousands of copies that move, shared among the threads of the machine, in a browser as well with `provide { par.Web }`. The picture is that of a loop with `push_tinted`.
- `gfx.Frame.keep_depth`: `scene_depth` is there after every picture. `rhi.Caps.reads_depth` says whether a shader, group, view or copy is known that reads it.
- `gfx.Batch.apart`: natively, too, a shader of its own for what has no textures. It is off there, for the first picture then comes 0.1 to 0.45 s later until the driver has kept that shader.
- `sorting`: `sorting.by(mut list) { a, b => … }` puts a list in order as `sort_by` does, for a twentieth of the code in a browser game.
- `held.picture`: reads a picture with the formats a browser build has in it.
- `geo.Material.sides`: `.Front` draws only the front of a solid part's triangles, also of skinned and bent ones. `mat.Painter.set_sides(material, .Front)` is the same for things of a painter. Both are `.Any` unless somebody says otherwise.
- The suite `webgl2` translates every shader the engine makes in a browser without WebGPU, without a browser and without a graphics card, in half a minute. One that WebGL2 cannot draw is found before any game is built.
- `App.rehearse` and `App.making`: a game with a loading screen of its own draws its world unseen first, so that a browser makes the pipelines while the loading screen still moves.
- `gfx.DepthFirst`: draws with a dear shader of your own light every pixel once, however many walls stand behind each other. The picture is the same; in `show_worlds` the scene pass takes 1.1 instead of 1.5 ms at 3840 x 2160 (RTX 5090).
- `gfx.Frame.sun_casts`: a game without a sun that throws shadows sets it to false and keeps the 64 MB of its shadow maps.

### Faster
Nothing to do for any of it but to build again. Each was measured alone, on the machine named beside it, before all was joined; what is known of the joined version is in [docs/PERFORMANCE.md](docs/PERFORMANCE.md#070-beside-060).

- **Shaders compile in about half the time, in every game.** A lit material takes 25 instead of 66 ms when a browser makes 64 at once, and 0.11 instead of 0.27 s alone; ground, grass and trees 0.13 to 0.21 instead of 0.26 to 0.49 s, sprites of an effect 0.04 instead of 0.15 (Chromium, Linux, RTX 5090, nothing kept). A shader has the light of clear coats, cloth, leaves, skin, hair, rain and roofs only when its material or the scene has them, and nothing twice. The picture is the same.
- **Something new costs no picture any more when it is ready in time.** In a browser the frame after a new shader was left out although its picture had long been shown: 33 instead of 17 ms, right after the first picture and at every new effect or material in play.
- **Many copies of a fine still model** draw faster by themselves: `gfx.Batch` makes coarser meshes of it while the game runs, a little in each frame, and shows them, in the picture and in every shadow map, only where the difference is smaller than a pixel. Files from other programs and models made in play gain as well; `batch.thins = false` refuses it.
- **Solid models are drawn nearest first**, so that a card which paints as it goes lights fewer things that are hidden a moment later. With the next line an NVIDIA GB10 needs two fifths less for `start_top`, a sixth less for `start_third`, an eighth less for `start_first`, and for `starter` as much as before.
- **Models without a hole are drawn without the far sides of their triangles**, by themselves and without a trace in the picture. In `show_players` the card's frame takes a sixth less (NVIDIA GB10). What is open, folded through itself or a mirror image is drawn as before, and so is what the camera stands in.
- **Memory of the card**: the samples of a picture take none on a card that paints in tiles, such as Apple's, while no pass goes on with them: 66 MB less at 1920x1080 by reckoning, in every game in Chrome; nobody has measured it yet. Particles take what they need, not at once what `VfxDesc.particles` allows for: 31 MB less in a game with `kit` that has few of them.
- The blur behind frosted glass is computed in one pass instead of one for each of its up to ten steps. The picture is the same.
- **Models from recipes**
  - A `blob` (creatures, trees, rocks, clouds) is made 3 to 20 times as fast, natively and in browsers, and comes out the same to the bit. `dragon` in a browser's WebAssembly on one thread: 79 instead of 1,534 ms; `boulders`: 16 instead of 66. The thinning out that follows takes as long as before.
  - Cuts take a third to half of the time, and leave fewer triangles: a plate with 8 by 8 round holes has 8,460 instead of 2.8 million and is there in 0.3 s instead of 9.5.
  - Drawings with many corners or holes take a time that grows with their corners and no longer with the cube of them: an outline of 1,600 corners 1.2 ms instead of 1,400, a plate drawn with 100 round holes 3 ms instead of 7,400. Flat faces with holes get wider triangles, so they shade more evenly.
- **`bones model look` and `view`** draw in about half the time, and the picture is the same to the byte on any number of threads: `look chest` 130 instead of 242 ms, `lantern` 118 instead of 244, `robot` 175 instead of 299, `balloon` 230 instead of 332. (The program alone, middle of five, Intel Core Ultra 9 285K, 24 threads, other work beside it; the command `bones` adds 50 to 75 ms.)
- `sky`: the air volume keeps no account of fog until a game first has some. That is a third of its work: 0.16 ms a picture on a plain M4. The picture is the same but for rounding: at most 2 of 255 steps of colour in a clear sky, as an empty fog took a two thousandth of the light. Games need no change; fog that comes while a game runs in a browser may show a few pictures later, as rain does.
- `ui`: the blur behind glass works only where glass is, and a little around it. With the three panels of `show_players` it costs a seventh of what it did, 0.12 ms a picture less on a plain M4 in a browser. What the panels show is the same to the last bit. Games need no change.
- Chrome and Edge: very light pictures take 0.11 to 0.13 ms less, about a fifth: four of five scenes that took under 0.8 ms at 1920x1080 (RTX 5090, Chromium 148, Linux). Heavier ones gain nothing: those that take a millisecond or more, at 1920x1080 or 3840x2160, are as fast as before. One with 24,000 moving copies may take up to 0.1 ms more; that is likely, not proven. Bones asked for an opaque canvas, and there Chrome sets the alpha of every picture to 1 by itself, with a pass and a submit that no counter of a page shows. There the canvas is premultiplied now, with black behind it, and what is seen is the same to the last bit; Safari and Firefox keep the opaque one. Games need no change. Only where a pass of your own leaves alpha below 1 on the screen itself, a page that saves the canvas (`toBlob`) now saves that alpha too: write 1 there.
- Many people, animals or other things that joints bend get coarser meshes by themselves as well, in the picture and in every shadow map: `gfx.Batch.push_skinned` and `push_posed` do it, and a game changes nothing. A coarser mesh keeps the corners that a knee needs to bend.
- `anim.Crowd` ticked by a clock of short ticks, as on a fast screen, no longer poses everybody in every one: those near get at least 100 poses a second, those far away as many as at 60 ticks a second, and all move evenly in between. At 60 ticks a second everything is as it was.
- Every figure that joints bend costs the processor less: `gfx.Batch` writes joints into its buffer in place.
- People of an `anim.Crowd` who only play a clip share its poses. Each is worked out once, stays on the graphics card, and `b.push_skinned(model, place, crowd.skin(i))` finds it there by itself: a game changes nothing. It holds for people further away than half of `CrowdDesc.near` whose clip at least four play, at half its speed or faster. Those near, in a fade or in slow motion are worked out as before, and so is a pose that the game has changed. At most 8 MB of memory for a crowd, and 12 MB each in the batch and on the card; a crowd with one walk takes under 1 MB.
- Browsers: a first visit starts the game while the browser still opens the graphics card, as a second visit did already, and its shaders go to the card before everything else. In Chrome; elsewhere from the second visit on, as before. Games need no change. `BONES_EARLY=0` in the address switches it off.
- Browsers: of the shaders a picture waits for, Chrome gets the longest first.
- Browsers: behind the first picture a game no longer waits for a beat of the screen in Chrome. Its next frame comes about 17 ms earlier.
- `kit`: the shader of the plants of a `cover` takes half as long to make (215 ms and not 440 on an NVIDIA Blackwell card), with the same picture, and a level asks for it as soon as it has read its scene, not when the world stands. The first picture of `start_third` waited for it.
- `terrain`: the eight materials of the ground and its noise are painted by nine small shaders and not by one. A browser makes them side by side, in 0.17 s instead of 0.62 on an NVIDIA Blackwell card, and the first picture of `dogfight` no longer waits for them on a first visit. The materials are the same.
- `gfx`: a game pays only for what its look shows. What `Frame.post` has switched off is neither made nor drawn: no glow without `bloom`, no light meter with a fixed exposure, and without FXAA and sharpening the picture is developed straight into the window. A look with all of it off takes three passes instead of four and two that compute. The picture is the same. Games need no change; one that wants a plain look from the start sets `post` before `Frame.equip`.
- `gfx`: the plain sky is drawn last, only where nothing stands before it. The picture is the same.
- `mat`: `Painter` packs a thing once, when it is pushed, in 80 bytes instead of 112, and puts in order what was pushed together instead of every thing.
- `mat`: in a browser a shader of `Painter` is asked for at once, no longer after the browser has judged it. Until then the checker stood in, and the first picture waited for its shader as well.
- `gfx`: many different solid things that were placed one by one are drawn without their far sides even when one among them is open. Before, that one kept the far sides of all beside it, and nothing was left out until every mesh had been looked through.
- `gfx`: which meshes are closed is known sooner. Balls, boxes, rods and what is put together from them are known at once: six in ten of the closed meshes of the library's recipes, and nearly nine in ten of those of houses and castles. A small mesh among the others takes a third less time.
- Many different meshes in one `gfx.Batch`: meshes share large buffers, and things that stand still for a while are drawn together, so thousands of models with a material each need tens of draw calls and not thousands. Games need no change.
- Thousands of copies of one mesh that move: `gfx.Batch` hands each view a list of the copies in it, so there is one call for a mesh in place of one for each group. Games need no change.
- Games draw faster in a browser without WebGPU that has a graphics card: `start_top` 99 instead of 73 pictures a second, `start_third` 52 instead of 43, `start_side` 90 instead of 79 (Mac mini M4, Chromium 160, 1280x720 at High, without the screen's limit, against a state just after 0.6.0). `start_boat` is as fast as before. With WebGPU `start_third` shows 153 instead of 136 there and the other three as many as before.
- `gfx`: what has no textures is drawn by a shader that knows none; before, the graphics card paid for four pictures that nobody reads. Lighting 400 panes of glass takes 0.73 instead of 0.86 ms, 40000 solid things that stand still 0.19 instead of 0.22 (Chromium, 1920x1080, RTX 5090). The picture is the same. Games need no change: in a browser the shader of before draws until the new one is ready, so no first picture waits for it. Without WebGPU and natively all stays as it was.
- **A scene compiles only the light it has.** Lamps with a shape, decals, contact shadows and mirrors came together with the first of them; now each comes alone, and a soft-edged spot without a shadow needs none. A room with one such spot compiles its shader in 123 instead of 312 ms, and its first picture comes after 0.62 instead of 0.89 s (Chromium, Linux arm64, one NVIDIA GPU, nothing kept, middle of 7). Its picture is the same but for 2 of 255 in single pixels, that of a plain scene to the bit.
- Browsers: a second visit starts the game while the browser still opens the graphics card, which takes a sixth of a second. Pipelines, files and figures come during that wait and not after it. `BONES_EARLY=0` in the address switches it off.
- Browsers: a game carries only the readers of the picture and model formats it has. A small page with one JPEG gets 1.0 MB of `game.wasm` instead of 2.1, one with a plain `.glb` 1.3 instead of 2.3, and `show_sprites` 2.7 instead of 3.2.
- Every browser game is 130 to 300 kB smaller, for the engine sorts its lists with one copy of the code instead of two dozen.
- Imported figures and other fine models: the opaque pass takes a quarter to a third less where far sides are left out (400 skinned figures 1.82 to 1.23 ms, 300 dancers of 28,000 triangles 3.45 to 2.40 ms, 1,000 heads of a painter 0.56 to 0.37 ms; GB10, 1920x1080).
- `vfx`: effects that only add light, as fire, sparks and magic do (`cover 0`), are no longer sorted by distance: light adds up the same in any order. With 200,000 sparks that is 0.18 ms a picture less on a plain M4 in a browser. As soon as something plays that hides or bends what is behind it, everything is sorted again. Games need no change.
- `vfx`: sprites that only add light in one colour (`cover 0`, `ramp 0`) have a small shader of their own, which looks up colour and strength once for each sprite and not for every pixel. With the entry above, a picture with 200,000 sparks takes 3.75 ms on a plain M4 in a browser and not 5.70. The picture is the same, to within one of 255 steps of colour. It is one pipeline more, and only in games that define such an effect. Games need no change.
- `sprite`: many moving pictures cost the processor less by themselves, turned ones above all. The card turns them now, and pictures that differ only in place and angle share the rest of their numbers, so that a third as much goes to the card. 50,000 that fly and turn, all new in every picture, take 0.93 instead of 2.71 ms of the game's thread in a browser, and 841,000 instead of 356,000 fit into a sixtieth of a second (rented RTX 5090, for comparing the sides). Pictures and names stay the same; games need no change.
- `show_worlds` needs 13 % less of the graphics card at 3840 x 2160, 2.71 instead of 3.12 ms, and 67 MB less of its memory.
- `show_worlds` no longer stands still in a browser when the street appears: the longest wait in the first three seconds is 0.10 to 0.14 instead of 0.30 to 0.53 s on a first visit, 0.05 instead of 0.28 to 0.42 on the next (Chromium, Linux, RTX 5090).

### Fixed
- **The camera at walls** (`seq.Rig`, and with it every game on `kit`)
  - It no longer shoots in to the player's back when they run into a wall and along it. The point it looks at slipped into the wall, from where every ray ends at once. In twelve random walks of a minute through `start_third` it jumped 53 times, at worst from 3.5 to 1.9 m in one frame; now 3 times, by half a metre at most.
  - It sets out before a corner, a roof or an edge is in its way instead of when it is, and a post that passes between for a moment no longer jerks it in. It still never stands inside a wall. Games need no change; the rules of a game do not depend on it unless they read `k.view`.
- **Solid shapes in recipes**
  - `bevel=` and `round=` after a cut no longer tear or fold the surface. Where a hole leaves no room for the width it shrinks there and nowhere else. The advice to bevel before every cut is gone.
  - `shell=` after a cut has walls of the asked thickness that do not pass through each other. Where no room is left inside, or the walls cannot be made clean, the line is refused with the reason, instead of giving a solid turned inside out.
  - `cut`, `join` and `common` leave no edge that is used twice and hardly any needle-thin triangles, and no longer fall back to a coarse grid, which melted corners. A result of more than 400,000 faces is an error that says so.
  - A `cut` deep in a thick `blob` with small cells is no longer forgotten; the hole was missing without a word. All `blob` recipes of the library and the starters keep their shape to the bit.
  - Small letters and drawings with fine corners keep a clean rim: it narrows where it would fold over.
- **Library: 13 models look different**, because the new checks and a look at the clips found what their recipes said and nobody saw. `chest` opens its lid outwards, no longer into itself; `traffic_cone` and `buoy` have their white bands, `hammer` the slot in its claw, `ship` all its gun ports, `tree_stump` its mushrooms and moss, `car` its louvres, `shield` its small stars, `tower` its upper roof rings, `submarine` a seat and a wheel behind the glass. The sails of `windmill` are 0.4 m shorter and turn clear of porch and door. `biplane` and `sci_crate` lost what lay double or hidden. Smaller mends: `astronaut` no longer waves its arm through its own chest, and the rim of `bucket` no longer crosses its own wall.
- **People**
  - A figure from a `.glb` or `.fbx` file no longer spreads its chest like a hood when it lifts its arms. The skin under the arm draws in as on the people of Bones. Figures whose arms are pieces of their own stay as they were.
  - A skeleton with a joint `LHipJoint` or `LeftHip` between the hips and a leg of its own had its thighs taken for shins, and left and right swapped.
  - Browser builds keep the paint of people when only a text file of the game asks for it with `look painted`; they came out in one plain colour.
- **What was cut short, by a kill, a full disk or a power cut, can be repeated or taken back.** Thanks to drj613, who found the first five.
  - `realm`: a first start that was cut short left a `server.key` that was none, and every later start ended with "is not a key". Now the next start makes one and runs; the same goes for the copy in a zone's folder, also for one that an older version left there. And a power cut soon after the first start can no longer cost the key that players were already given. If an older version left you an empty `server.key` and no player ever got in, delete it ([#1](https://github.com/spacemandev-git/bones-games-engine/issues/1)).
  - `bones organ remove NAME` that was cut short right after it had moved the organ away: `bones organ undo` then deleted the only copy, with your own changes in it, and said nothing. Now it comes back, wherever `remove` stopped, and an `undo` that finds nothing to take back says so ([#2](https://github.com/spacemandev-git/bones-games-engine/issues/2)).
  - `bones organ undo` that was cut short could not be finished: the next one said that a file "was edited since", and every earlier command was stuck behind it. Now the next `undo` goes on where the first stopped. The same goes for an `add` that was cut short ([#3](https://github.com/spacemandev-git/bones-games-engine/issues/3)).
  - `realm-data export` and `import` say how many records there are only when the new file or folder would survive a power cut: its name was not on the disk yet ([#4](https://github.com/spacemandev-git/bones-games-engine/issues/4)).
  - `realm-data export` that failed left an empty file, and the next one refused because of it. Now the file gets its name when it is whole, and an `import` that failed takes its half folder away too ([#5](https://github.com/spacemandev-git/bones-games-engine/issues/5)).
  - `realm`: a world, a backup and a zone in folders that the server had to make first no longer depend on the disk to remember those folders after a power cut. `tools/realm-zones.sh` leaves no half `realm.key` or map.
  - `bones organ new`, `bones organ demo` and `bones graft new` leave no half organ, demo or graft that keeps the name.
  - `bones scene undo` and `redo` that were cut short after they had changed the file are finished by the next one, instead of saying that somebody else changed it.
- `bones screenshot` and its relatives show the lines that name the cause of a shader error, not only "Validation Error".
- `bones playtest` says when a goal cannot be reached because it lies under the ground, and which command lifts it.
- `bones assets check` no longer refuses every good .obj, .stl and .ply with "not a glTF".
- `bones model export`: a bright picture under dark vertex colours lost its light parts to white. The vertex colours take now what the picture has no room for.
- `mixer`: "fanfare", "victory", "click", "tick", "beep", "hover", "confirm", "error", "rumble" and "squish" gave a wooden knock. Five starters asked for a fanfare. "thud", "thump" and "bump" are understood as the knock that they are.
- Without WebGPU every game with a wide land (`kit.Country`, `terrain.View`) ended with "This game needs WebGPU", since its ground is painted by nine shaders. They are shaders that WebGL2 has a way for again.
- `launch(true)` of `tools/browser.mjs`, a browser with WebGL2 instead of WebGPU, asks for NVIDIA's own driver on Linux: Mesa's, which draws with the processor, was found first.
- Browsers on Linux with an NVIDIA card: a game no longer ends with "The GPU was reset" while it starts. Two shaders at once in a browser that had made none could crash the driver (620.85); it now gets one small one first, which takes about 10 ms. A card whose maker the browser does not name gets it, too.
- Browsers: a game that began before the graphics card was there, and then got none, plays through WebGL2 without errors.
- `seq`: a camera that saw a thin thing coming, such as a lamp post after a quick turn of the mouse, could hop almost a metre nearer in one frame. It keeps to its limit now.
- `bones playtest` came to grief at a place where one has to wait: it jumped too early for a ferry, went back and jumped too early again, without end. It now stands still a little longer each time. Nor does it follow the way to the goal before for a moment.
- `gfx`: windows, softboxes and tubes (`Light.form` other than `.Lamp`) no longer draw stripes into the soft edges of the shadows they throw. Each pixel searched for what stands in the way in a direction of its own, so neighbours found different things. The shadows lie where they did, their edges are even, and they cost no more. Games need no change.
- `bones profile GAME --web`: on Apple's cards the verdict named the pass that waited, mostly `final`, and not the one that took the time. It now names the pass by its own time. The rows of the report are as before.
- `gfx`: `Batch.push_all` with several threads could be a sixth of a millisecond slower for 20,000 copies in one build than in another with the same code: the counters of two threads lay in one line of memory, or did not, by where the list of them happened to begin. They are kept apart now, and it is as fast at each of five places tried, with 16,000, 20,480 and 24,000 copies (RTX 5090, Linux, four threads). Games need no change.
- `sprite`: the threads of `Batch.put_all` are kept apart in the same way, as a precaution: 50,000 pictures took 0.41 ms before and after.
- `nav`: walkable ground no longer runs straight through a wall. Where the outline of a piece of ground began in the middle of a side, that side could be drawn across whatever lay between, and `path` led walkers into a wall or a door post. Any mesh could have it; bake again.
- `nav`: some ways were many times too long: 1,100 m where 130 would do, on rough land about one way in eight. Where a way turned at a corner that two tiles share, the last bit of its place could differ, and from there on the search took every detour for a straight line. Flow fields use the same code and are mended too.
- `nav`: somebody who started exactly on the border of two tiles sometimes went to the end of it and back first: 27 m for 6. One start in fifty on such a border.
- In browsers that start a game before the graphics card is there, a shader that a game compiles itself (`rhi.try_shader`, and so every `mat.Painter` shader of a game's own) no longer brings `bad handle: shader … is gone, or never was`. The picture was right.
- `ui_demo`: a page of it opens by address in a browser again, `?UI_PAGE=pads`. The old name `BONES_PAGE` is what a page in a browser says its own address with.
- Tools: the check of gamepads in a browser, `tools/test/pads.mjs`, is a suite of its own now, `tools/test.sh pads`. It presses for some pictures and not for a time, so a busy machine no longer makes it fail.
- With `Environment.mirror` the picture went black on Medium and Low when nothing in view needed a second pass: the scene ended in the very picture its surfaces mirrored.
- `Batch.repaint` with corners that lie elsewhere: a closed thing that got a hole by it was still drawn without the far sides of its triangles.
- Browser builds: a parameter of a game's own shader (`mat.Painter`, `mat.Screen`) keeps the range, the default and the colour mark written behind it. Before, the build took them out with the other comments, and every value was held between 0 and 1 without a word: a sun stood elsewhere, and the ready looks drew other steps and lines than natively.
- `foliage` in browsers without WebGPU: a tree that changes over from one level of detail to the next no longer lets the sky through. Both levels filled the same samples of a pixel, and the others stayed empty; now each pixel belongs to one of the two.
- Pictures, sheets and recorded moves that are not there kept one of the 255 places for open files for ever: a game that asked for a missing one again and again could at last read nothing more, no sound and no level either.
- `water`: a sea with a seed above 33,554,431 stopped the game with `integer_overflow`. Every seed is a sea now; smaller ones give the same sea as before.
- `bones screenshot GAME --web` (and `--at` with several pictures) of a game without `engine/agent` no longer waits two minutes and fails. A page counts the pictures it has shown, and the first frames of a game run ahead of its picture: a game of 60 frames ended at 45 pictures, and the tool waited for the 61st.
- `town` in a browser without WebGPU: the game no longer ends with "This game needs WebGPU" when a house goes over from one level of detail to the next.
- `fluid.Coat` in a browser without WebGPU: it is left out, with a line in the log, as the rest of `fluid` is. Before, a game that drew one ended.
- A browser without WebGPU: the game no longer ends once 1023 shaders have been translated in one visit. `show_worlds` needs 148; a game that makes new shaders all the time could get there.

### Known limits
- A game that shows thousands of different models at once is slow for its first seconds, for Bones looks at each of them once. With 4,000 of them an RTX 5080 took 3.8 ms a picture for three seconds, where three.js took 1.5; after that 0.83 against 1.47 (Chromium, Windows). Many copies of a few models do not have this.
- Recorded runs and partners in `rollback` do not agree between a build of 0.5 and one of 0.6.0 or 0.7.0: since Blood 0.0.23 `math.Vec3.length` adds its squares more exactly, and the last digits differ. Record again, and let friends play with the same build. 0.6.0 and 0.7.0 work lengths out alike; what goes another way between those two are bodies made from models with cuts, see Changed.
- The camera of `kit` can still hop by up to half a metre where a thin post or a corner comes between it and the player.
- `bones scene export` leaves out sky, grass, water, people, effects and sounds.
- Motion capture: while somebody turns on one foot, that foot can slide for moments, by up to 20 cm a second. Fingers one by one, faces, two people who touch and stairs are left out; feet are held on level ground only.
- A picture with pins gets slimmer at the shoulders when arms are raised far.
- Recipes: an edge without any room for its `round=` or `bevel=` stays sharp without a word, and `round=` on a `rock` does nothing. Twelve recipes of the library have small folds that `bones model check` does not name. `shell=` refuses a part that it cannot make clean, one of 300 made-up ones.
- `start_third` is slower at the start on a computer without a graphics card: about 3 instead of 4 pictures a second in the first twelve seconds of play. After twenty it shows 4.3 instead of 4.7. Its first picture comes 2 to 3 s sooner there (Mac mini M4, Chromium 160, 1280x720, against a state just after 0.6.0). The cause is not known yet.

## [0.6.0] - 2026-12-25

0.6.0 makes games start sooner and run faster without a change to them, shows them in browsers without WebGPU too, and gives you more to make them with. Build your game again and it has the first part:

* in a browser the first picture comes sooner in eleven of the twelve games that `tools/bones new` makes for one machine, by 4 to 35 % at a second visit, and on a first visit in all twelve (Chromium, Linux). In Edge on Windows nine of ten games start as soon or sooner at a first visit, and at the second `start_side` takes 0.7 instead of 2.1 s, `start_race` 0.9 instead of 2.6;
* what a game works out at its start is kept in the browser for the next visit: with it `start_flight` shows its first picture after 0.95 instead of 2.6 s on one thread, and after 0.78 instead of 1.56 on several;
* eight of the twelve need less of the graphics card, by 3 to 17 %, and nine less of the thread that draws, by 2 to 40 %;
* people and models that come during play stop the game for a shorter time, or not at all;
* forests, seas, landscapes and voxels show without WebGPU, and even without a graphics card, slowly;
* a game that cannot draw every picture of a screen of 120 Hz or more shows each one equally long.

New to work with: a game of your own from an empty beginning (`bones new NAME --kind third --empty`), a plan from an idea in your own words (`bones guide "…"`), what a package offers in one page (`bones api kit`), ground that is not bare, letters with a character, models thought up while the game runs, cards and icons from text, art styles, and models whose parts keep their names in other programs.

What it costs:

* Of the fifteen starters, ten are 0.5 to 2.9 % larger over the line, `start_blocks` is as large as before, and `start_tiles`, `start_flight`, `start_boat` and `start_race` are 4 to 8 % smaller.
* The thread that draws needs 0.03 to 0.18 ms a frame more in `start_blocks`, `start_top` and `start_coop`, and the graphics card 0.03 to 0.12 ms more in `start_first`, `start_third` and `start_flight`: little enough to be chance in most of them.
* What is kept for the next visit brings `starter` its first picture about 0.06 s later there, though all of it stands 0.1 to 0.2 s sooner.
* `start_world` still stops for 0.15 s when its first people come; it was 0.28.
* On Windows `start_world` shows its first picture later at a first visit, after 3.8 instead of 3.4 s (Edge, RTX 5080); of ten games there it is the only one that does. Its scene has plants on the ground and paths of stones now; with the old scene it is 0.6 s sooner than 0.5.0, so a game that you have already does not pay for this.
* In Firefox 3D games show themselves 5 to 12 s sooner on Windows, but the shaders that are left are compiled while they run: `start_blocks`, `dogfight` and `show_players` halt there for up to 0.9 to 3.4 s once, where it was 0.1 to 0.4.
* Grass on the ground of new games is not free: `start_third` with it takes 4.5 instead of 4.2 ms of the graphics card. Games you have already get it only when you ask for it.

[All of it, before and after, with machine and browser](docs/PERFORMANCE.md#060-beside-050).

A game written for 0.5.0 needs no change, but for the rare cases that the new Blood refuses. They stand first, with how to update and what comes out differently.

### Changed
- **How to update your checkout**, in this order: `git pull`, `tools/blood pkg fetch`, `tools/blood check`. Coming from 0.4 or older, run `sh tools/fetch-native.sh` after the first. Then build your game again, for browsers too.
- This version is made for Blood 0.0.23, which comes by itself. A project in a folder of its own: `blood toolchain use 0.0.23` there, then `blood pkg lock` and `blood pkg fetch`.
  - ``no method `.look` on `art.Shelf` ``, or a function called ambiguous: your game uses a package that its `package.blood` does not name. Add it to `deps`, or to `test_deps` if only tests use it.
  - A `mut` argument must be a place now: give the result of a call a name with `let` first.
  - A file of a package needs its line `namespace NAME`.
  - `a.lerp(b, t)` still works, but takes many times as long as before, for a `math.Vec3` about 40 times, and its last bits are others. `a.mix(b, t)` of `geo` is quick and gives the bits of the old `lerp`, for `f32`, `Vec2`, `Vec3` and `Vec4`: write it where you blend thousands of values a frame.
  - Blood keeps its work in `~/.cache/blood` now, not in `.blood` of the checkout. The old `.blood` can go. If you set `BLOOD_DB`, let it point outside the checkout.
  - An error that leaves `main` prints only the name of its type. Print what you want to read yourself.
- **The same play no longer gives the same bits as in 0.5.0**: Blood works out lengths a little otherwise, walkers of `nav` take slightly other ways, broken bricks come to rest. A replay recorded with 0.5.0 can end differently: record it again. If friends play your game together, above all with `rollback`, raise `version` in its `net.RoomDesc` before you put the new build out. Then whoever still has the old one is told so and does not drift apart from the others.
- **Publish the folder `fonts/` with a browser game**, all that `tools/build-web.sh` writes, as `tools/pack.sh` does. The letters with serifs and the heavy ones, of the themes Parchment and Redline, lie there now unless your game names them, and are fetched when they are first drawn.
- **Comments leave the shaders of a browser build**, your own too. Lines and columns in messages stay. A comment that your code looks for, as in `wgsl.replace("// my glow", …)`, stays as well; `BONES_COMMENTS=1 tools/build-web.sh GAME` keeps all of them.
- **Pictures of models from above and below are turned by half.** `bones model view --view top`, `--view bottom` and the sheet of `bones model look` now show a model straight and without perspective, from above with north (-Z) up like a map. Sprites and icons that you made with `--view top` or `bottom` stay as they are until you make them again; then they come out turned. `--view "0 89.9"` gives the old top, `--view "0 -89.9"` the old bottom.
- **Flat clear glass** (`transmission` with `rough` up to 0.05, no normal or ORM map, thin for its width or hollow) shows what is behind it exactly, without the shift and the blur of a pixel or two that it had. For the old look give it a `rough` above 0.05.
- **Levels of detail of models made from parts look different**: rims, rings, bars and roof tiles stay whole where they used to break. A level has 1 to 2 % more triangles at a share of 0.4 to 0.32 and 8 to 10 % at 0.15 to 0.05, and `model.lods` takes 1.2 to 2 times as long. Full models and imported meshes are as before, and so are files that you exported, until you export them again. The old levels in code: `for g in mut m.meshes { g.pieces = [] }` before `model.lods(m, …)`.
- In recipes `#` and eight hexadecimal digits are a colour with its opacity, `#c0304080`; the rest of the line was dropped without a word before. `if` takes `no`, `off` and `false` as no; every word counted as yes.
- `bones model check` is short: one entry for a fault however many copies of it there are, with your line and what to add to it. `--long` has every copy, `--lods "0.3,0.1"` what each part costs.
- `bones model export` writes a node for each part and group instead of one mesh for each material. For fewer meshes to draw take `--joined`, or `--light` for a file that a game loads.
- `mixer`: `add_recipe`, `add_recipes` and `play_music` return at once, and the sounds are made behind the pictures. One that is played before it is made comes a moment later. Tests, films, `render` and `record` play everything on time, as before.
- `bones guide --idea` answers with a plan when the idea is about a game, and `bones new --idea` knows more words, so it may take another starter than before. `--kind` still wins.
- A build that fails takes the old program or `game.wasm` away, so that nobody plays the old one by mistake.
- `AGENTS.md` and the skill are short and for makers now. The rules for work on the engine are in `docs/ENGINE.md`: point your notes and prompts there if they name a section of `AGENTS.md`.

### Added
- **To begin and to look up**
  - `bones new NAME --kind KIND --empty`, for every kind: a player, a camera, menus, a counter, an ending, a sound and a test, and nothing of another game. The main file has 90 to 170 lines, and the first ten say where your rules go. Without `--empty` you get the whole small game, as before.
  - `bones guide "a game idea in your own words"`: a plan on one page, with the starter to take, the calls for each thing the idea asks for, what the engine has nothing ready for, and the order of work. It works offline, by lists of words, and names those it does not know. It also takes a question (`bones guide how do I make a door`) or the title of a recipe.
  - `bones api kit` lists what a package offers, with fields, defaults and a line on each. `bones api kit.KitDesc Ui.title_screen` tells some in full, `bones api --find save the game` finds a name by what it does.
  - `bones check GAME` checks one game with what it uses. `App.log`, as in `g.k.app.log("hit $n")`, writes a line from any function that has the game as `mut`, without `needs`.
  - Some 110 fields that had to be looked up in the source say what they mean and in which unit. The skill's page about Blood begins with what differs from Rust, Swift and TypeScript.
- **Levels and titles that look finished.** The starters and `bones new --empty` have these words. A game you have already looks as before until you write them.
  - `cover meadow` beside `terrain` in a scene grows grass that bends in the wind and round whoever walks through it, with flowers, ferns and small stones, in the colours of the ground; also `grass`, `lawn`, `dry`, `forest`, `sand`, `snow`, `stones`. Nothing grows on paths, in water, under things or on steep ground. It grows without WebGPU too.
  - `path points=… width=2 of=stones`, or `cobbles` or `planks`: a path one can see.
  - `vary` beside `terrain` gives every copy of a plant or rock its own size, turn, lean and tint, with its collision. Other models differ in tint only, for a fence has to fit.
  - `letters: "comic"` in `KitDesc` puts titles and counters in a display face. Eight come with the engine, one for each theme and art style: `comic`, `paper`, `block`, `stencil`, `carved`, `racing`, `bubble`, `future`; your own font works too. A build carries only the one it names (21 to 55 KB). Without the kit it is `u.wear("comic")`.
- **Models thought up while the game runs**
  - `k.model(RECIPE, "seed=7")`: a sword for every chest, a creature, a house, and no picture is late for it. Its number is there at once and can be shown and placed. The model is made over the next frames, in an eighth of each at most: seen as soon as its shape is there, shaded some frames later, and then the same to the bit as from `build_text` and `finish`. `k.batch.remove(id)` stops the work for one that nobody wants any more. With a last argument, such as 16 corners, `k.models.hulls(k.batch, id)` gives the solids for its body.
  - Without the kit: package `live`, or `model.Making` for one model step by step. `cast.Job.far_first`, `sketch` and `near` do it for people.
  - `par.Later` with `par.Share` spreads any long work of yours over frames, one share of a frame for all of it; in a kit that is `k.spare`. It works in a browser with one thread.
- **Without WebGPU**
  - Forests, seas, landscapes, voxels, clusters of triangles (`vgeo`) and materials from recipes (`mat`) show through WebGL2. All starters play there; `start_race`, `start_boat` and `start_flight` refused before. Grass of `foliage`, `fluid`, bounced light (`gi`) and particles are left out, and a line in the log that begins "without WebGPU" names each; a game that had them used to stop.
  - A computer without a graphics card, as in containers and test browsers, gets a smaller picture, plainer light and coarser distant models by itself: Bones measures how fast it draws. 3D starters show 3 to 14 pictures a second there instead of about 1, and the first after 8 to 22 seconds instead of 22 to 47 (Apple M4, Chromium).
  - `?gpu=webgl2` or `?gpu=software` in the address, `BONES_GPU=webgl2` or `software` natively: your game as such a machine shows it. `node tools/web-paths.mjs GAME` measures all three ways.
- **For the next visit**: `app.recall(key)` and `app.keep(key, x, ms)` keep in the browser what your game took long to make; `@derive(kept.Data)` turns a struct or enum into bytes and back. [How](engine/kept/README.md#the-next-visit). `cast.make_once` is `cast.make` with that. In files of your own: `kept.Shelf`, results under a key of all that they were made from.
- **Pictures from text**
  - `bones sprite draw RECIPE` makes cards, badges and icons, one transparent picture or a sheet of named frames. `bones sprite guide` teaches the language, with 52 playing cards as the example. In code: package `draw`, without a graphics card.
  - `bones sprite pack … --with static`: every picture is a still under its own name, so `ruby-1` and `ruby-3` are two cards and not a clip. `pack` makes a sheet wider before it is higher than 8192 pixels, and `check` names pages that some graphics cards refuse.
  - `ui.Painter.picture` gives a canvas as a picture with a clear ground.
- **One look for all of it**: art styles, a small text file for drawings and models alike. `low-poly`, `comic-ink` and `cut-paper` come with the engine; `bones style guide` shows how to write your own. `style art=comic-ink` in a recipe, `--style NAME` on the command line, or a line in `games/NAME/assets/styles.txt` for a whole game. Without a style everything looks as before.
- **Models**
  - `bones model export` keeps the names of parts, groups and materials, and the place where each part turns (`pivot=`), for Blender, three.js and other programs. `--list` prints them, `--light` makes a file about 40 % smaller for a game.
  - Recipes: `use parts/crest.txt` takes shapes, settings and materials from another file. `print=king.png face=front` puts a picture on a side. `stack` and `blocks` build in layers and in blocks. `keep` holds a part whole in levels of detail. Settings can be words and colours, not only numbers. `style curve=0.002` gives each round shape the sides that it needs. `bones model guide` teaches them.
  - Many from one recipe: `--variants LIST` on `bones model view`, `export`, `check` and `bones sprite draw`, one line for each colour, size or print.
  - `bones model view`: several views in one sheet, `--transparent`, `--size 38`, `--base 38` for pieces on a board, `--ink "steps=3 line=3"` for ink on flat colour. `--draft` gives a rougher picture in 0.2 to 0.4 s instead of 0.6 to 0.9.
  - In code: `model.read_recipe` and `build_files`, `model.View { flat: true }`, `Bake { apart: true }`, `model.cost`, `art.variants`; `bones api model` has the rest. `phys.World.grown` makes a convex hull larger without working it out again.
- **For games with a frame of their own**
  - `gfx.Frame.bare` and `equip`, also for `vfx.Vfx` and `kit.Pools`: `new` in two steps, for a game that brings its own sky or may never play an effect.
  - `gfx.Frame.seam`, `rejoins`, `rejoin` and `recalls`: a frame in which nothing reads the finished scene can end in one pass. `rhi.Caps.reads_scene` says whether one of your shaders does. In a kit, `Kit.sheer(c)` says that what you drew between `clear_things` and `close_scene` reads nothing of it; `voxel.View.looks_through(c)` tells whether water of a block world is in view, which does.
  - `geo.Mesh.heaps`, `geo.heaps` and `gfx.View.rows`: draw only the parts of a large mesh that a view sees. `gfx.View.holds` says whether it holds a ball wholly, partly or not at all.
  - `gfx.Batch.reserve` and `fill`: a number for a model that comes later. `gfx.Frame.shadow_mb`: how many MB the shadow maps hold now.

### Faster
Nothing to do for any of it but to build again. Times are of the machine named beside them; each was measured alone, before all was joined. What is known of the joined version is in [docs/PERFORMANCE.md](docs/PERFORMANCE.md#060-beside-050).

- **The second visit in a browser**
  - People, land (`kit.land_from`), models built from recipes, ground materials and walkable meshes of `kit` and `stage` are not made again, as far as making them takes longer than bringing them back. The picture is the same. On one thread `start_third` shows its first picture after 0.70 instead of 1.15 s, `start_world` after 0.64 instead of 1.10 (Linux, RTX 5090, Chromium 148). A new build of your game makes everything anew; a private window or a full disk only means that nothing is kept. `BONES_KEPT=0` in the address switches it off.
  - Chrome keeps the compiled game from one visit to the next, on the site and in every release that `tools/pack.sh` makes: `show_players` shows its first picture 0.1 s sooner (0.5.0, Linux, RTX 5090, Chrome 148).
- **Every start in a browser**
  - The page asks for the game's file at once, beside `host.js`: 0.08 s sooner on a first visit at 50 Mbit/s.
  - Firefox makes shaders one after the other, so there a game now makes first what it draws with. `start_blocks` shows its first picture after 5.0 instead of 6.8 s on a first visit, `starter` after 6.1 instead of 6.7, `dogfight` after 6.2 instead of 8.7 (Linux, RTX 5090, Firefox 162). The price: what appears for the first time in play holds up the picture while its shaders are made, in `dogfight` for up to 0.35 s.
  - A 2D game on the kit no longer compiles what draws 3D scenes, effects and ponds: 10 pipelines instead of 66 in `start_tiles`. It counts for games that open no scene in any of their files.
  - Each pipeline gets only the part of its shader that it needs, equal ones are made once, and the shaders of sky noises, effects, near rock and snow compile in 10 to 80 % less time.
  - Sounds are made after the first picture, not before it. A level with model recipes brings along what takes longest to work out: the build writes it beside the scene, and `BONES_BAKE=0` leaves it out.
  - The build writes addresses no longer than they have to be, which takes 3 to 4 % off the file, and leaves out comments of shaders, letters and art styles that no file of the game names.
- **People and models during play**
  - A character is made sooner, by `Kit.actor`, in `npc` blocks and wherever else, to the same last bit: what was worked out again for every point and every person is worked out once.
  - Somebody who comes while the game runs is there at once in the shape for the middle distance; the one for close up takes its place a moment later. The longest stop of `start_world` in play went from 283 to 150 ms, that of `start_party` from 117 to 83 (DGX Spark, Chrome). Without a window, in films and for tools everything is made at once, as before, and so are people in `look painted`.
  - `Stage.build` during play makes its model over several frames. In a game that thinks up swords and creatures the longest frame falls from about 175 ms to between 12 and 24 (one thread, Chromium, Linux, RTX 5090). A recipe that comes into a scene while you edit it stands there at once and gets its shade in the frames after.
  - The solids around models for physics are worked out sooner, to the same last bit.
- **Every frame**
  - Large models are drawn in parts, only those that the camera, the sun's shadows and the lamps see: a ground, a house, a level in one mesh. A game of small models gains little. While the camera turns in a browser, the thread that draws can need up to 0.14 ms more.
  - A picture without water, frosted or bent glass, heat, marks on the ground or clouds before things is drawn in one pass instead of two. Flat clear glass and glass blocks no longer stand in the way of that: `start_blocks` with glass blocks built takes 6.8 instead of 7.2 ms from picture to picture (Mac mini, M4, Chrome, 1920x1080).
  - Particles, clouds, the clear sky and lights cost nothing while there are none, nobody sees them or nothing about them changed.
  - Near ground (`ViewDesc.fine`) takes 14 to 19 % less of the graphics card in the opaque pass.
  - Before the first click, when a browser lets nobody hear, hardly any sound is mixed. After it a mix costs less, with the same bits.
- **`app.Quality`** no longer leaves cards that slow down when idle, as Apple's do, on Medium: after some calm seconds it tries a better picture, and goes back in one step if pictures come late. In the first seconds it climbs in fewer steps, and does not judge a game while its shaders are still being made.
- **Memory**: shadow maps and the 16 MB sheet for the interface's pictures are made when a game first needs them, so a 2D game holds none. A person of `kit` no longer carries a copy of their triangles and pictures, 2 MB each.
- **Tools**: `bones` builds nothing again after a checkout or merge that left the text as it was; a small game for the browser is ready in 0.1 instead of 2.2 s. The shade of recipes is worked out sooner, and exported files are smaller with nothing lost.

### Fixed
- Screens of 120 Hz and more: a game that cannot draw every picture there showed one for 8 ms and the next for 17. Now each stands equally long, 60 a second at 120 Hz, 72 at 144, 82 at 165, in browsers and in windows. A move to a slower screen no longer costs quality.
- `start_blocks`: on a screen of more than 60 Hz many presses of 1 to 9 and turns of the wheel went unheard. In a game you made from it, move the lines that read `g.k.app.input` out of `step` into a function that `frame` calls once, as `Game.choose` does now: `k.app.input` knows a press for one picture, and not every picture has a tick. `k.actions` was never concerned.
- `app.Quality` stayed for ever where a full card was late with one picture in twenty; now it draws fewer pixels there.
- Firefox now and then never comes back when a worker starts another. A game with several threads then stood still for 50 seconds at its start; now the page starts the game itself after five. A game that talks to others while nobody sees its page could stop for good; the page starts that small worker now.
- A web server that calls `game.wasm` something else than `application/wasm` no longer keeps the game from starting. One that has no such file is told by name.
- In a browser with a slow graphics card, a game ran up to 200 frames ahead of its first picture, and the picture stood still while the card drew them all. Now it is 20 at the most.
- `nav`: a walker of a `Crowd` could stand at a doorpost for ever. In 34 of 90 made-up yards with two doors at least one of 40 never came through; now all do.
- `cloth.Rubble`: in one of six broken walls a brick rocked for ever and kept being computed. Bricks lie still now. `Rubble.load` still takes snapshots of 0.5.0.
- Glass blocks show other glass blocks and water behind them, which vanished before. No bright outlines any more where a dark edge lies behind coloured flat glass.
- `gfx`: a shader in the scene without `bones_weigh` was too bright in the first picture that it came into. Smoke before leaves and hair is as bright as before a wall, where a scene has such a shader.
- `terrain`: in Firefox on Windows (seen with Firefox 150) a game that paints its ground when it starts, such as `dogfight`, had black land under a black sky. The shader that paints the materials compiles there now.
- `foliage`: a forest without plants, as on dunes or the moon, gives no errors of the graphics card.
- Recipes: a blob with small cells could come out too large, with surfaces inside that nobody sees. No recipe of the library or the starters changes. `tree_stump` in the library has its bark up the trunk, not sideways round it.
- `bones model export`: parts whose paint or wear is brighter than their finish came out too dark or washed out in the file.
- `bones model check` no longer calls a model sound when more parts hang in the air than stand, tells when two lines give a part the same name, and does not take a `card` for a car. `bones preflight` fails on a recipe that cannot be built. `bones assets use` copies what a model uses as well.
- `ui.Painter.draw`: a ground with alpha, such as `ui.CLEAR`, was painted opaque.
- `bones record` takes games that show several views in one picture (split screen, a mirror, a further camera), as `start_split` does: `rgb` as it stands on the screen, without the interface. Other layers are of one view, and are refused with the reason. Every such recording was thrown away before.
- `bones playtest` drives boats and other vehicles as a person would: it backs off a shore, keeps way on beside a marker and tries again when it lost at the wheel. In rounds of `start_boat` that began a little later it won 3 of 19 before and 35 of 38 now.
- `tools/bench-loading.mjs` sees a game that runs in its worker, and `--cpu` slows the game itself.
- `tools/blood` lets Blood's cache grow to 40 GB instead of 10 (`BLOOD_CACHE_MAX_GB` is yours to set). Above its limit Blood deletes libraries that a project still needs, and then nothing builds until `tools/blood pkg fetch`.
- Windows:
  - `BONES_BACKEND=dx12` no longer starts a game in which things are missing: where Direct3D 12 cannot make the engine's shaders, the game says so and uses Vulkan.
  - A game sees two edits of a file within one second as two.
  - A relay or another server made with `ws` hears the last words of a player who hangs up.
  - A server made with `ws` that lets the system pick its port finds one where Hyper-V or WSL keep hundreds of ports for themselves.
  - `bones sprite`, `bones model` and the other tools for assets save their files; every `--save` was refused.

### Known limits
- Without a graphics card only 2D games come near 30 pictures a second (`start_tiles`). The 3D starters do not, whatever is left out: houses, trees and people have too many small triangles for a processor.
- People who first come during play are not kept for the next visit: they are made again each time.
- `cover` and `vary` are for the ground of a scene's `terrain`. The land of a `Country` and planets have grass of their own.

## [0.5.0] - 2026-12-24

0.5 is for the browser: games start sooner there, stay smooth on weaker machines, and were tried in Safari on a Mac and in Edge and Firefox on Windows, not only in Chrome. A game now finds out by itself how much it can draw while it runs, and `tools/bones profile GAME --web` says what holds it up. Games that `tools/bones new` of 0.4 made compile as they are after an update; how to update, and what others have to change, stands first, in **bold**.

### Changed
- **How to update your checkout**, in this order: `git pull`, `sh tools/fetch-native.sh`, `blood pkg fetch`, `tools/blood check`.
  - `fetch-native.sh` is new in this list: the library SDL3 has moved to `engine/plat/third_party`. If you have it already, the command only moves it, in a moment. Without it a native build stops with `'SDL3/SDL.h' file not found`; browser builds do not need it.
- This version is made for Blood 0.0.22, which comes by itself. A project in a folder of its own: `blood toolchain use 0.0.22` there, then `blood pkg lock`.
  - This Blood refuses to read a `priv` field of another package (`sealed_field_read`): call the function that package has for it, or keep the value yourself.
- **Window, input, files, saves, sound output, clock and network have moved out of `rhi`** into a package of their own, `plat`; `rhi` is the graphics card alone. There is nothing to change in your game: `rhi.Plat` and `rhi.Net` are other names for `plat.Plat` and `plat.Net` now, and your `package.blood` stays as it is. In new code write `plat.Plat` and `plat.Net`, with `Dep { name: "plat", allow_ffi: true }`.
- **`k.settings.quality` counts otherwise.** It goes from 0 to 3 now, low to ultra, and is 4 (`ui.AUTOMATIC`) for a new player. Old code compiles and is wrong: a list of three that you index with it stops the game in its first frame, and `match … { 0 => …, 1 => …, _ => … }` draws its best on the weakest machine. Ask `k.quality.pick([low, medium, high, ultra])` for a number, or `k.quality.tier`, which is always 0 to 3.
- **`kit` sets the size of the picture itself.** `k.frame.post.scale` and `target_ms` are written over in every frame: take them out. For another beginning than Automatic set `k.settings.quality` between `Kit.open` and `ready`. `k.quality.fix(tier)` holds a tier whatever the settings say; `hold(tier)` lasts only until the next frame. `k.shadows` is the distance on High. Low and Medium no longer switch on antialiasing over time, which cost more than their smaller picture saved; `KitDesc.taa` still gives it on every quality. A picture without a window is drawn on High unless `BONES_QUALITY` says otherwise. What a player of 0.4 chose, Low or Medium, still counts.
- **`stage`: `world.quality` is an `app.Quality`**, no longer a number from 0 to 1, so the compiler stops there. Where you read it, write `world.quality.pick([low, medium, high, ultra])` for a number and `world.quality.tier` for a yes or no; where you set it, `world.quality.hold(tier)`. `world.shadows` is the distance on High.
- **Shaders and pipelines of your own that draw with a `gfx.Frame`.** The scene now holds light times a weight, and the weight in alpha. A pipeline whose first layout is `frame.layout`, with four samples and `RGBA16F`, counts as one that draws into it, and its blend is fitted to that by itself.
  - *Shaders in the scene:* return `bones_weigh(light)` instead of `vec4f(light, 1)`, and from what is see-through its light times its cover, with `.Premul`. With a shader that does not, the scene looks as before but takes longer on Apple GPUs and phones.
  - *Blended pipelines in the scene with another first layout:* `.Additive` makes the scene darker, or brighter than it should be where the shader returns alpha 0, and `.Premul` and `.Multiply` can be off as well. No error says so. Use `.WeighedAdd` in place of `.Additive` and `.WeighedOver` in place of `.Premul`, let what multiplies return alpha 1, or give the pipeline `frame.layout` as its first layout. `.Alpha` and solid things stay right.
  - *A multisampled `RGBA16F` target of your own, drawn with `frame.layout`* and cleared to alpha 0, such as a portrait: `.Premul` and `.Additive` draw nothing there, and solid things leave alpha 0. Use a `gfx.Eye` ([how](engine/gfx/eyes.blood)), or clear alpha to 1: then the colours are right, but alpha no longer tells what is empty. What a `gfx.Batch` or a shader with `bones_weigh` drew there holds its weight in alpha: divide the colour by it.
- **`rhi.Blend` has two new variants**, `.WeighedOver` and `.WeighedAdd`. A `match` over it without `_` no longer compiles: add both, and treat them as you treat `.Premul` and `.Additive`.
- **`Frame.scene_color` holds the opaque scene from `resolve_scene` or `begin_late` on**, no longer from the end of the opaque pass, and not at all after `skip_late`. A pass of your own that reads it: call `resolve_scene`, then your pass, then `resume_late`.
- **A match of `lobby` hears its keys in `while lobby.tick(mut k) { step() }`**, in a room and alone. A game that still has `for _ in 0..lobby.ticks(dt)`, as those of `--kind party` from 0.4 have, goes on as in 0.4: keys, buttons, sticks and touch buttons reach it only while it is played alone, and effects stand still in a room. Change it to the new loop, or call `k.step()` first in each tick.
- **A 2D game that goes back in time with `agent.rewind`** also takes the painter from the game as it was: `g.paint = now.paint`, beside `g.k.keep(now.k)`. Large layers that `Map.draw` of `art` or `Batch.tiles` puts stay on the graphics card now; without the line parts of the map are missing or wrong, and no error says so. What `--kind tiles` of 0.4 made puts every cell itself and is right without it.
- **A page of your own that reaches into the game.** In Chrome, Edge and Firefox a game runs in a worker of its own now and draws from there; in Safari, and in every browser on an iPhone or iPad, it stays on the page, since Safari gives a worker its frames less evenly. The game needs no change. A page that reads `window.bones.device` or replaces `requestAnimationFrame` for the game puts `BONES_WORKER=0` into the address, which keeps it on the page everywhere; `window.bones.worker` says where it runs ([docs/WEB_THREADS.md](docs/WEB_THREADS.md)).
- **A page of your own with a loading picture** takes it away when `bones.stands()` is true: at the eighth picture of a game, or at the second of one that calls `Kit.loading` while it loads. The pages of Bones and packed games do so. They used to go after the third picture, and a game that then built its world stood there black.
- **A browser build holds only what a file of the game names.** A level that names a castle, a car or an FBX model later needs a new build, and the log says so. A game that puts such words together while it runs is built with `BONES_WITHOUT= tools/build-web.sh GAME`, which leaves nothing out.
- **Programs that used the packages behind the tools**: `Spot`, `State`, `Player`, `Model` and what belongs to them moved from `record` to `pilot`; `Body`, `Role`, `Team`, `Finding` and what belongs to them from `players` to `tester`. They ask the game through a function now.
- **`cast.Drape.tick` can no longer be called from outside `cast`.** `Actor.tick` hangs the cloth of a character, as ever. For cloth of your own take `cloth.Body.woven` with `cloth.CAPE` ([cloth](engine/cloth/README.md)). Nothing takes its place for the `drapes` of a character that you pose without an `Actor`.
- **`cast.Actor.repaint`** no longer asks for `rhi.Host`, and the new colours come with the next `upload` of the batch: call it before that in a frame.
- **Code that reads `cast.models` of an actor**: when `cast.Actor.new` or `Kit.actor` makes several with the same name and wishes, only the first has them, for the triangles and pictures are no longer copied for each. Ask the first.
- `BONES_QUALITY=0` to `3` takes the place of `QUALITY`, `SCALE` and `TARGET_MS` in the games of this repository.
- `ui.Settings.text` writes the quality as `tier`; `load` still reads the `quality` of 0.4. A save of 0.5 read by 0.4 falls back to High.
- `tools/bones profile GAME --web` plays in real time instead of tick by tick, at 1280x720 unless told otherwise, so its numbers cannot be compared with older ones. It also works for games without `engine/agent`.
- Every game with `lobby` has "Invite a friend" in its pause menu, and in the title where the page lies on no server of its own.
- The web site shows five demos instead of twenty-one, one for each thing Bones is for: a game in 3D, one in 2D, one for many, worlds for models to learn from, and players that test.

### Removed
- **71 demos and older games**, among them `rally`, `flight`, `voyage`, `village`, `market`, `low_tide`, `show_cast`, `show_ruins`, `show_jungle`, `show_beacons` and most of `*_demo`. If your game was copied from one, or takes files from it, get them from [v0.4.0](https://github.com/spacemandev-git/bones-games-engine/tree/v0.4.0/games), which keeps them all. The packages, the 14 kinds of `tools/bones new` and the recipes stay.
- `show_neon` is now the street of `show_worlds` (`games/show_worlds/market`). To record it: `tools/bones record show_worlds`.
- `games/logic_demo_dev`: `engine/hotload/README.md` shows both files of such a package. `games/anim_demo/doll_phys.blood` is now `games/together/doll_phys.blood`.
- The tools that made the trailer (`tools/trailer.sh`, `tools/film.sh` and what they call), also in v0.4.0.

### Added
- `input` and `figure`: what `app` and `cast` have that needs no graphics card, under the same names, for packages that draw nothing. `geo.Crowd` is what draws a character: your own renderer can be one.
- **`app.Quality`** finds out how much a game can draw while it runs: low, medium, high or ultra, and the share of the pixels. In a browser it begins low and reaches a good picture within seconds. It tells a slow graphics card from slow code, knows screens of 90 to 240 Hz, does not take loading, hidden pages or a new window size for slowness, and begins the next visit one tier below the one it found ([how it decides](engine/app/README.md#quality)).
  - `kit` and `stage` have it built in (`k.quality`, `world.quality`), and the settings of `kit` offer Automatic, Low, Medium, High and Ultra. `quality.pick([low, medium, high, ultra])` is for what else your game can do with less of.
  - A game with a frame of its own calls `gfx.Frame.grade` and `sky.Sky.grade`, one with its own menus `ui.QUALITIES`, `ui.AUTOMATIC` and `Settings.steer`. `kit.Country.grades` says what land, trees, grass, sea and mirrors in the water do on each tier; its `view`, `forest` and `grass` are open.
  - In 2D, `Quality.flat()` sets it up, and `sprite.Camera.share` takes `quality.scale`: gliding pixel art is drawn with fewer pixels and stays as sharp.
  - On every frame of a loading screen of your own set `App.loading`, and the quality learns nothing from it. `agent.Agent.loading` and `Kit.loading` do that for you.
  - `BONES_QUALITY=0` to `3` holds a tier in every game that has it, `auto` finds one also without a window. `Quality.fix(tier)` is for films, bots and tests.
- **`tools/bones profile GAME --web`** plays a game in Chrome as a player does and says on one screen what held it up (the GPU, the page thread, loading or pacing) and what to try first. `node tools/profile-web.mjs` takes several games, finds regressions and writes traces for ui.perfetto.dev.
- Ctrl+Alt+P in any game in a browser, or `?BONES_PROFILE=1`: a panel with frames a second, the last gaps, the times of game, host and GPU, the dearest passes and the quality, and a button that copies a report for an issue. `window.bones.perf()` gives every frame in numbers ([docs/PERFORMANCE.md](docs/PERFORMANCE.md)).
- `tools/profile-cpu.mjs GAME`: what the wasm of a game does in a frame and while its world is built, function by function, how often it asks for memory, and the same on a slower processor. `BONES_KEEP_NAMES=1 tools/build-web.sh` keeps the names it needs.
- **"Invite a friend"** in `lobby`: a room without any server. The friend's answer is a link too: opened in another tab, it reaches the game by itself. With `least` 1 a round played alone goes on and becomes the room's: handle `.Hosting` ([how](engine/lobby/README.md#invite-a-friend)). `Lobby.invite`, `lobby.pass_on`.
- `games/dogfight`: propeller planes over an island, one press and you fight seven bots. Friends drop into the fight that is on, up to sixteen, by one link or by an invitation.
- `games/show_players`: four playtesters in one garden, in the browser. Plant a fault, watch them look for it, and see the find proven by a replay; or run along and find it first.
- `games/show_worlds`: what a world model learns from, to walk about in: the picture on one side of a line and depth, things, classes, normals or motion on the other, and “What if?”, four futures simulated from one moment.
- `pilot` and `tester`: the players of `tools/bones record` and `tools/bones players` without the processes around them. They learn the keys, find ways, look for faults and prove them in any game that answers a function, so also inside a page. `agent.Inside` is such a game: played by another part of the same program, natively and in a browser.
- `gfx.Frame.truth`: depth, things, classes, normals and motion of the running game as textures (`Frame.truth_maps`), live and in browsers too, for a pass of your own to show. Recording them stays with `Frame.labels`.
- `gfx.Post`, for a cheaper picture; `Frame.grade` sets all of these by the tier:
  - `quick` enlarges a smaller `scale` in 0.03 instead of 0.8 ms (1920x1080, NVIDIA GB10); every tier but Ultra has it. `scale` goes down to 0.15, and `sharpen` 0 is a plain stretch.
  - `soft_sun: false` leaves out the search for soft shadow edges, `shadow_rest` keeps the farther shadow maps for longer, `ao_step` says in how many pixels occlusion is looked for once, and `fine_edges: false` lets the GPU average the samples of a pixel.
  - `Frame.capture_every` sets how often a sky is captured.
- Shaders of your own: a line `//#later` marks what the first picture can do without, and `rhi.part(name)` leaves out code until a game asks for it ([engine/rhi/README.md](engine/rhi/README.md)). `rhi.Relay` hands numbers to a pass without holding up the next frame, and `gfx.shared_corners` finds the corners that the triangles of a shape share.
- `plat.Plat.canvas(lines)`: the page's canvas keeps to so many lines and the browser enlarges it.
- `sprite.Batch.begin_still` and `end_still` keep a large part of a picture on the graphics card until it changes. `Batch.put_all`: several threads make thousands of sprites at once, where the page may use threads. `sprite.View.grain` and `middle` are open for layers of your own.
- `Online.waits`: what a room is waiting for, as a sentence for the player: the relay does not answer yet, turned us away, or the line broke. The pages of `lobby` and `start_coop` show it.
- `kit`: `KitDesc.more_paused` and `Kit.picked_paused` add items to the pause menu, `Kit.lay_aside` puts a page of yours over a running round. `ui`: `Ui.pause_with`.
- `mixer.Mixer.add_recipes` renders many sounds at once, on all threads.
- `water`: `floats: false` leaves out the waves that the processor keeps for boats, for games that never ask how high the sea stands.
- `par.spread`: `par.chunks` for functions that have no `Tasks` to hand on. Several threads in a browser, one natively.
- `foliage.mask_room`, `mask_row` and `Turf.from_mask`: what grows where, asked by several threads. `Turf.new` asks as before, on one.
- `ui.Canvas.blank()`: holds the place of a canvas that a function has taken out of its struct. `Canvas.new()` there unpacks four fonts, in every frame.

### Faster
Numbers are times of one machine, named beside them; [docs/PERFORMANCE.md](docs/PERFORMANCE.md) has the rest, and [beside the same games in three.js](docs/PERFORMANCE.md#beside-threejs) where Bones is ahead and where it is behind.
- **Starting in a browser.** The page asks for the graphics card first, and the file and the helper threads load beside it. Shaders are compiled while the game still builds its world, and the first picture waits only for those it cannot do without: leaves, grass, rocks, glass and effects follow as soon as theirs are ready. The first visit to `games/show_players` shows its picture after 2.8 instead of 5.5 s, `games/dogfight` after 4.7 instead of 10.5 (Chromium, Linux, RTX 5090, from the moment the graphics card answers; without the smaller files below).
- **The page stays awake while a game starts.** That of the starter stood still for 0.04 instead of 0.9 s (Chromium, Linux arm64, 20 cores). On a Mac Chrome now gets at most ten shaders at a time: the page of `show_players` stood still for 0.4 to 1.1 s on a first visit, before for 3.2 to 3.6, that of `show_worlds` for 0.5 to 0.8, before for 0.7 to 2.5 (Mac mini, M4).
- **Smooth from the first seconds.** Games with `app.Quality` begin with a small picture and few details and climb as far as the machine has time to spare. A strong one has its best picture 0.6 to 4.6 s after the first, on a first visit too (the five demos in Chrome and Edge, Windows 10, RTX 5080). On fine displays such as a MacBook's the 3D demos of the web site draw at most the pixels of a full HD screen, less than half of what they drew before.
- **Browser builds are a tenth to a third smaller**: `start_third` has 7.5 MB of wasm instead of 11.3, the starter 5.3 instead of 6.2 ([how](docs/PERFORMANCE.md#size)).
- **Drawing in Chrome and Edge.** Passes that are the same from frame to frame, shadows and still scenery above all, are recorded once and then sent with a single call. The village of 0.4 sent 560 draws and 290 bind groups a frame instead of 1,950 and 2,500. A frame goes out in one or two submits instead of three, with two players on one screen in four instead of seven.
- A browser on a weak graphics card no longer piles up frames: at most three are on their way once the card falls behind. Before, there were a hundred, and a press showed on the screen seconds later.
- In a browser the picture is drawn into the canvas itself, not into a texture that is then copied, and passes that follow each other on the same picture are one for the graphics card. A game that draws without `gfx`, `sprite` or `kit` has the first of these if it begins a frame by clearing `rhi.SCREEN`.
- In a browser the page looks at gamepads only while there is one, the sound is counted without a message for each of its 375 blocks a second, and the GPU timers run once a second instead of in every frame.
- `gfx` on Apple GPUs: a frame no longer waits until the one before is quite finished, and the four samples of a pixel need not all be written to memory first. The second holds for scenes in which every shader weighs its light, as those of the engine do; for your own see Changed.
- `gfx`: shaders have the code for bounce light only once a game attaches a volume of `gi`. `start_third` takes 11.8 instead of 13.6 ms a frame, the starter 11.8 instead of 13.2 (M4, 1920x1080, Chrome).
- `gfx`: soft sun shadows leave out half of their search where the first looks agree (1 ms in a jungle), a `Post.scale` below 1 is enlarged in 0.48 instead of 1.94 ms, and occlusion is looked for once in 3 x 3 pixels instead of 2 x 2 in pictures of 1600 lines or more (1 to 2 ms at 3024x1964; M4, else 1920x1080).
- `gfx`: the light meter and the local exposure take 0.04 instead of 0.10 ms (1920x1080, RTX 5090) and run only while they have something to do, as does the sorting of lights into cells. Shadow maps draw corners that lie in one place once. The glow (`Post.bloom`) is worked out in compute passes; single pixels beside a bright lamp can differ by up to 24 of 255 steps.
- `gi`: surfaces find their bounce light with six reads of the screen instead of eight, 0.6 to 0.9 ms (M4, 1920x1080).
- `vfx`: particles are sorted in 1 or 10 steps instead of 20, by how many can be alive: 0.04 instead of 0.29 ms for 20,000, 0.10 instead of 0.35 for 300,000 (NVIDIA GB10). Only lamps that reach them are asked for light: 0.02 instead of 0.10 to 0.16 ms in a street with 144 lamps (RTX 5090). The passes get short again after a big effect, and a game without effects does not wait for the shaders of `vfx`.
- `water`: spray is moved and drawn only while something near the camera can throw it up: wind above 9 m/s, breakers, a moving hull or a fall. The processor works out the waves only while somebody asks for them, 0.35 ms a frame in `games/dogfight`. The pass that darkens wet sand is left out when no shore within 1 km is in view.
- `sky`: the colours of the clear sky are worked out again only when the sun, the haze or the height of the camera changed, and a sky that eases on spreads its reflections over three frames.
- `terrain` and `foliage`: materials and the relief of the ground take 0.1 and 0.3 ms less (M4, 1920x1080), land without `ViewDesc.fine` compiles about three times as fast, and trees leave out draws in shadow maps that can never hold a plant.
- `vgeo` with a queue of at most 65,536 `nodes` starts 12 dispatches a frame fewer in a browser.
- **2D**: the layers of a map are put once and stay on the graphics card until they change or the camera has gone a quarter of the view: 0.06 instead of 0.73 ms a frame for 16,000 tiles in view. 50,000 sprites, a few of them on another layer, are put in order in 0.10 instead of 0.67 ms, and an `Actor` with a dozen clips takes 16 instead of 38 ns for a tick and its sprite (Chromium, Linux). The glow of a 2D picture takes one pass instead of seven, half the time on an RTX 5090, and none where `Sky.bloom` is 0.
- `mixer`: rooms and buses in which nothing sounds rest. A song takes 0.04 instead of 0.24 ms a frame, eight engines 0.11 instead of 0.33 (native, Linux x86-64), with the same sound.
- `cast`, `anim`, `cloth`: cloth looks closely only at what it may touch, and a stride works out once what a step decides. The bits are the same.
- Servers and tools that need `net`, `realm` or `mixer` but no picture link no graphics library any more: `market_server` of v0.4.0 is 2.2 MB instead of 2.7 on Linux.
- **Building a world** takes less time for the same result, and in a browser its threads share more of it: `terrain` (noise, loose ground, rivers, rocks), `foliage`, `town`, `nav`, `mat` (a third less), sounds from recipes, the waves of `water`, and the baked shade and the levels of detail of `model`. A level of small things is built in two thirds of the time with four threads.

### Fixed
- In Firefox on Windows models stand in their right places. Every one stood where the first ones did, without any error, wherever a vertex shader hands on the struct that brings `instance_index`. The host mends the shaders on their way, yours too.
- Safari 26.2 stopped games on several threads with "Unreachable code" while a world was built. It has a fault with shared memory that grows; where a browser has it, the game now runs on one thread ([docs/WEB_THREADS.md](docs/WEB_THREADS.md)).
- Safari: what a game copies (`Host.clip_set`, the link in the lobby) reaches the clipboard, as the key or button is let go. It was refused before, without a word.
- Safari: a game in a hidden tab keeps up with the others in its room. Safari slows every clock there to four ticks a second; what the others send now gives the game its turn as well.
- Safari 27.3 crashed the page of a game on several threads now and then while it started, 16 times in 824 starts on a busy Mac. The cause is probably [a fault of Safari's own](https://bugs.webkit.org/show_bug.cgi?id=336143), which WebKit has mended since. Each helper thread now compiles the game's file for itself there, and none of 1109 starts crashed since. If a page does fail to start, load it again.
- A game in a tab that was opened hidden, as an invitation often is, starts there and does not wait until somebody looks.
- A new build at the same address starts for whoever played the old one. Browsers keep files for a while, so the new page could meet the old `host.js` and not start. `tools/build-web.sh` and `tools/pack.sh` now write a mark of the build into the page, and `host.js`, `game.wasm` and what they load are asked for with it (`?v=…`); files of your own, such as pictures, are asked for as before. A page that you made from `index.html` by hand gets the mark with `node tools/web-version.mjs DIR`.
- When the connection drops while a browser game loads, also halfway through a file, the page says so in plain words, and a packed game does so too when it cannot start. Before, it showed its loading picture for ever, or "Failed to fetch".
- A browser whose graphics card never answers no longer keeps a game from starting for ever: after forty seconds it is shown without WebGPU.
- Browsers without WebGPU: in Chrome on a Mac the page stayed black once its window changed its size.
- In a browser, a click was lost when the game had caught the mouse and the mouse lay still.
- Phones: the first tap on a game wakes its sound. Browsers count the lift of a finger, and only the touch was heard.
- In a browser, a game stopped by one of its helper threads names the reason in the console. Before, only `unreachable` came from the thread that waited for it.
- `Kit.loading` keeps a page's loading picture until the files are there. `start_top` and `start_coop` showed their menu before a black or empty world for a moment.
- `bones.busy()` of a page stays true while the first pictures of a game still lack something, such as trees whose shaders are not ready.
- `lobby`: with `lobby.tick`, one press is one dash, on fast screens too.
- Rooms: whoever cannot reach the next host goes on alone after a few seconds. A guest who had just come waited 20 seconds for each of them, and for ever on a machine whose pictures took longer than a second.
- Rooms in a browser: a game that was there before its relay comes into the room within seconds of it. Firefox holds back every WebSocket to an address that failed, for up to a minute, and the game hung up on each of them after ten seconds. A network that is lost in the middle of a round is not healed yet, see Known limits.
- `net`: a guest whose line broke for so long that the others went on without them, and whose host then left as well, no longer waits at the door for ever. After 8 to 16 s the match goes on where they left it, with them as the host (`.Hosting`). By a link it went on too, but back in the lobby, without the match.
- `start_party`: who came back to a room after the end of a match read a winner counted from the few beds that had reached them. The meadow is counted again until all of it is there.
- A packed game for Windows, Linux or macOS finds its assets: games made with `kit`, and others that name `games/NAME/assets`, started without their pictures, levels and sounds.
- `tools/pack.sh` makes releases for Linux on Debian and Ubuntu with their own Clang and GCC. It stopped with "unable to find libgcc_s.so.1"; only with the tools of conda-forge did it work.
- `tools/fetch-native.sh`: SDL3 is built with as many compilers as the processors it may use. In a container or a shell held to a few, it started one for every core of the machine.
- `gfx`: `Frame.scene_color` and `scene_depth` stay the same textures when `Post.taa` is switched. A game that held a group with them, as `vgeo` does, drew with a destroyed one.
- `sky`: clouds no longer come apart in teeth of 16 pixels while the camera turns fast.
- `vfx`: a trail begins where its particle is drawn, also between two ticks, and no longer creeps back and jumps forward every few ticks. Sprites with `ride` move evenly too.
- `vfx`: particles whose effect ended while nothing was drawn, or in a long pause of a match with others, no longer come back in the colours of the next effect that takes their place.
- `cast`: a lantern at the belt (`lantern at=belt`) moves aside with a skirt, robe or panels that a leg lifts, as a scabbard does. The cloth went up to 4 cm into it.
- `sprite`: a new `Actor` no longer drops the time of its first `tick`, so one made for a single picture shows its clip at that time.
- `show_isle`: the hints and the counter stay readable while the mods page is open, and after it is closed. If your game has two `ui.Canvas`, give each a `ui.Painter` of its own: with one for both, letters come out wrong.
- `ui.field`: the words that say what belongs into an empty field stay until the first letter is typed; they went as soon as the field was chosen.
- `ui`: the check of a screen (`Ui.check`, `preflight`) no longer says of an empty line of text that it has no room.
- `tools/bones record` and `players`: a key that jumps is learnt as one also where the try ends at a wall; it passed for a key that stops the game and was never pressed again. The players hop once at a thing in their way and then walk round it.
- `tools/bones players`: a fall that began in the middle of a long step is proven now; the replay used to throw it away. With `--replay FILE`, a finding that asks for more than ten hours of play is refused instead of playing on for ever.
- `tools/bones playtest` follows a marker that goes on to the next place while it tries the keys, as in a meadow to sow; it used to give the goal up as out of reach.
- `tools/bones model check` and `sheet` heed `--with`. They looked at the recipe with its own numbers and called it sound, whatever settings were asked for, even misspelt ones. The report names the settings, `sheet` fails when a recipe cannot be built, and `print`, which shows the recipe as it is written, refuses `--with`.
- On Windows the tools that open a browser no longer try the user's account with an empty password. Chrome and Edge do that once in every new profile, and ten starts within ten minutes locked the account for a while.

### Known limits
- Firefox on Windows compiles shaders one after another and keeps none for the next visit: 5 to 41 s before the five demos have all of theirs, where Chrome takes 1 to 7 ([measured](docs/perf/windows-browsers.md)).
- Rooms: whoever loses the network for more than three seconds in the middle of a round, or whose relay starts anew, plays on in a room of their own and has to join again. Whoever is silent for more than 20 s while they join, as on a very slow machine, can be dropped by the room.
- Nobody has tried 0.5 on a real phone.

## [0.4.0] - 2026-12-23

### Added
- `tools/bones share GAME`: a game with its page, files and rooms on one port of your machine. Put any tunnel or HTTPS proxy in front of it, and one link brings all your friends into the same room.
- `lobby`: the pages on which up to sixteen people meet before a match, with a link to copy, who is ready, a chat, and the host's switches.
- `tools/bones new NAME --kind party`: “Petal Rush”, a match for up to sixteen on the host's machine, with bots, latecomers and a new host when the old one goes.
- The relay gives out a game on its own port: `--serve FOLDER`, `--at ADDRESS`. `ws.Server` does the same with `ServerDesc.pages`.
- `BONES_NET=meet`, or `/#CODE` on a page that a relay gave out: whoever comes first is the host, everybody else joins.
- A game in a browser goes on, twenty times a second, while its page is hidden and it is in a room.
- `tools/net-share.mjs` fills a room with sixteen players by one link and tells what hosting costs.
- Direct lines between players (WebRTC), from browser to browser, native to native, or one of each: `RoomDesc.direct` or `BONES_DIRECT=1`. The relay introduces them and carries what finds no direct way; a match goes on when it is gone.
- Play with no server at all: `Online.invite`, `link`, `accept`, `letter` and `reply` make a link for any chat and an answer to it. `start_coop` has the pages for it.
- The relay tells players how the internet sees them (STUN), on its own port. `RoomDesc.stun` and `BONES_STUN` name another who does.
- `tools/net-direct.mjs` and `tools/net-invite.mjs` play whole matches over direct lines, with browsers and native games.
- `rtc`: a native game talks straight to a browser's `RTCDataChannel`, or to another native game, through home routers (`rtc.Peer`, `rtc.Card`); STUN alone with `stun_ask`, `stun_address`, `stun_answer`. Nobody has audited its encryption.
- `p256`: keys, shared secrets and signatures on the curve P-256, and the key of a certificate, without any `caps`. Nobody has audited it.
- `voxel`: worlds of cells. Land from a sentence that loads as one walks, sketches in words (`box`, `tube`, `roof`, `stairs`, `part`), `.vox` files, models turned into cells; daylight and lamps that spread, water that runs into what is dug, plants, 57 painted blocks without a picture file, saves that hold only what changed. Blocks crack before they break and heal; spans that are too long creak and come down; wood burns and powder goes off in chains, within limits a game sets.
- Cells break: `dig` and `blast` by hardness, what nothing holds comes loose, towers topple when their foot is shot away, pieces crack where they land, sand runs.
- `kit.Voxels` puts cells into a game: drawn, solid, struck, dug, blown up and burning, with chips, dust, flames and sound; rubble that lies straight is land again. `tools/bones new NAME --kind blocks` copies “Three Vaults”, a game of digging, building and blasting; `voxel_demo` has a land and a yard to shoot at.
- Recipes “A world of blocks to dig and blow up” and “A house of the town that comes down when I blow it up”.
- `phys.World.grid` is a shape of cells that `set_cells` changes in place; `drop_shape` gives back the memory of shapes no body uses.
- `ruin`: buildings from a short text (stone, brick, concrete, wood, half-timber, glass, tile, thatch) or from your own cut meshes that break where they are hit, carry their weight to the ground and collapse when it finds no way. Beams snap with splinters, stone, brick and concrete crack into chips, holes have ragged edges, rubble weighs on the floor it lies on. `ignite` sets wood and thatch on fire: it climbs, spreads, chars, leaves soot on walls, bursts panes and brings the roof down; `douse` puts it out. There are budgets for debris, events, snapshots, damage in a few bytes and repair.
- `kit.Wrecks` puts `ruin` into a game, with materials, dust, flames, and for each material the sounds of cracking, breaking and landing. `house` makes any house of `town` breakable, in its own colours; a castle comes as thirteen structures, so that a tower can fall for itself; `kit.blueprint` is the text of a house, with the roof's hips, the chimneys, and doors to break in. In a scene file `building kind=inn breaks=yes` is enough; `Level.blast`, `hit`, `ignite` and `douse` act on such houses, people find the holes in their walls, and `Level.reset` puts them up again. `wreck_demo` is a street of them. `before` and `after` are the halves of `step`, for games in which something else goes round the same step of the world; `ruin.Ruins` has them too.
- Houses on blocks: `Wrecks.step_on` and `blast_on` run `kit.Voxels` and `kit.Wrecks` in one world. Dig the ground from under a house and it cracks and tips into the hole; powder tears walls, rubble dents the land, fire crosses over. `SCENE=village` in `voxel_demo`.
- `ruin`: separate walls take turns at corners, stop at the side of others and carry a roof on their outer edge.
- Effects `masonry_puff`, `dust_billow`, `splinters`, `glass_shards` and `house_fire`.
- `ruin_demo`: a corner of a hamlet to shoot at, roll boulders into, blow up and build again.
- Recipes “A house that breaks where I hit it” and “Any model of mine that breaks and falls like a building”.
- `phys.World.recompound` gives a compound shape other parts in place, for walls that lose bricks and wrecks that lose panels.
- `phys.World.rehull` gives a hull other corners in place, for chips and splinters.
- `gfx.Batch.remesh` gives a mesh of a model other vertices and triangles while it is shown, and sends only what is new.
- `terrain.Recipe.describe` knows about 290 words instead of about a hundred: mesas, buttes, badlands, karst, sea stacks, atoll, archipelago, delta, meanders, waterfall, plateau, swamp, savanna, oasis, salt flat, tundra, seasons and trees.
- Terrain steps `towers` (mesas, buttes, karst, sea stacks), `scarp` (a cliff across the map) and `atoll`; `river meander=` winds and runs out in the sea.
- `pond=` in a terrain recipe is the smallest lake kept, in square metres. It changes the water, never the heights.
- `foliage.Wild.describe` picks species, season, rules and grass from the sentence that made the land. `Wild.water` with `terrain.Map.damp()` puts reeds on banks and keeps trees out of lakes and roads.
- Twelve plants: maple, acacia, baobab, cypress, kapok, banana, bamboo, cactus, agave, tussock, heather, mushroom.
- `foliage.Recipe.in_season`, `aged` and `sibling`: spring blossom, autumn colours, bare winter twigs with snow, saplings, ancient trees, others of a kind.
- `foliage.Rule.damp_min`, `damp_max`, `fade` and `only` plant by moisture, thin out towards a height, or keep to circles.
- `foliage.Recipe.bones` and `Scatter.boughs` give trunks and thick boughs as capsules. `Plant.fell` cuts a tree into a stump and a log with what each collides with.
- `terrain_demo` grows the plants of its `LAND` (`PLANTS=0` leaves them out); `foliage_demo` takes `SPECIES`, `SEASON`, `AGE`, `SIBLINGS` and `CHOP`.
- Recipe `wild`: a land and its plants from one sentence.
- `dungeon` builds levels under a roof from a recipe or a sentence: crypt, sewer, mine, bunker or space station, one to six storeys, locked doors whose keys can always be had, foes, chests, lamps and furniture. Plain data, with meshes and collision on request.
- `dungeon_demo` walks through one, keys and doors included, and shows each storey from above.
- `town` has three more styles: `nordic` (logs, steep roofs, crossed gable boards), `colonial` (painted boards, sash windows) and `brick` (stepped gables to the street).
- `ruined` 0 to 1 in a `town` recipe, for a village or one building: from missing tiles and doors to roofless walls with rubble and saplings. In a scene: `building kind=chapel ruined=0.6`. Rooms and doorways keep their places and colliders follow what stands.
- `building castle`: a furnished keep, a yard, six towers, a gate of two doors that open and a wall walk to go all the way round.
- `town.Kit.structure` gives walls, openings, floors, roofs and stairs of a house as plain numbers with thickness and material.
- `HOUSES="house style nordic; inn ruined 0.5"` shows single buildings side by side in `town_demo`.
- `city.City.solids` gives parked cars, posts, trunks, street furniture and roof plant as boxes to collide with.
- `cast.creature` makes animals from words: `beast form=canine|feline|bear|horse|deer|cattle|boar|hare|lizard|dragon|bird|wader|raptor|elephant` with lines for body, neck, head, ears, horns, legs, tail, wings, spikes, coat and mane. They walk, trot and gallop by their speed, and rest, eat, attack, roar, sit, rear, fly or die as fits their build.
- Eighteen ready animals: `wolf`, `fox`, `hound`, `cat`, `tiger`, `lion`, `bear`, `horse`, `stag`, `bull`, `boar`, `hare`, `elephant`, `caiman`, `dragon`, `songbird`, `heron` and `raptor`. Each comes low-poly, and with `look name=painted` or `look name=real` as one smooth skin with fur, manes and feathers.
- `anim.Treads.soft` sets how gently a foot leaves the ground and lands.
- `cast.described("old blacksmith with a grey beard and a limp", look, seed)` writes the recipe of a person or an animal from plain words, in every look. `tools/bones character describe "…"` draws it, shows the recipe and names the words it did not use.
- `gait limp=-1..1` and `anim.Style.limp` make somebody limp on the left or right leg.
- `tool`, `hold` and `stoop` work in every look: painted and real people can carry a bucket, a rake or a lantern as facet people do.
- `beard goatee` and `beard moustache` for painted and real people.
- Shirts and coats in painted and real looks take `collar=crew|collar|stand|lapels`, `front=buttons|zip`, `pockets=chest|hips|both|pouch`, `rib` for knitted ends, `hang` for cloth that falls straight and `tuck=yes`.
- `trousers leg= band=yes` are straight trousers with a waistband, and `boots laces= sole= thick=` are laced shoes and trainers, in `look real`.
- Painted people have five more cuts in broad locks: `hair bob`, `quiff`, `curls`, `back` and `tousled`; `hair style=bob|quiff|curls|back` with numbers of your own.
- `body slope` sets how much the shoulders rise to the neck.
- Sixteen moves for people, in `anim.move_names()`: `roll`, `dodge`, `push`, `carry`, `crawl`, `ride`, `kneel`, `point`, `clap`, `shrug`, `think`, `beckon`, `nod`, `shake_head`, `laugh` and `cower`. `play("carry", true)` keeps the legs walking.
- `anim.Feet.carry` takes planted feet along with a body that your own code moves.

### Changed
- This version is made for Blood 0.0.21. In your checkout: `git pull`, then `blood pkg fetch`; the compiler comes by itself. A project in a folder of its own: `blood toolchain use 0.0.21`, then `blood pkg lock`.
- Blood 0.0.21 refuses to change what `is` bound, which was a silent copy: write `let x = v` first, or take the value out with `std.mem.take` and put it back.
- Sentences with mesas, buttes, badlands, atoll, islands or archipelago, swamp, or a coast with cliffs now build those landforms, so their heights differ from 0.3.0. Print the old recipe with 0.3.0 and keep its text if you placed things on such a land.
- Lands from sentences lose their puddles: small lakes dry up and short streams are gone. Set `pond` to 0 for the old water. The heights stay.
- Snow on terrain holds by the slope of its wider surroundings, so it covers ribs of rock instead of striping them.
- Flat roofs in a `city` are gravel, pale sheet, felt, sedum, paving, painted concrete or metal, some with solar racks, roof lights or shrubs, so neighbours differ from the air. Positions stay. `city.MODELS` is 33, and `Look` has a `deck`.
- `town.Town.describe` answers "castle" with a castle, where it used to give a palace. Write "palace" for the old building.
- The arrow slits in rough stone towers of palaces are cut into the wall. Before, stones stuck out through them.
- Everyday clothes (`tshirt`, `longsleeve`, `sweatshirt`, `hoodie`, `jacket`, `coat`, `jeans`, `trousers`, `shoes`, `trainers`, `uniform_shirt`, `doctors_coat`, `tracksuit`, `overall`, `scrubs`, `tanktop`) have collars, buttons, pockets and seams and hang loose. `hang=0 collar=none front=none pockets=none` on the line takes that off.
- Shoulders of people in `look real` slope to the neck instead of lying level. `body slope=0` gives the old shape.
- `cast.random` and `seed` in `look real` deal wider differences in nose, jaw, chin, cheeks, eyes, lips and skin, so the same number gives another face than before.
- In `look painted`, `hair crop` is short, so its locks no longer hang over an eye, and `bob`, `quiff`, `curls`, `back` and `tousled` are broad locks instead of fine strands. `hair cut=bob` still gives the strands.

### Fixed
- When more than eight people came to a room at the same moment, some could stand at the door for ever, or end up in a room of their own. A whole party can now follow the link at once.
- A browser's match stood still while the graphics card was busy with something new, and for good if the page was hidden just then, so everybody else lost their host. Whoever is in a room now plays on meanwhile, 20 times a second.
- `phys`: rolling resistance grew with the size of a body's box, so tall things froze at a lean. A pole falls now, a ball rolls as before.
- `phys`: after `restore`, casts and characters saw bodies where they had been until the next step, so a rolled back game could play differently.
- `phys`: a character sees lifts and walls added since the last step, also in its first tick.
- `phys`: a character that brushed past a sharp corner at a shallow angle could hang there for as long as it kept walking. It slides past now.
- `kit.Hero.steps` is true once for every footfall. It was true in every tick on one foot, so steps sounded about fifty times a second.
- Chips in effects are splinters, no longer three round lobes.
- Round tower roofs in `town` are closed at the eaves. Their underside was inside out, so the sky showed between wall and roof.
- Painted people in a `gown`, or any top with a low neckline, have shoulders under their neck: there was a gap between them.
- A recipe with `hair` or `wear` but no `look` and no `face` line draws a person in `look real`; before, empty clothes stood there without a head.
- After a move that travels, such as `hit`, a person no longer sinks to the knees because the feet had stayed where the move began.
- A shirt under one that is tucked in goes into the trousers too.
- Painted trousers reach up to a tucked shirt: there was a gap without a belt. Painted shirts no longer bulge over the hips.

### Faster
- `phys`: boxes against meshes, height fields and grids find their contacts with fewer axes to try.

## [0.3.0] - 2026-12-23

### Added
- `rhi.Plat.asset_start` and `asset_time` check paths against the asset folder and any active file fence.
- `logic.HitStop`, `Strike`, `squash` and `Slicer` support short pauses, one hit per target, sprite deformation and a fixed work budget per tick.
- The `tiles` starter pauses for two ticks when a dash connects. Set `HIT_STOP` or `SHAKE` to zero to disable either effect.
- `phys.CharacterDesc.coyote` and `jump_buffer` set separate late and early jump windows. `Character.jumped` signals the actual takeoff tick.
- `seq.View.billboard` aligns a unit quad to the camera at a chosen world size.
- `rays.Rays.with_mode` selects maps, sun shadows, reflections or both. `tools/test/rays.mjs` compares timings and pictures on supported GPUs.
- The optional ray library can be probed, packed, installed with a checksum and restored with `tools/build-wgpu-rays.sh`.
- The Bones skill, CLI and MCP share 39 gameplay and rendering techniques. `guide --idea` finds relevant APIs and tests. `new --idea` selects a starter and tunes jump, impact and shake settings in `side` and `tiles`.
- `gfx.Baked` loads a saved probe volume once and lights static and moving objects. Brightness is adjustable and direct lights and shadows stay live.
- `gi.Gi.bake` saves one to four cascades after a native render. `gi_demo` can bake a room and play it back with or without the wandering lamp.
- Scenes can attach a baked volume with `sky bake=room.bgi`, tune its strength with `bounce`, and set sun width, roof darkening, ambient occlusion and its radius. The scene viewer can bake static geometry and lamps.
- `tools/bones scene bake` and MCP `scene` save a native probe bake for a chosen centre, spacing and number of cascades. A failed bake leaves the previous file intact.
- `bones guide lighting` and the Bones skill cover 14 lighting choices. `new --idea` adjusts shadows, occlusion, interior light and reflections in scene starters.

### Changed
- On the web, synchronous `rhi.read_now` and `read_pixels` return zero-filled buffers. Use `read_start` and `read_done` across frames to read GPU data.
- In Voyage, check the string returned by `Sim.thaw` and `Play.resume`. An empty string means success.
- Stop running games before upgrading. The agent tools leave older sessions without an ownership record alone.
- The render demo starts with shadow maps. Set `RAYS=1`, `2` or `3` to try hardware sun shadows, reflections or both.

### Fixed
- `Server.hurry` keeps a lone input even with zero spare inputs. The relay discards messages when nobody can receive them.
- Realm backups leave existing `.part` folders alone. `realm-data` reports a truncated export and zones stop on unreadable ownership records.
- Realm checks capacity when registration finishes and enforces the player limit when an account switches characters.
- Large character IDs work during saves and snapshots. Visitors wait between failed WebSocket connections.
- Repeated saves or deletions of the same record no longer grow the queue while the disk is busy.
- `Grafts.back` leaves all mods and queued events intact when a snapshot is incomplete, damaged or for a different set of mods.
- Building a graft with `BLOOD_DB` set gives the same file across checkouts. Parallel test builds use separate compiler stores.
- `Store.tick` signals failed reads. Cyclic lists can be evicted under memory pressure once all callers release them.
- Virtual geometry releases all outstanding readback tickets after a page table change or a failed read.
- Replacing a model with one that has more parts no longer stops the renderer. Repeated keys stay distinct beyond 4,096 instances.
- Removing a model or freeing a batch releases its GPU resources and clears stale placement labels.
- Scripted quit closes the game before another frame is drawn. Browsers ignore native film and screenshot settings.
- Physics rollback clears discarded shape IDs and geometry. Sleeping bodies wake when their support moves or stops colliding.
- Animation transitions that depend only on time work without parameters.
- Cancelling a scheduled stream frees its decoder. Ties at the voice limit no longer silence a higher-priority sound.
- Agents stop when they are already at the destination and choose the nearest goal when several share a polygon.
- Resident requests wait until their cost is saved. Voyage preserves the active game when a save or checkpoint fails to load and reuses cloth resources on reload.
- `tools/test.sh` includes tests under `grafts/` and checks full runs against the compiler’s list. Large test groups get separate logs and deadlines even with one worker.
- Spawning in midair gives no free jump. Teleporting clears queued jumps, and the `side` starter plays the sound at takeoff.
- Hardware rays decode packed texture layers correctly for cutouts and reflections, and release temporary shaders and layouts after setup.
- Levels now load IES lamp profiles from the asset folder. The weather sky respects scene contact shadows and screen reflections.

### Faster
- Realm handles a batch of WebSocket closures in one pass over connected players.
- Asset registration takes an available slot directly. Keep the whole handle when tracking an asset, since slots may be reused in any order.
- Motion tracking borrows the previous instance list and looks up placed groups by slot.
- Input replay sorts events once and advances a cursor. Events in the same frame keep their order, including after a rewind.
- Physics steps reuse storage for sleeping contacts and avoid copying the active pair list.
- Animation layers reuse morph buffers and preserve old weights only when a fade starts.
- The mixer reuses its voice score buffer.
- Crowds rebuild at most one shared route per tick. Agents wait for changed routes to refresh before following them.

### Security
- The native WebSocket client checks the upgrade headers and the answer to its key. It refuses extensions and subprotocols it did not request.
- Grafts now pay for host calls, faults and timeouts out of the shared work budget for the tick.
- The asset store checks packs, loose files and their dependencies against the asset folder. Use `StoreDesc.anywhere` only in trusted tools that need outside files.
- The agent tools verify run folders and process start times before cleanup. MCP reports side effects more accurately and accepts up to 4 MiB per line and 16 concurrent tool calls.
- The optional hardware ray-tracing build checks the wgpu-native revision and its submodules before applying the Bones patch.

## [0.2.1] - 2026-12-23

### Fixed
- Bones 0.2.0 stopped at the first step with Blood 0.0.20, for a compiler takes only a version of Bones that was locked with it. This version is made for Blood 0.0.20. In your checkout: `git pull`, then `blood pkg fetch`; `blood` 0.0.19 fetches 0.0.20 by itself. Games made by `tools/bones new` need nothing more. [Updating](README.md#updating-from-020) tells how to do it by hand, and what a project in a folder of its own needs.
- Two spellings that Blood 0.0.19 took and 0.0.20 refuses, should your own code have them: a `view Vec<T>`, such as `map.get_view(k)` gives, where a generic function takes `[T]` (pass `v.view_of()`), and returning a part of a text that `??`, `if` or `match` picked (take the part inside each branch).
- Beacons (`show_beacons`): the rocks in the sea and the boulders on the shore are there again.

## [0.2.0] - 2026-12-23

**In short**, for anyone who makes games and has two minutes:

- **Characters** in three styles (flat planes, painted, lifelike) from a few words of text, with clothes, hair, moves and faces; also creatures, and rigged models made elsewhere.
- **Many players**: a world on one server for a thousand and more, measured with simulated players on one machine, not yet over the internet. Worlds of several zones are experimental.
- **One screen, several players**: split screen for two to four, and further cameras for monitors, mirrors and maps.
- **Gamepads** reach everything in a game made with `kit`, and show the signs of the pad in the hand. Not tried with real pads yet.
- **2D**: `.aseprite` files, packed sheets and Tiled maps load straight from the file, also while the game runs, and puppets move on 2D skeletons. **3D**: FBX files load wherever models do.
- **Text** in every script, with right-to-left screens, plural forms and input methods.
- **Picture**: area lights, decals, antialiasing over time (TAA) and compressed textures. In `gfx` all of them are off until you ask for them.
- **For AI and testing**: `tools/bones record` makes training data for world models, `bench` measures how well somebody plays, `players` lets programs play and report faults. Residents, characters who live in a world for days, are experimental.
- **Extensions**: grafts are mods that players drop on a game, organs are modules that you add to your own.
- **Where it runs**: browsers use up to four threads; browsers without WebGPU are experimental, and not every game runs there. Windows is new and tried on one PC only.
- **Starting**: twelve small complete games to begin from, with `tools/bones new NAME --kind first`, and a library of models, materials, effects and sounds.

**What you have to do when you come from 0.1**: read **Changed** below; most of its lines that ask something of you say what to do. If you play over the network, build the relay again and give all players the new game.

### Added
- `tools/bones character` takes `.fbx`: `adopt hero.fbx` puts a rigged person on our skeleton, `film ranger --move dance.fbx` lets a character of ours do its moves. In code `cast.learn(gltf.read_any("dance.fbx", bytes, gltf.Options {})?.model, "")`.
- `ui`: `Area.yields`: a box that gives way to what others put on the screen; the plate of `Kit.invite` does, so it no longer covers a line of your game at the lower edge.
- **FBX:** versions 6000 to 7700, with skeletons and moves. `tools/bones assets info FILE` says what was left out. Ship .glb: it is smaller and loads faster. Such files load wherever models do: `gltf.read_any`, `asset` with hot reload, `model file=chair.fbx` in scenes of `kit`, `tools/assets.sh` and `tools/bones assets`. Bytes or text, with materials, pictures and blend shapes. `gltf.fbx.write` writes them. What is not read stands in [engine/gltf](engine/gltf/README.md).
- `games/fbx_demo`: a fox written as FBX, read back, from clay to colours to a walk in a meadow. A recipe puts a moving figure from an FBX file into a game, natively and in browsers, with what hangs on its bones, a thing in its hand and a tint of its own; `tools/bones screenshot` says why such a figure is white or missing.
- A model that cannot be read says why everywhere: in scenes (`level: chair.fbx cannot be read: …`), in `tools/bones screenshot`, `check` and `info`. Empty files and the notes that Git LFS leaves are named as such, files without polygons too (`gltf.unseen`); an FBX warns of subdivision, of moving materials and of old Blender files that are 100 times too small. `bones assets info` lists meshes, bones and nodes by name.
- `tools/bones bench run my_game` says how well somebody plays: tasks as short texts in `games/GAME/bench/`, played over many seeds by the players that come with Bones and by a program of yours (`--yours`), such as an agent with a language model. Every score comes from playing the inputs again in a clean build, and a lead that may be chance is called a tie. What it cannot find out stands in [docs/BENCH.md](docs/BENCH.md).
- `agent`: the full state lists under `may_vary` the values a tool may give a game, such as `sun` and `wind`; `tools/bones bench check` names them when a task asks for another.
- `kit`: the note `restarts` tells tools that the player began again in a menu. `tools/bones bench` ends the run there, so that nobody is paid twice for the same coins.
- `start_third`, `start_tiles` and `start_click` bring a task each, which `tools/bones new` puts into your game too. `BONES_VARIANT=7` starts another night in `start_tiles` and `start_click`: stars, glooms and husks stand elsewhere.
- `tools/bones players my_game`: up to five programs play your game with words such as `go`, `take`, `talk` and `explore`, and know only what their figure sees, hears, reads and remembers. A fault counts only when its inputs show it again in a fresh game. Four scripted players come with it; your own joins with `--yours`. [How](docs/PLAYERS.md), [what was measured](tools/players/README.md).
- `agent`: `promise("health is never below 0", hp >= 0)` tells tools of a rule of your game that was broken, `busy("scene")` that the game itself holds the figure for a while. `cue_at`, `says`, `secret`, `sight`, `eye`, `walls` and `screen` tell such players more; games on `kit` need none of them.
- `games/planted`: a small game with six bugs to choose from, to try testers on.
- `kit`: `Level.hides(name, from, to)` says whether something solid stands between two points. `ui`: `Ui.shows()` gives the words and choices on the screen.
- `cast`: words for clothes in a recipe: `ends=` for a scarf (0 for none), `turns=` for how often it goes round, `lining=` for the inside of wide sleeves; `Options.whole` keeps the skin that clothes cover, for measuring.
- `residents`, experimental: characters with a home, wishes, habits and memory who live in a world for days and wake only when something concerns them. Habits are rules in a text file and need no model; an outside program may think for them over stdin and stdout, within a daily budget. A scripted one comes with it.
- `start_world`: `serve --residents games/start_world/residents` lets three people live on the hill. Their names say that they are machines, a note on the screen says it again to whoever speaks to one, and `/mute oda` quiets one.
- `cast`: townspeople from one number: `cast.folk(7)`, `cast.folk_of("baker", 7)`, or `npc who=baker-7` in a scene. 18 trades, four ages, five builds, light enough for crowds. `cast.Throng` lets them walk through streets, talk in small circles and lean against walls; `Actor.stance` and `Actor.gesture` are ways to stand and to talk with the hands. `games/crowd_view` shows them.
- `geo.Material.skin`: skin with pores, blotches, stubble or freckles and soft edges of shadow, and eyeballs with an iris behind the cornea.
- `geo.Mesh.loose`: how far single vertices of a `firm` mesh follow mixed matrices after all, so that an armpit draws in and does not swing out.
- `cast`: people who stand are alive: they breathe, shift their weight from leg to leg with planted feet, and change between ways of resting their hands, each in an order of their own. Walking, no two people and no two steps are quite alike, and arms swing beside the body and its clothes.
- `cast`: the line `gait` in a recipe says how somebody walks and stands: `gait tempo=0.9 weight=1.4 age=70`. Without it the body decides.
- `cast`: `hero.hold("NAME", cast.Zone.ArmR, 0.9)` keeps a pose or a looping move over one part of the body until `release`, under whatever `play` brings.
- `anim`: a recipe may say `stay`: its last pose lasts until the next move. `death`, `death_front` and `sit_down` do, so the fallen lie where they fell until `get_up_back`, `get_up_front`, another move or `stop`.
- `cast.adopt`: a rigged model made elsewhere, on the skeleton of our people: it walks, looks, talks, holds things and plays its own clips. Joints are found by name, by place or by a small table; rest pose, units, axes and proportions may be anything, missing fingers, toes and spines are added. `Cast.export` writes a character with skeleton and moves. In the tool: `bones character adopt hero.glb`, `bones character export ranger`.
- [Characters](docs/CHARACTERS.md): a guide from the first figure to a finished hero in each look, with garments, haircuts, parts and creatures of your own, and [every word of a recipe](docs/CHARACTER_WORDS.md) with its range.
- `Cast.learn`: the moves of a file made for any other figure, with or without a skin, on one of ours. `bones character film archer --move dance.glb` shows them.
- `cast.unused(recipe)`, and `bones character check`: names every number of a recipe that its look does not draw. Lips take the colour of the skin in every look unless `colours lips=` names one.
- `tools/bones character`: people made of words without opening a game. `new` writes a recipe and a small viewer, `sheet` shows it from all sides in one picture, `film` a move, `check` names every fault with its place, `list` shows haircuts, clothes, gear and faces, `random` invents people. Also over MCP.
- `cast`: people in words. `look facet|painted|real`, `body age=34 sex=female build=athletic`, `hair bob`, `wear jeans`, `gear staff at=grip_r`, `pose relaxed`, `mood happy`, and `seed 12` for a believable person by chance; 22 cuts, 38 garments, 14 things and 27 sockets, listed by `cast.ready` and `cast.sockets`. A game adds its own cut, garment, mesh or whole part through `Options.own`, `Options.meshes` and `cast.build_with`.
- `anim.Talk`: who says a line nods on the words that matter, shifts the weight and speaks with the hands. For bodies a game moves itself; `cast.Actor.gesture` is for people of `cast`. In `games/village` lips follow the words on the screen; before, they read the name of the text.
- `anim.Brace`: people who push a crate or a barrel take hold of its edge, lean on it and walk with short steps. The hero of `games/village` does.
- A small game, [Crag](https://github.com/spacemandev-git/bones-games-engine/blob/v0.4.0/games/crag/README.md): fight the thornback in a ring of stones. It shows choreography written as text, with feet that stay where they stand and a blade that lands to the frame, and one walk by four characters whose recipes differ in a few words.
- `cast`: `Actor.wind`: wind in the world lifts cloaks, skirts and hair, also of somebody who stands still. `anim.Spring.push` does the same for a single chain.
- `cast`: faces as in life. `person:12` is a believable stranger for every number, `person:12:woman age=70 tone=0.8` narrows it down; `nora` and `tomas` are finished by hand. Recipes know `real`, `broad`, `hump`, `mouth`, `open`, `slant`, `wide`, `odd`, `corners`, `grin`, `curl`, `bare` on the `face` line and `crown` on the `body` line, see [the README](engine/cast/README.md).
- `anim`: `Face.named("happy+brow_up:0.4")` makes an expression from words, `Face.of_move` gives the one that goes with a move, and `FaceRig` moves any face that has joints with the usual names. Talking faces close their lips on m, b and p and raise their brows on stressed words.
- `games/cast_view`: `SHEET=build/faces.png VIEWS=looks` puts faces from all sides, in all lights and moods, into one picture.
- `cast`: creatures from recipes: `thornback`, an armoured beast whose tail strikes a given point at a given moment, `gustling`, a feathered young beast that beats its wings, and `ashwarden`, a hooded spirit that rises from a heap of cloth. A `cast.Being` walks on any ground, looks, blinks and plays moves; the game `creatures` shows them. See [the README](engine/cast/README.md).
- `cast`: two more creatures: `grumm`, a heavy brute that walks on its knuckles, roars and slams both fists on a given point, and `palemaw`, a plant that creeps on its roots, winds its stem back, bites and swallows. `games/brute_view` shows any creature in a studio, as a turntable, a strip or a film.
- `anim`: `Treads` keeps the feet of bodies with any number of legs planted on uneven ground, `Knobwork` reads moves for bodies that are not human from text, and `bend` is a quick two-bone reach for them.
- `geo.Mesh.firm`: a skinned mesh that keeps its thickness at bent elbows and twisted wrists. Characters of `cast` use it.
- `cast`: arms, sleeves and bare legs grow out of the trunk and fingers out of the palm in one surface, and the collar bone rises with the arm. `cast.folds` measures where skin and cloth fold sharply.
- `cast`: a recipe with a number out of range, with `nan`, or with a misspelt setting is answered with the part, the setting and what it should be. Recipes that hold a setting nothing reads now fail: take it out.
- `cast`: hands with five separate fingers and a jointed thumb, shaped by one word in a move (`hand_r fist`, `relaxed`, `point`, `spread`, `grasp`, `thumb_up`), and sockets with fixed names for gear (`Actor.joint("grip_r")`, `"on_back"`). Old joint names, moves and recipes keep working; whoever turned `fingers_l`, `curl_l` and `thumb_l` by hand calls `anim.shape_hand` instead.
- `cast`: hair looks like hair: it covers the whole head at every distance, falls in fine strands from a parting and shines along them; beards, fur and plumes are made the same way. `hair cut=NAME` in a recipe picks one of 22 haircuts, from `curtain` and `crop` to `curls`, `coils`, `buzz` and `shaved`, and its numbers make new ones.
- `cast`: tied hair: `hair cut=ponytail`, `bun`, `braid` or `braids`. Tails, braids and hair that reaches the shoulders swing on joints of their own.
- `geo.Material.strands` lights any surface as hair.
- `cast.Options`: a part left out with `without` can be put back in another form with `extra`; until now `without` removed the added line as well.
- `cast`: five low-poly heroes, `fighter`, `archer`, `mender`, `veteran` and `smith`, and recipe words for their gear: belts with buckles, pouches, harness, shoulder plates, quilted panels, cloak, hood, scarf, apron, braid, scabbard, quiver and more
- `cast`: `Fighter` moves a character with sword, axe, hammer, bow or staff: it draws and stows, stands ready, strikes, blocks, leaps, looses arrows that fly, casts, and tells the game when a blow lands. [`games/heroes`](https://github.com/spacemandev-git/bones-games-engine/blob/v0.4.0/games/heroes/README.md) shows all of it.
- `cast`: people in clear flat planes. The line `look facet` in a recipe builds them on the same skeleton with the same moves; `wayfarer` and `wanderer` are two to start from, and [the README](engine/cast/README.md) lists the functions for gear and haircuts of your own.
- `cast`: packs, rope, scabbards and lanterns have joints and lag behind the body; the arm that carries a lantern keeps it clear of coat and leg. `anim.refresh` places the joints below one that you moved yourself.
- `cast`: people that look painted by hand. The line `look painted` in a recipe gives smooth, strong shapes, big sculpted locks, cloth with thick edges and folds, and brushed light; `courier`, `falconer` and `ferryman` are three to start from, and [the README](engine/cast/README.md) lists the words.
- `geo.Material.paint` shades any solid surface as if by hand, and `contour` gives it a thin dark outline.
- `tools/bones record my_game --hours 2` turns any game that has `agent` into training data for world models: many games at once, with pictures, actions, exact depth, objects, classes, normals and motion, sound, state and rewards in plain tar, PNG and NumPy files. `--again` makes the same episodes once more in another size, `--check` looks for faults. A program can also [step many games live](engine/episode/README.md#live).
- `tools/bones bench models` checks a model that predicts how a game goes on, against what the game really did: other actions, things out of sight, the camera, rewards, long runs and unseen worlds. You run the model and hand in its pictures. A check for your own model, not a ranking; no learned model has been measured with it yet.
- `kit`: a recorded game varies its sun, clouds, haze, fog, wind and exposure from the number of the variant without your doing; the lens and the height of the eye with `--camera`.
- `agent`: five optional calls for games that are recorded as training data. `variant()` gives a number to build another world from, `varied`, `reward` and `done` say what was chosen, what was earned and why the run ended, `recording()` is true while a recorder is at work. `BONES_VARIANT=7` tries a variant without one.
- `kit`: `Level.open_with` opens a scene with edits made before it is first built. The game `start_third` uses it to make another village from every number: houses, hills, season, weather, sun, people and camera.
- [docs/WORLD_DATA.md](docs/WORLD_DATA.md): how to make training data for world models out of a game, what every file holds, and what to rely on. `docs/world_data.py` reads it with Python alone; `tools/record_check` checks a set, writes a small exact one to try a loader on, and lays all layers of many moments side by side in one picture.
- `games/rally`: `BONES_VARIANT=7` starts another drive from every number: place on the road, season, hour, car, rivals, weather, time, sun and seat. A tool may hold any of them still: `episode 1 7 car=0 season=2`. While recorded, the car steers only as told and the instruments are off.
- `games/show_isle`, `games/show_ruins` and `games/show_jungle` answer `tools/bones` and can be recorded. `BONES_VARIANT=7` begins elsewhere for every number, at another hour or with another light.
- `show_isle` takes grafts, with two to try: `frost_night` lets winter fall on the isles in one breath, `sky_whales` brings whales up out of the sea of clouds. Tab opens the page Mods while you play.
- `start_coop`: `BONES_SEED=n` picks the match, so that a script can play the same one again.
- `games/show_neon`: `BONES_VARIANT=7` builds another street from every number: houses, shops, signs, doors, rain, dark signs, passers, train, start and lens. The game answers `tools/bones` now.
- `kit`: labels name what a level shows without your doing: the ground, houses (one thing with its doors), models by their file name, characters by theirs, cars. Models whose name begins with a plant's are plants.
- Browsers without WebGPU, experimental: games run on WebGL2 there, with no change to the game. 2D ones look the same; 3D ones lack grass, fire, smoke, dust and sparks from the GPU, and bounced light, and eight of the eleven 3D starters run. A game that needs more tells its player so. Build again and publish the whole folder: it holds two more files. See [rhi](engine/rhi/README.md#browsers-without-webgpu).
- `gfx`: area lights (rectangle, disc, tube) with soft shadows and right highlights, light profiles and IES files, pictures thrown by a spot, inner cones, lumen, candela, lux and kelvin, light groups, contact shadows, and reflections from the picture on wet and polished floors. All off by default. Scene files have them too: `light rect size=1.4,1.8 lumen=260 kelvin=4300`. See `games/light_demo`.
- `gfx`: decals, pictures laid onto what is there before it is lit: `Frame.decals` lays cracks, moss, puddles, posters, footprints and hits on models and land, with fading rings for marks made in play. 23 recipes in `library/decals`, `decal` and `building worn=` in scene files, `Kit.mark`, `Hero.track`, `Ride.track`, `vehicle.Tread`, `Town.wear`, `mat.Baker.decal`. Off unless asked.
- `gfx`: `post.taa`, antialiasing over time. Railings, cables, leaves, hair and highlights hold still in motion, and a `post.scale` below 1 is filled up instead of blurred. Off by default in `gfx`. Games made with `kit` have it by themselves on the Low and Medium quality levels, which draw a smaller picture, and on all with `KitDesc.taa: true`. Call `Frame.cut` where the picture jumps to another place.
- `gfx`: labels for training data. `frame.labels(gfx.Layers.ALL, w, h, tick)` before `begin` and `frame.take_labels(false)` after the submit give the picture with exact depth, thing numbers, classes, normals and flow of the same moment; `batch.name(model, "wolf", "animal")` says what a model is. `frame.motion` gives the former place of everything in view alone.
- Even motion on every screen: `App.dt` and `App.time` follow the beat of the screen, and `app.Ticks` draws between the last two ticks on screens that are not 60 Hz, at most one tick later than before. `stage`, `kit` and all starters do it by themselves; a loop of your own takes `ticks.due(app)` in place of adding up `app.dt` ([how](skills/bones/references/frame.md#the-order)).
- The 2D demo `games/sprite_demo` has three more games, one file each: a plane over a summer sea with wasps, mines and an airship, a mage in a crypt lit by fire, and a click game with jewels. Its village has something to do as well: nine dark lamps to light. Tab goes on to the next, or start with `BONES_SCENE=flight`, `crypt` or `jewels`.
- `sprite`: `Camera.glide` lets pixel art move by single pixels of the screen, as sharp as before. Far layers and a hero under a soft camera no longer tremble by one art pixel. Off by default, as it draws at the full size of the screen.
- Grafts: mods for Bones games. Players drop a `.graft` file on a game and switch it in the menu; it brings files, rules, or a whole new way to play. Its code is written in Blood and runs in a closed box, natively and in browsers with the same results.
  `tools/bones graft new my_first start_top` begins one ([docs/GRAFTS.md](docs/GRAFTS.md)); `build`, `play`, `test`, `pack` and `list` do the rest, and `tools/dev.sh GAME GRAFT` loads it again whenever you save.
- `graft` and `nerve`: what a game needs to take grafts, and what they are written with. `start_top` takes them, with three to try: `frost_garden`, `ghost_wolf` and `moon_harvest`; so does `start_coop`, a game for two, with `gusty_night`: who lacks it gets it from the host after a question.
- `net`: `RoomDesc.extras` names the grafts of a room. Whoever comes with others is turned away and told what differs; `Online.lend`, `Room.offer` and `Online.answer` hand the host's to those who agree.
- `rhi`: `Plat.file_fence` keeps a game to the files of one folder, whatever names stand in files that others wrote. Games with grafts do it by themselves, so a graft can neither read a player's files nor call a server.
- `kit`: a page of switches in the title menu (`Kit.page`, `switched`), for grafts and other extras.
- `rhi`: `Plat.dropped` gives files that were dropped on the game, `file_put` lays a file over another, `dir_list` lists a folder.
- [`wasm`](engine/wasm/README.md): a small, closed machine that runs WebAssembly inside a game, natively and in browsers with the same bits: a budget of instructions, calls into the game as answers, marks to go back to, states to save and hash. It is what grafts (mods) run on.
- The game `games/market`, [Lampwick](https://github.com/spacemandev-git/bones-games-engine/blob/v0.4.0/games/market/README.md): a market town for everybody at once, over the network, in the browser, or alone. Carry crates, trade with other players, talk, and let the lanterns rise together. It shows `realm` with accounts and a store, one set of rules for server and client, and hundreds of clothed people on the screen. `tools/market-crowd.sh 1020 FILE` fills its square with real connections.
- `town`: `Recipe.keep` lists ground that no house or street may take, such as a quay; streets end at its edge. `Pen.paving` lays a level pavement of worn setts.
- `kit`: while a tool plays, `Kit.over` leaves the note `last round`, so that the playtester knows when it has lost.
- `tools/bones run GAME --draw=false`: a game that runs without a graphics card, for `play`, `state`, `set`, `call` and `time`. `look` says that there is no picture.
- Windows, new and tried on one PC only (Windows 10, an RTX 5080, Vulkan): games run there, and `tools/pack.sh GAME "Title" windows` makes a zip for players. Games are built for it on Linux; Bones itself is not made for Windows yet. [docs/WINDOWS.md](docs/WINDOWS.md) says what was tried and what was not.
- `games/residents_demo`: a mill for one player and no server. Mara lives there, remembers what you ask for and does it in the evening; `MILL_RECORD` and `MILL_REPLAY` repeat a day without the thinker.
- Native games run without a graphics card or driver when nothing is drawn: `BONES_HEADLESS=1 BONES_DRAW=0`, for tests of the game itself on a server. So does `tools/bones playtest --draw=false`.
- `ui`: text by finger. `Ui.code_field` takes the code of a room and opens a pad with just its letters under a finger or a gamepad (`net.CODE_LETTERS`, `net.CODE_LEN`); for a `Ui.field` phones show their own keyboard, once a game without `kit` calls `app.keyboard(ui.wants_keyboard())` after `finish`. A phone can join a friend's room in `start_coop` and `flight`.
- `kit`: items of your own in the title (`KitDesc.more`, `Kit.picked`, `Kit.aside`). The `coop` starter has "Play together" there: open a room, or type a friend's code; a host stands alone in the garden until the friend arrives.
- `ui.Pause`: a pause menu for games without `kit` in one call. Escape, Start, another window or a button on touch screens opens it. The starter and First Game (and its guide) use it.
- Hints name what the player holds: `Kit.keys` answers the key, the gamepad's button or the label on the touch button, whichever was used last; `Kit.controls` is the line of the title; `Ui.control` and `Ui.pad` do the same without the kit. `Kit.rumble` shakes the gamepad, and voices follow their own volume.
- Organs: modules that extend the engine. A package with one shape (`engine/organ`) that a game takes in with one line; the build calls all of them in an order that follows from what they declare.
- `kit.Body` hosts the organs of a game: their controls and settings in the menus, their blocks in scenes, their goals before the playtester, their state in saves. `games/start_third` shows it.
- The organ [`weather`](organs/weather): rain, storm, mist and snow that come and go by themselves, wet ground, wind, thunder, and a report for other organs.
- The organ [`fishing`](organs/fishing): rods at the water, seven fish, a line that can break, and a book of catches that is saved. A game can put the rod into the hero's hands (`Fishing.fist`). With `weather` in the game, rain brings the fish up.
- The game [`lakeside`](games/lakeside): both organs together, a soup of three kinds of fish and a stone that calls the rain.
- `tools/bones organ`: `new` makes an organ with tests, a demo and a workflow that tests it; `add` takes one from a Git repository into your game. It shows first what the organ, its tests and its demo bring and may touch, changes nothing before you have seen that and say `--yes`, refuses what it cannot read for certain, leaves behind files that steer editors and agents, and never runs its code. `remove`, `list`, `demo` and `undo` do the rest.
- `tools/bones scene` and `preflight` know the blocks that the organs of a game bring; `scene blocks GAME` prints them too.
- [docs/ORGANS.md](docs/ORGANS.md): what organs are, your first one in ten minutes from `new` to published, how they meet, and what they may touch. An organ's own repository tests itself inside the engine with one step, `.github/actions/organ`.
- `ui`: `Settings.extras`, lines that a game adds to the settings. With any, the screen has a tab "More".
- `kit`: `Kit.air_now` sets weather and wet ground for one picture, `Kit.words` holds more blocks for scenes, `Kit.rebind` gives an action another key.
- `tools/bones playtest GAME --paths` also writes where the player went in every run, with goals and findings, as a text file to draw or measure.
- A small game, [Low Tide](https://github.com/spacemandev-git/bones-games-engine/blob/v0.4.0/games/low_tide/README.md): carry five bells home over the sand before the sea returns. It shows a tide that rises over a beach, wet sand as a surface shader, and a start behind a picture.
- Plants for close 4K pictures, off by default: `ForestDesc.picture`, `TurfDesc.floor`, `GrassDesc.fine`, `bark_pictures` and `fallen_leaf`.
- `terrain.ViewDesc.fine`: snow drifts, glitter and cracked rock close to the lens. Off by default.
- `water.WaterDesc.shore_detail` draws a beach down to bubbles and wet ripples, `fine_drops` in `fluid` drops that fill the picture. Off by default.
- `kit`: games can be played on a touch screen to the end: a pause button and one for every `bind` appear once a finger is used (`KitDesc.touch_controls: false` leaves only the pause button). A game pauses when the player goes to another window, unless `KitDesc.pause_away` is false.
- `ui`: `touch_word`, a touch button with words inside, and `Ui.grabbed`, the fingers that hold something of the interface.
- `logic`: `Actions.hold` lets a button on the screen press an action, and `Actions.taken` keeps the fingers on such buttons (`Ui.grabbed`) away from the touch sticks.
- `net`: `Field.soon` marks a number that others must see at once, like the number of a blow: a change of it goes with the next snapshot of everyone near, also from far away.
- [`ws`](engine/ws/README.md): WebSockets (RFC 6455) and UDP for servers with thousands of connections and for native clients, written in Blood, with a limit on everything that strangers can make grow. `tools/relay` runs on it and closes connections that break the rules of WebSockets, or that greet without the headers the standard asks for.
- `realm`, experimental: a world larger than one process: `serve_zone` runs one part of it, and players walk from one part into the next, on one machine or several. If a zone is killed, even in the middle of a crossing, nobody is lost or doubled. `tools/realm-zones.sh` starts four; [how to write one, and what does not work across a border](engine/realm/README.md). When a busy machine gives a zone no time for a moment, up to a second, its players are not put back for it.
- `realm`: worlds that a thousand and more players share. `serve` runs your `World` on a server without a window: UDP and WebSocket on one port, everything encrypted, limits against strangers, a status line, a clean end. `Visit` is the player's side, native and in browsers. New and measured over loopback only; [how, and what it does not do](engine/realm/README.md).
- `tools/bones new NAME --kind world`: a starter for a world that hundreds share, [standing stones to raise together](games/start_world/README.md): names, talking, accounts or guests, server and player in one program. `tools/bones run` starts its server and a player, once more another player, and `--crowd 100` simulated ones; `stop` saves the world. The first 28 are finished characters, each in clothes of their own; they pull in line, and dance and drink around the fire.
- The `world` starter: a stone tips over on the last bit and lands with weight, dust and a shake of the ground; three ropes with room for twelve who heave together, cheers when the ring is whole, grass that bends underfoot, and woods on the hills.
- `ui`: `Ui.secret`, a field for passwords.
- `realm`: a `Store` that keeps a server's world through crashes and power cuts: records in memory, saved every second by a thread of their own, everything a tick changes together or not at all. `tools/realm-data` lists, shows, copies a running world, checks, compacts, exports and imports it.
- `realm`: accounts: guests, names with passwords (Argon2id), keys (Ed25519), tickets for coming back, roles and bans. Passwords are worked out by threads of their own, every kind of flood and guessing has a limit, and names that look alike are one name. `RealmDesc.accounts` and `World.wishes` on the server's side, `Visit.open_as` on the player's.
- `net`: `Session` and `Porter`, an encrypted connection between a player and a dedicated server that thousands share: a server only your game knows, reliable and unreliable messages, and players who come back after a break or from another address. Early and unaudited; [what it protects against and what not](engine/net/README.md#sessions-one-player-one-dedicated-server-encrypted).
- Compressed textures: `Frame.pack_textures()`, or `BONES_PACK=1` in the demos, keeps textures in a quarter of the memory, as BC7 on desktops and ASTC on phones and Apple devices; off unless you call it. `tools/assets.sh texture` makes KTX2 files, and `gltf`, `asset` and `gfx` take them. New packages: [press](engine/press/README.md) packs on the graphics card, [blocks](engine/blocks/README.md) on the processor.
- The game `games/flight`: fly a small plane and a helicopter from a mountain airfield. Mail drops, a canyon run, a rescue above the clouds, short strips, and a formation race for two over the network. It uses 21 engine packages at once.
- `gfx`: `Post.least_scale` sets how far dynamic resolution may go down.
- `terrain`: `canyon x= z= reach=` keeps a canyon in one part of a large map, a `road` with `grade=0` is one level strip, for a runway, and levelled or painted ground stays so in fine tiles (`Map.calm`, `Map.painted`).
- `terrain.Builder` and `foliage.Planter` make a land and its woods in many short steps, with the same bits as `build` and `Scatter.new`, so that a loading picture can move meanwhile.
- `ui`: `Ui.offer_last` makes Enter and gamepad A press a button of your own at once, as they press the main item of the ready screens.
- `net`: `Online.enter` opens or joins a room from inside a game, not only from the settings at its start.
- `vehicle`: `Plane.state`, `Plane.set_state`, `Copter.state` and `Copter.set_state` give and take everything about a craft, for rollback and replays.
- `games/rally`, Tarn Valley: a hill rally over 4.3 km with three cars, three kinds of weather, rivals, ghosts, pace notes, medals and replays. It puts terrain, foliage, town, sky, vehicle, phys, vfx, mixer, ui, seq, logic and agent to work together.
- `phys`: `World.ballast` puts a shape's centre of mass where you want it, as a low car or a keel needs, with an inertia of your own or one that is worked out.
- `foliage`: `ForestDesc.shade` lowers the detail of tree shadows alone; 0.4 is hard to tell from 1 and costs about half.
- `foliage`: `Forest.refine` changes both kinds of detail while the game runs, for quality settings that act at once.
- `tools/bones playtest` drives: it holds the throttle and steers after a marker that keeps ahead of a vehicle.
- `anim.Walker.steady()`: where a walker is, without the bumps of the ground. Let a camera follow this instead of `at`, or it shakes on rough ground and stairs.
- Threads in the browser: `par.chunks` runs on up to four threads there, with no change to your game and with the same bits. Build again with `tools/build-web.sh` or `tools/pack.sh` and publish the whole folder: it holds a second game file and `isolate.js`. A static host needs no settings, and threads start with a player's second visit; on itch.io switch on "SharedArrayBuffer support". Without them the game runs on one thread as before. [How it works](docs/WEB_THREADS.md).

  What it gives, in Chromium on an M4 Mac at 960x540:

  | Scene | Frames per second, 1 thread | 4 threads | Game code per frame, 1 thread | 4 threads |
  | --- | --- | --- | --- | --- |
  | 25,000 walkers finding their way | 18 | 60 | 53.3 ms | 7.7 ms |
  | 6,000 falling bodies | 10 | 48 | 95.4 ms | 13.8 ms |
  | 3,000 falling bodies | 55 | 60 | 12.6 ms | 7.0 ms |
  | 10,000 walkers | 59 | 60 | 6.5 ms | 2.8 ms |
  | A cloth curtain; 4,000 dancers | 56 to 60 | 54 to 56 | 3 to 4 ms | no gain |

  Big crowds, much physics and the making of large worlds gain. Light scenes do not, nor do those that wait for the graphics card.
- A check for flicker: faces of one model with different colours in the same plane are found by `model check`, by `bones preflight` and, with `BONES_MODELS=1`, in any running game.
- `foliage.grow_in` grows a plant in a bark that you made yourself, and `geo.Steps` is an exact, quick table for a rising function from 0..1 to a byte, such as a colour curve.
- `swift tools/test/safari.swift build/web/GAME` runs a web build, or every scene of a built site, in Safari's engine on a Mac: first picture, frame rate, GPU errors, a screenshot.
- When a browser game needs more than ten seconds to start, one line on the console says when each step was done: graphics card, helpers, game file, shaders, pictures.
- READMEs for [`app`](engine/app/README.md), [`geo`](engine/geo/README.md) and [`par`](engine/par/README.md).
- `tools/test.sh`: every test side by side; `--changed` runs only those your changes touch.
- Twelve small complete games to start from: `tools/bones new NAME --kind first`, or `third`, `side`, `top`, `boat`, `flight`, `race`, `tiles`, `click`, `coop`, `world`, `split`. Eight of them keep their world in a scene file that the running game follows.
- [`kit`](engine/kit/README.md): the wiring every game shares, so that a small game fits in 200 lines: window, sky, camera, keys and gamepad, menus, settings, heroes, vehicles, creatures that chase, levels with pickups, goals, gates and people, films, and `kit.Country` for landscapes.
- `kit`: people and heroes are finished characters of `cast`: `npc who=witch` in a scene file, `Hero.cast` and `Kit.actor` in code; the starter games show them, on greener ground and in better light.
- A shared library in `library/`: 87 models, 70 materials, 46 effects and 124 sounds. `tools/bones assets search "something to sit on"` finds them by words.
- `tools/bones` makes content as well: `model`, `mat`, `sound`, `vfx`, `terrain`, `town`, `scene` and `seq` describe, change, draw and check without a game. `preflight` checks a whole game before you show it, `guide` explains one topic.
- `tools/bones playtest`: goes back in time instead of starting anew, leaps gaps, fights what takes many blows, checks the gamepad, and with `--web` repeats its best run in the browser.
- Input scripts and tools can press and move a gamepad, natively and in browsers.
- [`theatre`](engine/theatre/README.md) plays a film's sounds, effects, clips and voices by name; actors speak their subtitles with moving lips.
- `seq`: recorded films hold stereo sound; accents, folded subtitles, and framing for narrow pictures.
- `mixer`: babble voices from text, sound that comes round corners and through doorways, hearing by direction for headphones, Ogg Vorbis files, more musical styles, stingers and changes of song in time.
- `anim`: faces in clips, from recipes, speech and glTF; people who stagger, fall and get up (`Walker.shove`, `Doll`); dogs, horses and cats steered live (`BeastWalker`); two moves for getting up.
- `gfx`: `Post.lens`, a depth of field that keeps sharp edges clean; `Frame.blur_from` chooses the camera that motion blur starts at.
- `sky`: looks, a whole mood under one name (`sky.Look.named("rainy_dusk")`) or in a few lines of text.
- `vfx`: smoke goes behind glass and under water. Call `fx.draw_behind(mut frame, batch, mut cmd)` just before `batch.draw_late`.
- `vfx`: the look `dust`, for haze behind wheels, hooves and falling walls: no outline, bright at the rim against the sun, thin close to the camera.
- `vfx`: `fit` takes a reference film apart into layers, reads AVI, and says how far off the effect was and is.
- [`floorplan`](engine/floorplan/README.md) and `plans`: a drawing of a floor plan, or a plan written in letters, becomes a house with doors, stairs, windows, roofs and furniture.
- `water`: any number of rivers and lakes, as long as they share 32 styles; the rivers of `terrain` flow in it.
- `puppet`: figures of bones for 2D games. A few lines of text make a knight, a fox, a dragon, a spider with their pictures, a walk whose feet do not slide, run, jump, hit and idle; clothes and weapons change while it runs, tails and cloaks swing, meshes bend. Also reads DragonBones JSON with its atlas and says what it leaves out. `tools/bones puppet show knight` makes a picture of all its clips, `check FILE` says what to mend.
- The game `games/puppet_demo`: a hero to steer who changes clothes, a dragon who rears up, thirty small runners, in evening light.
- `sprite`: `Batch.lean` and `Batch.net` draw pictures that lean and nets of triangles among the other sprites, in the same draw, on all three ways of drawing.
- `gltf`: levels of detail in one file, export of models with a texture atlas. `sprite`: isometric pictures from solids (`Lump`).
- `phys`: `World.drive_to` turns a joint towards a rotation; a `World` can be cloned.
- `net`: up to 1,024 viewers watch a match through the relay with a watch code that does not lead back to the room (`Online.present`, `net.Watch`). The [README](engine/net/README.md) tells how to run a relay.
- [37 short recipes](docs/RECIPES.md) for common wishes, each taken from code that is built and tested.
- Experimental, native only: sun shadows and reflections traced by the graphics card, with [`rays`](engine/rays/README.md) and a wgpu-native you build yourself: [docs/RAY_TRACING.md](docs/RAY_TRACING.md).
- Lantern Eve (`games/village`): a village game with a story, dialogue in two languages, lamps to light and a finale.
- The Last Lamps (`games/voyage`): a sailing game with cargo, islands, two lighthouses and a storm.
- Levels of detail in `gfx.Batch`: `add_levels` takes models from fine to coarse, picks one per copy and pass, and can end in pictures.
- `gfx.Batch.push_posed` draws whole animated models: moving nodes, several skeletons and morph targets at once, glass included.
- `gfx.Environment.roofs` keeps the light of the sky out of rooms, and a point light can be kept inside one room.
- `geo.Material.casts`: a material may throw no shadow, so a lamp shines out of its shade. The `glow` material does so by itself.
- Falling rain and snow (`Sky.draw_rain`, `Weather.SNOW`) and lightning with a visible bolt.
- `town` buildings have three levels of detail and a `town.View` that draws them; attics, stairs in towers and a great tower to climb.
- `city` cars drive to places you name and obey turn restrictions; courtyards, and shops you can walk into.
- `water`: breakers throw a lip that curls over, wakes reach 256 m, and `Water.spray` lists where water flies for effects of your own.
- `fluid`: `Liquid.mesh` turns the particles into a mesh.
- `anim.Walker.follow` animates a person that physics or navigation moves, stairs included; `nav.Crowd.place` sets one down elsewhere.
- `terrain.over` makes a map from heights made elsewhere; islands can join; `View.floor` leaves out ground deep under water.
- `vgeo` copies can be stretched along each axis, and meshes can be dropped again.
- `BONES_TIMES=1` prints what every GPU pass of a native game cost.
- [`globe`](engine/globe/README.md): a whole planet, from orbit down to the grass, from a seed or from map data in files.
- Worlds without a border: `Frame.rebase` and `sky.View.east`/`south` let a game move its origin while light, shadows and clouds stay where they are.
- `gi`: light settles in about 8 frames after a start or a cut; `Gi.stir` says that much has changed at once.
- For films: movement between ticks (`Batch.between`, `Drape.between`, `Vfx.look_back`), sharper shadow maps (`set_shadow_size`, `set_lamp_size`), pictures drawn up to twice as large (`Post.scale`), and `Stage.steady`, which keeps the quality. `BONES_ANISO=16` sharpens slanted textures.
- `stage`: `exposure`, `shadows` and your own `lights`.
- Films of a running game with real motion blur, camera keys and colour: `games/film` for any demo, `tools/film.sh` to run it, and [the trailer](https://github.com/spacemandev-git/bones-games-engine/blob/v0.4.0/docs/trailer.md) as an example.
- `tools/bones playtest` tells what it is doing without a terminal too, and what it has found when it is interrupted.
- `kit.Reel`: whoever films a kit game sets `Kit.reel` before each frame and gives it the clock, the input and the camera; the interface stays away, unless `interface` is set, and `finger` draws a dot where one rests.
- `kit`: ponds mirror lamps. A lamp near the water of a scene lays a path of light on it that the ripples break up. `Pools` also works without `Kit`.
- `agent.rewind`: tools go back to an earlier moment of a game instead of starting it anew. Write `if agent.rewind(g.k.agent.wish(), mut g, mut saves) is .Some(now) { g.k.keep(now.k) }` in `main`, and take over yourself what else of yours lies on the graphics card.
- Games made by `tools/bones new` pass `tools/bones playtest` as they are, the kinds `race`, `top`, `tiles`, `click`, `boat` and `flight` too.
- Gamepads, all in [docs/CONTROLLERS.md](docs/CONTROLLERS.md): hints, menus and settings show the signs of the pad in the hand (Xbox, PlayStation, Nintendo, Steam Deck, others), and yes and no sit where its family has them. Not tried with real pads yet.
- A gamepad alone reaches everything in a `kit` game: a keyboard on the screen for names, tabs, sliders, scrolling, and a pointer on the stick for games played by mouse (`KitDesc.stick_points`).
- Any device can play: *Set up the buttons* in the settings asks for each button of a pad, stick or wheel that nobody knows, and keeps the answer.
- `app`: `Pads` reads eight gamepads with name, family and abilities, and gives a pad that comes back its number again; `Look` turns a stick into a camera's movement, `Gyro` a turned pad, `Shaker` shakes by name, `Feel` holds dead zones, curve and speed.
- `kit`: `k.shake("hit", 1.0)`, `k.mine` for one pad of several, `k.pads_page()` for the gamepad's page of the settings in browsers, 15 KB that all starters with settings have. The game pauses with a sentence when the pad in use disappears.
- `rhi`: `Plat.pad_info`, `pad_raw`, `pad_map`, `pad_motion`, `pad_rumble` (motors in the triggers too) and `pad_light`. `logic`: `PadL2` and `PadR2`, the triggers pressed.
- `tools/bones playtest my_game --pad` plays to the goals on a gamepad instead of the keys.
- `kit`: two to four players at one screen, natively and in browsers. `KitDesc { players: 4 }` shares the window, each with a camera, exposure, controls and display of their own; others join with A on a gamepad or Enter, leave with Back held, and an unplugged gamepad pauses for all. `Kit.turn_to(p)` makes `actions`, `follow`, `keys` and `rumble` those of a player.
- `kit`: with several players at one screen, whoever plays on the left half of the keyboard leaves by holding Tab, and whoever has all of it by holding Backspace. The texts for joining and for a gamepad that is gone are `ui.join…` and `ui.seat_gone` in `ui.WORDS_EN`: translate them, or leave `ui.join` empty. `ui.Pause`, for games without the kit, takes its texts from there too.
- [docs/CONTROLLERS.md](docs/CONTROLLERS.md) and the help of `tools/bones play` list the numbers of all buttons and axes for input files, and `pad3`, `pad4`, `stick3` and the like for further gamepads.
- `tools/bones new NAME --kind split` copies Crown Hill, a cheerful game for two to four at one screen, with a monitor, a mirror and a map in it.
- `kit`: further cameras. `Kit.add_camera` with `aim` or `mirror` draws the world once more into a small picture, for a monitor or a mirror (`camera_mesh`), or for a map, a scope or a portrait in the interface (`camera_image`). One of 480x270 in every frame costs 0.16 ms on an RTX 5090.
- `gfx`: `Eye`, what a frame remembers of a camera, for games with passes of their own: `Frame.trade`, `expect` and `again`, `Wall` for pictures side by side, `Batch.add_live` for one on a model, `mirrored`. `sky.Eye` and `Water.look` do it for the sky and the sea. Games of one camera draw the same picture as before, to the bit.
- `mixer`: `Mixer.others`, more ears for several players: each sound is heard by the nearest.
- `rhi`: `BONES_TIMES=1` measures with `BONES_GPU=low` too, and up to 320 passes without a name.
- [`letters`](engine/letters/README.md): text shaping in every script, without a graphics card: Arabic joins, Devanagari and its sisters reorder, Thai, Hebrew, Khmer, Myanmar and Tibetan place their signs. On 100,000 real words it gives what HarfBuzz gives, but for one in one font; the README names what differs. A browser game grows by 70 KB (brotli) when it uses it.
- `tools/bones font cut IN.ttf OUT.ttf --text FILE…` leaves in a font only what the texts of a game can need: Noto Sans goes from 607 to 136 KB. `font show` tells what a font holds; both say what its licence asks. In code it is `letters.cut`. `tools/pack.sh` copies the licence beside a font into `licences/`, and names fonts that have none.
- A recipe for a line in any script with a caret that never cuts a letter.
- `ui`: text in every language. One call, `k.speak()` before `k.show()` (`u.canvas.speak()` without kit), and Arabic joins, Hindi reorders, Hebrew runs from the right, Thai and Japanese find their line ends, emoji have colours, and whole screens turn round for languages read from the right. Fonts for 20 scripts come with Bones and are only added when the words of a game need them; the others are the system's or the browser's. Games that do not call it look as before.
- `ui`: fields select, copy, cut and paste, move by whole letters of any script, also through lines with both directions, and take input methods in browsers. Backspace takes the last sign of a Hindi or Thai syllable, Delete all of it.
- `ui`: coloured emoji on Linux from an installed `NotoColorEmoji.ttf` (CBDT), flags, families, skin colours and key caps too. They were boxes. Emoji fonts of coloured outlines (COLR) are not read in colour.
- `ui.Strings`: plural forms of all languages of Unicode's list, `number` (`1.234.567`, `12,34,567`), `choose(app.languages())` for the language of the player, `pseudo_rtl`. `ui.check_languages` tries a screen in all languages of a game and names letters without a font and texts too long.
- `lines`: Unicode's rules for direction, letters and line ends as a package of its own. `app.languages()` tells what the player's system or browser prefers.
- `ui`: `Painter.draw_into` paints an interface into a texture, for a sign or a screen in the world; the board in `games/market` does so.
- The demo `games/languages`: 51 languages on one page, a dialogue in six, settings in Arabic, and a chat.
- `kit`: `k.texts(TABLE)` takes the texts of a game in all its languages and starts in the player's; with several, the settings offer a choice that is remembered. `Strings.language()` says which one is in use, `Strings.names()` what each calls itself.
- `tools/bones words my_game --lang ar` lists the texts that a language of a game lacks, those of the ready menus too. The menus come in English only; a game's own table brings the rest and may change the English.
- [`art`](engine/art/README.md), new: 2D games from the files a painter saves. Pictures and sheets, `.aseprite` files with layers, tags, slices and events, packed sheets (`.json`, `.atlas`), and Tiled maps with solid tiles, planks, lights and objects by plain words. `art.Shelf` loads them and follows every save while the game runs; a broken file keeps the last good picture and says what is wrong.
- `tools/bones sprite show FILE` pictures every clip of a file, or a map with what is solid; `check` says what is wrong with a file or with all art of a game; `pack` makes one sheet of many. `tools/bones new` says for games made of sprites where to put your own.
- `sprite`: the sheet grows by itself to 8 pages of 2048 x 2048, so games are no longer held to one. `Actor` plays clips by name with events on their frames, `Batch.nine` draws frames of any size, `Sheet.add_all` takes many pictures at once. `Camera.fill` comes closer where a level is smaller than the window, so nothing outside shows.
- The game `games/show_sprites`, Last Post: a courier gathers letters in a village at dusk. No picture, clip or level is in its code; `games/show_sprites_art` paints the files. A recipe, "A hero and a level from your own files".
- `Kit.corner` says where the upper corners of the screen begin beside the pause button, `Kit.writing` whether somebody is writing into a text field: for games that place their own numbers or read keys themselves.
- `App.veiled` keeps the loading picture of a page until the world stands. Games made with `kit` do it by themselves; `bones.frames` in the page counts only frames that were shown.
- `cast`: `face long=0.8` to `1.3` sets the length of the jaw. `anim.Rig.set_pads` says how thick the trunk and head of a rig of your own are, for whoever falls.

### Changed
- `cast`, `anim`: every ready character looks and moves better, and your recipes stay as they are. Bodies, sleeves and hands are one surface that bends without folds; armour is made of plates that slide over each other; clothes, straps and bags lie on the body and stay outside it in every move; hair, faces and skin have finer detail; walks, falls and blows have weight. What you have to do: take still pictures of your game again, and if you replay recorded input, record it anew, for a hit now moves whoever is hit by a step.
- Guides: turning a game of kind `third` into one for two at one screen, with what `variant.blood` needs; code in the README of `kit` compiles when copied.
- Models: names of pictures and parts that count from the root, name a drive or another machine, or go more than two folders up are not opened; put the files beside the model. `gltf.read_any` puts a "?" for control characters in names and messages.
- `ui`: `scene_text` keeps off the edges of a narrow screen, and in a column in the middle of the screen its lines are centred.
- `cast`: a recipe with a key nobody reads, or a number nobody can use (`face lenght=3`, `body height=0`, `hair locks=100000`), is refused with its line, what is allowed and the nearest word. They were taken in silence before.
- `cast`, `anim`: gestures and moves take the whole person: weight, chest and head go first, the hand comes last, wrists follow late, and each move brings its face. `hit`, `get_up_back` and `get_up_front` now travel (a step back, a step forward): a game that places the body itself reads the way from the clip's root.
- `kit.Hero`: jumps crouch, push off and give on landing, and sharp turns at a run lean in with the head first. The buttons and the body answer in the same tick as before. What a game hangs on its hero by hand goes by the new `Hero.stand(alpha)`, where the hero is drawn.
- `tools/bones playtest` notices lost rounds: it goes back and tries again, plays once more with `CALM=1` when your game reads that setting, and otherwise tells you to add it. It waits for the countdown of a race, gives each checkpoint the full time, and leaves the driving to an autopilot that is switched on.
- `gfx`: `Frame.finish` takes the frame as `mut` and needs `rhi.Host`. A function of yours that calls it without `needs { rhi.Host }` has to say so now.
- `cast`: the struct `cast.Cut` is gone from what games can use. Choose a haircut with `hair cut=NAME` in the recipe and change its numbers there (`length=`, `volume=`, `part=`), or give one of your own a name through `Options.own` ([how](docs/CHARACTERS.md#your-own-garment-haircut-pose-part)).
- `anim`: `Face.w` holds 22 numbers instead of 13, `Controls.c` 69 instead of 63, and `anim.MOVES` 32 moves instead of 30. If you write such an array or its length out, start from `Face {}` and set shapes with `Face.with`, and use `anim.SHAPES` and `anim.CHANNELS` for the lengths.
- `mixer.Mood` has eleven new moods and `vfx.Look` has `Dust`. A `match` of yours that names every one of them needs a `_ =>` arm.
- `agent`: `Agent.view` changes the agent. A function of yours that takes the agent and calls it says `mut a: agent.Agent` now.
- Browser: a phone or tablet is known as one from the first frame, so the title is large and names no keys before the first touch (`Ui.touch`).
- The settings screen shows "Voices", "Subtitles" and "Vibration" only in games that say they use them: set `speaks`, `subtitled` or `shakes` of `ui.Settings` (`k.settings` in kit games).
- `cast`: every ready character has a face of its own, with features, ears, teeth, lids and brows that hold up in a close picture. Old recipes go on working; heads have 16 more joints and cost 6,500 to 10,200 more triangles near by, fewer than before further away. `face joints=few` saves seven of the joints.
- `net`: one `Server` serves thousands: snapshots look only at what is near, can be written on many threads (`ask`, `prepare`, `write_all`, `take`), and send each thing as the difference from what the player surely has. A snapshot may be several packets, each readable alone. `Shape`, `Place`, `Kind`, `tell`, `publish`, `Client.show` are new.
- `net` speaks protocol 3: old and new games cannot play together, and an old relay does not fit. Build the relay again, put it up, and give all players the new game.
- `net`: room codes that the game makes have 16 letters instead of 6, so that nobody can guess them. Make room for them on your screens. Codes you choose yourself still work; under 13 letters the log warns.
- `tools/relay` allows 32 connections from one address. Behind a proxy start it with `--proxy X-Forwarded-For`, for a school or an event raise `--per-address`.
- Linux releases from `tools/pack.sh` start on every system with glibc 2.31 or newer, not only on ones as new as yours. Run `tools/fetch-native.sh` once more before you pack: it fetches what this needs.
- `vfx`: smoke throws a soft shadow of the sun on the scene and is lit by the glow of other effects. Look at your effects again: scenes with much smoke become darker below it.
- Errors about a wrong buffer, texture or pipeline name the kind of thing that was expected.
- GPU timer slots: no two systems share one any more, so every time is the time of one pass. 4 to 12 are yours. `gfx` has 1 to 3, 16, 18, 24 to 46, 59 and 60, `vfx` 13 to 15, `gi` 47 to 51, `vgeo` 52 to 55, `water` 56, `foliage` 57 and 58, `ui` 61 and 62, `sprite` 63 and 64. If you read a slot by its number, use the name instead, such as `gfx.TIMER_FINAL` or `water.TIMER`.
- Glass whose material has `alpha: .Blend` is drawn as a thin wall. Leave `alpha` as it is for solid glass that acts as a lens.
- `gfx`: lamps cast shadows in every demo now. If your game loops over `0..gfx.CASCADES`, loop over `frame.shadows()` instead to get them; give lamps that only tint `shadow: false`.
- Model recipes: a `loft` with a negative size, or with an empty section in the middle, is refused; it used to give a wrong shape. For a line of points use `pipe`.
- Five Beacons: the mountains behind the coast have gullies, ledges and scree, where one smooth orange wall stood.
- Five Beacons: the five dots that count the beacons can be seen, and the touch hint fits on a phone.
- The ruins: the two switches say what they show, candles wake ahead of the ranger, and the end names what still sleeps.
- The cast: faces keep a little light away from the fire, and the words say how to light the lanterns.
- The isles: the help stands on a dark plate and is larger; the camera goes round houses and under trees instead of into them.
- `tools/bones playtest` no longer fails a game for slow frames while other programs use the GPU, or for one lone slow frame while the machine is overloaded: it notes them. On Linux with an NVIDIA card it can now tell, and so can `profile`.
- `tools/bones playtest` looks for one goal by random moves for a minute at most, and says when a slow start of the game makes the test long.
- `ui`: the buttons of a running game's display are out of a gamepad's way, so that nobody presses one while walking; View (Create, Minus, Select) takes them. Panels and dialogs take the pad by themselves, as before.
- Windmill Village: the child you play is low-poly, `rambler` of `cast`: a face you can read from afar, and a scarf that flies.

### Fixed
- `cast`: a tank top, or a closed `vest` that reaches up to the neck, lies on the shoulders and closes at neck and armholes. It stood off like a board.
- `fluid`: no more fine stripes in liquids along the edges of the picture.
- `tools/bones`: `type` reaches a field of the running game, and two runs of the same game at once no longer share their input.
- `sprite`: the first lamp of a 2D game that goes on in the middle of play no longer holds the picture in a browser for a moment.
- `show_cast`: on upright phones the line about a character no longer runs into the hint below it.
- `ui`: a pause menu opened with a gamepad shows the focus on Resume at once, so the first Down goes to the next button; before, it only brought the focus up.
- Web: pictures and text are sharp on screens scaled to 125 or 150 %.
- `anim`, `cast`: a frame of no length, of a negative or unknown one, or of many seconds no longer breaks a figure: walkers, springs, cloaks, crowds and creatures stay as they were or go on calmly.
- `cast`: a cloak of the common width no longer stands out in spikes behind the upper arm nor lets a coat through in a run, and a cape over a painted shirt hangs behind its skirt.
- `cast`: clothes can be mixed freely: what lies fully under a closed garment or a breastplate is not built, in every look, so no shirt shows through a hoodie and no fur, belt or strap through steel. A longer shirt begins its folds at the hem of the jumper over it, a jumper over a tunic is not tucked in, and a belt or strap written before a closer garment lies on it.
- `anim`: a knee folds early and evenly before its foot lifts, uphill and on uneven ground too, where it used to stay straight and then jump.
- `anim`: when a sprint stops the arms come down with elbows bent instead of pointing ahead.
- `cast`: hair no longer comes through hats, caps, hoods and helmets, whatever the cut; the end of a scarf grows out of the ring round the neck, and a braid lies over it.
- `cast`: in low sun the shine of parted hair turns away from the parting slowly, so no hard dark line runs along it.
- `cast`: the cloak of somebody who sets off to run opens over several pictures instead of slamming open in one or two.
- `cast`: no level line from cheek to cheek under the eyes in a low sun: cheekbones climb towards the ears, and the blood in the cheeks goes with them.
- `cast`: upper teeth end in a level edge, a little lower in the middle, and go back into shadow at the sides: seen from below, a laugh no longer shows fangs.
- `cast`: clothes fit closer and keep apart in motion. Belts sit at the crest of the hips, pouches, swords and plates ride on the skirt below them, a lap rises over a lifted thigh without lifting the belt, sleeves close at the shoulder, and arms and calves give way instead of passing through. In the lap of who sits, crouches or gets up a skirt lies on the thighs and falls between them. Leather is dull, no longer as if wet. A hood thrown back starts at the nape, and the cloth round the neck is whole on all sides.
- `cast`: skirts, kilts and cloaks of somebody who lies, sits on the ground or gets up fall to the ground or lie on the thighs, instead of standing off like a barrel, and stay above the ground.
- `cast`: knee caps bend with the knee, greaves go over boots, a lap rounds over both thighs, and the folds of wide skirts no longer show dark patches like slits. Thick thighs stay under a kilt when a giant sits down or runs. A cloak keeps clear of the plates of a breastplate.
- `cast`: a breastplate is cut out round the arms, so a raised arm keeps its armpit, and neither trousers nor tunic come through knee caps and hoops when somebody in armour bends.
- `cast`: the neckline of shirts, tunics and coats lies on the neck. Trousers no longer show through a shirt worn over them or end above the boots, and belts stay whole far away.
- `anim`: `punch` and `jab` land in front of the chest. They went 42 and 34 cm past it, across the body.
- `ui`: a line no longer ends behind a slash or a minus that begins a word, such as `/mute` or `-5`.
- `model_demo` and the windmill of the library: whoever jumped onto the gallery of the mill could hang between the rail and the wall, where no key moved the figure. The rail is one ring now, which closes that gap.
- `tools/bones playtest` drives on winding roads, brakes before a bend when the game shows it the road with `agent.way`, sails to crates that lie still, and flies: up, down, with more power for climbing, and slow enough to land. It answers people who talk to the player.
- `town`: the upper bowl of a fountain is full of water; from above it was dry stone.
- `games/show_neon`: in a small window the rain was dark dashes; now it is light at every size.
- `agent`: a game that a program steps through its link ends with that program, by a crash too, when it was started with `BONES_LINK_ONCE=1`; before, it stayed for 15 minutes.
- `sprite`: lights in a game without a tile map (no `Painter.set_field`) are round and fade out. They were squares of even light.
- `sprite`: a light with a cone may turn on and on: past half a turn its `aim` lit the wrong places.
- `fluid`: no more black specks and broken dark lines along the edges of liquids, lava, mud and other matter, nor on things in front of them.
- A Mac game whose window can get no layer for Metal says so and ends, instead of crashing.
- Browser games that need more than a minute to start on a slow or busy machine: `tools/bones … --web` waits up to four minutes while the page lives, gives up at once when it reports an error or dies, and says how busy the machine was.
- `tools/play.sh` and `tools/dev.sh` end with an error and say what is missing when there is no screen or graphics card. A game that finds none leaves with status 69, and `dev.sh` no longer says that it has started.
- Browser: games in which the mouse looks around can be played by finger. The first touch caught the mouse, and every later touch then counted in one place.
- Touch screens on Linux and Windows: a finger no longer arrives as a mouse too, which clicked twice and hid the buttons for fingers, and a touch that the system cancels is lifted.
- First Game can be played by touch and by gamepad.
- `net`: a guest whose game stops for more than 3 s while it comes into a room, to load or on a slow machine, still gets in; it stayed at the door for good. Whoever needs up to 20 s for the first pictures of a match is no longer let go after 3.
- `net`: a player who stays connected and sends no inputs no longer stops a match for good, nor does one who never agrees that another player is gone: after 20 s it goes on without them (`RoomDesc.patience`; 0 waits for ever). If guests of your game stop calling `step` for longer, to load or to pause, set more.
- `net`: `Room.kick` keeps out the player's token and address for the life of the room, under a new host too, and another player can no longer close the room for others with one forged word. `Room.locked` lets nobody new in, also under a new host.
- `net`: reliable messages are no longer dropped in silence when a game leaves more than 4,096 or 32 MB unread: they wait with their sender. `Room.tell` returns false when 20 MB wait for a member, and the host drops who confirms nothing for a minute, so its memory has a limit.
- `sky`: after a cut, or when the camera turns very fast, the clouds are whole at once. For one picture every second block still showed what had been in front of the camera before.
- `cast`: the fox has a muzzle's mouth, back to below the eye, and a nose with nostrils; its tail swings from side to side with its steps; eyelids close behind the corner of the eye, so no white shows from the side.
- `cast`: in moves too the arms keep clear of the body, its coat and its skirt: broad people sit, crouch, bow and pick up with their hands beside or on their thighs, not in them. `sit_down` stays seated until the next move; play `stand_up` or call `stop`.
- `anim`, `cast`: feet roll over the joint of the toes, which stay where they are and no longer dip a centimetre into the floor. Who lies face down rests on instep, toes and hands, whatever the shoes; hands rest on a hip only where nothing hangs, and before a quiver or a pouch.
- `cast`: run, stop, turn and curves with less knee: legs swing low as people's do, feet land where they stay, and heavy bodies walk upright.
- `anim`: falling, getting up, jumping, punching and kicking without feet that flip or hands and boots that sink into the floor, and guarding fists stay out of the face.
- `town`: where a wing meets a higher house, its eaves no longer hang through the ceiling of the room behind the wall.
- `water`: the shadow of a mountain on a lake or the sea fades out with distance as it does on the ground; it ended in a straight line across the water.
- `tools/dev.sh`: on Linux the game no longer stays behind when the script is stopped from outside, and a game that finds no window or graphics card ends instead of running unseen.
- `tools/shot.sh` fails when no picture came out, instead of ending as if all were well.
- `ui`: a tap shorter than one frame counts, for buttons of the interface and touch buttons alike; the first tap on a phone hits what it aimed at even then.
- `ui`: the Escape that opens `pause_screen` no longer closes it in the same frame. Games that set their pause from `Ui.back` could not be paused by keyboard at all.
- Browsers: Escape in a game that has caught the mouse opens its menu at once. The browser kept that key for itself, gave the mouse back, and the game ran on.
- `ui`: the first tap on a touch screen no longer misses its button; the larger layout for fingers waits until the finger has lifted.
- `ui`: Enter or gamepad A takes the main item of the title, pause and results screens at once; before, nothing happened until an arrow was pressed. The results screen takes no answer for its first 0.6 s, so the last jump of a game no longer closes it unread.
- `logic`: a finger lifted while a menu was open, or while the window was away, no longer leaves a touch stick pushed for good. `Actions.after_menu` keeps the key that chose "Resume" from also jumping; call it instead of `reset` when a menu of your own closes.
- `terrain`: tiles change their level of detail without a visible jump, steep slopes show no saw teeth, and far mountains keep their shadows.
- `foliage`: distant trees no longer flash or get holes when they turn into images, and their shadows fade instead of jumping.
- `vgeo`: no cracks where simplified vertices left the packing grid.
- `sky`: clouds stand in front of water where they are nearer, and the light of the sky follows the hour smoothly instead of in steps.
- `gfx`: the last shadow cascade fades out at its end.
- `vehicle`: replacing skid marks while a `MarksView` draws them no longer stops the game.
- `gfx`: rain leaves soil and turf rough, puddles have ragged edges and stand on level ground only.
- `terrain`: a moving sun no longer costs one slow frame in eight; far shadows follow it over eight frames.
- Isles: the underside of a coat no longer flickers, best seen from below while gliding.
- `anim`: people walk and run without jitter. Hips and head rise and fall as measured on real walkers, glide over slopes, stairs and rough ground instead of jumping at every step, and planted feet stay put when starting, stopping and turning. No change to your game; every generated walk looks a little different. A walk now lasts up to about 2.1 m/s, and from there to 4 m/s people jog with low feet instead of lifting their knees as in a full run. On slopes and stones feet clear the ground by a few centimetres and no more.
- The Beacons: the keeper, left alone, walks at 1.5 m/s instead of running at 2.4; a gently pushed stick walks, a full one jogs at 3.2.
- `cast`: boots and thighs no longer poke through robes and kilts.
- `sky`: with the camera just inside the edge of a cloud, its haze over the land no longer ends in steps and holes.
- The agent tools (`tools/bones` and its MCP server) refuse a setting that names a file outside your project inside a list too, such as `VFX=fire,../../other/file.vfx`.
- `net`: a room or watch code typed with letters outside ASCII is refused; it used to stop the game. A match message of one byte cannot stop a guest any more.
- `anim`: held feet roll over heel and ball instead of sliding (5 mm a step, was 56), feet no longer jump between walk and run, paws no longer drag in fast gaits, and distant people in crowds move evenly.
- `sky`: far clouds no longer flicker in front of trees at dusk, and puddles mirror whole clouds.
- `seq`: a `Group` shot no longer drifts to its default distance.
- Native games: writing a file makes its missing folders.
- Clouds of `sky` hide glass, smoke and other see-through things behind them.
- No tiles show where more than 128 lamps light one place.
- Light things leaning on a heavy body no longer slow its spin.
- `logic`: a button on the screen no longer blocks the key for the same action. Press it with `Actions.tap`.
- A refused mouse capture in a browser is no error.
- Model recipes: `ground=no` means no. A `param` or loop variable that hides a material (`param paint=0.3`, then `mat=paint`) is named in the error, as is a length given beside `from` and `to`.
- `mixer`: the report on a sound names only tones that are really in it.
- `foliage`: flowers keep their shape further away on large pictures.
- Demos: no slit of sky under the islands of Isle, no holes in the mist of Jungle, no sky in the puddles beside the walls of Ruins.
- Five Beacons: the keeper's thighs no longer come through the tunic; the cloak makes room for the swinging hem.
- The ruins: nobody runs on the spot against a wall, a pillar or the altar.
- The cast: one sound button instead of two; on a phone the buttons make room for the walking thumb; neighbours no longer stand before the lens.
- The jungle: beside a cliff the camera changes shoulders and goes round; it no longer looks at rock, into the explorer or down on her from above.
- Meadow: a phone sees the whole word BONES, and the first step glides into the view behind the walker instead of cutting away from the word.
- Neon: the courier stops at walls and at the ends of the street instead of running on the spot, and the hint is large enough to read.
- The cast: neighbours who stand between the camera and the chosen character step out of the picture.
- The jungle: the edge of the ledge holds; nobody walks up, down or along a cliff any more, and whoever gets onto one slides down to where feet hold.
- The isle: the camera stays out of tree crowns, house corners, market awnings and the washing on the line.
- The ruins: when only the guardian behind the start still sleeps, the hint says where that one stands.
- `rays`: things that cast no shadow, such as a lamp's shade with `casts: false`, no longer block the traced sun.
- `gfx`: corners no longer flash bright for a frame, up to twice a second, when a busy GPU makes the engine change its render scale: the shading in corners is kept over the change.
- Surfaces that flickered as the camera moved: the kerb and shop fronts of Neon Rain, gables, thresholds and timber of generated houses, and the well of the Isle.
- `cloth`: sails, tents and leather (`SAIL`, `CANVAS`, `LEATHER`) no longer tremble between their pins.
- The Ruins: the picture no longer shakes when a pillar, a guardian or the oak stands between the camera and the hero.
- Five Beacons: the keeper's hood closes above the forehead and frames the face, and the neck is shorter.
- The isle: people have whites round their eyes, lids, solid brows, elbows and five fingers, and a beard no longer hides the mouth.
- `gfx`: with `post.target_ms` the picture no longer changes its resolution up to three times a second: a change needs more than one slow frame, and a resolution that was too slow is not tried again soon. The Isle changed 76 times a minute on a fast 16-core Mac; now it keeps its resolution there, and changes a few times a minute while other programs use the GPU.
- Screenshots of the Cast, the Beacons and the Jungle are always drawn at full resolution, however busy the machine.
- `gfx`: the edges of models came out a little different in every run, at a few pixels: `Batch` worked out derivatives from values that are undefined just outside a triangle. Without a window, the same frame now is the same picture in every run of the Isle and City Demo. Games with many trees, grass or spray (the Jungle, and the starters `race`, `boat` and `flight`) may still differ by a few pixels, and so may the first pictures of the neon street, which had the same mistake in its own shader.
- `net`: a headless game that `Online` starts without a network uses the same seed every time, so its pictures can be compared. With a network, and in a window, every match keeps a seed of its own.
- Headless, the Jungle builds its whole world before the first picture, so frame 90 shows the same moment on every machine.
- `sky`: every new window size left one object on the graphics card behind.
- Web: after Ctrl or Command A with Caps Lock or a Russian or Arabic keyboard, text from an emoji picker or another helper of the browser no longer deletes what stands in the field.

### Faster
- `anim`: turning a joint moves only what hangs from it, not the whole rest of the skeleton. People of `cast` take 5 to 15 % less time a tick, with the same poses to the last bit.
- `cast`: the grain of cloth, leather, steel and hair is worked out two to six times faster, with the same pictures.
- `cast`: characters are made in half to two thirds of the time: the grain of cloth and skin is worked out only for what is worn.
- `water`: a tick of the `Sea` that boats float on takes about a third less time on the processor, with the same waves to the last bit.
- `foliage`: a dense wood takes about 1 ms less of 20 on an M4 at 1080p: leaves beyond 25 m fill whole pixels, and only leaves within 8 m get the finest light.
- `vgeo.build` takes about half the time for models of many small loose pieces, such as a village.
- `net`: snapshots for players in a crowd take less than half the time.
- Pictures and tests of native games compile only the shaders they use, and keep them between runs on macOS.
- Light, shadows and cut-out leaves cost a quarter to a third less on the GPU, and far shadows of the sun are redrawn less often.
- Cities take about half the GPU time, towns about two thirds: far shapes for everything, cheaper lamps, cars and shadows culled in blocks.
- `vgeo` scenes take about a third less GPU time. Call `v.light(frame, mut cmd)` after the shadow passes and before `begin_opaque` to get all of it.
- Water takes about a sixth less GPU time; particle fluids skip empty blocks and hidden drops.
- Scattering plants takes half the time in browsers.
- Loading: models are shaded in half the time, plants are painted faster, and a browser game with sound no longer stands still for up to a second while the sound starts. On a first visit in Chromium the meadow is ready in 5.7 s instead of 10.0, the Jungle in 3.4 instead of 6.7.
- A first visit in Safari, which prepares every shader then, is shorter in large scenes: on a fast 16-core Mac the starter stands complete after 9 seconds instead of 12, the beacons after 11 instead of 12.6. The shaders needed first are prepared first, a game goes on loading meanwhile, and grass and ground take three pipelines instead of eight. Small scenes gain nothing.

### Known limits
- Not tried yet: real gamepads (only virtual ones made of software), real phones and tablets, Firefox, and Windows 11.
- Browsers without WebGPU: WebGL2 has not been tried on weak graphics cards.
- The encryption of `net` and `realm` has been examined by nobody independent.
- Grafts run in a closed box that nobody independent has checked yet. Switch on only grafts from authors you trust. A graft can slow a game down or disturb another graft's things; switching it off ends that.
- `cast`: in the look `real` the collar of a tank top lies on an open coat worn over it.

## [0.1.0] - 2026-12-22

The first complete version, kept private: 0.2.0 is the first public one. Needs the Blood compiler 0.0.19.

### Added
- 35 engine packages in Blood: rendering and light, worlds, physics and vehicles, animation and characters, gameplay, effects and fluids, sound, interface and 2D, 3D models from text, multiplayer, films, assets. The [README](README.md#features) lists them.
- Native games for macOS (Metal) and Linux x86-64 and arm64 (Vulkan), and browser games (WebGPU) from the same source.
- `tools/bones`, on the command line and as an MCP server: agents make a game, build it, look at it, play it, test it and pack it.
- A skill that teaches coding agents to make games with Bones: `skills/bones`.
- 38 demos and small games. Eight scenes to play in the browser at [bloodandbones.dev](https://bloodandbones.dev/), with films for browsers without WebGPU.

### Known limits
- No Windows build. Browser games run on one thread. No hardware ray tracing.
- In Safari the first visit to a large scene can take a minute, while Safari prepares the shaders.

[Unreleased]: https://github.com/spacemandev-git/bones-games-engine/compare/v0.8.0...main
[0.8.0]: https://github.com/spacemandev-git/bones-games-engine/compare/v0.7.0...v0.8.0
[0.7.0]: https://github.com/spacemandev-git/bones-games-engine/compare/v0.6.0...v0.7.0
[0.6.0]: https://github.com/spacemandev-git/bones-games-engine/compare/v0.5.0...v0.6.0
[0.5.0]: https://github.com/spacemandev-git/bones-games-engine/compare/v0.4.0...v0.5.0
[0.4.0]: https://github.com/spacemandev-git/bones-games-engine/compare/v0.3.0...v0.4.0
[0.3.0]: https://github.com/spacemandev-git/bones-games-engine/compare/v0.2.1...v0.3.0
[0.2.1]: https://github.com/spacemandev-git/bones-games-engine/compare/v0.2.0...v0.2.1
[0.2.0]: https://github.com/spacemandev-git/bones-games-engine/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/spacemandev-git/bones-games-engine/releases/tag/v0.1.0
