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
a.zone_start("ai")     a.zone_end()            a.gpu_zone(4, "water")    a.count(cmd)
```

## The link
Native: a Unix socket, mode 0600 in a 0700 folder, from `BONES_LINK`; the first line must be the 48-digit `BONES_LINK_TOKEN` of this run, compared in constant time; one client at a time, the next is served when it leaves.
Web: `tools/agent/web-host.mjs` holds the page and offers the same socket; the page itself opens no port. No variables, no link: nothing listens.
Requests are lines, `ID VERB arguments`; replies are one JSON line each, in order, so they can be sent without waiting.
Verbs: `state`, `step N none|last|all [kind:code:x:y …]`, `input`, `pause`, `resume`, `speed`, `set VALUE NAME`, `call NAME`, `camera`, `shot FILE`, `profile start|stop`, `quit`.
A headless game that is paused sleeps on the socket and ends after 15 minutes without a request.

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
| playtest of the healthy agent_demo, 118 s of play | 7 s alone, 36 to 60 s beside the other builds |

## The playtester (`tools/agent/playtest.mjs`)
It learns what each key does (moves, turns, jumps, in the frame of the player or of the world), walks to markers with A* over a grid it fills by bumping into things, jumps what it can, and tries every
other key on arrival. If that fails it searches with random moves, keeping the best (hill climbing over replays). Random input runs beside it. Proofs are replays: a control is dead, and a game locked,
only if two runs that differ in that input end in the same state everywhere tried. Slow frames count only when slow in four replays, and are only told, not judged,
while other programs use the GPU (asked of macOS, and of `nvidia-smi` on Linux); so is one lone slow frame while the load is above the number of cores. Without a terminal it prints one line a phase to stderr. Interrupted, it tells the goals and findings it has.
The random search for one goal ends after a minute.

| `BUG=` in agent_demo | reported as |
| --- | --- |
| dead, softlock, stuck, fall | dead control, soft lock with its moment and last input, stuck, fell out of the world |
| unreachable, crash, nan, random | goal not reached with the closest approach, crash with the trap, broken number, not deterministic |
| spike, gpu, silent | frame spike, GPU error with the message, silent sound |

## Limits
- Steering is on the ground plane with keys (mouse look only in random input); no gamepad, no flying, no menus beyond one key that starts the game.
- Playtests run natively; the web build is filmed, driven and profiled through the same link.
- Frame time ends at the last zone, so waiting for the display is left out. The profiler says when other programs use the GPU (macOS, NVIDIA on Linux) or all cores. Browsers round clocks to 0.1 ms and report no memory.
- `bones` stops its games when it is interrupted; if it is killed outright, a filmed game runs to its last frame and a linked one up to 15 minutes. `mcp` games end with the next server.
- macOS sometimes holds a game up for 30 to 40 s while it compiles shaders, so tools wait 90 s for one to open its link.
- The link needs Unix sockets: macOS and Linux, not Windows.
