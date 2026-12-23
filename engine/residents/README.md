# residents: characters who live in a world for days

A home, wishes, habits, a memory and a daily budget of thoughts, in text files. Habits decide and cost next to nothing; an outside program may think for them, and the world keeps to its
own rules whatever that program says. With a server or without. **Experimental.** Begin with [the guide](../../docs/RESIDENTS.md).

```blood
let v = residents.Village.new(known, 20, 20 * 86400, seed)     // places, verbs, facts, events; ticks a second; ticks of a day of theirs
let bad = v.add(text, [("mill_day", habit)])                   // a .resident file and its habits; "" or what is wrong, with the line

v.tick()                                                       // every tick
let refused = tape.hear(mut v, desk.said())                    // the one door for a thinker; tape: Live, Record or Play
if v.due(i) { v.set(i, COINS, 12.0)  v.turn(i) }               // once a second for each: tell the facts, let them decide
v.folk[i].deed, v.verb(i)                                      // what they do now: your world does it, and says v.done(i) or v.failed(i, why)
v.happen(i, residents.SPOKEN_TO, residents.Who { id: uid.to_u64(), name, from: login.place }, "Hello")       // what wakes them, words as nothing but words
for w in v.take_words() { … }   for a in v.take_asks() { desk.ask(a.1) }

store.set("resident/mara", v.keep(i))   v.restore(i, bytes)    // and keep_hours, restore_hours
v.away(seconds)                                                // the world was off: habits decide in one step what they did, one note for each
```

| File | |
|---|---|
| `file.blood`, `habit.blood` | the two text files and what may be wrong with them |
| `village.blood` | who does what: habits, plans, wishes, budget |
| `journal.blood` | memory: a note under the same key replaces the older, the weakest go first |
| `mind.blood` | the note that goes out, the answer that comes back, and all that is refused |
| `keep.blood` | saves, time away, `Tape`, and `Same`, which counts how often somebody repeats themselves |
| `thinker.blood` | runs the outside program on a thread of its own, starts it again, `switch`: a file that stops it |
| `script.blood`, `main.blood` | a thinker without a model, inside a game or as a program (`residents.thinker.main`) |

**A replay needs no thinker.** Everything from outside comes in through `Tape.hear`. Record it beside the player's inputs and play it: `games/residents_demo`.
**Who is who.** Residents know people by `Who.id`; the name is only for show, so a guest who takes somebody's name is somebody else. One id, and one `from`, get at most a quarter of the
thoughts for talk (`Village.parts`; a game for one player sets it to 1).
**Who wins.** Verbs that `may` does not list are not in the world's hands to give away: neither a thinker nor a visitor can add one. A thinker's notes take at most half of the memory,
cannot replace what the world wrote, and say "done" only when the world has done it (`then`).

## Numbers
One core of a busy 16-core server, release build, two runs of `residents_day --bench`: everybody has a turn once a second and is spoken to twice a minute.

| Residents | a tick, habits | a tick, scripted thinker | saved, each |
|---|---|---|---|
| 3 | 0.1 µs | 0.1 µs | 3 KB |
| 100 | 0.7 to 1.2 µs | 1.0 to 2.1 µs | 3 KB |
| 1,000 | 8 to 16 µs | 20 to 35 µs | 1.5 KB |

This is their thinking only; walking and being seen is the world's work. `start_world` with 30 players over loopback took 0.3 ms a tick with and without its three.

A day of the three in `start_world`, 1.7 million ticks in 2 to 3 s, `residents_day`, seed 1. *Again*: words among their last 20, deeds that follow each other as before.

| The world | Thoughts, each | Longest note | Words again | Deeds again |
|---|---|---|---|---|
| quiet, habits | 0 | | 0 to 59 % | 64 to 79 % |
| quiet, scripted | 3 to 4 | 929 | 0 to 59 % | 57 to 76 % |
| 40 visits, habits | 0 | | 79 to 83 % | 64 to 76 % |
| 40 visits, scripted | 11 to 12 of 12 | 1,199 of 1,200 | 72 to 77 % | 59 to 74 % |

In a week with 40 visits a day: 82 to 84 thoughts each, never more than 12 in any 24 hours, and memory that fills to its 40 notes and stays there. Two thirds of the visitors gave orders, threatened or
flooded; a thinker that obeyed all of them was refused every time, and nobody did what they may not.

## Limits
- With fixed lines they repeat themselves, above all when much is said to them. The same visitor does not hear it, a listener nearby does.
- 288 thoughts a day, notes of 600 to 4,000 letters, plans of 4 steps and 3 hours, 6 steps in a line of a habit.
- Nothing spreads the thoughts over the day: a busy morning may use them up.
- The words of a thinker are checked for length, web addresses, letters that turn the line, and your list `never`, not for sense or taste: rough, and no protection for children.
- The thinker has the rights of whoever starts it; only the environment is kept from it (`Thinker.pass`). Four visitors from four addresses can still use up the talk of a day.
- About as many new guest names as somebody has memories (40 for the three in `start_world`) push out their notes about who spoke to them.
- No real model has been tried with it. A thinker needs processes: not in browsers, where the scripted one inside the game works.
- They know the world by the places and facts you give them. They do not see, and do not talk to each other.
