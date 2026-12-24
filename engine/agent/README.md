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
Within one program: `agent.Inside` is a game that another part of the same program plays, with senses and promises, in a browser too: `inside.blood` says how, `games/show_players` plays five of them in a page. Games that do not use it do not hold it.
Requests are lines, `ID VERB arguments`; replies are one JSON line each, in order, so they can be sent without waiting.
Verbs: `state`, `step N none|last|all [kind:code:x:y …]`, `input`, `pause`, `resume`, `speed`, `set VALUE NAME`, `call NAME`, `camera`, `shot FILE`, `profile start|stop`, `quit`.
A headless game that is paused sleeps on the socket and ends after 15 minutes without a request. `BONES_LINK_ONCE=1` is for a program that holds its games for itself: a game ends at once when that program goes, also by a crash.

## What an outside player is told, and what it answers
One line of JSON each time it is its turn, one line back. `tools/bones players` and the bench speak the same lines (format 1).
```
{"format":1,"tick":600,"level":"near",
 "you":{"pos":[17,0,3.5],"yaw":0.5,"heading":0.5},
 "sees":[{"name":"star 3","kind":"goal","pos":[13,0,2.5],"text":"","far":6.2,"turn":-35}],
 "hears":[{"sound":"growl","tick":571}],
 "reads":["2 / 6","The beacon needs 4 more stars"],
 "remembers":[{"name":"gloom 1","kind":"thing","pos":[20,0,7],"text":"hunting","tick":410}],
 "goals":[{"name":"star 1","done":true},{"name":"star 3","done":false}],
 "choices":["Buy","Leave"],
 "did":{"verb":"go star 3","ok":false,"why":"no way there after 20 s","left":["take star 3"]},
 "verbs":["go","take",...]}
```
| Field | |
| --- | --- |
| `you` | where the figure stands, where it faces, and `heading`: where "ahead" leads. Left out in games without a figure |
| `sees` | what is in the picture now and not behind a wall, nearest first; at arm's length also what is behind the back. `far` in metres; `turn`: degrees to turn to look at it, positive to the left. `kind`: `goal`, `marker` (a place) or `thing` (its `text` says how it is) |
| `hears` | sounds since the last line, no farther than 25 m, and words spoken near by: `{"who":..,"words":..,"tick":..}` |
| `reads` | the words on the screen, as a person reads them: counters, hints, what somebody says in a dialogue |
| `remembers` | what was seen earlier and is not in sight: where and how it was then, with that `tick` |
| `goals` | at `near`: those reached, those whose place has been seen, and those that have no place. At the other levels all |
| `choices` | buttons and answers on the screen, for `choose` |
| `did` | how the last answer went: the last verb tried. `left`: verbs not tried because this one failed. Not in the first line |
| `keys` | first line only: what the game's controls are called and their keys, as its title screen tells them: `{"dash":"Space"}` |
| `handbook` | first line only, from level `handbook` on: controls, places and goals by name, without where they are |
| `state` | level `all` only: the full state, as `tools/bones state` has it |
| `over` | the round has ended, and how. This is the last line; no answer is read |
| `round`, `board`, `journal` | only from `tools/bones players`: which round this is; what the others have posted since the last line, at most 12; in the first line of a round, its own notes |

A sound heard several times stands in `hears` once, with `times`.

**Levels.** `near`: the above and nothing else. Values (`probe`), notes, places not seen and goals not met are not told, not even that they are left out: `tools/bones players` tells the game's author instead. `handbook`: near, and the names in the handbook. `all`: everything.

**The answer** is verbs with `;` between, tried in turn until one fails: `go star 3; take star 3; wait 1.5`.
| Verb | |
| --- | --- |
| `go NAME` · `go X Z` · `go ahead 5` (`back`, `left`, `right`) | finds the way there. At `near` and `handbook` only to what has been seen |
| `take NAME` · `take` | goes there and picks it up; without a name whatever lies here |
| `talk NAME` · `use NAME` · `use` | goes there and speaks to it, or tries what the game's keys do to it |
| `fight NAME` | goes there and strikes until it is gone |
| `choose 2` · `choose Buy` | clicks a choice, by number from 1 or by its text |
| `press KEY` · `press jump 0.5` · `press right+jump 0.4` | holds a key or a control of the game, 0.1 s unless told |
| `look left 90` (`right`, `up`, `down`) · `look NAME` · `look around` | turns the view |
| `jump` · `jump right` · `jump ahead` | a jump, also towards a side; for games seen from the side |
| `explore` · `explore for 20` | goes where it has not been, and ends as soon as something new comes in sight |
| `wait 1.5` | seconds, 1 unless told |

