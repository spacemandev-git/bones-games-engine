# From an idea to a tested game

What to make decides where to begin: a game in 3D or 2D, a world for many, a data set, a mod. `AGENTS.md` has a short table, `skills/bones/references/start.md` the whole one, `docs/uses` a guide for each. This page is about the tools and about making a game testable.

`tools/bones` is the whole toolbox: `tools/bones help`, `tools/bones help play`. The same operations are MCP tools with the same names and arguments; pictures come back as images.

**Register the server** (stdio, no network): `claude mcp add bones -- /path/to/bones/tools/bones mcp`, or in any client:
```json
{ "mcpServers": { "bones": { "command": "/path/to/bones/tools/bones", "args": ["mcp"] } } }
```
With `"args": ["mcp", "--few"]` the list of tools is a quarter as long: fifteen tools that every game needs, and one tool `bones` that takes any other command as its line (`model look build/chair.txt`).
Each server is its own session: own builds, runs and pictures in `build/agent/SESSION`, removed when it ends. On the command line set `BONES_SESSION=name` when several assistants share a worktree.
The MCP server accepts up to 4 MiB of UTF-8 per line and 16 tool calls at once. You can still cancel a call or ping the server while it is busy.
Stop games with the version that started them before upgrading. Cleanup leaves old or damaged records alone when it cannot verify that the game and its folders belong to this session.

