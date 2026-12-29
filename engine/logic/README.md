# logic: how a game thinks, remembers and repeats itself

Everything between input and picture. A game keeps its state in plain structs with `@derive(logic.State)`; that one derive makes it
savable, hashable, printable, replayable and hot-reloadable. All of it counts ticks (60 Hz), so nothing depends on the frame rate.
`games/same/errand/sim.blood` uses most parts below: start by reading it.

```blood
@derive(logic.State) struct Sim { ids: logic.Ids, pos: logic.Column<math.Vec3>, tags: logic.Tags, events: logic.Queue<Event>, rng: logic.Rng, … }

for _ in 0..g.clock.advance(g.app.dt) {            // Clock: pause, speed 0.25 for slow motion, step_once, alpha to draw between ticks. Without those, `app.Ticks`
    g.tape.step(mut g.actions)                     // devices, or a recording
    g.sim.tick(mut g.actions)
    g.tape.check(g.sim)                            // one hash per tick
}
let e = s.ids.spawn(); s.pos.set(e, p); s.tags.add(e, GUARD); s.ids.attach(e, boat)
for e in s.ids.with2(s.pos, s.guard) { s.pos.edit(e) { mut p => p.y += 1.0 } }   // slot order, safe to spawn and kill inside
s.ids.kill(e); for dead in s.ids.flush() { … }     // kills wait for the flush and take the children along
a.add("jump", "Space PadA TouchR"); a.pressed("jump"); a.buffered("jump"); a.stick("move_x", "move_y"); a.listen("jump")   // rebinding
s.events.post_in(2.0, .Alarm); while s.events.next() is .Some(e) { … }
logic.Tween.of(0.0, 1.0, 0.8, .InOutCubic); logic.Cooldown.of(0.5); logic.Sequence.new<Event>().wait(1.0).then(.Hint)
logic.save("slot1", s, 3); let l = logic.load("slot1", mut s); logic.dump(s); logic.diff(logic.dump(a), logic.dump(b), 20)
```

| Part | What it is |
| --- | --- |
| `Ids` `Column` `Tags` `Grid` | generational ids, one typed column per component, queries, change marks (`mark`, `changed`), neighbours by grid. Links and change marks take memory only once a game uses them; queries look at 64 slots at a time. For thousands of things take `each` or `each2`, which are three times as fast as a list from `with2` |
| `Rng` `Queue` `Timer` `Cooldown` `Tween` `Sequence` | seeded streams by name, ordered events, time in ticks, 12 easings |
| `Recorder` | `BONES_RECORD=file` / `BONES_REPLAY=file`; names the first tick and the fields that differ after an edit |
| `save` `load` `Checkpoint` | checksums, two alternating copies per slot; fields are found by name: added, removed and renamed (`@logic.State(was: "old")`) ones just load. `load` says in `away` how many seconds ago it was saved, 0 without a save |
| `Tree` `want` `best` `Sight` `Noise` `Alert` `Memory` `Board` | a guard's mind: behaviour trees over your own enum, utility scores, senses, moods, what was seen where |
| `Rules` | `danger < 2.6 -> flee` lines, compiled, for crowds on all cores |
| `Facts` `Dialogue` `Quests` | text files with conditions and changes: `? [gold >= 1] A coin. {gold -= 1} -> coin`. `[has ore >= 5]` asks the game: `facts.answer(quests.asks) { kind, name => … }` each tick before talks and quests look. A goal with a name, `- @key Find the key [has_key]`, keeps what players have met when you change its words or its order. `Facts.whole` holds large numbers exactly |
| `Health` `Inventory` `Waves` `Score` | small parts most games need. `bag.deal(take, give)` and `logic.trade` do all or nothing; with `fixed: true` things keep their place and `bag.shift` moves them, also by numbers that a player sent |
| `Vital` `Hands` `Threat` `ticks` | fights of many against many, in whole numbers: a shield before health, a key pressed a moment too early, whom a foe goes for and who earned what. `ticks(2.0, 20.0)` for a server of 20 ticks |
| `Table` `all_or_nothing` `Slot` | tables of things and prices with each fault by its line; one step over bag and purse that never stays half done; 13 places to wear things |
| `Books` `Tally` | for tests: which of 5,000 random wishes made a thing out of nothing; the middle, lowest and highest of many plays |
| `HitStop` `Strike` `squash` `Slicer` | impact pauses, one hit per target, area-preserving drawing scale and bounded work per tick |

A key let go and pressed again between two ticks is a fresh press: `pressed`, `released` and `held` are then all true in that tick, and a recording keeps it. A room (`net.Room.step`) sends the number that
the game makes of its input, so give a press a bit of its own (`if a.pressed("jump") { bits |= JUMP }`): from held keys alone the others cannot tell two quick presses from one long one.

Sample input before `if stop.step() { return }` and keep drawing. On an attack's first active tick use `strike.begin(3)`.
For each overlapping hurtbox, apply damage if `strike.touch(target)`. Call `stop.hold(2)` on a confirmed hit and `strike.step()` once after all contacts.
Strike remembers a small list of live entity IDs per swing and scans it linearly. For a landing, draw with `logic.squash(0.2)` and ease the amount back to zero.
To budget route updates, take `let (lo, hi) = jobs.take(agents.len(), 8)` and loop over `lo..hi` in stable order. The last slice may be shorter.

More rules, such as rewind, turns, luck or votes, are in [`rule`](../rule/README.md); `tools/bones guide "a bear runs after me"` finds the right one by everyday words.

**Tools.** `tools/play.sh GAME record|watch|check FILE [web]` keeps, shows and tests runs. `tools/dev.sh GAME` plays while you edit: compile errors are
printed and the game goes on; a changed type carries its state over by field name; after a trap the next edit brings the game back where it was.

**Measured** on an M4 under heavy load with 0.4, quickest of 40 goes: `Rules` for 100,000 characters 0.53 ms on one thread, 0.11 on all; the hash of 100,000 positions 1.6 ms; a tick with 5 guards and 60 rats 0.011 ms, with 2,000 rats 0.11; a recording 23 bytes a tick. [`logic_demo`](https://github.com/spacemandev-git/bones-games-engine/tree/v0.4.0/games/logic_demo) of v0.4.0 has the rest.

**Limits.** Replays compare fields of the top struct, 63 of them; deeper differences need `diff` of two dumps. Tapes are uncompressed and grow with every tick: begin a new one now and then in a game that never ends. State must not hold GPU
handles. Write to a `Column` with `set` and `drop`; its field `gen` is only to read. Behaviour trees run on one thread; crowds use `Rules`. No path finding here (the demo floods its small map). Touch gives two sticks and two taps.
Hot reload is for macOS and Linux (tested on macOS); old code stays loaded until you quit. Sessions with a window were not tested, only headless ones.

Random numbers: SplitMix64, after Steele, Lea and Flood, "Fast Splittable Pseudorandom Number Generators", 2014.
