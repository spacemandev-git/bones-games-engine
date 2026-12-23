# hotload: the process that stays while the game's code comes and goes

`tools/dev.sh GAME` builds this host once, then the game as a library, and starts it. Each edit builds a new library; the host loads it between two frames
and hands it the same state. The host owns the window, the GPU and the Blood runtime, so a swap changes code only.

A game needs nothing for this: its `bones_start` and `bones_frame` are enough, and its state is kept while its types stay the same. When they change, or after a trap, it starts over and says so. Games with threads run too, on one thread, because these are the
browser's entry points. With a package
`games/GAME_dev` exporting `bones_dev(what, game)` (0 start, 1 frame, 2 keep, 3 take over; copy `games/logic_demo_dev`) the state also survives changed types and traps, and threads are real.

Numbers: a swap takes 0.2 to 0.4 s, most of it loading the library. Limits: macOS and Linux, tested on macOS; libraries are never unloaded, because the state may point
at their constants, so a long session grows by a few MB per edit.
