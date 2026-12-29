# Bones

Write Blood, run commands and judge the pictures. One game runs natively and in browsers.

Making a game or asset? Start here. Changing the engine, tools, library, docs or a shipped game? Follow [the engine rules](docs/ENGINE.md) instead.

## You want, you use
| You want | Use |
| --- | --- |
| a game | `tools/bones new my_game --empty --idea "a fox gathers berries before night"` makes it and answers with all you read before you write. Its kind comes from your words or `--kind`: `third` behind the hero · `first` through its eyes · `side` along a line · `top` from above · `race` · `tiles` flat 2D map · `blocks` dig and build · more: `tools/bones help new`; a puzzle on a board: `tools/bones guide board`. |
| to change a game | `tools/bones guide --game my_game "the jump: higher"`: where that stands in it and in the engine |
| a model, also for other programs | `tools/bones assets search "garden chair"` first. Your own: `tools/bones model guide` is the one page; then `tools/bones model look build/chair.txt` and `model export build/chair.txt --save build/chair.glb`. Fine detail, painted maps: `tools/bones sculpt guide` |
| a flat picture, icon, tile | `tools/bones sprite guide` is the one page; then `tools/bones sprite draw build/icon.draw --save build/icon.png` |
| a screen: inventory, shop | `tools/bones guide screens`, `ui add my_game bag` |
| a sound | `tools/bones sound render "heavy wooden door slams" --save build/door.wav` |
| a material | `tools/bones mat show "old mossy brick, wet"` |
| a person or an animal | `tools/bones character describe "tired old wizard, blue robe"` |
| armour and gear | `tools/bones guide equipment`, `ui add my_game wardrobe` |
| a land · planets | `tools/bones terrain look "alpine valley with a lake"` · `tools/bones guide space` |
| places and roads on one map · a town from pieces · levels from a text (roguelike, platformer) | package `worlds` · `tools/bones pieces guide` · `tools/bones guide levels` |
| a particle effect | `tools/bones vfx describe --say "blue magic burst with sparks"` |
| a film from a file | `tools/bones guide videos`, `video add intro.mov my_game` |
| to play together | [rooms and servers](skills/bones/references/shared-worlds.md) |
| phones | `tools/bones guide phones`; as an app: `tools/bones phone check my_game` |
| mods · training data · all other uses | [mods](skills/bones/references/mods.md) · [every use](skills/bones/references/start.md#which-use-is-this) |

### Try it in the game you will deliver
In the empty third-person game change these lines.
```text
assets/world.scene   sky look=golden_hour     (hour and weather)
                     cover dry                (what grows on the land)
my_game.blood        camera: "orbit distance 6 pitch -14"   (KitDesc)
```
In `Game.step`, log to the browser console in the same frame as the key.
```blood
if g.k.actions.pressed("jump") { g.k.app.log("jump") }
```
`tools/bones playtest my_game --quick --keys "Enter, hold W 2s, Space, move 320 180, click, shot finish"` tries real input and records pictures and console times.
`tools/bones playtest --folder DIR --keys "shot title, Enter"` tests the delivered folder alone: errors, missing files and outside requests fail it.
`tools/build-web.sh my_game` builds for delivery. Add `--quick` for a trial in `build/try/my_game`. Compare states with `tools/bones playtest my_game --web`.

`tools/bones api kit.Level.take kit.Hero ui.Area` answers several names at once. `api --find "shake the camera"` finds one, `scene blocks` lists every block of a scene. With `check` that is enough: never read `engine/` or `library/` source. Later: [live tuning](skills/bones/references/drive.md) · [light](skills/bones/references/pictures.md) · [browser](skills/bones/references/web.md).

## Making a game
Your files are in `games/my_game`: rules in `tick` or `step` (60 times a second, no clocks, only seeded chance), pictures in `frame`. Keep it running at every step: rules with plain boxes first, then light and ground, then models, then sound.
```sh
tools/bones go my_game  # after every edit, in one call: check, your tests, playtest, one picture
tools/bones check my_game  # alone: file, line, reason, fix; reads your recipes too (land, models, sounds, scenes …)
tools/bones screenshot my_game --play "hold W 1s"  # open the picture and judge it
tools/bones look at my_game  # open the sheet. Exit 1 for findings. Repeat with --web
tools/bones playtest my_game  # alone: plays to your goals; faults come with a picture and a replay
tools/bones go my_game --web  # plays the browser build, too
```
A new or updated checkout needs `sh tools/fetch-native.sh`, `npm ci` and `tools/blood pkg fetch` once; models alone only the last. Always `tools/blood`, never `blood`. [Windows](docs/WINDOWS.md) plays browser builds.

**Before your first line of Blood** run `tools/bones guide blood`: one screen, what differs from Rust, Swift and TypeScript.

## Done, for what you make
1. `tools/bones go my_game` says PASS: check clean, your tests pass, the playtest reaches the goal.
2. `tools/bones screenshot my_game --web` shows the game, without errors.
3. It plays: a goal, somebody against you, a choice, an answer to every press: `tools/bones guide play`.
4. You opened the pictures and mended the worst thing you saw, more than once.

A model, picture or sound alone is done when its command finds no fault and you have looked at it from all sides, or said that you cannot hear it.
**Not yours:** `tools/test.sh`, `tools/release.mjs`, a file in `changes/`, numbers in a README, a commit that nobody asked for.

An engine fault? Work round it, tell your user, and [draft an issue](skills/bones/references/limits.md#an-engine-bug-or-a-gap); no pull requests. What Bones cannot do: `tools/bones guide "can it run on phones?"` answers one such question, the same page all of them. Ask before you promise.

The skill `bones` (`skills/bones/SKILL.md`, as a plugin `bones:bones`) says the same: read one of the two.
