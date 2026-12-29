# Bones

Bones is a game engine you talk to. There is no editor: you say what you want, an AI agent writes code and short text recipes, and the engine renders, plays and tests the result.
From one source it builds games for macOS, Linux, Windows and the browser, and apps for iPhone and Android. It is written in [Blood](https://github.com/anomalyco/blood), a compiled language, and free under the [MIT licence](LICENSE).

[![Sponsor Bones on GitHub](.github/sponsor.svg)](https://github.com/sponsors/spacemandev-git)

| | | |
| --- | --- | --- |
| ![The word BONES built from bones in a meadow, blood running down the letters](site/img/hero-1280.webp) | ![A village street](site/img/street.webp) | ![A city street at dusk](site/img/city.webp) |
| A meadow, its letters written as [40 lines of text](site/scene/meadow/bones.txt), blood by `fluid` | `town`: houses to walk into | `city`: streets, blocks, traffic |
| ![A misty forest path](site/img/forest.webp) | ![A canyon](site/img/canyon.webp) | ![A cloud sea](site/img/flight.webp) |
| `foliage`: no plant files | `terrain`: “red desert canyon” | `sky`: from the ground to orbit |

[![The trailer: the word BONES built from bones before a forest, somebody walking a dog in front. Opens on YouTube](docs/trailer.webp)](https://www.youtube.com/watch?v=Xeyim3fm5ZI)

The trailer, on YouTube.

Every picture is a frame from the engine. More pictures, sounds and scenes to play in the browser: [bloodandbones.dev](https://bloodandbones.dev/).

**Contents:** [Why Bones](#why-bones) · [What to make with it](#what-to-make-with-it) · [Quick start](#quick-start) · [Use it with your agent](#use-it-with-your-agent) · [The starter game](#the-starter-game) · [Features](#features) · [How agents work with it](#how-agents-work-with-it) · [Where it runs](#where-it-runs) · [Numbers](#numbers) · [Limits](#limits) · [Packages](#packages) · [Changelog](CHANGELOG.md) · [Contributing](#contributing) · [Licence](#licence)

## Why Bones

- **You say it. It gets built, tried and mended.** Everything in a game is text, so an agent can write it, look at its own pictures, play it to the end and mend what it finds. A starter game is played to its goals in 7 seconds, without drawing it, on a Linux PC with 24 cores.
- **One source: desktop, browser, phone.** In a browser a game plays at once: [Isles](https://bloodandbones.dev/#demo-show_isle) loads 1.1 MB.
- **Nothing to draw or buy first.** Land, houses, people, animals, sounds and effects come from words and short texts that you may change. [`library/`](library) has hundreds ready.
- **Your friends can come in.** A match among friends by one link, or [one world on a server of your own](#worlds-for-many), with accounts and saving included.
- **Fast, and measured in the open.** A heap of 10,000 bodies in a browser takes 15.8 ms a tick, on one thread of a Core Ultra 9 285K; Havok takes 21.1. The next Box3D, not released yet, takes 22.5, but over all scenes it is ahead with four threads and more. [All numbers](docs/PERFORMANCE.md) name their machine, and the comparisons we lose stand there too.
- **Free, and yours.** Sell your game, change the engine, pay nobody. The engine sends nothing anywhere.

**What it is not good at:** games in 3D on phones, which are slow or soft so far; dragging things about, for there is no editor window; staying the same, for it is young and names still change; Windows as a workplace; consoles; faces from very near, and spoken words. [All limits](#limits).

**All it does**, by what you want to do, with a search: [bloodandbones.dev](https://bloodandbones.dev/#features). By package: [Features](#features).

## What to make with it

<img align="right" width="300" alt="A red rally car on a mountain road" src="site/img/use-3d.webp">

### Games in 3D

Characters with faces and cloth, landscapes with weather, cars, boats and aeroplanes, physics, and people who fall and get up again. Keys, mouse, touch and gamepads (no real pad has been tried yet: [Controllers](docs/CONTROLLERS.md)); two to four play at one screen with `--kind split`. One to play on the [site](https://bloodandbones.dev/#games-3d): glide between floating islands and ring four bells.

```sh
tools/bones new my_game --kind third   # or first, blocks, race, boat, flight
```

Step by step: [docs/uses/games-in-3d.md](docs/uses/games-in-3d.md)

<br clear="right">
<img align="right" width="300" alt="A pixel hero runs over tiles before a violet sunset" src="site/img/use-2d.webp">

### Games in 2D

Square, isometric and hex tiles, pixel art written as text, lamps whose light stops at walls, platform movement that forgives a late jump.
Your own pictures, `.aseprite` files and Tiled maps go in as they are, and figures of bones come from a few lines of text or from DragonBones files.

```sh
tools/bones new my_game --kind side    # or top, tiles, click
```

Step by step: [docs/uses/games-in-2d.md](docs/uses/games-in-2d.md)

<br clear="right">
<img align="right" width="300" alt="A market square at night with a thousand people and their lanterns, 1,020 simulated players on one server" src="site/img/use-many.webp">

### Worlds for many

One world on a server of your own, for native games and browsers together: accounts, saving every second, trades that happen whole or not at all.
Measured on a busy machine with 1,000 test players spread over the land: 0.31 of a core and 41 MB for the server, 2.4 KB/s for each player. [Its README](engine/realm/README.md) has the conditions and the limits.

**Zones**, experimental: one world in several processes, with borders that players walk across: [engine/realm/ZONES.md](engine/realm/ZONES.md).

```sh
tools/bones new my_world --kind world  # a shared world, small enough to read
tools/bones new my_game --kind coop    # or two players over the network
```

**Residents** live in such a world while the players are away: a home, a wish, habits and a budget of thoughts, in a few lines of text. They wake when something concerns them, and go on with their habits when no program thinks for them. They need no language model. This is **experimental**: new in 0.2, and names and files may still change. A program that thinks for them runs with all the rights of your server, so use only one you trust: [docs/RESIDENTS.md](docs/RESIDENTS.md).

Step by step: [docs/uses/worlds-for-many.md](docs/uses/worlds-for-many.md)

<br clear="right">
<img align="right" width="300" alt="One frame of a street at night in three strips: the picture, the distances, the things" src="docs/learn.webp">

### Worlds to learn from

Any game becomes training data for a world model: pictures, the action that led from each to the next, reward, and what the engine knows for every pixel, which is distance, surface, thing, class and motion.
A number builds each world, so there are as many as you ask for, and the same seed runs the same way again. Plain tar, PNG, NumPy and JSON: [docs/WORLD_DATA.md](docs/WORLD_DATA.md).

```sh
tools/bones record my_game --hours 10 --layers rgb,depth,ids,classes,normals,flow
```

**Bench** lets programs play a task, yours beside the ones that come with Bones, and prints a table of who is better: [docs/BENCH.md](docs/BENCH.md). It can also ask a model what comes next in a game. No learned model has been measured.
**Players** are up to five such programs that play your game and report what is wrong with it: [docs/PLAYERS.md](docs/PLAYERS.md).
A player runs on your machine with your rights; the Bench measures honest players, it does not catch every cheat.

```sh
tools/bones bench run start_third    # some minutes; no graphics card needed
tools/bones players my_game
```

Step by step: [docs/uses/worlds-to-learn-from.md](docs/uses/worlds-to-learn-from.md)

<br clear="right">
<img align="right" width="300" alt="A garden at night, half of it under snow" src="docs/graft.webp">

### Worlds that others change

A **graft** is a mod for players: one small file, dropped on the window of the game, in the browser too. It brings new looks, creatures, rules, or a whole new way to play, written in Blood, the whole language.
**Grafts run in a closed box that nobody independent has checked yet. Switch on only grafts from authors you trust.** What a graft can see and do is what the game offers it.
[Your first one takes ten minutes](docs/GRAFTS.md#your-first-graft-in-ten-minutes).

An **organ** is a part for people who make games, such as weather or a fishing rod. It becomes part of your game's code: read it, and add only organs from authors you trust. The command shows what one brings; with `--yes` it does it: [docs/ORGANS.md](docs/ORGANS.md).

```sh
tools/bones graft new my_first start_top
tools/bones organ add fishing my_game --yes   # my_game made with --kind third
```

Step by step: [docs/uses/worlds-that-others-change.md](docs/uses/worlds-that-others-change.md)

<br clear="right">

All five are made the same way: you say it in words, the agent writes it, looks at it and plays it, and it runs natively and in the browser.

## Quick start

You need macOS on Apple silicon with Xcode's command line tools, Node 20.14 or newer, `cmake`, and LLVM's `lld` for browser builds: `brew install node cmake lld`.
On Linux: Clang 16 or newer, Node 20.14 or newer, `cmake`, `make`, `lld` 23 for browser builds, `zip` for releases, a Vulkan driver, and the development packages of X11 or Wayland and of sound. On Debian and Ubuntu, before you begin:

```sh
sudo apt install git curl clang lld cmake make unzip zip xz-utils binutils pkg-config libx11-dev libxext-dev libxrandr-dev libxcursor-dev libxfixes-dev libxi-dev libxss-dev libxtst-dev libxkbcommon-dev libwayland-dev wayland-protocols libdecor-0-dev libegl-dev libpipewire-0.3-dev libpulse-dev libasound2-dev libudev-dev libdbus-1-dev
```

Node and `lld` are often older there: [Linux](docs/LINUX.md) says where to get them, and what to do without administrator rights. `tools/fetch-native.sh` names the packages of Fedora and Arch if something is missing.

```sh
# 1. The Blood compiler, in the version this engine is tested with
curl -fsSLO https://github.com/anomalyco/blood/raw/HEAD/tools/install/install.sh && sh install.sh --version 0.0.26
export PATH="$HOME/.blood/bin:$PATH"

# 2. The engine
git clone https://github.com/spacemandev-git/bones-games-engine bones && cd bones
sh tools/fetch-native.sh              # downloads wgpu-native and SDL3, checks their checksums, builds SDL3
npm ci                                # playwright-core, for browser pictures
npx playwright-core install chromium   # in this folder: elsewhere npx fetches another version
tools/blood pkg fetch                 # the libraries named in package.lock
tools/blood check                     # type checks everything; a minute or two the first time, then a second

# 3. A native game
tools/shot.sh starter build/starter.png        # builds it, runs it without a window, writes a picture
build/starter                                  # the same game in a window: WASD walks, Shift runs, drag to look round

# 4. The same game in a browser
tools/build-web.sh starter                     # writes build/web/starter
node tools/web-shot.mjs starter build/web.png  # a picture from Chromium; must report "gpuErrors":0
python3 -m http.server -d build/web/starter    # then open http://localhost:8000 in a browser with WebGPU
```

Put the `export PATH` line in your shell's profile, or every new terminal has to repeat it.

To begin your own, follow [Your first game](docs/FIRST_GAME.md): a goal, a hunter, a score, sound and an ending in five steps. Or start straight away:

```sh
tools/bones new my_game --kind third   # makes games/my_game: a village, coins, menus, sound and an ending
tools/dev.sh my_game                   # opens it, and reloads the code into the running game after each edit
tools/bones preflight my_game          # everything at once before others play it: code, scenes, sounds, screens, weight
tools/pack.sh my_game                  # an app, and a zip for any static web host
```

16 kinds are there to copy, each a small complete game: `first` and `third` person, `side`, `top`, `boat`, `flight`, `race`, `tiles` (2D), `rogue` and `platform` (2D, with levels made anew from a text and a seed), `blocks` (voxels to dig and blow up), `click` (mouse), `split` (two to four at one screen), `coop` (two players over the network), `party` (up to sixteen who come by one link) and `world` (many, on a server).
Without `--kind` you get the starter, below. With `--empty` you get the same kind with nothing of its game in it, for an idea of your own: `tools/bones new my_idea --kind top --empty`. `tools/bones guide "your idea in your own words"` says which kind to take and what comes next.

<a id="updating-from-020"></a>

### Updating

```sh
git pull
sh tools/fetch-native.sh   # only from 0.4 or older: moves SDL3 to its new place
tools/blood pkg fetch      # the libraries of the new version
tools/blood check
```

- **Build your game again** afterwards, for browsers too: more speed comes with the build, not with the checkout. If friends play it together, raise `version` in its `net.RoomDesc` before you put the new build out, or old and new builds meet in one room and drift apart.
- **Publish all of `build/web/GAME`**, the new folder `fonts/` too: some letters lie there now and are fetched when they are first drawn.
- **From 0.8.0** `tools/bones check` names the lines that `package.blood` lacks, mostly `Dep { name: "input" }`: the new Blood wants every package named whose types you touch. A server's world is brought over once: [how](engine/realm/README.md#the-tool-toolsrealm-data). Record replays again: some functions of the compiler's library give other last bits.
- **From 0.7.0** also:
  - Record again what you play back, and raise `RoomDesc.version` and `RealmDesc.version`: contacts, joints and some functions of the compiler's library give other bits, so replays, snapshots and rooms of 0.7 do not go on.
  - Look at your game once, for it looks better without being asked. What shall stay as it was, one word each: `theme: "old"` in `KitDesc` (title and menus), `cover none` (bare ground), `sky black=1` (nights as dark as before), `drawn as=0.7` in a character's text, `materials=1` in a model recipe.
  - Drive a page over `BONES_LINK` with your own tool? Build it with `BONES_AGENT=1`: a plain build leaves that part out.
- **From 0.6.0** also look at lakes wider than 300 m, which are a sea now, and raise `version` in `net.RoomDesc` as said above. A shader of your own that calls `bones_shaped` or `bones_decals` between `//#more` and `//#end` needs `//#shaped` or `//#decals` there now ([why](engine/rhi/README.md#parts-of-a-shader-for-later)).
- **From 0.5 or older, record again** what you play back: recorded runs, and partners in `rollback`, do not agree with builds of 0.6.0 and later, for the compiler's library works out the lengths of vectors more exactly since then.
- **What your game may have to change** stands under Changed and Removed of each version in the [changelog](CHANGELOG.md), with what to do.
- **The compiler: `blood toolchain install 0.0.26`** (about 230 MB, into `~/.blood/toolchains`). `workspace.blood` names Blood 0.0.26, and a `blood` of another version then starts that one, in this folder only; your default stays.
- **Without that command**, `blood` asks in a terminal whether it may fetch it, and where nobody can answer, as with an agent or in CI, it stops and names the version it lacks. `BLOOD_TOOLCHAIN_AUTO=1` lets it fetch without asking.
- **One compiler takes one version of Bones.** A checkout of 0.8.0 needs Blood 0.0.25: `BLOOD_TOOLCHAIN=0.0.25 tools/blood check`, if 0.0.26 is your default; 0.7.0 and 0.6.0 need 0.0.23.
- **Games made by `tools/bones new`** stand in `games/` and use the compiler and the lock of the checkout.
- **A project in a folder of its own** has a lock of its own: run `blood toolchain use 0.0.26` there, then `blood pkg lock`. Where its `package.blood` takes packages of Bones by a git tag, write the new tag there first; nothing else changes it.

## Use it with your agent

The Bones skill teaches a coding agent the way from an idea to a tested game: which package to use, how a frame is built, how to look at its own pictures, and what the engine cannot do.

```sh
tools/install-skill.sh                   # Claude Code, for your user
tools/install-skill.sh --agent codex     # or opencode, copilot, gemini
tools/install-skill.sh --project DIR     # into one project instead
```

It links the skill to this checkout, so `git pull` updates it. `--copy` copies it, `--uninstall` removes it. In Claude Code the plugin does the same and connects the tools as well:

```
/plugin marketplace add spacemandev-git/bones-games-engine
/plugin install bones@bones
```

**The tools over MCP**, for any client; pictures come back as images:

```sh
claude mcp add bones -- "$PWD/tools/bones" mcp
codex mcp add bones -- "$PWD/tools/bones" mcp
```

**Then ask for something:**
- “Make a game where a paper boat runs down a gutter in the rain.”
- “Give my village a harbour, and show me from the sea.”
- “Playtest level two and fix what it finds.”

The skill is [skills/bones](skills/bones/SKILL.md). It works as plain reading for people too.

## The starter game

![The starter: a traveller in a red cloak on a path through an autumn valley](site/img/starter.webp)

[`games/starter/starter.blood`](games/starter/starter.blood) is one file of 160 lines: someone in a cloak walks a path through a valley and wakes seven stone lanterns. It has three parts.

```blood
pub fn init() -> Game needs { rhi.Host, plat.Plat, std.tasks.Tasks } {
    let window = app.App.open("Bones starter", 1280, 720)
    // Land, sky, trees and grass. `stage.Scene` lists what else you can change: seed, hills, trees, sun, weather.
    let world = stage.Stage.new(stage.Scene { path: [p for p in PATH], hills: 5.0, sun_height: 23.0 })
    let hero = stage.Hero.new(mut world, "ranger", cast.Options { colours: [("cloak", red)] }, 0.3, 9.0, 0.15)
    …
    let (lantern, lantern_lit) = (world.build(LANTERN, "lit=0"), world.build(LANTERN, "lit=1"))   // a model from text
```

- **`init`** opens the window and makes the land, the hero, the sounds and the lanterns. `needs { … }` names the services a function uses: the graphics card, the platform, and threads.
- **`frame`** moves the hero, wakes a lantern that the hero comes near, says what stands where, and draws. [`stage`](engine/stage/README.md) records the passes; read its `Stage.draw` when you want to do that yourself.
- **`main`** loops over `frame`. Two small exports, `bones_start` and `bones_frame`, let a browser do the same.

What happens after the seventh lantern stands in [`feast.blood`](games/starter/feast.blood). The lantern and its lights are text in [`recipes.blood`](games/starter/recipes.blood). Change a word and `tools/dev.sh starter` shows it.

A game made with `tools/bones new` and no `--kind` is this one, wired to the tools: they can drive it, look at it and check its goals. As a game grows, separate rules from pictures: a `tick` that runs exactly 60 times a second decides everything, `frame` only draws. The same input then always gives the same game, which is what
replays, playtests and rollback need. [A complete small game](skills/bones/references/frame.md) with physics, sky, a model, effects, sound and a HUD is in the skill.

## Features

**A library to start from**: 97 models, 70 materials, 46 effects and 124 sounds in [`library/`](library), each a short text you may change. Ask for them in everyday words:

```sh
tools/bones assets search "something to sit on"
tools/bones assets use chair my_game     # copies it into the game and prints the lines for the scene and the code
```

Each name links to a README with the API by example, and with measured costs and limits where there are any. Demos of single packages, `NAME_demo`, are in [`games/` of v0.4.0](https://github.com/spacemandev-git/bones-games-engine/tree/v0.4.0/games), but for a few that are still here.

### Rendering and light
- **[gfx](engine/gfx/README.md)**: forward renderer in linear HDR with 4x MSAA. Up to 4096 lamps, sun and lamp shadows, clearcoat, sheen, glass and wet surfaces, bloom, depth of field, motion blur, automatic exposure, dynamic resolution. Edges stay calm in motion with `taa: true` in `KitDesc`; `one_sample: true` beside it is easier on a weak card. Of thousands of things that all differ, one call draws a hundred at a time. Large textures of models stay compressed on the graphics card, at a quarter of the memory; for all others call `f.pack_textures()` right after `gfx.Frame.new()`, or try it with `BONES_PACK=1 build/show_worlds`. `tools/bones assets texture "wall.png bc" --save build/wall.ktx2` makes a file ahead, with `astc` or `etc2` for phones.
- **[sky](engine/sky/README.md)**: sun, moon and stars by date and place, volumetric clouds and their shadows, fog, light shafts, eight weathers that blend; hour and weather in one word, `sky look=moonlit`, of which there are twenty.
- **[gi](engine/gi/README.md)**: bounce light and reflections in changing scenes, without ray tracing hardware.
- **[mat](engine/mat/README.md)**: 66 surfaces computed from recipes, more from a description (“old mossy brick, wet”), surface shaders and screen effects.
- **[wgsl](engine/wgsl/README.md)**: turns shaders into the language of WebGL2, for browsers without WebGPU. Games never call it.
- **[motes](engine/motes/README.md)**: moves the particles of `vfx` on the processor, for browsers without WebGPU. Games never call it.
- **[rays](engine/rays/README.md)**: sun shadows and reflections traced by the graphics card. Experimental, native only, with a library you build yourself: [docs/RAY_TRACING.md](docs/RAY_TRACING.md).
- **[vgeo](engine/vgeo/README.md)**: meshes of millions of triangles at the detail the screen can show. Also a mesh simplifier and impostors.
- **[fewer](engine/fewer/README.md)**: the simplifier behind it. Heavy models in a batch get their levels of detail from it by themselves, while the game runs.

### World building
- **[space](engine/space/README.md)**: planets, moons, rings, asteroids, nebulae and stars to fly among, from a few words.
- **[globe](engine/globe/README.md)**: a whole planet, from orbit down to the ground, from a seed or from map data in files.
- **[terrain](engine/terrain/README.md)**: land from a sentence or a list of steps, with erosion, rivers and lakes; brushes; large worlds in tiles.
- **[foliage](engine/foliage/README.md)**: trees, bushes, grass and flowers grown from recipes and planted by rule, one tree or a forest to the horizon (`Woods`). In a scene a line of words does it: `plants say="autumn birch forest"`.
- **[stage](engine/stage/README.md)**: a finished landscape with path, trees, grass, mountains and sky from a few settings, and a hero in a cloak to walk in it.
- **[voxel](engine/voxel/README.md)**: worlds of blocks from a sentence, to dig, build and blow up; what nothing holds falls, and breaks where it lands.
- **[town](engine/town/README.md)**: villages that follow the land, houses with rooms and stairs in ten styles, ruins, a castle, floating islands.
- **[seed](engine/seed/README.md)**: one seed for a whole game, from a number or words. Every part takes a branch of its own by name, number or place, so a new part changes no other.
- **[gen](engine/gen/README.md)**: levels for 2D games from a short text and a seed, seen from above or from the side: rooms with a purpose, keys before their locks, caves, farms, platform levels. Every level is played before you get it.
- **[pieces](engine/pieces/README.md)**: towns, castles and stations from pieces that fit together. A set of pieces is a text you write; every place has a way to its top, and players build on while the game runs.
- **[worlds](engine/worlds/README.md)**: one map of a finite land that every maker reads and writes: places by wish, claims, roads with bridges, villages on land that is there. And [a land without an end](engine/worlds/ENDLESS.md), made round the player while they walk, with regions, roads and places, to dig in and to fell trees: [`show_endless`](games/show_endless).
- **[dungeon](engine/dungeon/README.md)**: levels under a roof from a recipe or a sentence: crypt, sewer, mine, bunker or space station, with storeys, locks and keys, foes and lamps. Rooms drawn by hand in letters may stand in it, and a gate leads in from a land. [`isle_demo`](games/isle_demo) has an island, a village and a crypt on one map.
- **[survey](engine/survey/README.md)**: many seeds of any of these makers in one sheet, walked by a body, and in words what is wrong and what is dull: `tools/bones world many "river village"`. [surveyed](engine/surveyed/README.md) puts them into its form.
- **[floorplan](engine/floorplan/README.md)**: a drawing of a floor plan read into walls, doors and rooms, then built as a house to walk through.
- **[plans](engine/plans/README.md)**: such a plan as plain numbers, shared by `floorplan` and `town`.
- **[city](engine/city/README.md)**: roads, bridges, blocks and traffic, generated or read from an OpenStreetMap extract.
- **[water](engine/water/README.md)**: sea, breakers, rivers, lakes, wakes. Physics can ask for the height of the waves.
- **[scene](engine/scene/README.md)**: a level as text, with prefabs and placement rules (“on top of table”). A running game follows edits. `tools/bones scene export my_game --save level.glb` writes all of it for Blender, three.js or another engine.

### Physics and vehicles
- **[phys](engine/phys/README.md)**: rigid bodies, joints, ragdolls, casts, events, a walking character. Stacks and long chains stand, and `steady: true` lets light things bear heavy ones. The same bits on any number of threads, native and in the browser.
- **[vehicle](engine/vehicle/README.md)**: cars, trucks, motorcycles, karts, boats, aeroplanes, helicopters, drones, hovercraft, tanks, and drivers for them.
- **[cloth](engine/cloth/README.md)**: flags, capes, ropes, hair, jelly, balloons, and walls that break into pieces.
- **[ruin](engine/ruin/README.md)**: buildings from a short text that break where they are hit, bear their own weight and come down when it finds no way to the ground.

### Animation
- **[anim](engine/anim/README.md)**: people and animals generated from numbers, walking on real ground without sliding, 30 ready moves, clips from text or glTF, blending, state machines, inverse kinematics. People who are hit stagger, fall and get up. Motion capture (`.bvh`) plays on all of them, with feet that stay where they stand.
- **[cast](engine/cast/README.md)**: finished characters from text recipes: faces that blink, hands with fingers, hair, clothes and gear; hats and helmets, cloaks that hang, people with the head of an animal, golems of boulders, round little ones. They use every move of `anim`, and change clothes, armour and weapons while the game runs: `hero.equip(mut g.k, "steel helmet")`, with the things as lines of a text (`tools/bones guide equipment`). **[figure](engine/figure/README.md)** is all of it that needs no graphics card.

### Gameplay
- **[kit](engine/kit/README.md)**: what every small game needs, wired together: window, camera, keys and gamepad, menus, settings, heroes, vehicles, levels from a scene file. A word each gives a scene grass and flowers on its ground, paths of stone, and trees that differ; and title, menus and counters share one of 14 themes, or one of your own. A game fits in 200 lines. Up to four players at one screen, and further cameras for monitors, mirrors and maps.
- **[logic](engine/logic/README.md)**: game state that can be saved, compared and replayed; input actions with rebinding; guards that see and hear; quests, dialogue, timers.
- **[nav](engine/nav/README.md)**: paths over ground, jumps, ladders and doors; crowds and formations; flyers, swimmers and cars.

### Mods and organs
- **[graft](engine/graft/README.md)**: the game's side of mods: finds them, asks them, lists them in the menu, hands them on to guests. Whom to trust: [Worlds that others change](#worlds-that-others-change).
- **[nerve](engine/nerve/README.md)**: what a graft is written with.
- **[wasm](engine/wasm/README.md)**: a small machine for WebAssembly that runs the grafts, with the same bits natively and in browsers.
- **[organ](engine/organ/README.md)**: parts that a game takes in with one line, called in an order that follows from what they declare. [`weather`](organs/weather/README.md) and [`fishing`](organs/fishing/README.md) come with the engine.

### Effects and fluids
- **[vfx](engine/vfx/README.md)**: particle effects from words (“blue ice explosion with lingering mist”) or from what happens (“the boss lands”), in every art style, simulated on the GPU, with tools to refine them and to match a reference picture. In `kit` one call, `k.hit("heavy", …)`, makes a blow felt: effect, light, camera, sound, gamepad and a short halt.
- **[fluid](engine/fluid/README.md)**: water, honey, mud, lava, sand and snow to pour; smoke and fire; fur.

### Audio
- **[mixer](engine/mixer/README.md)**: sounds from words, footsteps and impacts by material, engines, composed music that follows the action, sound with a place in the world, rooms, buses, and analysis in words and pictures for agents that cannot hear.

### UI and 2D
- **[video](engine/video/README.md)**: films from files, as an opening, as a cutscene with subtitles, on a television in the world or in a page; `tools/bones video add film.mov my_game` makes what plays in every browser and on every system. A game without one carries nothing of it.
- **[ui](engine/ui/README.md)**: text, bars, menus, settings, dialogue and touch controls; letters that are turned, bent or dance; large text, high contrast and colour-blind palettes; a check that finds layout faults. Whole screens stand in a text file: inventory, shop, skill tree, abilities, bars over foes, for mouse, touch, keys and gamepad; `tools/bones ui add my_game bag` puts a ready one in (`tools/bones guide screens`). Texts in several languages from one table, `k.texts(TABLE)`, with a choice in the settings; the menus come in English, and `tools/bones words my_game --lang ar` lists what a language lacks. One call, `speak`, and it writes every language, from Arabic to Thai.
- **[sprite](engine/sprite/README.md)**: 2D games with square, isometric and hex tiles, lights with shadows, platform movement, physics and paths.
- **[letters](engine/letters/README.md)**: text shaping, from joined Arabic to Devanagari and Thai, with places for the caret; compared with another shaper word by word in 34 scripts, but not yet looked at by people who read them. Glyphs and places only: it draws nothing.
- **[lines](engine/lines/README.md)**: the rules around it: which way text runs, where a letter ends, where a line may end, in every language. `ui` uses both. `tools/bones font cut` makes a font small: only the letters your texts need.
- **[puppet](engine/puppet/README.md)**: figures of bones for 2D games, from a few lines of text or DragonBones files: walks whose feet stay on the ground, clothes that change, tails and cloaks that swing. Or one flat picture of your own that bends where you put pins.
- **[standee](engine/standee/README.md)**: figures of pixel art that stand in a 3D world: hard points, lit, with shadows, seen from the side they show. Hundreds are one draw call; a line in a scene is enough.
- **[art](engine/art/README.md)**: your own 2D art from the files a painter saves: pictures, `.aseprite` files, packed sheets, Tiled maps. A saved file changes the running game.
- **[draw](engine/draw/README.md)**: cards, badges, icons and whole sheets of them from a text recipe, as transparent pictures, without a graphics card.
- **[style](engine/style/README.md)**: one art style for drawings and models, as a small text file: colours by their role, outlines, shadows, faces, light. `low-poly`, `comic-ink`, `cut-paper` and more come with it, and for models `used` and `real`: no toys, but worn or new things. Change one line of a game's `assets/styles.txt`, make the pictures again, and all its cards look different. It also draws **a whole running game** in one of 24 looks, from cel to watercolour and one bit, and films it with one of 7 cameras, such as an old tape: `style art=cel` in the scene, or a key that changes it. [`show_styles`](games/show_styles) has them all.

### 3D modelling from text
- **[model](engine/model/README.md)**: a recipe of a few lines becomes a finished model with parts, materials, wear, bones and clips.
  The tool draws it from all sides, cut open or at any moment of a clip, names faults such as floating parts or holes, measures what the recipe promises (`must leg on ground`), and says in words how it differs from a reference picture.
- **[sculpt](engine/sculpt/README.md)**: finely detailed figures, creatures, ships and buildings from a text of shapes, plates and marks: a light model with one set of painted maps, three levels of detail and, for figures, a skeleton. `tools/bones sculpt look` draws it and says what a player would see that is wrong.

```sh
tools/blood build model_demo.main -o build/model_demo
build/model_demo guide              # the language on one page
```

### Multiplayer
- **[net](engine/net/README.md)**: rollback for 2 to 8 players, or a host that sends each client what is near it. Rooms by code, late joining, a new host when the old one leaves, and play across the internet: straight from one player to another by an invitation in any chat, or through a relay of your own. Shots are judged by what the shooter saw, and what only some players may know is sent only to them.
- **[rtc](engine/rtc/README.md)**: the other end of a browser's `RTCDataChannel`, so that a native game talks straight to a browser or to another native game, through most home routers. Nobody has audited its encryption, nor the curve in [p256](engine/p256/README.md). `net` uses it for direct lines.
- **[lobby](engine/lobby/README.md)**: the pages before a match for up to sixteen: a link, who is ready, a chat. `tools/bones share GAME` puts a game with its rooms on one port; a tunnel of your choice in front of it, and one link brings everybody in.
- **[realm](engine/realm/README.md)**: a world on a server of its own that hundreds or thousands share, for native games and browsers: encrypted, saved every second, with limits against strangers. Browsers get a direct line to it by themselves, so a lost packet holds nothing up. It records a session and plays it again to the tick where something went wrong. [ws](engine/ws/README.md) has the sockets, [swarm](tools/swarm/README.md) the thousand test players.

### Life in a world
- **[residents](engine/residents/README.md)**: characters with a home, wishes, habits, a memory and a daily budget of thoughts, who live on while the players are away. Experimental: [docs/RESIDENTS.md](docs/RESIDENTS.md).

### Cinematics
- **[seq](engine/seq/README.md)**: gameplay cameras, films written in film words (“slow dolly in from low angle, then orbit left”), a critic that checks framing and hidden subjects, and a recorder.
- **[theatre](engine/theatre/README.md)**: plays a film's voices, sounds, effects and clips by name. Actors speak their subtitles with moving lips.

### Assets
- **[blocks](engine/blocks/README.md)**: compresses textures into BC, ASTC, ETC2 and EAC, decodes them, and reads and writes KTX2 files.
- **[press](engine/press/README.md)**: keeps textures compressed on the graphics card: packs them while a game starts, or takes KTX2 files as they are.
- **[asset](engine/asset/README.md)**: loads files by name in the background, reloads them when they change, packs them for release.
- **[gltf](engine/gltf/README.md)**: reads and writes glTF, OBJ, STL and PLY. **FBX:** versions 6000 to 7700, with skeletons and moves. `tools/bones assets info FILE` says what was left out, and `assets check FILE` whether its shape has holes, sides turned inside out or the wrong size. Ship .glb: it is smaller and loads faster.

### Foundation
- **[app](engine/app/README.md)**: window, main loop and input. **[geo](engine/geo/README.md)**: meshes, materials, ground. **[par](engine/par/README.md)**: work for all cores, in browsers too. **[sorting](engine/sorting/README.md)**: lists in order, with one copy of the code for all of them. **[live](engine/live/README.md)**: models thought up during play, made a little in each frame. **[rhi](engine/rhi/README.md)**: graphics card. **[plat](engine/plat/README.md)**: window, files, sound and network of the machine. **[input](engine/input/README.md)**: keys, fingers and pads without a window. **[kept](engine/kept/README.md)**: results kept under a key of all that they were made from, in browsers also for the player's next visit. **[held](engine/held/README.md)**: what a browser build leaves out because no file of the game names it.

### Agent tools
- **[agent](engine/agent/README.md)**: lets a running game be seen, driven and tested from outside.
- **[tools/record](docs/WORLD_DATA.md)**: plays a game by itself, for hours, and writes what happened as training data, each frame with its action, distances, things and motion.
- **[episode](engine/episode/README.md)**: the files and hashes of such recordings.
- **[bench](engine/bench/README.md)**: tasks, runs and the tables that say who plays better: [the guide](docs/BENCH.md). `tools/bones players` finds faults with players of the same kind: [Players](docs/PLAYERS.md).
- **[pilot](engine/pilot/README.md)** and **[tester](engine/tester/README.md)**: how these programs learn the keys, find their way and prove a fault. They need no process, so a page can use them too.
- **[hotload](engine/hotload/README.md)**: swaps the code of a running game in 0.2 to 0.4 s and keeps its state.

## How agents work with it

An agent cannot see an editor, so Bones answers in pictures and sentences. `tools/bones` is the command; `tools/bones mcp` offers the same as MCP tools.

```sh
tools/bones check                                    # type check: file, line, reason, fix
tools/bones screenshot my_game --play "hold W 1s"    # play, then a picture
tools/bones sheet my_game --times 0.5,1,2            # moments side by side; --orbit goes round
tools/bones look at my_game                          # films it in play and in its menus, and names what to mend first
tools/bones run my_game                              # keeps it running, for `play`, `look`, `state` and `stop`
tools/bones state my_game                            # the game's own numbers, as text
tools/bones playtest my_game                         # plays to the goals; reports bugs with picture and replay
tools/bones players my_game                          # up to five programs play by what they see, and report what is wrong
tools/bones bench run my_game                        # who plays its task better?
tools/bones compare A.png B.png                      # did the change do anything?
tools/bones profile my_game                          # what costs time
tools/bones api kit                                  # what a package offers; `api gfx.Batch` one thing in full
tools/bones docs shadows                             # searches the guides and sources
```

**Content is made in loops**, with the same verbs in most packages:

| Step | What happens | Where |
| --- | --- | --- |
| describe | A sentence becomes an editable recipe, by fixed rules and not by a language model. It says which words it did not know. | terrain, town, mat, vfx, mixer |
| refine | “slower, more sparks, warmer” changes the recipe. | vfx, mat |
| review | A sheet of pictures with measurements, or a list of faults. | vfx, model, anim, mixer, seq, ui |
| compare | The difference from a reference, in words. | vfx, model, seq |
| fit | Searches the settings that come closest to a reference. | vfx |

The playtester walks towards the goals that the game declares, tries every control, and reports crashes, soft locks, falls out of the world, slow frames and a camera that jumps, stands in a wall or loses its player, each with a script that replays it.
From start to finish: [docs/AGENTS_GUIDE.md](docs/AGENTS_GUIDE.md). The first page for agents: [AGENTS.md](AGENTS.md). Rules for work on the engine: [docs/ENGINE.md](docs/ENGINE.md).

## Where it runs

| Platform | State |
| --- | --- |
| macOS, Apple silicon | Works. Most of the engine was made on it, and the numbers below are from it. |
| Browser: Chrome, Edge | Works, through WebGPU. Up to four threads where the page may share memory, else one. |
| Linux, x86-64 and arm64 | Native: every demo runs on an NVIDIA GB10 (arm64) through Vulkan, most were also run on an RTX 5090 (x86-64), and the twelve starters on an old Radeon Vega, where automatic quality makes 3D games fit. Almost all without a screen so far. Most run in Chromium there too: [docs/LINUX.md](docs/LINUX.md). |
| Windows, x86-64 | New: tried on two PCs through Vulkan, Windows 10 with an RTX 5080 and Windows 11 with a Radeon RX 6600M. Games are built for it on Linux; there is no Bones to install there yet: [docs/WINDOWS.md](docs/WINDOWS.md). |
| Browser: Safari | In Safari 27.3 on macOS 27.3 (M4 Max) `start_world`, `start_coop` and `start_split` showed their title screens through WebGPU, with four threads and without a GPU error, at 49 to 53 frames a second; nobody has played a game there. The five demos of the web site ran on their first and second visit at 55 to 60 ([docs/perf/safari-mac.md](docs/perf/safari-mac.md)). In its engine, WebKit, eight demos that the web site showed before 0.5 ran on macOS 27 (M4 Max) without a GPU error. **The first visit is slow**: Safari compiles shaders one at a time. In its engine on a Mac mini M4 the first picture of `start_third` came after 12 to 17 s, with 0.7.0 as with 0.8, and after 1.0 s at later visits ([more](docs/PERFORMANCE.md#the-first-visit-in-safaris-engine)); on a busy Mac it can take a minute. |
| Browsers without WebGPU | Experimental, through WebGL2. 2D games and menus (`sprite`, `ui`) look the same. Every starter and show game runs. The grass that `cover` gives a scene grows there too; that of `foliage`, fluids and bounced light are left out. On a computer without a graphics card they run small and slow: 3D starters show 2 to 14 pictures a second (Chromium, the processor of an M4, 1280x720). Tried in Chromium, in part in Safari 27 on a Mac and on a simulated iPhone; no real phone yet. [The list](engine/rhi/README.md#browsers-without-webgpu) |
| Browser: Firefox | On Windows, with Firefox 162 and an RTX 5080, the five demos of the web site ran without a GPU error, and they came up on Linux too (Firefox 162, RTX 5090). It compiles shaders one after another at every visit, so with 0.5.0 the first picture of a 3D game could take 10 to 40 seconds there ([docs/perf/windows-browsers.md](docs/perf/windows-browsers.md)). Since 0.6.0 it makes first what is drawn: on Linux with an RTX 5090 the starter shows its first picture after 6.1 instead of 6.7 s, `start_blocks` after 5.0 instead of 6.8. On Windows with an RTX 5080 (Firefox 150) it is 12.6 instead of 17.6 s, and 8.3 instead of 19.2; what is left is compiled while the game runs, which then halts for up to 3 s at a time. Games that talk to others while nobody sees their page have a mend for Firefox that nobody has tried there yet. |
| iPhone, iPad, Android | New: `tools/bones phone` makes an app of a game, starts it and writes the file for the shop; you upload it. Tried in Apple's simulator and Google's emulator, and on one real Android phone, where a flat game is fast and a 3D starter reaches 5 pictures a second; one iPhone has run two games: [docs/PHONES.md](docs/PHONES.md), [Android](docs/PHONES_ANDROID.md). |
| Consoles | No. |

## Numbers

Unless a line says otherwise: one Apple M4 with 10 cores, 1920 × 1080, before 0.5, **while many other programs were using it**. Most are the best times seen: read them as what is possible, not as a promise. No quiet machine has been available yet. Each package README says how its numbers were taken.

What 0.9 changed, the losses too: [docs/PERFORMANCE.md](docs/PERFORMANCE.md#09-beside-080).

**Beside three.js** (r188, WebGPU, both drawing the same but for the light on clear panes, [see there](docs/PERFORMANCE.md#small-scenes-with-08)) Bones is ahead in some scenes and behind in others; there is no single number for it.
- **0.8, nine small scenes on an RTX 5080** (Windows, Chrome 159, three.js at its best): behind in none at the two moments measured; level with 100,000 copies where a grainier distance is allowed, and with panes that blend at first (1.08, then 1.13); ahead by 1.16 to 2.5 times in the others. In a slow state of the same card, before the PC was started anew, a crowd (0.92), panes (0.92) and those grainier copies (0.84) were behind.
- **0.8, the same scenes on an RTX 5090** (Linux, Chromium 148 in a window, three.js at its best): behind with panes that blend after 5 s (0.91 times; 0.93 at 1.2 s), level with sparks, lamps and things moved in a plain loop, ahead by 1.30 to 2.8 times in the other six.
- **0.8, eight of these scenes on a Mac mini M4** (Chrome 160, over the whole way of the camera, three.js at its best): behind with sparks (0.79 times), ahead in the other seven, by 1.22 to 2.92 times. Of twelve of three.js's own examples there it is ahead in two (1.10 and 1.11), level in five and behind in one, a city of meshlets (0.85, about 0.68 beside three.js's quickest way); four have no verdict.
- **Starting**: a small page of three.js is half as large. On an RTX 5090 with a fast line four of five small pages start as early as with three.js; on a line of 10 Mbit/s with a processor slowed four times, the first picture came 0.9 to 2.0 s later than with three.js, that of 4,000 different things after 5.1 s and not 3.0.
- **Whole games, 0.8 on a Mac mini M4** (five of them, in motion): ahead in four by 1.21 to 1.44 times, `show_players` level at 0.93. A second visit starts 0.2 to 0.35 s later than with three.js in three of them.
- **Whole games, 0.7** (five of them, in motion): ahead in all on the RTX 5090 (1.22 to 2.6 times) and on an RTX 5080, in four on the M4 (about 1.2 to 1.44) and in four on an M5 Max (1.12 to 1.97). Of twelve examples of three.js itself 0.7 was behind in seven on the M4. On the RTX 5080 it held more memory on the card in four of five.
- **Physics in a browser, 0.9 on an M5 Max**: on one thread ahead of Havok, PhysX, Rapier, Jolt and Box3D 0.1.0, by 1.7 to 2.6 times in the mean over 18 scenes, and behind the next Box3D, which is not released yet (0.93 times; 0.78 with four threads). On a PC with Linux ahead of the same by 1.4 to 2.4 times in Chrome and Firefox, in 19 of 20 scenes; the slowest single ticks are behind in some. [The numbers](docs/PERFORMANCE.md#physics-in-a-browser-beside-other-engines).

With next to nothing on the screen the browser's own work decides, and nobody can be much faster. [All scenes, the losses first](docs/PERFORMANCE.md#beside-threejs).

| What | Cost | Conditions |
| --- | --- | --- |
| 1,000,000 sparks | 1.1 ms GPU to simulate | up to 4.7 ms more for the passes that draw them |
| Bounce light, medium quality | 5.6 ms GPU | 19 % mean error against a path-traced picture; Low is 2.2 ms and 28 % |
| 46.7 billion source triangles in 29,998 copies | 5.7 ms opaque pass | plus 3.8 ms culling and depth, 3.0 ms shadows; 1 pixel of error |
| Meadow with 162,000 plants | 16 ms opaque pass | uses up the goal of 16 ms for a whole game by itself |
| 5,000 rigid bodies in a heap that settles | 4.1 ms a tick | Bones 0.8, 10 threads, Linux arm64 (Cortex-X925); 11 ms on one |
| 1,000 animated people | 0.13 ms CPU | all cores, best; 0.23 ms typical |
| 10,000 walkers in a crowd | 1.3 to 2.2 ms a tick | all threads; 12 to 18 ms on one, as in a browser that shares no memory |
| 25,000 walkers in a browser | 60 frames a second on four threads | 18 on one; Chromium, 960 × 540 |
| 6,000 falling bodies in a browser | 48 frames a second on four threads | 10 on one; Chromium, 960 × 540. Light scenes gain nothing |
| City with 4,125 buildings and 50,500 trees | 260 to 400 ms, once | to generate |
| Rollback for two players | 4.9 KB/s each | simulated 120 ms round trip, 20 ms jitter, 5 % loss |
| `show_players` in a browser, 3D | 60 frames a second, first picture after 3.3 s, at the second visit 0.6 | Bones 0.6.0, Edge 159, Windows 10, RTX 5080; 0.5.0 took 3.7 and 1.3. [Ten games there](docs/PERFORMANCE.md#on-other-machines) |
| Second visit to `start_flight` in a browser | first picture after 0.95 s, on several threads 0.78 | Bones 0.6.0, one thread, Chromium 148, Linux, RTX 5090; without what the first visit kept 2.6 and 1.6. [The others](docs/PERFORMANCE.md#the-second-visit) gain less |
| Starter game for the browser | 5.4 MB of wasm | Bones 0.9, one thread; 2.1 MB with gzip. [All of them](docs/PERFORMANCE.md#bytes-of-09) |

## Limits

- Browser builds run in a worker of their own (in Safari on the page), on one thread, or on up to four where the page may share memory ([how](docs/WEB_THREADS.md)): what takes 5 ms on many cores can take 40 ms there.
- Ray tracing by the graphics card is an experiment for native games. Browsers have none.
- Compressed textures are off by default, and not tried on a real phone yet. How much they save depends on the scene: at 1080p the jungle demo needs 404 instead of 756 MB of texture memory, the neon street as much as before. Details: [press](engine/press/README.md).
- Audio has been checked by analysis, never by ear.
- Play across the internet needs a relay that you run ([tools/relay](tools/relay)), whose packets are signed, not encrypted, an invitation between two networks that let direct lines through, or a world server ([realm](engine/realm/README.md)), whose packets are. Two physical machines have not been tried.
- Only browsers of the Chromium family, with WebGPU and a graphics card, leave out of the light shader what a scene does not use; Safari and Firefox draw with all of it.
- Generated people can be low-poly, painted or realistic. Realistic faces are good at the distance of a conversation, not in a close-up. Voices are babble with the melody of the sentence, not words.
- The `describe` functions know a fixed set of words and skip the others, and say so.
- The first start of a game on a busy Mac can wait a minute or more while the system compiles shaders. The tools say what they wait for; later starts take seconds.
- Gamepads were tried as devices made of software only, never with a real one: [Controllers](docs/CONTROLLERS.md) has ten minutes for whoever has a pad.
- Residents, zones, WebGL2 and traced rays are experimental: they work in the tests named in their documents, and may still change.
- Text in scripts other than Latin, Greek and Cyrillic needs one call, `k.speak()`. Nobody who reads them has looked at the result yet, and there is no vertical text.
- Never make shaders from text that came from a player, a graft or a room. [Why](engine/rhi/README.md#browsers-without-webgpu)
- Grafts (mods) run about 25 times slower than the game itself, and their closed box has had no outside audit.
- The language and the engine are young, and names still change.

The package READMEs name further limits.

## Packages

86 packages under `engine/`. Most depend only on the foundation ones and take plain data from the others. `stage`, `cast`, `kit` and `theatre` are built from several.

| Group | Packages |
| --- | --- |
| Foundation | `rhi` graphics card · `plat` window, input, files, sound, network · `app` main loop · `input` keys, fingers, pads · `geo` meshes, ground, rays · `fewer` meshes with fewer triangles · `par` threads · `sorting` lists in order · `seed` one seed for a whole game · `gfx` renderer · `held` what a browser build leaves out · `kept` results from an earlier run |
| Look | `sky` `gi` `rays` `mat` `press` `vgeo` `vfx` `motes` `wgsl` |
| World | `space` `globe` `stage` `terrain` `voxel` `foliage` `town` `worlds` `pieces` `dungeon` `gen` `plans` `floorplan` `city` `water` `scene` `survey` `surveyed` |
| Motion | `phys` `vehicle` `cloth` `ruin` `fluid` `anim` `cast` `figure` |
| Play | `kit` `logic` `nav` `net` `lobby` `rtc` `p256` `ws` `realm` `organ` `graft` `nerve` `wasm` `residents` |
| Senses | `mixer` `video` `ui` `sprite` `art` `draw` `style` `puppet` `standee` `letters` `lines` `seq` `theatre` |
| Making | `model` `live` `asset` `blocks` `gltf` `agent` `hotload` `episode` `bench` `pilot` `tester` `sculpt` |

How they fit together: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). Commands for people: `tools/blood check`, `tools/test.sh NAME` (tests of one package; without a name all of them and 45 other suites), `tools/blood lint`.
Use `tools/blood` instead of `blood`: it limits how many compilers run at once.

## Contributing

Bones takes issues, not pull requests. Describe what is broken, missing, slow or unclear, and the maintainers write the change: [open an issue](https://github.com/spacemandev-git/bones-games-engine/issues/new/choose).
What helps in one is in [CONTRIBUTING.md](CONTRIBUTING.md).

If Bones is useful to you, you can [sponsor its development](https://github.com/sponsors/spacemandev-git).

## Licence

Bones is under the [MIT licence](LICENSE). Three things keep their own terms: the bundled fonts, cut-down copies of Inter, Overpass and STIX, are under the [SIL Open Font License 1.1](engine/ui/fonts/OFL.txt);
native games link wgpu-native (MIT or Apache-2.0) and SDL3 (zlib). The notices to ship with a game are in [THIRD_PARTY.md](THIRD_PARTY.md).
