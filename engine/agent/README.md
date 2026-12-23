# agent: a running game that tools can see, drive and test

In-game side of `tools/bones`. One `Agent` in the game answers a private link: state, input, pause, single steps, slow motion, free camera, pictures, profiler.
How to use it from start to finish: `docs/AGENTS_GUIDE.md`. Everything in one game: `games/agent_demo`.

```
let a = agent.Agent.open()                     // off unless a tool started this run
if !a.begin(mut app) { return }                // after app.begin
a.probe("speed", v)                            a.note("mood", "calm")
a.tune("gravity", mut g.gravity, 0.0, 30.0)    if a.command("restart") { … }
a.player(feet, yaw)    a.goal("exit", won)     a.marker("exit", pos)     a.entity("wolf", pos, "hp 5")
a.control("jump", app.KEY_SPACE)               a.mouse_look(0.0025)      a.bounds(lo, hi)
a.cue("jump")          a.audio(mix)            let cam = a.view(cam)     if !a.drawing() { return app.end() }
a.loading(mut app)     once before the first begin and on frames of a loading screen: tools wait, no tick counts
a.zone_start("ai")     a.zone_end()            a.gpu_zone(4, "water")    a.count(cmd)
```

## The link
Native: a Unix socket, mode 0600 in a 0700 folder, from `BONES_LINK`; the first line must be the 48-digit `BONES_LINK_TOKEN` of this run, compared in constant time; one client at a time, the next is served when it leaves.
Web: `tools/agent/web-host.mjs` holds the page and offers the same socket; the page itself opens no port. No variables, no link: nothing listens.
Requests are lines, `ID VERB arguments`; replies are one JSON line each, in order, so they can be sent without waiting.
Verbs: `state`, `step N none|last|all [kind:code:x:y …]`, `input`, `pause`, `resume`, `speed`, `set VALUE NAME`, `call NAME`, `camera`, `shot FILE`, `profile start|stop`, `quit`.
A headless game that is paused sleeps on the socket and ends after 15 minutes without a request. `BONES_LINK_ONCE=1` is for a program that holds its games for itself: a game ends at once when that program goes, also by a crash.

## Numbers (M4, release build, on a machine shared with 25 builds)
| | |
| --- | --- |
| a call when no tool listens | 0.3 ns, no allocation |
| a call when one listens | 4 ns |
| start a headless game and connect | 23 ms |
| agent_demo without drawing | 60 000 to 150 000 ticks a second |
| one request and answer with 6 ticks | 0.25 ms |
| `bones screenshot` of an unchanged game | 0.3 s |
| agent_demo at 1920x1080, median | CPU 0.16 ms, GPU 1.6 ms, 49 draws, 47 MB |
| playtest without drawing (24 cores, Linux) | agent_demo 1 s, start_third 7 s, start_first 9 s, start_top 12 s |
| playtest with the run drawn (10 cores beside other builds) | start_top 22 s, start_first 37 s, start_third 44 s; `--web` adds about a minute |

## The playtester (`tools/agent/playtest.mjs`)
It learns what each key does (moves, turns, jumps, in the frame of the player or of the world), walks to markers with A* over a grid it fills by bumping into things, jumps what it can, and tries every
other key on arrival. A goal that takes many blows says what is left of it with `probe("NAME distance", x)`; the tester goes on as long as that falls. If that fails it searches with random moves, keeping the best (hill climbing over replays). Random input runs beside it. Proofs are replays: a control is dead, and a game locked,
only if two runs that differ in that input end in the same state everywhere tried. Slow frames count only when slow in four replays, and are only told, not judged,
while other programs use the GPU (asked of macOS, and of `nvidia-smi` on Linux); so is one lone slow frame while the load is above the number of cores. Without a terminal it prints one line a phase to stderr. Interrupted, it tells the goals and findings it has.
The random search for one goal ends after a minute.

What still gathers speed after a second and turns by keys it drives (a wheel that turns nothing from a standing start it tries again after two seconds under way): it holds the key that goes, taps the wheel by how far the marker lies aside, and lifts its foot when the bend towards the marker needs more
than 8 m/s2. A marker that stands still, such as a crate in the sea, it approaches slower and slower. When no key moves the player at the start it learns them again after 5 and 11 s, for a countdown or a fade,
also behind a key that starts the game. People who talk are answered as long as they say something new (`note`), and a round that is over is begun again.
What goes on by itself without a key flies: it takes one key for up and one for down by the slope to the marker, full power while it climbs or is slow, and the key that slows it when the marker is less than a second ahead.
A marker should lead to what can be done next: `start_boat` puts it on the course round the islands, `start_race` on the road ahead, `start_flight` over the hills and down the glide, `start_tiles` on the nearest star while the beacon wants more.

Trials go back instead of starting over when `main` keeps copies of the game: `if agent.rewind(g.k.agent.wish(), mut g, mut saves) is .Some(now) { g.k.keep(now.k) }` after each frame, with `let saves: Vec<Game> = []`. `now` is the game as it was before it went back: whatever lies on the graphics card must be taken from it, which `Kit.keep` does, for the copy's own may be gone.
Without it every trial starts the game anew, which gives the same findings, minutes later. `Agent.way` answers `wants_way` with the way on foot, or with the road ahead of a vehicle, so that the playtester brakes before a bend, `Agent.pad` names the button of a control, `Agent.heading`
the direction of the view, and `Agent.loading` says that files are still on their way, so that a tick is the same tick in a browser. `--draw=false` is for machines without a graphics chip.

| `BUG=` in agent_demo | reported as |
| --- | --- |
| dead, softlock, stuck, fall | dead control, soft lock with its moment and last input, stuck, fell out of the world |
| unreachable, crash, nan, random | goal not reached with the closest approach, crash with the trap, broken number, not deterministic |
| spike, gpu, silent | frame spike, GPU error with the message, silent sound |
| pad, web | dead gamepad control, browser differs (with `--web`) |

## Limits
- Steering is with keys and, where the mouse turns the view, the mouse; it sees no obstacles in the air, so the marker must lead over hills; no menus beyond one key that starts the game. The pad is checked button by button, not used to play. A game may help with an autopilot, see `CALM` in the guide.
- The browser is not explored on its own: `--web` repeats there what was played natively. Its real keyboard is pressed; pad and mouse are fed in behind the browser's own events.
- Copies hold the whole game: about 15 MB each for a game on engine/kit, at most ten per process.
- Frame time ends at the last zone, so waiting for the display is left out. The profiler says when other programs use the GPU (macOS, NVIDIA on Linux) or all cores. Browsers round clocks to 0.1 ms and report no memory.
- `bones` stops its games when it is interrupted; if it is killed outright, a filmed game runs to its last frame and a linked one up to 15 minutes. `mcp` games end with the next server.
- macOS sometimes holds a game up for 30 to 40 s while it compiles shaders, so tools wait 90 s for one to open its link.
- The link needs Unix sockets: macOS and Linux, not Windows.
