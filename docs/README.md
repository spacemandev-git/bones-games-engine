# All documents

**New here?** [Quick start](../README.md#quick-start) sets up your machine. Then choose what you want to make:

| | You want | Begin with | Guide |
| --- | --- | --- | --- |
| 1 | a game in 3D | `tools/bones new my_game --kind third` | [Games in 3D](uses/games-in-3d.md) |
| 2 | a game in 2D | `tools/bones new my_tiles --kind tiles` | [Games in 2D](uses/games-in-2d.md) |
| 3 | to play together, in a match or in a world that many share | `tools/bones new my_coop --kind coop`, or `--kind world` | [Worlds for many](uses/worlds-for-many.md) |
| 4 | training data for a model that learns worlds | `tools/bones record my_game` | [Worlds to learn from](uses/worlds-to-learn-from.md) |
| 5 | to change a game, or to let others change yours | `tools/bones graft new my_first start_top` | [Worlds that others change](uses/worlds-that-others-change.md) |

You talk to a coding agent, and it does the work? Give it the [skill](../skills/bones/SKILL.md): [how to install it](../README.md#use-it-with-your-agent).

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
| `tools/bones docs gfx.Batch` | exact signatures; `tools/bones docs shadows` searches everything |
| [Characters](CHARACTERS.md) | people and creatures from lines of text, from the first figure to a hero; [every word](CHARACTER_WORDS.md) |
| [Your own 2D files](uses/games-in-2d.md#your-own-pictures-and-maps) | sprites, sheets and Tiled maps as they are; [art](../engine/art/README.md) has all formats and limits |
| [2D pictures from text](../engine/draw/README.md) | cards, badges, icons and sheets of them from a recipe, with a card as the example |
| [Art styles](../engine/style/README.md) | one look for drawings and models, for a whole game or a part of it; how to make your own |
| [Controllers](CONTROLLERS.md) | gamepads: signs, feel, shakes, motion, unknown devices, what works natively and in browsers, and what was not tried yet |
| [Grafts](GRAFTS.md) | mods for finished games: writing one, and opening your game to them. Nobody independent has checked their box yet: switch on only grafts from authors you trust |
| [Organs](ORGANS.md) | modules that extend the engine: adding, writing and publishing one. They are code in your game: add only organs from authors you trust |
| [Residents](RESIDENTS.md) | experimental: characters who live in a world for days, with a home, habits and a memory |
| [Zones](../engine/realm/ZONES.md) | experimental: one world in several processes |
| [Bench](BENCH.md) | who plays a task better, and what a model knows of a game |
| [Players](PLAYERS.md) | up to five programs play your game and report what is wrong |
| [World data](WORLD_DATA.md) | every file, field and unit of a recording, and [a reader](world_data.py) in one Python file |

## Run it elsewhere

| | |
| --- | --- |
| [Linux](LINUX.md) | what a machine needs, and what has been tried |
| [Windows](WINDOWS.md) | new: games for Windows, built on Linux; what players need, and what has been tried on one PC |
| [Browsers without WebGPU](../engine/rhi/README.md#browsers-without-webgpu) | experimental, through WebGL2: what runs, what is left out |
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
| [AGENTS.md](../AGENTS.md) | the rules of this repository |
| [CONTRIBUTING.md](../CONTRIBUTING.md) | bugs and ideas are welcome as issues |
| [CHANGELOG.md](../CHANGELOG.md) | what changed, and what to do about it |
| [The trailer](https://github.com/spacemandev-git/bones-games-engine/blob/v0.4.0/docs/trailer.md) | how the film was made, with its games, in v0.4.0 |
