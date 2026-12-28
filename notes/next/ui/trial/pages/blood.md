Blood in ten lines: `let x = 1` may be changed later (`x += 1`); no `mut` in `let`. `fn Game.name(mut g: Game, i: u64) { }` is a method, called `g.name(i)`.
`"text ${g.coins} $name"` fills values in. `if a && !b { } else if c { } else { }`, `if x { 1 } else { 2 }` is a value. `if g.chosen is .Some(i) && i < g.items.len() { }` opens an `Option<u64>`;
`.Some(i)`, `.None`. `for i in 0..g.items.len() { }`, `for q in g.items { }`. `x.to_f32()` converts numbers, nothing converts by itself; whole numbers and `f32` do not mix. A text or struct taken out of a list to keep needs
`.clone()`. Structs: `Area { gap: 8.0 }`, fields left out keep their defaults, enum words begin with a dot: `.Row`. No semicolons, comments `//`. `[]` is an empty `Vec`. `f(mut x)` where a parameter is `mut`.
A new field of a struct is one line: `amount: f32 = 1.0`.
