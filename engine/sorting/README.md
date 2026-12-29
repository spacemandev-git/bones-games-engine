# sorting

Puts a list in order, with one copy of the work for all lists of a game. For engine packages and games that go into a browser, where every function is a download.

```blood
sorting.by(mut rows) { a, b => if a.far < b.far { .Less } else if a.far > b.far { .Greater } else { .Equal } }
sorting.few(mut times)        // numbers, a short list
sorting.push(mut open, (cost, place))        // a heap, for the cheapest way through something
let (cost, place) = sorting.pop(mut open)    // the least of it
```

**Why.** `Vec.sort_by` brings about 10 kB of code for every type it is called with, and `sort` about as much for every type of number. `starter` had 24 copies, 202 kB of its `game.wasm`. Here the places are sorted and not the things, once for all; only the last step, which puts the things where they belong, knows their type.

**The order** is that of `sort_by`: equal ones stay as they stood. So the comparison has to say `.Equal` for them, or the order of those two is chance.

**Numbers.** Pairs of a number and a place, one core of an NVIDIA GB10, native, on a busy machine; nanoseconds with the copy of the list in them.

| Things | `sort_by` | `sorting.by` |
| --- | --- | --- |
| 8 | 84 | 67 |
| 40 | 440 | 507 |
| 400 | 9,500 | 8,600 |
| 20,000 | 812,000 | 1,652,000 |

**Limits.** Long lists that are sorted in every frame are better off with `sort` over whole numbers, the key in the upper half and the place in the lower, as `gfx` does for copies. A list has at most 2^32 things. The comparison cannot fail.