If you drive a browser game yourself over `BONES_LINK`, build the page with `BONES_AGENT=1 tools/build-web.sh GAME`. The [tool link](../engine/agent/README.md#the-link) comes with the copy that `tools/bones` builds for itself.

## From a description

`tools/bones guide "two pirates look for gold on an island, with my brother online"` turns a game idea in anybody's words into a plan of at most 2,500 characters:
the starter to take, the player, the camera, the screens, the sound, the calls for each thing the idea asks for, what the engine has nothing ready for, the order of work, and what to read next.
It uses word lists in the tool, no model and no network; words that it does not know are named. `--idea "..."` does the same.
An idea that speaks only of feel or light, such as `--idea "coyote time, no shake"`, gives the matching techniques with a check for each.
A question or a single thing (`tools/bones guide how do I make a door`) gives the calls for it alone. Titles of recipes and names of techniques work as topics.
`tools/bones guide gameplay --short` lists the techniques. The same `idea` argument works over MCP for `guide` and `new`.
The offline phrase list lives in [the Bones skill](../skills/bones/references/gameplay.md). Use the player's intent to resolve ambiguity or missing matches.

`tools/bones new NAME --idea "..."` picks a matching starter, falling back to the bare starter. An explicit `--kind` takes precedence.
`--empty` gives the same kind without the starter's own game: wired, running and winnable, with a main file of about 90 to 170 lines whose head says where rules, things, screens and tests go. For an idea that is not one of the starters.
For `side`, the generator adjusts early and late jump windows independently. For `tiles`, it adjusts dash hit stop. Both recognise requests to disable shake.
Starters with a sun can adjust shadow softness, contact shadows, ambient occlusion, roof darkening and screen reflections. For example, `tools/bones new museum --idea "first person, soft shadows, contact shadows, no ambient occlusion"`.
For a baked room use `tools/bones guide lighting --short`. The `scene` tool accepts `do: "bake"` with `what`, `save` and optional `center`, `spacing`, `cascades`. Bake after building the actual level.
The remaining suggestions are implementation and testing steps for the agent. The generator writes only known settings, never prompt text.

## The loop
```
bones new sheep_run --kind third             a small complete game in games/sheep_run, on engine/kit; without --kind a copy of the starter
bones guide scenes                           how to make things, by topic: "bones guide" lists the topics
bones api kit                                 all a package offers: types, fields, defaults, functions; "api kit.KitDesc" in full; "api --find save the game"
bones docs gfx.Batch                         exact signatures, fields, methods; "docs shadows" searches the guides
  … edit games/sheep_run/sheep_run.blood …
bones check                                  errors as file:line, reason, source, fix
bones screenshot sheep_run --play "hold W 2s, look left 45"
bones sheet sheep_run --orbit 6              or --times 0.5,1,2,4: motion and shape in one picture
bones playtest sheep_run                     plays to the goals, reports bugs with picture and replay
bones profile sheep_run --save               worst offender; later runs compare with the saved one
bones profile sheep_run --web                the same in Chrome: loading, pauses, and what to try first (docs/PERFORMANCE.md)
bones screenshot sheep_run --web             the browser build must look the same: bones compare A.png B.png
bones graft new my_first start_top           a graft: a mod for a finished game (docs/GRAFTS.md)
bones font cut IN.ttf OUT.ttf --text FILE    a font with only the letters the texts need, for a small download
bones video add film.mov sheep_run           a film for the game, as the two files that play everywhere; the code says k.roll("film.mp4")
bones words sheep_run --lang ar              which texts a language of the game lacks, those of the menus too
bones preflight sheep_run                    everything at once before others play it: code, scenes, assets, sounds, both builds, every screen at five sizes, weight
```
Look at every picture critically: a picture that merely renders is not finished. Fix one thing, repeat.

**Make things** the same way: `model`, `mat`, `sound`, `vfx`, `terrain`, `town`, `scene` and `seq` each take an action, words (`--say`) or a file, and return a picture and a
report; `--save FILE` keeps the result. `bones guide TOPIC` shows each loop.

**Keep it open** to poke at it: `bones run GAME` starts headless and paused; then `play "…"`, `time step 60`, `state`, `set "jump speed" 8`, `call restart`,
`look --camera 8,5,8,0,1,0`, `log`, `stop`. `run GAME --window` shows it to a person in real time; the same commands work on it.

**Before you make a thing, look whether it exists.** `library/` holds ready models, materials, decals, effects and sounds, all small text you may change:
```
bones assets search something to sit on      plain words; "rain sound", "wall texture" keep to one kind
bones assets show crate                      size, triangles, picture, and how to use it
bones assets use crate sheep_run             copies it into games/sheep_run/assets and prints the lines for the scene file and the code
bones assets sheet sounds                    everything of a kind in one picture
bones model export crate --save build/crate.glb --lods "1,0.4,0.15" --atlas     for other programs
bones model export crate --list              the nodes, pivots and materials such a file has, by their names in the recipe
```
To add one: put the file under `library/KIND/`, a line about it in `library/words/KIND.txt`, look at it, and run `bones assets index`.
`bones assets check|info|convert|pack` read and write model files; `check` judges the file and the shape: holes, inside out, flicker, size. **FBX:** versions 6000 to 7700, with skeletons and moves. `tools/bones assets info FILE` says what was left out. Ship .glb: it is smaller and loads faster. **Moves** alone come as .bvh too, see [motion capture](CHARACTERS.md#a-model-from-elsewhere).

**Input** runs step by step: `hold W+Shift 2s, press Space, look left 90 0.5s, wait 1s, click left 640 360, 3x(press E, wait 0.5s)`. To overlap, use `down W, wait 1s, press Space, up W`.

## What a picture's tools tell
`bones screenshot` and `bones sheet` name what is wrong as `PROBLEM file:line: reason`, the cause first and only counted what follows from it:
- a shader that is refused, also one that only a browser refuses: a native run tries the game's own shaders in Chromium's compiler, 1 to 2 s when one is new (needs `npm ci` and a graphics card; without them a `note:` says so);
- a scene, recipe, material, person, decal, effect or font that the engine could not take, and files that are missing;
- a sound, effect or decal that the game asks for by a name it never taught the kit.
A picture waits until the shaders on their way are made.

## Make it observable
Every line costs under a nanosecond when no tool listens. A game on `engine/kit` has nearly all of them already; `games/agent_demo` shows all.
```
agent: agent.Agent.open()                              in init
if !g.agent.begin(mut g.app) { return }                first line after app.begin; pausing sets app.dt to 0
g.agent.player(feet, yaw)                              what the player steers; yaw: where W leads (below)
g.agent.control("jump", app.KEY_SPACE)                 keys the tester presses, and reports when they do nothing
g.agent.goal("key", g.has_key)                         to be reached in this order…
g.agent.marker("key", key_pos)                         …by walking to the marker of the same name; keep it ahead of a vehicle on the road: the tester steers after it, up and down too, and slows down for bends; in the air a marker less than a second ahead means slower
g.agent.entity("wolf", pos, "hunting")                 shows up in `state`
g.agent.bounds(lo, hi)                                 outside is "fell out of the world"
g.agent.probe("speed", v); g.agent.tune("jump speed", mut g.jump, 0.0, 20.0)
if g.agent.command("restart") { … }
g.agent.cue("jump"); g.agent.audio(mix)                finds silent sounds
let cam = g.agent.view(g.camera())                     lets tools move the camera; before the next line, or it lags in tools
if !g.agent.drawing() { return g.app.end() }           before drawing: the tester then runs a minute in milliseconds
g.agent.loading(mut g.app)                                 after Agent.open and on every loading-screen frame: tools wait for the world
g.agent.zone_start("ai") … g.agent.zone_end(); g.agent.count(c)      what the profiler shows
```
- **`yaw` is the direction in which "forward" walks**, 0 along -Z, positive to the left. When the keys follow a camera that turns freely, that is the camera's yaw, not the way the figure faces.
  The tester learns the keys against it; with the wrong one it walks past its markers.
- **A playtest starts the game about 20 times**, more when a goal is hard to reach, so a start of 4 s costs over a minute. Offer a setting that does less in `init` (no baked shade, smaller textures)
  and give it with `--env`. `CALM` takes the danger away: where a goal is missed without it, `playtest` plays such a game once more with `CALM=1` and says so.
  A pass with `CALM=1` tests the controls and that the goals can be reached, not that the game can be won at normal difficulty.
  With an autopilot, `agent.tune("autopilot", …)` at 1, the tester keeps its hands off.

A goal that wants more than walking there (a lever held for 3 s, a code) says how in a note named after it: `agent.note("lever by", "hold use 3s")`, input as for `play`, with the names of controls for keys. Without it the tester turns to the marker and tries every key, tapped and held up to 4 s.
A goal without a place can offer `probe("key distance", d)`: the tester then searches for input that makes it smaller. With a place too, as for a wave of enemies, it goes there and keeps hitting while the number falls.

**When the player can be hurt**, offer a calm world for the tester: it walks straight to its goals and neither flees nor fights well. A line in `frame` is enough, such as `if app.env("CALM") is .Some(_) { g.run.hearts = HEARTS }` before each tick,
then `bones playtest NAME --env CALM=1`. A hero who falls on the way begins again without what they had gathered, and the last goal is then reported as not reached.

**The texts of a game in several languages**: `k.texts(MY_WORDS)` once and `k.speak()` each frame before `k.show()` (without kit `u.canvas.speak()` after `u.finish()`). The ready menus come in English only: the game brings their other languages in its own table, and `bones words GAME --lang ar` lists what is missing. A translation that you made yourself is a draft: say so, until somebody who knows the language has read it. Pictures of one language: `--env LANG_CODE=ar`, which `k.texts` reads. For a sign in the world see `engine/ui/README.md`, "Every language".

**What the tools cannot test**: two players (`tools/net-two.sh`), a server (`tools/test/realm.sh`), a mod (`bones graft test`), a module (`tools/blood test organs/NAME`), a data set (`tools/bones record --check`). Each has its own test, named here.

**On a gamepad**: `bones playtest NAME --pad` plays the whole game with sticks and buttons instead of the keys, and `bones play NAME "stick left 0,1 2s, pad A"` presses what you say.

**Text in other scripts** can be tested without a picture: shape it with `letters.Shaper` and assert that no glyph is 0 (the font lacks that letter), and that the widths fit. The recipe with a caret in `docs/RECIPES.md` has the few lines.

**A game in many languages**: Japanese, Chinese and Korean need a font of your own in a release, cut to the texts with `tools/bones font cut` so that the download stays small. `ui.check_languages` tries a screen in each of them with the fonts it will have, and once more in longer words from right to left. It names letters without a font, texts that do not fit and words not translated. Names of players go into sentences with `Strings.fill` or `"${ui.name(who)} opens the door"`, or one with direction signs turns the text behind it. Put it in a test beside `ui.check_screen`; pictures of one language: give the game a setting such as `--env LANG_CODE=ar` that calls `Strings.use_language`.

## Reading a playtest
`FAIL` lists each finding with its time, a hint, a picture and an input file. Replay it with the printed `bones play … --script FILE --frame N`, before and after your fix.
The tester relies on determinism (fixed ticks, seeded randomness); it checks that first. It walks, jumps, strikes, drives and flies, waits for a countdown, answers people who talk (`agent.note` what they say) and begins a new round when one is lost: puzzles and menus need your own `--play "…"`, which it plays first.
**The camera is watched too.** `camera jumps` is a hop within one frame that no turn hides, with the frame before and the frame after in one picture; `camera behind a wall`: something solid between it and the player for 0.4 s; `camera loses the player`: out of the picture for 1 s, or hidden for 3 s. A game on `kit` needs nothing for it. In others the tester sees jumps and a lost player from `agent.view` and `agent.player`; for walls and for a cut that is meant, call `agent.films`. A scene that holds the player (`agent.busy`) is left alone, and so are cameras without a player to keep: through the eyes, in free flight, bolted to a wall.
`bones playtest NAME --web` then repeats every control, on the real keyboard, and the best run in the browser build, and reports the first state that differs, page errors and GPU errors.
Everything stays local: games listen on a private socket with a one-time token, tools only read inside the workspace and write under `build/` (and `games/NEW`), and a setting (`--env`) cannot name a file outside the workspace.
A game itself is an ordinary program with your rights: run only games whose code you trust.

## Several players at one screen
`KIT_PLAYERS=3` starts any game made with `KitDesc.players` with that many (`tools/bones screenshot NAME --env KIT_PLAYERS=3`). In input files a gamepad button is `frame 15 CODE 1 0`, with 256 times the gamepad's number added to the code: `60 15 256 1 0` presses A on the second one, which joins. While a tool plays alone, the first gamepad is another way to move the first player.
