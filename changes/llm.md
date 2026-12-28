### Changed
- The list of MCP tools is 59,300 letters, it was 62,300: the steps of an input and the settings of a game stand whole at `play` and `run`, and with one line and that name at the five other tools. No tool and no argument is gone.
- `bones guide TOPIC` answers with the topic's own page, and names what stands behind it with its size and its parts: `bones guide gfx "decals"` gives one part of a README alone. The READMEs are no longer glued behind a topic by themselves; `--page 2` and further give everything in order, as before.
- `bones check GAME` tells every mistake of a scene on a line of its own, with its own place, instead of all of them behind the first.

### Added
- `bones check GAME`: an animal or a move by another name is answered by meaning: `unicorn` with `horse`, `backflip` with `roll`.
- `bones mcp --few` (or `BONES_MCP=few`) offers a short list: the fourteen tools that every game needs, and one tool `bones` that takes any other command as it is written on the command line (`model look build/chair.txt`, `help sound`). The list a session reads before its first word is 15,500 letters in place of 62,300. Every tool is still answered by its name; `bones mcp` alone lists all 48 as before.
- `bones check GAME` refuses, with the line and what to write: an action that was asked for and never bound (`k.actions.pressed("dash")`), wrong words of a camera (`camera: "orbit dist 5 tilt -14"` is told as `"orbit distance 5 pitch -14"`), and words of a sound or effect in a scene of which nothing is understood.
- `bones check GAME`: a word is first looked up by what it means, then by its letters. `sky look=sunset` is answered with `golden_hour` (it was `dust`), `mesh cube` with `box`, `cover heather` with `meadow`; below a mistake of a scene stands the line put right, to paste.
- `bones check GAME`: words of a sound that were not understood come with the engine's own word (`ding`: `bell`) and with a recorded sound of the library that fits (`cat meows`: `cat_meow`).
- `bones guide --game NAME "the jump: higher"`: the road for a game that exists. One answer says what the game is made of, where the words stand in its files, what the engine has for them, and how this game reaches a setting: `g.hero.body.d.jump_height = 1.1`.
- `bones api --find` finds settings as well as calls: `--find "jump height"` names `phys.CharacterDesc.jump_height: f32 = 1.1` beside the call that jumps. Words for playing together find `net.Online.open` and `realm.Realm`, and a wish that is a whole way names its guide. Eight common wishes that found the wrong call first find the right one: `raycast` and `shoot` (`phys.World.ray`), `random number` (`logic.Rng.new`), `open a door` (`kit.Level.slide`), `day night cycle` (`kit.Kit.wear`), `pause the game` (`kit.Kit.playing`), `health bar` (`ui.Ui.bar`), a line of sight (`kit.Level.hides`).
- `bones api NAME` of a constant shows its whole value: `bones api mixer.PRESETS` lists the 52 ready sounds.

### Fixed
- `bones playtest NAME --keys …` and `--quick` with a game that is not there answered with a stack of the tool; they name the nearest game, as every other command does.
- A command with an option it does not have names the nearest one and the whole line put right: `bones model export chair.txt -o chair.glb` answers `Do: bones model export chair.txt --save chair.glb` in place of every option there is. The same for a command, a game and a guide that are not there, which listed all 49, 70 and 80 names.
- The greeting of the MCP server, `bones guide gameplay` and two references sent readers to other pages and another command than the first page does: all name `bones guide third` and `bones api` now.
