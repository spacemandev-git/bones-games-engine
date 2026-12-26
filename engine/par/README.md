# par

Work for all cores, with the same result on any number of them: `chunks` cuts a slice into pieces and calls yours once for each. And work that may take several frames: `Later`.

```blood
pub fn age_all(mut ages: Vec<f32>, dt: f32) needs { std.tasks.Tasks } {
    par.chunks(mut ages, 1024) { i, mut piece =>          // i: which piece; ages[i * 1024 + k] is piece[k]
        for k in 0..piece.len() { piece[k] += dt }
    }
}
```

**The rule**: pieces run at once and in any order, so a piece may write only to itself, and read only what nobody writes meanwhile. Then the result never depends on the number of threads, and replays and network games stay in step.
To add something up, give each piece a place for its own sum and add those afterwards, in order.

**Who brings the threads**: a function that uses `chunks` says `needs { std.tasks.Tasks }`. `main` and tests say `provide { std.tasks.PoolTasks }`, `bones_start` and `bones_frame` say `provide { par.Web }`.
The package that calls it needs `Dep { name: "par", caps: [.Scheduler] }` and `caps: [.Scheduler]` for itself.

**An old function without `Tasks`** can call `spread`, the same with no need of its own: several threads in a browser, one natively. It asks nothing new of whoever calls the function.

In a browser up to four threads share the work, from a player's second visit on, where the page may share memory; else it runs on one. The game does not change: [docs/WEB_THREADS.md](../../docs/WEB_THREADS.md).

## Work for several frames
What is too long for one frame and not needed at once is a job in a row: something with a `step` that does a little and says whether there is more.

```blood
struct Maze { cells: Vec<u8>, at: u64 = 0 }
fn Maze.step(mut m: Maze) -> bool {
    m.cells[m.at] = 1
    m.at += 1
    m.at < m.cells.len()
}
struct Mazes { row: par.Later<Maze> = par.Later.new(), done: Vec<Maze> = [] }
/// `add` gives a ticket. `row.hurry(ticket)`: somebody waits for it now. `row.drop(ticket)`: nobody does any more.
fn Mazes.ask(mut l: Mazes) -> u32 { l.row.add(Maze { cells: Vec.filled(4000, 0) }) }
/// Once in a frame, after `share.begin(2.0)`: so many milliseconds for all such work together. In a Kit it is `k.spare`, and begun already.
fn Mazes.turn(mut l: Mazes, mut share: par.Share, now: () -> f64) {
    while l.row.turn(mut share, now, { _ticket, mut maze => if maze.step() { par.Go.On } else { par.Go.Done } }) is .Some(done) { l.done.push(done.1) }
}
```
`now` is a clock in milliseconds, such as `{ => plat.Plat.now_ms() }`.

`par.Go.After` lets the others go first, for a job that has something to show already. Nothing runs beside the frame, so it works in a browser with one thread, and a job gives the same result however many frames
it takes; only when it is done depends on the clock, and rules must not ask for that. Keep a step well under a millisecond: one that is longer than the whole share is taken all the same, once in a frame. A step may use `chunks`.
Models have this ready: [live](../live/README.md).

## Numbers (Chromium on an M4, 960x540)
| | One thread | Four |
| --- | --- | --- |
| 25,000 walkers finding their way | 53.3 ms a frame | 7.7 ms |
| 6,000 falling bodies | 95.4 ms | 13.8 ms |

## Limits
- Handing out the work costs time too. Below some thousand cheap items a plain loop is quicker: measure.
- Pieces cannot use the graphics card, files or the window.
- No tasks beside the frame: `chunks` returns when all is done, and `Later` works only while `turn` is called.
