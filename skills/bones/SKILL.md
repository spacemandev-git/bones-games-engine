---
name: bones
description: Make, change, test or ship games and worlds with the Bones engine and the Blood language, and single things without a game: a 3D model or prop as .glb, an icon, card or sprite, a sound, a material, a character, a landscape. Use for a 3D or 2D game or prototype, also from your own sprites; for playing together, from two at one screen with gamepads to an MMO or any shared world on a server; for training data for a world model (recorded play with actions and labels); for measuring how well a program plays; for mods, plugins or modules, both writing one and letting a game take them; and for anything a Bones game needs (models, terrain, characters, vehicles, effects, sounds, menus, films). Also when touching .blood files or package.blood, and when checking a Bones game with pictures, playtests, profiles or a browser build. Not for other game engines.
license: MIT
---

# Bones

Bones is a game engine in Blood, a compiled language. No editor: you write code and short texts, run commands, and look at the pictures. One source gives a native game and a browser game.

| You want | Use |
| --- | --- |
| a game | `tools/bones guide "your idea in your own words"` gives a plan. Then `tools/bones new my_game --kind third --empty`: it runs, with a player, a camera and screens, and nothing of another game. Without `--empty` a small finished game to change |
| a model, also for other programs | `tools/bones assets search "garden chair"` first. Your own: `tools/bones model guide example` shows a recipe; write yours into `build/chair.txt`, then `tools/bones model look build/chair.txt` and `model export build/chair.txt --save build/chair.glb`: every part keeps its name and pivot, `--light` for a file that a game loads |
| a picture, card or icon | `tools/bones sprite guide example` shows a recipe; then `tools/bones sprite draw build/icon.draw --save build/icon.png` |
| a sound | `tools/bones sound render "heavy wooden door slams" --save build/door.wav` |
| a material | `tools/bones mat show "old mossy brick, wet"` |
| a person or an animal | `tools/bones character describe "tired old wizard, blue robe"` |
| a land | `tools/bones terrain look "alpine valley with a lake"` |
| a particle effect | `tools/bones vfx describe --say "blue magic burst with sparks"` |
| to play together, few or many | [rooms and servers](references/shared-worlds.md) |
| mods · training data · all other uses | [mods](references/mods.md) · [data](references/world-data.md) · [every use](references/start.md#which-use-is-this) |

`--kind` is one of `first third side top boat flight race tiles blocks click split coop party world`. `tools/bones guide` lists short guides by topic, `tools/bones help COMMAND` every option.

**What can I call?** `tools/bones api kit` lists what a package offers, `tools/bones api kit.KitDesc Ui.title_screen` some names in full, `tools/bones api --find "shake the camera"` finds one by what it does. Never search the engine's source for a signature. Most games need only `kit`; [which package for what](references/packages.md).

## Where
Everything runs in a checkout of the engine, the folder with `tools/bones` and `engine/`: the current folder or a parent, or the one that this skill lies in (follow links; a copied skill names it in `.installed-by-bones`). There is none? [Get one](references/start.md#find-or-get-the-engine).
Games are in `games/NAME`. Were you in that checkout already and have read its `AGENTS.md`? Then you know this page: go to work.

## The way
1. **One sentence**: who is the player, what do they want, what is in the way, how do they win. Unclear? Ask one question, not five. Will strangers play together? Then a server decides from the first day: [playing together](references/shared-worlds.md).
2. **Rules with plain boxes.** `tick` or `step` runs 60 times a second and decides everything: no clocks, only seeded chance. `frame` draws and decides nothing.
3. **The look**: light and ground, then models, then effects. One change, one picture. [How to judge it](references/looking.md).
4. **Feel**: camera, sound, menus.
```sh
tools/bones check my_game                            # after every edit: file, line, reason, fix
tools/bones screenshot my_game --play "hold W 1s"    # open the picture and judge it
tools/bones test my_game                             # your own tests, for the rules
tools/bones playtest my_game                         # plays to your goals; faults come with a picture and a replay
tools/bones screenshot my_game --web                 # the same in a browser
```
**Before your first line of Blood** read the first screen of [blood.md](references/blood.md): what differs from Rust, Swift and TypeScript. Use `tools/blood`, never `blood`.

**Done** means: `check` is clean, your tests pass, the playtest reaches the goal, the browser picture shows the game without errors, and you mended the worst thing you saw, more than once.
The engine's own suites, change notes and commits are not part of making a game.

**Say early what Bones cannot do**: [limits](references/limits.md). An engine fault becomes an issue that your user has agreed to, never a pull request.

## More, when you need it
[every use, setting up, how a game is built](references/start.md) · [commands](references/tools.md) · [models and other things from text](references/recipes.md) · [the player's words and what they mean](references/gameplay.md) · [a frame, and a whole game without kit](references/frame.md) · [people](references/characters.md) · [2D figures](references/figures.md) · [browsers and releases](references/web.md) · [mods](references/mods.md) · [training data](references/world-data.md)

As MCP tools, with the same names: `claude mcp add bones -- /path/to/checkout/tools/bones mcp`, or `codex mcp add bones -- …`.
