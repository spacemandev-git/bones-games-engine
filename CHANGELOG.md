# Changelog

What changed for people who make games with Bones, newest first. Each version is a tag (`v0.1.0`) and a
[release](https://github.com/spacemandev-git/bones-games-engine/releases). `tools/bones version` tells which one you have.

Versions are MAJOR.MINOR.PATCH. While MAJOR is 0: MINOR goes up for new features, and for changes that ask you to change your game;
PATCH goes up when things are only repaired or made faster. Entries that ask something of you stand under **Changed** or **Removed** and say what to do.

## [Unreleased]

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
- A small game, [Crag](games/crag/README.md): fight the thornback in a ring of stones. It shows choreography written as text, with feet that stay where they stand and a blade that lands to the frame, and one walk by four characters whose recipes differ in a few words.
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
- `cast`: `Fighter` moves a character with sword, axe, hammer, bow or staff: it draws and stows, stands ready, strikes, blocks, leaps, looses arrows that fly, casts, and tells the game when a blow lands. [`games/heroes`](games/heroes/README.md) shows all of it.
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
- The game `games/market`, [Lampwick](games/market/README.md): a market town for everybody at once, over the network, in the browser, or alone. Carry crates, trade with other players, talk, and let the lanterns rise together. It shows `realm` with accounts and a store, one set of rules for server and client, and hundreds of clothed people on the screen. `tools/market-crowd.sh 1020 FILE` fills its square with real connections.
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
- A small game, [Low Tide](games/low_tide/README.md): carry five bells home over the sand before the sea returns. It shows a tide that rises over a beach, wet sand as a surface shader, and a start behind a picture.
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
- Films of a running game with real motion blur, camera keys and colour: `games/film` for any demo, `tools/film.sh` to run it, and [the trailer](docs/trailer.md) as an example.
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

[Unreleased]: https://github.com/spacemandev-git/bones-games-engine/compare/v0.6.0...main
[0.6.0]: https://github.com/spacemandev-git/bones-games-engine/compare/v0.5.0...v0.6.0
[0.5.0]: https://github.com/spacemandev-git/bones-games-engine/compare/v0.4.0...v0.5.0
[0.4.0]: https://github.com/spacemandev-git/bones-games-engine/compare/v0.3.0...v0.4.0
[0.3.0]: https://github.com/spacemandev-git/bones-games-engine/compare/v0.2.1...v0.3.0
[0.2.1]: https://github.com/spacemandev-git/bones-games-engine/compare/v0.2.0...v0.2.1
[0.2.0]: https://github.com/spacemandev-git/bones-games-engine/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/spacemandev-git/bones-games-engine/releases/tag/v0.1.0
