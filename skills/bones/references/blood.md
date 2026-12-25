# Blood, as games use it

## What differs from Rust, Swift and TypeScript

Read this screen before your first line; each row is a mistake that agents made.

| You would write | Blood |
| --- | --- |
| `let f = foes[0]`, then `f.hp -= 1` | **changes a copy, and nobody says so.** `foes[0].hp -= 1`, or `for f in mut foes { f.hp -= 1 }` |
| `a - b` with `u64`, below zero | the program stops, as with every overflow: ask `if a > b` first, or take `i64` |
| `let mut n`, a global `let` | `let n`: every `let` may change. Outside functions only `const` |
| `x as f32`, `x * 2` with an `f32`, `(i % 2).to_u64()` | `n.to_f32()`, `x * 2.0`; what has the type already needs nothing. An index is a `u64` |
| `"a" + b`, `` `${n}` ``, `{:.2}` | `"a$b ${n + 1}"`; `s.push(t)` appends. A bare number inside needs its type: `"${if on { 1u64 } else { 0 }}"` |
| `t.slice(0, 2)`, `&xs[1..]` | `t[0..2]` (bytes), `xs[1..xs.len()]`; there is no `&` |
| `hit \|= x`, `i++`, `c ? a : b`, `switch` | `hit = hit \|\| x`, `i += 1`, `if c { a } else { b }`, `match` |
| `xs.iter().map(…).collect()` | `[x * 2 for x in xs if x > 1]`, `xs.any { x => x > 1 }`. That is a `Vec`; for `[f32; 5]` write `let a: [f32; 5] = [0.0; 5]` and fill it |
| `const add = (x) => x + k` | a closure that uses a variable around it stands only in the call that takes it; else write an `fn` |
| `null`, `o!`, `o?.x`, `if let` | `.None`, `o ?? 0`, `if o is .Some(x) { … }`, `let .Some(x) = o else { return }`. Give `.Some(x)` back, not `x` |
| `catch (e)`, `Err(e) =>` | `load() catch { model.Bad { text } => return text.clone() }`; the names are the error's own fields. Or `load() ?? other` |
| `list[i] = p`, then `p.x` | `use_after_move`: write `@derive(Copy)` above a struct of plain numbers, else `p.clone()` |
| `mem::take(&mut g.canvas)` | only for what has a default (`Option`, `Vec`, numbers). Else `let c = g.canvas`, use it, `g.canvas = c` |
| `impl G { fn go(&mut self) }`, `f(&mut g)` | `fn G.go(mut g: G)`, called `g.go()`; a free function `f(mut g)` |
| `mood == Mood.Calm` | `mood is .Calm`; `==` wants `@derive(Eq)` |
| `import`, `use` | full names, `math.Vec3`; packages stand in `package.blood` |
| a field's default from `app.env` or a tuple, `at: (f32, f32) = (0.0, 1.0)` | refused, and the message (`field_default`) points at every place that uses the struct. Set it where you make the struct |
| `console.log`, `getenv` anywhere | `app.log` and `app.env` want `needs { plat.Plat }` on the function **and all its callers**. Without: `g.k.app.log("hit $n")` where the game is `mut`; read settings in `init` and keep them in a field |

A build looks only at what `main` reaches, `tools/bones check my_game` at everything. The result of a function is its last line, without `return`.

For more, ask the compiler: `blood guide` (one page), `blood guide std` (library signatures), `blood guide list` (topics).
For the engine's own types ask `tools/bones api NAME`: `tools/blood show NAME --sig` leaves out the fields of a struct.
Rules and traps for engine code are in the checkout's `docs/ENGINE.md`, "Blood, learned the hard way".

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
fn speed(name: str) -> f32 needs { plat.Plat } { (std.num.parse_f64(app.env(name) ?? "") ?? 5.0).to_f32() }
fn half(xs: [f32]) -> Vec<f32> { [x * 0.5 for x in xs if x > 0.0] }                   // a comprehension copies; for structs without Copy, clone
fn wound(mut coins: Vec<Coin>, by: f32) { for c in mut coins { c.at.y -= by } }         // `for c in coins` only reads
fn row(on: bool) -> [f32; 5] {
    let a: [f32; 5] = [0.0; 5]                                                        // a comprehension would be a Vec
    for i in 0..5 { a[i] = if on { 1.0 } else { 0.0 } }
    a
}
fn sentence(on: bool, name: str) -> str { "$name has ${if on { 1u64 } else { 0 }}, ${name[0..1]}" }
fn why(text: str) -> str needs { std.tasks.Tasks } { let k = model.build_text(text, "") catch { model.Bad { text } => return text.clone() }; "${k.parts.len()} parts" }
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

A function says what it touches: `needs { rhi.Host }` the GPU, `needs { plat.Plat }` window, files and sound, `needs { std.tasks.Tasks }` threads.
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
| `unbound_name: geo.capsule is not bound; did you mean …` | the name is elsewhere: take the suggestion or ask `tools/bones api --find WORDS` |
| `convention_mismatch … takes argument by move` | `move x`, `x.clone()`, or make a small struct `@derive(Copy)` |
| `mut parameter g is left moved-out`, `use_after_move` | `let r = g.rules` moves a struct that is not `Copy` out of `g`. To read it, write `g.rules.x` or pass it: `show(g.rules)` lends it |
| `missing_struct_field` | the struct has a field without a default; look for a `Type.new()` |
| `hands 'vgeo' the capability 'Scheduler' it may not reach` | `caps` on the `Dep` line do not match the table in [packages.md](packages.md) |
| `unsupported closure` | a closure that uses a variable around it can only stand in the call that takes it, not in a `let`; write a named `fn` |
| `package.lock: … exceeds its package.blood edge: the ref pin` | this compiler belongs to another version of Bones: README, "Updating" |
| a `needs` service is not provided | add it to `needs` of the callers, up to `main` and the exports |
