# Commands

Run from the engine folder. `tools/bones help COMMAND` prints every option; an MCP client gets the same commands as tools with the same names.

## One table

| Want | Command |
| --- | --- |
| What exists | `tools/bones list` |
| Exact signatures, or a search of the guides | `tools/bones docs gfx.Batch` · `tools/bones docs shadows` |
| A new game | `tools/bones new NAME` |
| Type errors | `tools/bones check` |
| One picture | `tools/bones screenshot NAME --play "hold W 2s, look left 45" --out build/a.png` |
| Many moments | `tools/bones sheet NAME --times 0.5,1,2 --play "hold W 2s"` |
| All round | `tools/bones sheet NAME --orbit 6` |
| The browser build | `tools/bones screenshot NAME --web` |
| Two pictures | `tools/bones compare build/a.png build/b.png` |
| Play it to its goals | `tools/bones playtest NAME` |
| Where the time goes | `tools/bones profile NAME`; `--save` keeps a baseline to compare with |
| Tests of a package | `tools/bones test NAME` |
| Style | `tools/bones lint` |

`--out` files must be under `build/`. Set `BONES_SESSION=name` when several agents share a checkout.

## A game that stays open

```sh
tools/bones run NAME                          # headless and paused; --window shows it to a person
tools/bones play "hold W 1s, press Space"
tools/bones time step 60
tools/bones state                             # player, goals, controls, entities, probes, as text
tools/bones look --camera 8,5,8,0,1,0         # free camera: eye, then target
tools/bones set "jump speed" 8                # anything the game offers with agent.tune
tools/bones call restart                      # anything it offers with agent.command
tools/bones log
tools/bones stop
```

Input is text, one step after another: `wait 1s`, `hold W+Shift 2s`, `press Space`, `look left 90 0.5s`, `click left 640 360`, `tap 200 600`, `type "text"`,
`3x(press E, wait 0.5s)`. Overlap with `down W, wait 1s, press Space, up W`.

## Reading a playtest

```
FAIL beacons: 1 finding
goals 3/3: beacon 1 at 3.4 s, beacon 2 at 6.9 s, beacon 3 at 9.3 s; controls 5/5 work; frame 4.0 ms median, 413.9 ms worst at 320x180; … the machine is busy (load 21 on 10 cores): times are too high
1. FRAME SPIKE at 5.4 s: 35 slow frames …
   replay: bones play beacons --script build/agent/skill/playtest/beacons-1-frame-spike.txt --frame 323
```

This is real output. All goals were reached and all keys work; the spike was measured while other programs filled the machine, and the report says so. Measure again when
it is quiet before changing code. Replay a finding with the printed line before and after your fix. The tester walks and jumps on the ground plane: for menus, puzzles, flying or
combat, give it the way with `--play`, or offer a number that shrinks towards the goal, `agent.probe("key distance", d)`.

## When something fails

| Symptom | Cause and cure |
| --- | --- |
| `NAME did not open its link within 30 s` | Either the game lacks `Agent.open`/`agent.begin`, or the machine is busy: the first start after a shader change waits for the graphics driver's compiler. Start it once without the tool, `BONES_HEADLESS=1 BONES_FRAMES=2 build/agent/SESSION/bin/NAME` (SESSION is your `BONES_SESSION`), then repeat the command |
| the picture is black, or `gpuErrors` is not 0 | read the first GPU message in the output; later ones follow from it |
| shadows are pure black in `tools/bones screenshot`, but not with `--web` | with `sky`, the first frame drawn has no light from the sky yet, and `screenshot` films that one. Use `tools/shot.sh NAME build/a.png 60`, which draws every frame, or the pictures after the first in a `sheet` |
| `tools/dev.sh` stops with `requires_violation in par.never` | the game uses threads, and `dev.sh` loads its browser entry points, which have none. Give it the small package below |
| `bones set` or `bones call` says `Settable: none` | the game has not run a tick yet: `tools/bones time step 1` first |
| `wasm-ld` is missing | install LLVM's `lld` (macOS: `brew install lld`) |
| the browser picture finds no Chromium | `npx playwright-core install chromium` |
| `check` reports a package you did not touch | one broken package stops the whole workspace: fix or remove it first |

## More tools

| Command | For |
| --- | --- |
| `tools/dev.sh NAME` | plays in a window and swaps in every edit while it runs, keeping the state |
| `tools/play.sh NAME record FILE`, then `check FILE [web]` | a run that must give the same result every time; for games that use `logic.Recorder` |
| `tools/net-two.sh NAME "120 20 5"` | two players on this machine with 120 ms delay, 20 ms jitter, 5 % loss |
| `tools/assets.sh` | checks, converts and packs models, pictures and sounds; without a verb it lists them |
| `tools/pack.sh NAME "Title"` | a release: a macOS app or Linux archive, and a zip for any static web host |

### `tools/dev.sh` for a game with threads

`games/my_game_dev/package.blood`:
```blood
/// The entry that `tools/dev.sh my_game` swaps while the game runs.
Package {
    name: "my_game_dev"
    deps: [Dep { name: "my_game", allow_ffi: true, caps: [.Scheduler] }, Dep { name: "rhi", allow_ffi: true }]
    caps: [.Scheduler]
    ffi: Ffi { symbols: ["bones_dev"] }
}
```
`games/my_game_dev/dev.blood`:
```blood
namespace my_game_dev

/// 0 starts, 1 draws a frame. The state is kept while the types in `Game` stay the same.
@export("bones_dev") pub fn dev(what: u32, h: u64) -> u64 {
    provide { rhi.Host, rhi.Plat, std.tasks.PoolTasks } {
        if what == 0 { return std.hot.box_new(my_game.init()) }
        let g: my_game.Game = std.hot.box_take(h)
        if what == 1 { my_game.frame(mut g) }
        std.hot.box_put(h, move g)
        h
    }
}
```
To keep the state when types change too, copy `games/logic_demo_dev`.