`within 40` behind `go`, `take`, `talk`, `use` or `fight` gives it 40 s instead of 20. Numbers end at 120 s. A line holds at most 32 verbs and 2000 letters, a name 60 letters. A script is a list: no variables, no loops.
A verb becomes keys, mouse and clicks at recorded ticks, and nothing else: whatever it does, a person could have done, and the inputs alone repeat it. It ends `ok`, or with a `why` a person understands. Something `near` does
not tell is not told by a `why` either: a name nobody has met and a name that does not exist give the same answer.

**Raw inputs** instead of verbs, as `record --yours` takes them: `1:26:0:0 4:0:12:-3@2`. They and an **empty line** (nothing new: what is held stays held) let 3 ticks pass, or as many as the latest `@` asks for.

**Lines that begin with `{`** are not an answer but said beside it, any number before it: `{"tokens":1200,"money":0.004}` what thinking has cost since the last such line. Players may also send `{"note":"the bridge is up","about":"bridge"}`,
`{"claim":"goal beacon"}`, `{"found":"stuck","why":".."}` and `{"opinion":".."}`; the bench ignores these.

**In a game.** Nothing has to be added. The senses are on in episodes begun with `senses=1` (`episode 7 1 senses=1`), and the interface is then drawn as for a person; whoever replays the inputs begins the episode with the same line.
`cut=1000000` in that line lets a figure that falls or is put back play on, as a person would. `senses near` (`handbook`, `all`) asks for what the figure knows now; sounds are told once.
What a figure sees is what the picture shows and no wall hides, up to 80 m, or as far as it gets in 15 seconds when it drives or flies. In games on `kit` all of this is known already. Others may say more:
```
a.eye(pos, rot, fov, aspect)      through what the player sees, for games that do not call view
a.walls({ name, from, to => … })  what stands in the way; without it nothing does
a.screen(words, choices)          what stands on the screen, and what can be clicked, with the middle of each in pixels
a.cue_at("bell", pos)             a sound with a place          a.says("bert", "Hello.", pos)     words with a place
a.secret("chest")                 the handbook leaves it out    a.sight(30.0)                     how far one sees
```
**Held by the game.** `a.busy("scene")` each tick while the game itself holds or carries the figure: a scene, a parachute, a long lift. The state then says `"busy":"scene"`, players are told, and nobody reports a figure that is stuck, falls or rises.

In browsers there are no senses, no promises and no `busy`, and the build holds none of their code.

**Promises.** `a.promise("coins are never lost", coins >= most)` each tick: something that must always be so. Those that did not hold stand in the state as `broken`, and players report them with the inputs that led there.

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
only if two runs that differ in that input end in the same state everywhere tried. Frames are timed, here and in `bones profile`, in a process that compiles all shaders at its start, as for a player; the others compile what they first use (`BONES_LAZY`), which would stop the picture in the middle of play. Slow frames count only when slow in four replays, and are only told, not judged,
while other programs use the GPU (asked of macOS, and of `nvidia-smi` on Linux); so is one lone slow frame while the load is above the number of cores. Without a terminal it prints one line a phase to stderr. Interrupted, it tells the goals and findings it has.
The random search for one goal ends after a minute.

What still gathers speed after a second and turns by keys it drives (a wheel that turns nothing from a standing start it tries again after two seconds under way): it holds the key that goes, taps the wheel by how far the marker lies aside, and lifts its foot when the bend towards the marker needs more
than 8 m/s2. A marker that stands still, such as a crate in the sea, it approaches slower and slower. When no key moves the player at the start it learns them again after 5 and 11 s, for a countdown or a fade,
also behind a key that starts the game. People who talk are answered as long as they say something new (`note`), and a round that is over is begun again.
What goes on by itself without a key flies: it takes one key for up and one for down by the slope to the marker, full power while it climbs or is slow, and the key that slows it when the marker is less than a second ahead.
A marker should lead to what can be done next: `start_boat` puts it on the course round the islands, `start_race` on the road ahead, `start_flight` over the hills and down the glide, `start_tiles` on the nearest star while the beacon wants more.

Trials go back instead of starting over when `main` keeps copies of the game: `if agent.rewind(g.k.agent.wish(), mut g, mut saves) is .Some(now) { g.k.keep(now.k) }` after each frame, with `let saves: Vec<Game> = []`. `now` is the game as it was before it went back: whatever lies on the graphics card must be taken from it, which `Kit.keep` does, for the copy's own may be gone. A 2D game also takes its `sprite.Painter`: `g.paint = now.paint`.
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
