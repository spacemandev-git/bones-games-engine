# From an idea to a tested game

`tools/bones` is the whole toolbox: `tools/bones help`, `tools/bones help play`. The same operations are MCP tools with the same names and arguments; pictures come back as images.

**Register the server** (stdio, no network): `claude mcp add bones -- /path/to/bones/tools/bones mcp`, or in any client:
```json
{ "mcpServers": { "bones": { "command": "/path/to/bones/tools/bones", "args": ["mcp"] } } }
```
Each server is its own session: own builds, runs and pictures in `build/agent/SESSION`, removed when it ends. On the command line set `BONES_SESSION=name` when several assistants share a worktree.

## The loop
```
bones new sheep_run                          a lit, driveable, observable game in games/sheep_run
bones docs gfx.Batch                         exact signatures, fields, methods; "docs shadows" searches the guides
  … edit games/sheep_run/sheep_run.blood …
bones check                                  errors as file:line, reason, source, fix
bones screenshot sheep_run --play "hold W 2s, look left 45"
bones sheet sheep_run --orbit 6              or --times 0.5,1,2,4: motion and shape in one picture
bones playtest sheep_run                     plays to the goals, reports bugs with picture and replay
bones profile sheep_run --save               worst offender; later runs compare with the saved one
bones screenshot sheep_run --web             the browser build must look the same: bones compare A.png B.png
```
Look at every picture critically: a picture that merely renders is not finished. Fix one thing, repeat.

**Keep it open** to poke at it: `bones run GAME` starts headless and paused; then `play "…"`, `time step 60`, `state`, `set "jump speed" 8`, `call restart`,
`look --camera 8,5,8,0,1,0`, `log`, `stop`. `run GAME --window` shows it to a person in real time; the same commands work on it.

**Input** runs step by step: `hold W+Shift 2s, press Space, look left 90 0.5s, wait 1s, click left 640 360, 3x(press E, wait 0.5s)`. To overlap, use `down W, wait 1s, press Space, up W`.

## Make it observable
Every line costs under a nanosecond when no tool listens. `bones new` writes the first ones; `games/agent_demo` shows all.
```
agent: agent.Agent.open()                              in init
if !g.agent.begin(mut g.app) { return }                first line after app.begin; pausing sets app.dt to 0
g.agent.player(feet, yaw)                              what the player steers; yaw: where W leads (below)
g.agent.control("jump", app.KEY_SPACE)                 keys the tester presses, and reports when they do nothing
g.agent.goal("key", g.has_key)                         to be reached in this order…
g.agent.marker("key", key_pos)                         …by walking to the marker of the same name; keep it ahead of a vehicle, and the tester holds the throttle and follows
g.agent.entity("wolf", pos, "hunting")                 shows up in `state`
g.agent.bounds(lo, hi)                                 outside is "fell out of the world"
g.agent.probe("speed", v); g.agent.tune("jump speed", mut g.jump, 0.0, 20.0)
if g.agent.command("restart") { … }
g.agent.cue("jump"); g.agent.audio(mix)                finds silent sounds
let cam = g.camera()                                   anything eased with app.dt comes before the next line, or it lags in tools
if !g.agent.drawing() { return g.app.end() }           before drawing: the tester then runs a minute in milliseconds
g.agent.loading()                                      after Agent.open and on every loading-screen frame: tools wait for the world
g.frame.begin(…, g.agent.view(cam), …)                 lets tools move the camera
g.agent.zone_start("ai") … g.agent.zone_end(); g.agent.count(c)      what the profiler shows
```
- **`yaw` is the direction in which "forward" walks**, 0 along -Z, positive to the left. When the keys follow a camera that turns freely, that is the camera's yaw, not the way the figure faces.
  The tester learns the keys against it; with the wrong one it walks past its markers.
- **A playtest starts the game about 20 times**, more when a goal is hard to reach, so a start of 4 s costs over a minute. Offer a setting that does less in `init` (no baked shade, smaller textures)
  and give it with `--env`; `CALM`, which takes the danger away, is a good place for it.

A goal without a place can offer `probe("key distance", d)`: the tester then searches for input that makes it smaller.

## Reading a playtest
`FAIL` lists each finding with its time, a hint, a picture and an input file. Replay it with the printed `bones play … --script FILE --frame N`, before and after your fix.
The tester relies on determinism (fixed ticks, seeded randomness); it checks that first. It walks and jumps on the ground plane: puzzles, menus and combat need your own `--play "…"`, which it plays first.
Everything stays local: games listen on a private socket with a one-time token, tools only read inside the workspace and write under `build/` (and `games/NEW`), and a setting (`--env`) cannot name a file outside the workspace.
A game itself is an ordinary program with your rights: run only games whose code you trust.
