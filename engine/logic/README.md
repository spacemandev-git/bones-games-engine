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
| `Ids` `Column` `Tags` `Grid` | generational ids, one typed column per component, queries, change marks (`mark`, `changed`), neighbours by grid |
| `Rng` `Queue` `Timer` `Cooldown` `Tween` `Sequence` | seeded streams by name, ordered events, time in ticks, 12 easings |
| `Recorder` | `BONES_RECORD=file` / `BONES_REPLAY=file`; names the first tick and the fields that differ after an edit |
| `save` `load` `Checkpoint` | checksums, two alternating copies per slot; fields are found by name: added, removed and renamed (`@logic.State(was: "old")`) ones just load |
| `Tree` `want` `best` `Sight` `Noise` `Alert` `Memory` `Board` | a guard's mind: behaviour trees over your own enum, utility scores, senses, moods, what was seen where |
| `Rules` | `danger < 2.6 -> flee` lines, compiled, for crowds on all cores |
| `Facts` `Dialogue` `Quests` | text files with conditions and changes: `? [gold >= 1] A coin. {gold -= 1} -> coin` |
| `Health` `Inventory` `Waves` `Score` | small parts most games need |
| `HitStop` `Strike` `squash` `Slicer` | impact pauses, one hit per target, area-preserving drawing scale and bounded work per tick |

Sample input before `if stop.step() { return }` and keep drawing. On an attack's first active tick use `strike.begin(3)`.
For each overlapping hurtbox, apply damage if `strike.touch(target)`. Call `stop.hold(2)` on a confirmed hit and `strike.step()` once after all contacts.
Strike remembers a small list of live entity IDs per swing and scans it linearly. For a landing, draw with `logic.squash(0.2)` and ease the amount back to zero.
To budget route updates, take `let (lo, hi) = jobs.take(agents.len(), 8)` and loop over `lo..hi` in stable order. The last slice may be shorter.

**Tools.** `tools/play.sh GAME record|watch|check FILE [web]` keeps, shows and tests runs. `tools/dev.sh GAME` plays while you edit: compile errors are
printed and the game goes on; a changed type carries its state over by field name; after a trap the next edit brings the game back where it was.

**Measured** on an M4 shared with 25 other jobs (load 40), quickest of 40 goes; [`logic_demo`](https://github.com/spacemandev-git/bones-games-engine/tree/v0.4.0/games/logic_demo) of v0.4.0 repeats it with `BONES_BENCH=1`.

| | |
| --- | --- |
| `each2`, 100,000 entities, half match / `with2` as a list | 0.25 ms / 0.035 ms |
| spawn and kill 1,000 | 0.06 ms |
| `Rules` for 100,000 characters: one thread / all | 0.53 ms / 0.11 ms |
| hash / bytes of 100,000 positions | 1.6 ms / 3.1 ms |
| demo tick, 5 guards and 60 rats / 2,000 rats | 0.011 ms / 0.11 ms, hash 0.010 / 0.23 ms |
| demo save / recording | 0.07 ms, 26 KB / 23 bytes a tick, 6,400 ticks in 146 KB |
| demo picture at 1080p, GPU | opaque 3.8 ms, late 1.7 ms |
| replay of 6,400 ticks: native 320x180, native 1080p with another camera, Chromium | same hash every tick |
| hot reload: swap (types changed) / build | 0.2 to 0.4 s (1.3 s) / 2 s for `starter` at load 7, 8 s at load 25; 4 to 13 s for the demo at load 40 |

**Limits.** Replays compare fields of the top struct, 63 of them; deeper differences need `diff` of two dumps. Tapes are uncompressed and grow with every tick: begin a new one now and then in a game that never ends. State must not hold GPU
handles. Behaviour trees run on one thread; crowds use `Rules`. No path finding here (the demo floods its small map). Touch gives two sticks and two taps.
Hot reload is for macOS and Linux (tested on macOS); old code stays loaded until you quit. Sessions with a window were not tested, only headless ones.

Random numbers: SplitMix64, after Steele, Lea and Flood, "Fast Splittable Pseudorandom Number Generators", 2014.
