# Blood, as games use it

Blood is the language of the engine and of every game. This page is enough to write a game. For more, ask the compiler: `blood guide` (one page), `blood guide std`
(library signatures), `blood guide list` (topics). If the Blood repository is at hand, its own skill in `skills/blood/SKILL.md` covers the language in depth.
Rules and traps of this repository are in its `AGENTS.md`, "Blood, learned the hard way": read that section before writing engine code.

## The shapes you need

```blood
@derive(Copy) pub struct Coin { pub at: math.Vec3, pub taken: bool = false }          // Copy: plain values, passed freely
@derive(Copy) enum Mood { Calm, Hunting(u32) }

fn nearest(coins: [Coin], p: math.Vec3) -> Option<u64> {                              // [T] borrows; no `&`
    let best: Option<u64> = .None
    let far: f32 = 1000000.0
    for i in 0..coins.len() {
        let d = coins[i].at.sub(p).length()                                           // no operators on vectors: add sub scale dot cross length
        if !coins[i].taken && d < far {
            best = .Some(i)
            far = d
        }
    }
    best                                                                              // the last expression is the result
}
fn take(mut coins: Vec<Coin>, p: math.Vec3) -> bool {                                 // `mut` parameters are changed in place
    let .Some(i) = nearest(coins, p) else { return false }
    coins[i].taken = true
    true
}
fn say(m: Mood) -> str { match m { .Calm => "calm", .Hunting(id) => "hunting ${id}" } }
fn speed(name: str) -> f32 needs { rhi.Plat } { (std.num.parse_f64(app.env(name) ?? "") ?? 5.0).to_f32() }
fn half(xs: [f32]) -> Vec<f32> { [x * 0.5 for x in xs if x > 0.0] }                   // a comprehension copies; for structs without Copy, clone
fn load(text: str) -> model.Kit needs { std.tasks.Tasks } fails { model.Bad } { model.build_text(text, "")? }   // `?` passes the error on
```

| Write | Because |
| --- | --- |
| `let x = 1.0f32`, then `x += 1.0` | every `let` may be changed; there is no `let mut` |
| `take(mut coins, p)`, but `world.step()` | free functions name `mut` and `move` at the call; methods do not |
| `a.to_f32()`, `n.to_u64()` | no casts, no mixed arithmetic; indexes are `u64` |
| `"${n} of 3"` | strings do not add; `s.push(t)` appends |
| `v.view_of()` for a `view Vec<T>` | a generic function that takes `[T]` refuses the view itself, such as one from `map.get_view(k)` |
| `match x { .Some(t) => head(t), .None => head("ab") }` | `head(x ?? "ab")` may not be a function's result when `head` returns a part of its text |
| `std.f32.min(a, b)`, `x.clamp(lo, hi)`, `x.sin()` | maths is on the value or in `std.f32` |
| `let h = g.hero` … `g.hero = h` | when a call needs `mut` on two parts of the same struct, take one out, use it, put it back |

## Services: `needs` and `provide`

A function says what it touches: `needs { rhi.Host }` the GPU, `needs { rhi.Plat }` window, files and sound, `needs { std.tasks.Tasks }` threads.
Callers repeat it. Only `main`, tests and the two `@export` functions `provide` it.

## Threads

A game that uses a threaded package changes three things; [frame.md](frame.md#a-whole-small-game) shows them in place:
1. `package.blood`: `caps: [.Scheduler]`, `Dep { name: "par", caps: [.Scheduler] }`, and the `caps` in the lines of those packages.
2. `init` and `frame` gain `std.tasks.Tasks` in `needs`.
3. `main` provides `std.tasks.PoolTasks`; `bones_start` and `bones_frame` provide `par.Web`, which runs the same work on the page's thread, with helpers where the page may share memory.

`par.chunks(mut items, chunk, f)` runs your own work in parallel. Its result may not depend on the number of threads.

## Reading compiler messages

`tools/blood check` gives file, line, reason and a hint. With a name, as in `tools/blood check my_game.main`, it looks only at what is called from there. Fix the first one of a function: later ones often follow from it. Common ones:

| Message | Fix |
| --- | --- |
| `unbound_name: geo.capsule is not bound; did you mean …` | the name is elsewhere: take the suggestion or ask `tools/bones docs` |
| `convention_mismatch … takes argument by move` | `move x`, `x.clone()`, or make a small struct `@derive(Copy)` |
| `mut parameter g is left moved-out`, `use_after_move` | `let r = g.rules` moves a struct that is not `Copy` out of `g`. To read it, write `g.rules.x` or pass it: `show(g.rules)` lends it |
| `missing_struct_field` | the struct has a field without a default; look for a `Type.new()` |
| `hands 'vgeo' the capability 'Scheduler' it may not reach` | `caps` on the `Dep` line do not match the table in [packages.md](packages.md) |
| `unsupported closure` | a closure can only stand in the call that takes it, not in a `let`; write a named `fn` |
| `package.lock: … exceeds its package.blood edge: the ref pin` | this compiler belongs to another version of Bones: README, "Updating from 0.2.0" |
| a `needs` service is not provided | add it to `needs` of the callers, up to `main` and the exports |
