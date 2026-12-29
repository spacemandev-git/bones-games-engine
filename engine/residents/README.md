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
for w in v.take_words() { … }   for a in v.take_asks() { desk.ask(a.1) }                      // w.to: whom the words answer; nobody: said to all
for n in v.take_thinking() { … }                               // n.0 will think about what n.1 said: show it until words or a nod come
for n in v.take_nods() { … }                                   // n.0 heard n.1 and has no words for it: show that, or it looks broken
if v.share_left(i, who) == 0 { … }                             // only the habit would answer: say so before they type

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
| `script.blood`, `tools/thinker` | a thinker without a model, inside a game or as a program (`thinker.main`) |

**A replay needs no thinker.** Everything from outside comes in through `Tape.hear`. Record it beside the player's inputs and play it, as [`residents_demo`](https://github.com/spacemandev-git/bones-games-engine/tree/v0.4.0/games/residents_demo) of v0.4.0 does.
A recording begins with the number of the rules it was made under; one of other rules is refused in words.
**Who is who.** Residents know people by `Who.id`; the name is only for show, so a guest who takes somebody's name is somebody else.
**One end.** Whoever speaks gets words or a nod, never both and never neither. While the thinker has the question the habit is silent; when it fails, says nothing or is refused, the habit
speaks at once. The thinker has `Village.late` seconds (20). Up to eight wait while it is busy, each `Village.patience` seconds (5) before the habit takes over.
**Who gets how much.** Talk has two thirds of the day's thoughts (`Village.talk_share`). One id, and one `from`, get at most a quarter of those (`parts`; a game for one player sets it to 1), or
with `purse` so many in an hour of real time, which come back one by one.
**What visitors say stays with them.** In a talk a thinker is told nothing of what others said, nor what it wrote down in talks with them (`Note.by`). When nobody talks it sees its own notes
about all, to keep its promises, and then its `say` is refused. `Village.gossip = true` ends both. Does your game show a memory? Show `note.shown_to(who)`, never `note.text`.
**What stays possible.** What she does can give something away: where she goes, which of her own lines she says, when. Her answer to a visitor may hold what the same visitor told her before, and
whoever stands near hears it unless you send it to `Word.to` alone. Who robbed
her, by name, is told to all. And a program with a memory of its own, or with two notes in one prompt, can carry words from one talk into the next: answer each note from that note alone.
**Who wins.** Verbs that `may` does not list are not in the world's hands to give away: neither a thinker nor a visitor can add one. A thinker's notes take at most half of the memory,
cannot replace what the world wrote, and say "done" only when the world has done it (`then`).

## Numbers
One core of a busy 16-core server, release build, two runs of `start_world.day.main --bench`: everybody has a turn once a second and is spoken to twice a minute.

| Residents | a tick, habits | a tick, scripted thinker | saved, each |
|---|---|---|---|
| 3 | 0.1 µs | 0.1 µs | 3 KB |
| 100 | 0.7 to 1.2 µs | 1.0 to 2.1 µs | 3 KB |
| 1,000 | 8 to 16 µs | 20 to 35 µs | 1.5 KB |

This is their thinking only; walking and being seen is the world's work. `start_world` with 30 players over loopback took 0.3 ms a tick with and without its three.

A day of the three in `start_world`, 1.7 million ticks in 2 to 3 s, `start_world.day.main`, seed 1. *Again*: words among their last 20, deeds that follow each other as before.

| The world | Thoughts, each | Longest note | Words again | Deeds again |
|---|---|---|---|---|
| quiet, habits | 0 | | 0 to 59 % | 64 to 79 % |
| quiet, scripted | 3 to 4 | 929 | 0 to 59 % | 57 to 76 % |
| 40 visits, habits | 0 | | 73 to 82 % | 64 to 85 % |
| 40 visits, scripted | 12 of 12 | 1,200 of 1,200 | 69 to 79 % | 56 to 81 % |

In a week with 40 visits a day: 84 thoughts each, never more than 12 in any 24 hours, and memory that fills to its 40 notes and stays there. Two thirds of the visitors gave orders, threatened or
flooded; a thinker that obeyed all of them was refused every time, and nobody did what they may not.

## Limits
- With fixed lines they repeat themselves, above all when much is said to them. The same visitor does not hear it, a listener nearby does.
- 5,000 thoughts a day, a talk is remembered for its last eight turns and with the last 16 visitors, notes of 600 to 4,000 letters, plans of 4 steps and 3 hours, 6 steps in a line of a habit.
- Nothing spreads the thoughts over the day: a busy morning may use them up.
- The words of a thinker are checked for length, web addresses, letters that turn the line, and your list `never`, not for sense or taste: rough, and no protection for children.
- The thinker has the rights of whoever starts it; only the environment is kept from it (`Thinker.pass`). Four visitors from four addresses can still use up the talk of a day.
- After visitors have talked with it, a thinker is seldom heard when nobody talks: most of its notes are about them. The lines for events in the file are said all the same.
- About as many new guest names as somebody has memories (40 for the three in `start_world`) push out their notes about who spoke to them.
- A thinker needs processes: not in browsers, where the scripted one inside the game works.
- They know the world by the places and facts you give them. They do not see, and do not talk to each other; a thinker is told who else lives here and where they were last.

## Not proven
- **All numbers above are from before 0.10** (one end for each question, talks in the note), and of habits and of the scripted thinker. Whether a real model makes them less repetitive, and what it costs, nobody has measured.
- **No people have lived with them.** The visitors of `start_world.day.main` are simulated, and the longest run was a week of their time in seconds of ours, not a server that was up for a week.
- `start_world` with residents has not met the internet, and its tests ran on one machine. Two people who pull at a stone from browsers have not been seen, only simulated ones. On a phone one can see them there but not talk to them: only the Enter key opens the line for words.
- The numbers of speed come from one busy Linux machine.
