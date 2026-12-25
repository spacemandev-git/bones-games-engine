# Bones

A game engine in the language Blood, made for agents: no editor, you write code and short texts, run commands and look at the pictures. One source gives a native game and a browser game.

**Which work is yours?**
- **You make something with Bones**: a game, a model, a picture, a sound, a mod. This page is all you need to begin; nothing in it asks you to test or document the engine.
- **You change the engine**: `engine/`, `tools/`, `library/`, `docs/`, or a game that ships with Bones. Stop here and read [docs/ENGINE.md](docs/ENGINE.md). Its rules and its "done" hold for you, not those below.

## You want, you use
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
| to play together, few or many | [rooms and servers](skills/bones/references/shared-worlds.md) |
| mods · training data · all other uses | [mods](skills/bones/references/mods.md) · [data](skills/bones/references/world-data.md) · [every use](skills/bones/references/start.md#which-use-is-this) |

`--kind` is one of `first third side top boat flight race tiles blocks click split coop party world`. `tools/bones guide` lists short guides by topic, `tools/bones help COMMAND` every option.

**What can I call?** `tools/bones api kit` lists what a package offers, `tools/bones api kit.KitDesc Ui.title_screen` some names in full, `tools/bones api --find "shake the camera"` finds one by what it does. Never search the engine's source for a signature. Most games need only `kit`; [which package for what](skills/bones/references/packages.md).

## Making a game
Your files are in `games/my_game`: rules in `tick` or `step` (60 times a second, no clocks, only seeded chance), pictures in `frame`. Keep it running at every step: rules with plain boxes first, then light and ground, then models, then sound.
```sh
tools/bones check my_game                            # after every edit: file, line, reason, fix
tools/bones screenshot my_game --play "hold W 1s"    # open the picture and judge it
tools/bones test my_game                             # your own tests, for the rules
tools/bones playtest my_game                         # plays to your goals; faults come with a picture and a replay
tools/bones screenshot my_game --web                 # the same in a browser
```
A checkout just made or updated needs `sh tools/fetch-native.sh`, `npm ci` and `tools/blood pkg fetch` once. Always `tools/blood`, never `blood`.

**Before your first line of Blood** read the first screen of [skills/bones/references/blood.md](skills/bones/references/blood.md): what differs from Rust, Swift and TypeScript.

**A browser started plainly has no WebGPU.** Take `screenshot --web`, or `launch` from `tools/browser.mjs` in a test of your own.

## Done, for what you make
1. `tools/bones check my_game` is clean, and your own tests pass.
2. `tools/bones playtest my_game` reaches the goal.
3. `tools/bones screenshot my_game --web` shows the game, without errors.
4. You opened the pictures and mended the worst thing you saw, more than once.

A model, picture or sound alone is done when its command finds no fault and you have looked at it from all sides, or said that you cannot hear it.
**Not yours:** `tools/test.sh`, `tools/release.mjs`, a file in `changes/`, numbers in a README, a commit that nobody asked for.

An engine fault? Work round it, tell your user, and [draft an issue](skills/bones/references/limits.md#an-engine-bug-or-a-gap); no pull requests. What Bones cannot do is on the same page: read it before you promise something.

The skill `bones` (`skills/bones/SKILL.md`; installed as a plugin it is `bones:bones`) says the same as this page: you need only one of the two.
