# rule: cores of game rules that people describe in everyday words

"I can turn back time after I die", "each room remembers what I broke", "near misses fill a bar". Each of these is a small core here: plain data with a few calls, no picture, no sound, no clock. You decide what it means in your game.

```blood
let past = rule.Past.of<World>(480)                    // eight seconds of ticks
past.keep(world)                                       // once at the start, then after each tick
if held { let _ = past.back(mut world) }               // time runs back
```

| Call | What it is |
| --- | --- |
| `Past` | the last states of your rules: rewinding, undo and redo |
| `Echo` | what was done goes on beside the present: earlier selves, a ghost to race, a shadow |
| `Pace`, `Slowdown` | time that runs by what the player does; slow motion that is spent |
| `Turns` | whose turn it is, with how many actions |
| `Rooms` | places that stay as they were left |
| `Marks` | poison, curses, blessings, worn things: what lasts on somebody for turns or for a time, and the numbers it changes |
| `Meter` | a bar that daring fills, spent in steps or bit by bit |
| `Luck` | chances with a memory: likelier after bad luck, certain in the end |
| `Deck`, `Offer` | a pile, a hand and used cards, or a bag; some of many to choose from |
| `Slots` | few places for many: heroes in the team, moves at hand, charms by size; who rests, for turns or for a time, and who is lost |
| `Affixes` | what a found thing has, out of a list: never two alike, one thrown anew, its name |
| `Stock`, `Flow` | goods that come in, become others and run out, also over hours away |
| `Standing` | what groups think of the player |
| `Yard` | crates that are pushed: plates, doors, ice, holes |
| `Larder`, `Wear` | food that goes off, tools that wear out |
| `Ballot` | choices made in secret and shown together |
| `Window` | one moment in which a press counts: a parry, a mark on a bar, a prompt; early, good, perfect, late or missed |

- **Say what shall happen, in your own words**: `tools/bones guide "each room remembers what I broke"` answers with the rule, what to settle first and what we would take. `tools/bones guide mechanic rooms rewind` prints them whole, with a tested example each, and what they ask of each other. Without a name it lists all.
- **They can be saved**: `@derive(logic.State)`, so `logic.save` and `net` take them. Only `Past` is not: it holds structs that need not be saveable, and is as long as you make it.
- **The same keys give the same game**: chance comes from a `logic.Rng` that you hand over, time is counted in ticks of 1/60 second. A game of turns calls the same parts once a turn: `marks.turn()`, `slots.step()`.
- **Most rules need no core here**: guards, inventory, timers, talks, friendships, tasks, orders, keys, skill trees, attributes, levels, bodies of parts, dice, money, needs, clocks, rounds are built with [logic](../logic/README.md) alone, and `tools/bones guide mechanic NAME` shows how.
- When you name four or more things beside the rules, `tools/bones guide` answers with the plan of a whole game and the rules in it.

`Dep { name: "rule", caps: [] }`. The examples are the package `games/mechanics`; how a rule gets its words is told in [library/mechanics](../../library/mechanics/README.md).
