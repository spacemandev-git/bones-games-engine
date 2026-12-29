# All documents

**New here?** [Quick start](../README.md#quick-start) sets up your machine. Then choose what you want to make:

| | You want | Begin with | Guide |
| --- | --- | --- | --- |
| 1 | a game in 3D | `tools/bones new my_game --kind third` | [Games in 3D](uses/games-in-3d.md) |
| 2 | a game in 2D | `tools/bones new my_tiles --kind tiles` | [Games in 2D](uses/games-in-2d.md) |
| 3 | to play together, in a match or in a world that many share | `tools/bones new my_coop --kind coop`, or `--kind world` | [Worlds for many](uses/worlds-for-many.md) |
| 4 | training data for a model that learns worlds | `tools/bones record my_game` | [Worlds to learn from](uses/worlds-to-learn-from.md) |
| 5 | to change a game, or to let others change yours | `tools/bones graft new my_first start_top` | [Worlds that others change](uses/worlds-that-others-change.md) |

You talk to a coding agent, and it does the work? Give it the [skill](../skills/bones/SKILL.md): [how to install it](../README.md#use-it-with-your-agent). In this folder it finds the skill and [AGENTS.md](../AGENTS.md) by itself.

**Only one thing, and no game?** A model for another program, an icon, a sound, a material, a person, a land: the table at the top of [AGENTS.md](../AGENTS.md) has the command for each.

## Learn

| | |
| --- | --- |
| [Your first game](FIRST_GAME.md) | a complete small game in five steps, every line explained |
| [Recipes](RECIPES.md) | short code for common wishes: a door that opens, a car, a health bar, a cutscene |
| [Guides by topic](GUIDES.md) | the loop of commands for models (made from text, or `.fbx` and `.glb` from other programs), terrain, sounds, effects, films, …; also `tools/bones guide TOPIC` |

## Look up

| | |
| --- | --- |
| [Architecture](ARCHITECTURE.md) | what stands on what, and why |
| `engine/NAME/README.md` | one for each package: what it does, an example, numbers, limits. The [list](../README.md#packages) |
| `tools/bones api kit` | what a package offers, made from its source when you ask; `tools/bones api gfx.Batch` one thing in full, `tools/bones api --find WORDS` a name by what it does |
| `tools/bones docs shadows` | searches all guides and sources |
| [Blood for those who know Rust, Swift or TypeScript](../skills/bones/references/blood.md) | one screen of what differs, then the shapes a game needs and what the compiler's messages mean |
| [What Bones cannot do](../skills/bones/references/limits.md) | read it before you promise something |
| [Characters](CHARACTERS.md) | people and creatures from lines of text, from the first figure to a hero; [every word](CHARACTER_WORDS.md) |
| [Your own 2D files](uses/games-in-2d.md#your-own-pictures-and-maps) | sprites, sheets and Tiled maps as they are; [art](../engine/art/README.md) has all formats and limits |
| [2D pictures from text](../engine/draw/README.md) | cards, badges, icons and sheets of them from a recipe, with a card as the example |
| [Art styles](../engine/style/README.md) | a whole running game as a cartoon, a watercolour or through an old camera; one look for drawings and models; how to make your own |
| [A land without an end](../engine/worlds/ENDLESS.md) | regions, roads, places and plants round whoever walks, to dig in; [worlds](../engine/worlds/README.md) for one finite land |
| [Dungeons](../engine/dungeon/README.md) | crypts, mines, stations in 3D, with rooms of your own; [levels of 2D games](../engine/gen/README.md) from a text and a seed |
| [Controllers](CONTROLLERS.md) | gamepads: signs, feel, shakes, motion, unknown devices, what works natively and in browsers, and what was not tried yet |
| [Grafts](GRAFTS.md) | mods for finished games: writing one, and opening your game to them. Nobody independent has checked their box yet: switch on only grafts from authors you trust |
| [Organs](ORGANS.md) | modules that extend the engine: adding, writing and publishing one. They are code in your game: add only organs from authors you trust |
| [Residents](RESIDENTS.md) | experimental: characters who live in a world for days, with a home, habits and a memory |
| [Zones](../engine/realm/ZONES.md) | experimental: one world in several processes |
| [Look at a game](EYE.md) | a game plays, its pictures come on one sheet, with the five worst things to mend |
| [Bench](BENCH.md) | who plays a task better, and what a model knows of a game |
| [Players](PLAYERS.md) | up to five programs play your game and report what is wrong |
| [World data](WORLD_DATA.md) | every file, field and unit of a recording, and [a reader](world_data.py) in one Python file |

## Run it elsewhere

| | |
| --- | --- |
| [Linux](LINUX.md) | what a machine needs, and what has been tried |
| [Phones in the browser](GUIDES.md#phones) | what a game must do to run well there, with numbers |
| [iPhone and iPad](PHONES.md) | a game as an app: start it in a simulator, judge it there, and make the file for the App Store |
| [Android](PHONES_ANDROID.md) | the same commands for Android: an emulator or a phone, and the file for Google Play |
| [Windows](WINDOWS.md) | new: games for Windows, built on Linux; what players need, and what has been tried on one PC |
| [Browsers without WebGPU](../engine/rhi/README.md#browsers-without-webgpu) | experimental, through WebGL2: what runs, what is left out |
| [Telemetry](TELEMETRY.md) | how your game runs and is played on players' machines: what may be sent, the player's yes, a place for the letters |
| [Performance](PERFORMANCE.md) | how fast a game should be in a browser, how it finds its quality, and how to measure it |
| [Browsers on Windows](perf/windows-browsers.md) | the five demos in Chrome, Edge and Firefox on one PC: how soon they start, what is slow, what works |
| [Threads in browsers](WEB_THREADS.md) | the worker in which a game runs, when it gets four threads, and what its host must send |
| [Ray tracing](RAY_TRACING.md) | shadows and reflections by the graphics card: experimental, native only |

## For agents, and for work on the engine

| | |
| --- | --- |
| [The skill](../skills/bones/SKILL.md) | what an agent reads to make games with Bones |
| [Agents guide](AGENTS_GUIDE.md) | `tools/bones` as commands and as MCP tools; how a game becomes testable |
| [llms.txt](llms.txt) | the same map as this page, for programs |
| [AGENTS.md](../AGENTS.md) | the first page for every agent: what to use for what, and when a game is done |
| [Rules for work on the engine](ENGINE.md) | commands, tests, rules, releases, settings of a game, and Blood learned the hard way |
| [CONTRIBUTING.md](../CONTRIBUTING.md) | bugs and ideas are welcome as issues |
| [UPGRADE.md](../UPGRADE.md) | what your game has to change for the newest version, before and after |
| [CHANGELOG.md](../CHANGELOG.md) | what each version brought |
| [The trailer](https://github.com/spacemandev-git/bones-games-engine/blob/v0.4.0/docs/trailer.md) | how the film was made, with its games, in v0.4.0 |
