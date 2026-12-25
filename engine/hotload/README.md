# hotload: the process that stays while the game's code comes and goes

`tools/dev.sh GAME` builds this host once, then the game as a library, and starts it. Each edit builds a new library; the host loads it between two frames
and hands it the same state. The host owns the window, the GPU and the Blood runtime, so a swap changes code only.

A game needs nothing for this: its `bones_start` and `bones_frame` are enough, and its state is kept while its types stay the same. When they change, or after a trap, it starts over and says so. Games with threads run too, on one thread, because these are the
browser's entry points. With a package
`games/GAME_dev` exporting `bones_dev(what, game)` (0 start, 1 frame, 2 keep, 3 take over) the state also survives changed types and traps, and threads are real:
```blood
namespace my_game_dev

@export("bones_dev") pub fn dev(what: u32, h: u64) -> u64 {
    provide { rhi.Host, plat.Plat, std.tasks.PoolTasks } {
        if what == 0 { return std.hot.box_new(my_game.init()) }
        let g: my_game.Game = std.hot.box_take(h)
        if what == 1 { my_game.frame(mut g) }
        if what == 2 { g.keep("hot") }            // yours: writes the state with logic.State to a save
        if what == 3 { g.load("hot") }            // and reads what still fits the new types
        std.hot.box_put(h, move g)
        h
    }
}
```
Its `package.blood` is a small one, native only, since a browser build may not even mention threads:
```blood
Package {
    name: "my_game_dev"
    deps: [Dep { name: "my_game", allow_ffi: true, caps: [.Scheduler] }, Dep { name: "logic", allow_ffi: true, caps: [.Scheduler] }, Dep { name: "app" }, Dep { name: "plat", allow_ffi: true }, Dep { name: "rhi", allow_ffi: true }]
    caps: [.Scheduler]
    ffi: Ffi { symbols: ["bones_dev"] }
}
```

Numbers: a swap takes 0.2 to 0.4 s, most of it loading the library. Limits: macOS and Linux, tested on macOS; libraries are never unloaded, because the state may point
at their constants, so a long session grows by a few MB per edit.
