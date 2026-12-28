---
name: bones
description: Make, change, test or ship games and worlds with the Bones engine and the Blood language, and single things without a game: a 3D model or prop as .glb, an icon, card or sprite, a sound, a material, a character, a landscape. Use for a 3D or 2D game or prototype, also from your own sprites; for playing together, from two at one screen with gamepads to an MMO or any shared world on a server; for training data for a world model (recorded play with actions and labels); for measuring how well a program plays; for mods, plugins or modules, both writing one and letting a game take them; and for anything a Bones game needs (models, terrain, characters, vehicles, effects, sounds, menus, films). Also when touching .blood files or package.blood, and when checking a Bones game with pictures, playtests, profiles or a browser build. Not for other game engines.
license: MIT
---

# Bones

Write Blood, run commands and judge the pictures. One game runs natively and in browsers.

| You want | Use |
| --- | --- |
| a game | `tools/bones new my_game --empty --idea "a fox gathers berries before night"` makes it and answers with all you read before you write. Its kind comes from your words or `--kind`: `third` behind the hero · `first` through its eyes · `side` along a line · `top` from above · `race` · `tiles` flat 2D map · `blocks` dig and build · `board` moves · more: `tools/bones help new`. The page alone: `tools/bones guide third` |
| to change a game that exists | `tools/bones guide --game my_game "the jump: higher"`: where that stands in it and in the engine |
| a model, also for other programs | `tools/bones assets search "garden chair"` first. Your own: `tools/bones model guide` is one page, all you need; then `tools/bones model look build/chair.txt` and `model export build/chair.txt --save build/chair.glb` |
| a flat picture, icon, tile | `tools/bones sprite guide` is one page, all you need; then `tools/bones sprite draw build/icon.draw --save build/icon.png` |
| a screen: inventory, shop | `tools/bones guide screens`, `ui add my_game bag` |
| a sound | `tools/bones sound render "heavy wooden door slams" --save build/door.wav` |
| a material | `tools/bones mat show "old mossy brick, wet"` |
| a person or an animal | `tools/bones character describe "tired old wizard, blue robe"` |
| a land | `tools/bones terrain look "alpine valley with a lake"` |
| places and roads on one map · a town from pieces · levels from a text (roguelike, platformer) | package `worlds` · `tools/bones pieces guide` · `tools/bones guide levels` |
| a particle effect | `tools/bones vfx describe --say "blue magic burst with sparks"` |
| to play together, few or many | [rooms and servers](references/shared-worlds.md) |
| an app for iPhone or Android | `tools/bones phone check my_game`, then `tools/bones help phone` |
| mods · training data · all other uses | [mods](references/mods.md) · [data](references/world-data.md) · [every use](references/start.md#which-use-is-this) |

### Try it in the game you will deliver
In the empty third-person game change these lines.
```text
assets/world.scene   sky look=golden_hour                (hour and weather)
                     cover dry                           (what grows on the land)
my_game.blood        camera: "orbit distance 6 pitch -14" (KitDesc)
```
In `Game.step`, log to the browser console in the same frame as the key.
```blood
if g.k.actions.pressed("jump") { g.k.app.log("jump") }
```
`tools/bones playtest my_game --quick --keys "Enter, hold W 2s, Space, move 320 180, click, shot finish"` tries real input and records pictures and console times. Omit `--quick` for the release build.
`tools/bones playtest --folder DIR --keys "shot title, Enter"` tests the delivered folder alone: errors, missing files and outside requests fail it.
`tools/build-web.sh my_game` builds for delivery. Add `--quick` for a trial in `build/try/my_game`. Compare states with `tools/bones playtest my_game --web`.

`tools/bones api kit.Level.take kit.Hero ui.Area` answers several names at once. `api --find "shake the camera"` finds one, `scene blocks` lists every block of a scene. With `check` that is enough: never read `engine/` or `library/` source. Later: [live tuning](references/drive.md) · [light](references/pictures.md).

## Where
All runs in a checkout, the folder with `tools/bones` and `engine/`: the current folder, a parent, or where this skill lies (follow links; a copy names it in `.installed-by-bones`). None? [Get one](references/start.md#find-or-get-the-engine).
The checkout's `AGENTS.md` says the same as this page.

## The way
Rules run in `step` or `tick` at 60 Hz, with seeded chance; `frame` draws. Rules with plain boxes first, then [judge the picture](references/looking.md), sound, menus.
```sh
tools/bones go my_game  # after every edit: check, tests, playtest, a picture
tools/bones check my_game  # alone: file, line, reason, fix
tools/bones screenshot my_game --play "hold W 1s"  # judge the picture
tools/bones look at my_game  # open the sheet. Exit 1: findings
tools/bones screenshot my_game --web  # in a browser
```
**Before your first line of Blood** run `tools/bones guide blood`: one screen, what differs from Rust, Swift and TypeScript. `tools/blood`, never `blood`.

**Done**: `go` says PASS, the browser picture shows the game without errors, and you mended the worst thing you saw, more than once.

**Say early what Bones cannot do**: `tools/bones guide "can it run on phones?"` answers one question, [limits](references/limits.md) all. An engine fault: an issue your user agreed to, never a pull request.

## More
[setting up](references/start.md) · [commands](references/tools.md) · [things from text](references/recipes.md) · [a game without kit](references/frame.md) · [people](references/characters.md) · [2D figures](references/figures.md) · [browsers](references/web.md)

As MCP tools: `claude mcp add bones -- CHECKOUT/tools/bones mcp` (`codex mcp add …`).
