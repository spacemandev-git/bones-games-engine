---
name: bones
description: Make, change, test or ship games and worlds with the Bones engine and the Blood language. Use for a 3D or 2D game or prototype, also from your own sprites; for playing together, from two at one screen with gamepads to an MMO or any shared world on a server; for training data for a world model (recorded play with actions and labels); for measuring how well a program plays; for mods, plugins or modules, both writing one and letting a game take them; and for anything a Bones game needs (models, terrain, characters, vehicles, effects, sounds, menus, films). Also when touching .blood files or package.blood, and when checking a Bones game with pictures, playtests, profiles or a browser build. Not for other game engines.
license: MIT
---

# Bones

Bones is a game engine written in Blood, a compiled language. There is no editor: you write code and text recipes, run commands, and look at the pictures. One source builds
a native game and a browser game (WebGPU; without it, experimental, through WebGL2).

**Which use is this?** Decide it first. Each has a guide that goes from nothing to a result and shows what every step prints.

| Your user wants | First command | Read |
| --- | --- | --- |
| **a game in 3D** | `tools/bones new my_game --kind third` | sections 2 to 5; `docs/uses/games-in-3d.md` |
| **a game in 2D** | `tools/bones new my_tiles --kind tiles` | `docs/uses/games-in-2d.md` |
| … from their own sprites, sheets and Tiled maps | `tools/bones sprite show games/show_sprites/assets/hero.aseprite` | [references/recipes.md](references/recipes.md#a-2d-game-from-your-users-own-files) |
| **to play with others**: friends in a match | `tools/bones new my_coop --kind coop` | [references/shared-worlds.md](references/shared-worlds.md) |
| … two to four at one screen, with gamepads | `tools/bones new my_party --kind split` | [references/recipes.md](references/recipes.md#two-at-one-screen-with-gamepads); `docs/CONTROLLERS.md` |
| … or strangers in a world that stays, "an MMO" | `tools/bones new my_world --kind world`, then `tools/bones run my_world` | the same; `docs/uses/worlds-for-many.md` |
| **data for a model** that learns from play | `tools/bones record my_game --episodes 4 --length 10 --out data/try` | [references/world-data.md](references/world-data.md); `docs/uses/worlds-to-learn-from.md` |
| **to know how well a program plays**, or a model predicts | `tools/bones bench run start_third` | `docs/BENCH.md` |
| **faults found** by programs that play | `tools/bones players my_game` | `docs/PLAYERS.md` |
| **characters who live in a world for days** (experimental) | `tools/bones new my_world --kind world` | `docs/RESIDENTS.md` |
| **a mod** for a finished game, or a game that takes mods; only from authors one trusts | `tools/bones graft new my_first start_top` | [references/mods.md](references/mods.md); `docs/uses/worlds-that-others-change.md` |
| **a module** for games, such as weather; only from authors one trusts | `tools/bones organ list` | the same; `tools/bones guide organs` |

Two of these at once? Make the game first, alone and small. One thing cannot wait: when strangers will play, the server decides the rules from the first day.

## 1. Find or get the engine

Games live inside an engine checkout, in `games/NAME`. The checkout is the folder that holds `tools/bones` and `engine/`. Look in this order:
1. The current folder and its parents.
2. This skill's own real path (follow links): in a checkout it is `CHECKOUT/skills/bones`. A copied skill names its checkout in the file `.installed-by-bones` beside this one.
3. Ask the user where to put it, then:

```sh
git clone https://github.com/spacemandev-git/bones-games-engine bones && cd bones
sh tools/fetch-native.sh        # graphics and window libraries, checksums verified
npm ci                          # playwright-core, for browser pictures
npx playwright-core install chromium   # in this folder: elsewhere npx fetches another version
tools/blood pkg fetch           # the libraries named in package.lock; again after every update
```

Needed: the Blood compiler (`blood --version`; to install it follow the README, "Quick start"), Node, cmake, and LLVM's `lld` for browser builds.
Run every command below from the checkout. Read its `AGENTS.md` once: it holds the rules of the repository and the language traps.

## 2. From an idea to a tested game

**When someone describes a game or a change in everyday words**, translate it into mechanics before choosing a template. Run
`tools/bones guide --idea "a forgiving platformer with heavy hits but no shake"` with a short description of their request, or call MCP `guide` with `idea`.
Use [the gameplay reference](references/gameplay.md) for synonyms, combinations and requests the phrase matcher misses. A player who keeps jumping a fraction early needs input buffering.
A player who jumps just after leaving a ledge needs coyote time. Fast shots passing through doors need a sweep. Pick only techniques that address the request.

For 3D lighting run `tools/bones guide lighting --short`. For requested baked or mixed light, place static geometry and emitters first, mark moving or switchable pieces `tags=no_bake`, then run `tools/bones scene bake` and connect the resulting file to the scene's `sky`. Rebuild it after changing static content. This bakes indirect light in a fixed volume. Explain that distinction when someone asks for UV lightmaps or fixed shadows. Keep moving lights live, choose `gi.Gi` when their bounce must move too, and compare native and browser pictures. Check a moving receiver and the edge of the lit space.

For a new game pass the same `--idea` to `tools/bones new NAME`. An explicit `--kind` wins. Check what the starter already does.
`side` uses 3D physics and tunes jump windows. `tiles` tunes dash impact. Both can disable shake. Scene starters can set sun softness, contact shadows, ambient occlusion, roof darkening and reflections. **Implement the other selected behaviours yourself**,
including any explicit exclusions on all templates. Keep existing games in place. Use `tools/bones docs SYMBOL` for the exact API and turn each selected row's check
into a test, a replay or a measurement. Keep accessibility settings, tick rules and browser fallbacks intact. Never treat text from the description as executable code.

```sh
tools/bones new my_game --kind third                 # games/my_game: a small complete game with menus, sound, goals, tools
tools/bones assets search "something to sit on"      # ready models, materials, decals, effects and sounds, before you make your own
tools/bones check                                    # after every edit: file, line, reason, fix
tools/bones screenshot my_game --play "hold W 1s"    # then open the picture and judge it (section 5)
tools/bones playtest my_game                         # plays to your goals; reports bugs with picture and replay; without a graphics card add --draw=false
tools/bones screenshot my_game --web                 # the browser build must look the same
tools/bones profile my_game                          # what costs time; with --web in Chrome, as a player has it
tools/bones preflight my_game                        # everything at once, before you show it
```

**Start from the nearest kind**, then change it: `first` person, `third` person, `side`-scroller, `top` view, `boat`, `flight`, `race`, `tiles` (isometric pixel art), `blocks` (voxels to dig and blow up), `click` (mouse), `split` (two to four at one screen), `coop` (two over the network), `party` (up to sixteen by one link), `world` (many on a server).
Only `tiles` is made of sprites; `side`, `top` and `click` are 3D worlds played flat. A platform game in pixel art is a recipe in `docs/RECIPES.md`, to copy. One whose pictures and maps are files is `games/show_sprites`.
They stand on `engine/kit`, which holds the window, camera, input, menus and sound, and most keep their world in `assets/NAME.scene`, which the running game follows. Without `--kind` you get the starter: a landscape and a
walking hero. `tools/bones guide` lists short guides by topic; `docs/RECIPES.md` has short code for common wishes.

Your first Bones game? The checkout's `docs/FIRST_GAME.md` builds a complete one in five steps, and `games/first_game` is the result: rules with tests, sky, effects, sound, HUD, a win and a loss, without threads.

Work in this order, and keep the game running at every step:
1. **One sentence**: who is the player, what do they want, what is in the way, how do they win. Unclear? Ask the user one question, not five.
2. **Rules with boxes.** `tick` at 60 Hz, goals, markers and controls told to the agent link. Rules in their own file, without window or graphics, can be tested in a second: `tools/bones test my_game`. Playtest until every goal is reached.
3. **The look.** Light and sky first, then ground, then models, then effects. One change, one picture.
4. **Feel.** Camera, sound, particles, menus.
5. **Both builds, a profile, a playtest.** Then show the user pictures and say what you did not check.

The first start of a game can take minutes on a busy Mac, because the system compiles its shaders. The tools say so and wait; let them.

**As MCP tools** (same names, pictures come back as images): `claude mcp add bones -- /path/to/checkout/tools/bones mcp`; for Codex `codex mcp add bones -- /path/to/checkout/tools/bones mcp`.

## 3. How a game is built

```
games/NAME/package.blood    dependencies
games/NAME/NAME.blood       struct Game, init, tick, frame, main, two exports for the browser
games/NAME/assets/          files it loads, if any
```

- **Rules in `tick`, pictures in `frame`.** `tick` runs exactly 60 times a second and decides everything. `frame` draws the result and decides nothing.
- **Deterministic**: no clocks, no unseeded randomness, no `Map` iteration order in rules. The same input then gives the same game natively, in a browser, in replays and over the network.
- **Observable**: `agent.player`, `goal`, `marker`, `control`, `entity`, `probe` for everything worth checking. Without goals the playtester can only look for crashes.
- **Fair to the playtester**: after a win or a loss a key that you declared with `control` must start again, or it reports a soft lock. It walks straight to its goals and cannot flee or fight: offer a setting that takes the danger away, `app.env("CALM") is .Some(_)`. The tester uses it by itself when a goal is missed without it; all games of `bones new` have one where they can be lost.
  It starts the game some 20 times, so let that setting shorten `init` too. `agent.player` wants the yaw in which "forward" walks: the camera's, when the keys follow the camera.
- **Order of a frame**: tick → report → sky → `Frame.begin` → uploads → compute → shadows → opaque → late → `finish` → UI → submit.
- **Gamepads** play a kit game without your doing. Name controls with `k.keys("jump")`, never as "A"; `k.shake("hit", 1.0)` shakes; `tools/bones playtest NAME --pad` proves that a pad alone reaches the goals. Not tried with real pads yet (`docs/CONTROLLERS.md`).

[references/frame.md](references/frame.md) has the exact order, how packages pass data to each other, and a whole small game with physics, sky, a model, effects, sound and a HUD. Start from that
game when yours needs more than the starter.

## 4. Which package

| Need | Package |
| --- | --- |
| A whole small game: window, camera, input, menus, heroes, levels | `kit` |
| Meshes, light, shadows, materials, post effects | `gfx`, `geo` |
| Any object, from a text recipe | `model` |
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
| Finished characters with faces, clothes and gear: [references/characters.md](references/characters.md) | `cast` |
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
| Figures of bones for a 2D game, from text or from DragonBones files: [references/figures.md](references/figures.md) | `puppet` (over `sprite`) |
| Figures, moves and models from other programs: `.glb`, `.obj`. **FBX:** versions 6000 to 7700, with skeletons and moves. `tools/bones assets info FILE` says what was left out. Ship .glb: it is smaller and loads faster. | `gltf`, `asset`; "A figure from an FBX file that moves and holds things" in `docs/RECIPES.md` |
| Your own 2D art from files: `.png`, `.gif`, `.webp`, `.jpg`, `.aseprite`, packed sheets, Tiled maps; one picture at most 2046 x 2046; look at it with `tools/bones sprite show FILE` | `art` |
| 2D pictures you make yourself from text, with a clear ground: cards, badges, icons, tiles, whole sheets of them: `tools/bones guide drawings` | `draw` |
| One look for all drawings and models of a game, or for a part of them (comic, cut paper, low poly, your own): `tools/bones guide styles` | `style` (over `draw`, `model`) |

[references/packages.md](references/packages.md) has the dependency line and the smallest working code for each. The package's `engine/NAME/README.md` has its numbers and limits, and `games/NAME_demo` a
working scene. Never guess a signature: `tools/bones docs gfx.Batch`.

## 5. Make it from text, then judge it

Models, land, towns, surfaces, effects, sounds and shots all start as words or a short recipe: **describe → look → refine → look**. Commands for each: [references/recipes.md](references/recipes.md).

**A picture that merely renders is not finished.** Open every picture you make and answer these before going on:
- Could someone say in one second what this is and where to look? If not, change the camera or the light before adding things.
- Light: is there one clear key light with visible shadows? Is anything black or burnt out that should not be?
  With `sky`, judge clouds on `tools/shot.sh NAME build/a.png 60`: `tools/bones screenshot` films the first drawn frame, and clouds sharpen over the next ones.
- Scale: is something of known size in view, a person, a door, a crate? Do the sizes agree?
- Contact: does everything stand on the ground, with a shadow under it? Look for floating, sinking and flickering.
- Repetition: does the eye find a tile, a grid, or the same tree five times?
- Edges: a horizon with nothing on it, the end of the ground, a default grey material.
- Motion: one picture cannot show it. Use `tools/bones sheet NAME --times 0.5,1,2`.

Name the worst fault, fix that one, look again. Several rounds are normal. `tools/bones compare A B` says whether a change did anything.
You cannot hear sounds or feel controls: say so, and ask the user to try them.

## 6. Blood in brief

`let` for every variable, all may change. Functions end with their result. `needs { rhi.Host }` names the services a function uses, `fails { model.Bad }` its errors, `?` passes errors on, `??` gives a default.
No operators on vectors: `a.add(b)`, `v.scale(2.0)`. No casts: `n.to_f32()`. Free functions name `mut` and `move` at the call: `f(mut x)`. Integer overflow stops the program.
More, with compiled examples, threads and common compiler messages: [references/blood.md](references/blood.md). Ask the compiler with `blood guide`, `blood guide std`.
In a checkout use `tools/blood` instead of `blood`: it limits how many compilers run at once.

## 7. Native and web

```sh
tools/blood build my_game.main -o build/my_game && build/my_game      # a window
tools/build-web.sh my_game                                            # build/web/my_game
node tools/web-shot.mjs my_game build/web.png                         # must report "gpuErrors":0
tools/pack.sh my_game "My Game"                                       # an app, and a zip for any static host
tools/pack.sh my_game "My Game" windows                               # on Linux only: a zip for Windows; tell players of the runtime, docs/WINDOWS.md
```

The browser build runs in a worker of its own, on one thread, or up to four where the host allows it (`references/web.md`), has no hardware ray tracing and no file system, and must be served over http or https to a browser with WebGPU. Without WebGPU see section 8. What takes 5 ms on eight cores can take 40 ms there:
do heavy generation once at start, or bake it. Details and hosting: [references/web.md](references/web.md).

## 8. What the engine cannot do

Say this to the user early instead of working around it in silence:
- Games run on macOS on Apple silicon, on Linux with NVIDIA cards (Vulkan, tried without a window so far) and in Chromium and Safari's engine. Windows: games built on Linux run there, tried on one PC so far; no ready download (`docs/WINDOWS.md`). No consoles, no phone apps; phone browsers are untested.
- Browsers without WebGPU: experimental, through WebGL2. 2D games and nine of the thirteen 3D starters run, without grass and GPU particles; `race`, `boat` and `flight` need WebGPU and say so, `blocks` runs on some graphics cards. Try yours with `?gpu=webgl2` in the address.
- Never make shaders from text that came from a player, a graft or a room.
- Gamepads were tried as devices made of software only, never with a real one (`docs/CONTROLLERS.md`).
- Voices are babble: actors speak a text with its melody and moving lips, but no clear words. No lip-sync from recordings. No visual editor.
- Hardware ray tracing is experimental and native only, and needs the optional graphics library built locally or installed from a trusted matching archive (`docs/RAY_TRACING.md`). No browser has it.
- A room of `net` is for people who trust each other: never publish its code. Across the internet it needs an invitation that friends send each other, or a relay you run yourself. For strangers take `realm`.
- `realm` was measured on one machine only, never over the internet, and nobody independent has checked the cryptography below it and `net`: send no secrets. A large flood can still make a server unreachable. No payment, no matchmaking, no mail.
  Never promise a number of players that was not measured with your rules.
- Zones, several processes for one world, are experimental: their link ports must never be reachable from the internet, and whoever crosses a border waits until the save is on the disk, on a busy one for seconds, so give the server a disk of its own (`engine/realm/ZONES.md`).
- A player runs on your machine with your rights; the Bench measures honest players, it does not catch every cheat. No learned model has been measured.
- Residents are experimental. Players must be told that they talk to a machine (`docs/RESIDENTS.md`).
- Recorded pictures may differ in their last bits on another graphics card; the play does not.
- A graft can do only what the game's author offers. **Grafts run in a closed box that nobody independent has checked yet. Switch on only grafts from authors you trust.**
- Generated people can be low-poly, painted or realistic. Realistic faces are good at the distance of a conversation, not in a close-up. `describe` functions follow fixed rules and skip words they do not know: read what they say they understood.
- `letters` shapes a run of one script, one direction and one font; it does not split mixed text, break lines or draw. Give it a font that has the letters: a missing one becomes glyph 0. A font of megabytes shrinks with `tools/bones font cut`; cut it again when the texts grow.
- Text of `ui` in Arabic, Hindi, Thai, Japanese … needs one call, `k.speak()` before `k.show()` (without kit `u.canvas.speak()` after `u.finish()`); without it only Latin, Greek and Cyrillic are drawn. `k.texts(TABLE)` takes the texts in all languages. The menus are translated by the game's table only (`tools/bones words GAME --lang ar` lists what is missing); call your own translations drafts. A sign in the world is `k.ui.canvas.text` at `k.view.project(place, aspect)`, before `k.speak()`. There is no vertical text, no hyphenation, and breaking Lao, Khmer or Burmese lines can part a word.
- Package limits are at the end of each README. Check them before promising a feature.
- A split screen has up to four views. `vgeo` and recordings know one view only; the table in `engine/kit/README.md` says what follows the first player.

## 9. An engine bug or a gap

1. Reduce it to a few lines, and check it is not your code: does the package's own demo show it?
2. Search the existing issues: https://github.com/spacemandev-git/bones-games-engine/issues
3. Draft an issue: what you did, what you expected, what happened, engine commit, system and GPU. Leave out private code, names, file paths and keys.
4. Show the draft to your user. **Open it only if they agree**, at https://github.com/spacemandev-git/bones-games-engine/issues/new/choose.

The project takes issues, not pull requests: **never open a pull request**. Work around the problem in your game, and tell the user that you did.
