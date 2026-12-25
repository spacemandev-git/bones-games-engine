# par

Work for all cores, with the same result on any number of them. One function: `chunks` cuts a slice into pieces and calls yours once for each.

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

## Numbers (Chromium on an M4, 960x540)
| | One thread | Four |
| --- | --- | --- |
| 25,000 walkers finding their way | 53.3 ms a frame | 7.7 ms |
| 6,000 falling bodies | 95.4 ms | 13.8 ms |

## Limits
- Handing out the work costs time too. Below some thousand cheap items a plain loop is quicker: measure.
- Pieces cannot use the graphics card, files or the window.
- No tasks in the background: `chunks` returns when all is done.
