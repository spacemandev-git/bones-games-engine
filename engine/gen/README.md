# gen

Levels for 2D games from a short text and a seed, from above or from the side. Each one is proved: it is played before you get it. Plain data; how it looks is up to the game.

```blood
let r = gen.parse(text)?                               // Bad.text names lines and closest words, all faults at once: "line 8: a line does not begin with 'romo'; did you mean 'room'?"
let l = r.make(root.of("floor", 3))                    // seen from above
let l = r.make_for(s, sprite.Jumper.new(16.0, 16.0, feel, walker))     // from the side, for this hero
let b = r.builder(s)                                   // or builder_for: the same in slices of at most 2 ms: while b.step() {}  then b.finish()

l.ok  l.why                                            // false only when `prove` asks for what cannot be had
l.left_out                                             // "line 19, branch ends=shrine: one of them found no room; make it larger, such as size=60x37, …"
l.at(x, y)  l.open(x, y)  l.rooms  l.doors  l.start  l.goal  l.picked("mood")
for s in l.spots { s.id; s.role; s.name; s.x; s.y; s.seed }      // "treasure/1/bone_key": the same for as long as the text is, for saves
l.print(true)                                          // letters, for logs and agents
l.proof.steps  l.proof.presses                         // the way to win it: keys and gates in order, or what to press in each tick once the hero stands at the start

let d = gen.Level.drawn(kinds, rows)                   // drawn by hand, or changed: set start, goal, doors and spots
d.prove()                                              // from above; from the side: d.play(mut hero, true)
let s = gen.Spread {}   s.add(l)   s.text()   s.dull(r)   // over many seeds: how long, how full, how different, what is dull
```

## The text
```
level cellar view=top size=56x38 tries=20
kind # wall solid                     // a letter, a name, and solid, top, slow, hurts or door. The first kind fills the level
kind . floor
kind ~ water slow
kind + door door
pick shape                            // one large choice for the whole level, so that floors differ in more than their rooms
  2 ring
  1 spine
plan
  start stairs
  goal throne
  way start -> goal rooms=4..6 via=hall     // via: a room that is always on the way, the one a player remembers
  loop start -> goal rooms=2..3 oneway if=ring
  branch 2 ends=treasure
  lock goal key=gold_key behind=treasure
room way size=5x4..9x7 shape=plain,cross
room hall size=12x9..17x11 shape=ring,pillars     // large beside small
piece vault for=treasure once turns   // drawn by hand; a letter that is no kind marks a place
  ######
  #..$.#
  ##+###
join corridor width=1 doors=0.5       // or tunnel, path; from the side: touch
fill
  blobs ~ share=0.2 on=. if=spine
place item gold_key 1 in=treasure on=$
place loot chest each in=treasure     // each: one in every such room, so no dead end is for nothing
place foe rat each in=hall,loop       // and danger where everybody has to pass
place foe rat 3..6 in=way apart=4 from=start:8
prove all rooms
```
| Line | |
| --- | --- |
| `if=WORD` | the line holds when a `pick` chose this word: all but `kind`, `pick`, `join` and `prove`. Give every word a `way`, or one `way` without `if=` |
| `via=hall,shrine` | on `way` and `loop`: rooms of these purposes, in this order; from the side pieces `for=` them |
| `room` | `shape=plain,cut,round,pillars,cave,cross,ring`; `ring` has rock in its middle |
| `piece` | `?` in it is there or not: `?=~`. A row that begins with `%` marks columns that repeat: `a=2..6`, from the side also `a=2..reach*0.7` of what the hero can jump. `tension=0.3..0.6`. From the side no piece comes twice running while there is another |
| `height 0.1,0.9,0.4` | in `plan`, from the side: the line of the ground from start to goal, 0 low, 1 high |
| `fill` | `blobs` `scatter` `edge` `stream` `area`, from the side `ground` and `roof # depth=1..6 share=0.3`: hills over passages, cliffs that hang down. Before `plan`: the land first, then places spread over it |
| `place ROLE NAME 3..6` | or `each`: one in every room of `in=`, or at every letter of `on=` there |
| `near=X:3` `away=X:3` `from=X:8` | at most 3 cells, more than 3 cells, at least 8 steps on foot. X is a kind, a room, a mark, `door`, `wall`, `start`, `goal` |
| `on=` | letters `.,`, a kind, a mark, `wall`; from the side `ground` and `jump_arc`: where the hero flies on its proved way |
| `keep` | `keep yard at=52,6` with a drawing: stays as it is. Or `size=14x10`: nothing made comes in |
| `prove` | `goal` `all rooms` `every coin` `reach field all` `open field>=350` `loops>=1` `way>=20` `no traps` |

A level drawn by hand uses the same words: `start @`, `goal X`, `lock R key=red`, `lock > oneway=east` with letters of the drawing. `gen.CRYPT`, `FARM`, `CAVE`, `ISLE`, `DRAWN` and `RIDGE` are texts to start from.
**The game chooses.** `rules.choose("shape", "ring")` before `make` decides a `pick` for good, by the floor for instance; `bones level show FILE --pick shape:ring` shows the same. A text from the side says its hero in a comment, `// hero: speed=176 jump=82 w=16 h=20 cell=24`: `bones level` reads it, the game does not, so let a test compare the two. Two small games to copy: `games/start_rogue`, `games/start_platform` (`bones guide levels`).

Without a text: fill in `gen.Rules`, ask `rules.fault()`, then `make`. For makers of your own: `steps`, `across`, `areas`, `narrows`, `cheapest`, `noise`, `hills`; `prove` and `play` take whatever they make.

## How
**Wishes and proofs.** What stands in `plan`, `fill` and `place` is a wish: of many tries the best is taken, and `left_out` says what is missing and what would help. What stands behind `prove`, a way to the goal, and keys before their doors are never given up.

**From above.** The plan is laid on a coarse grid before a cell is dug: rooms with a purpose, ways, loops, side ways, locks; on finished land the places lie far from each other. Then rooms, corridors (the cheapest way over the cells), fills, things. A fill that would cut a room off is opened again; ground that nobody can reach becomes the rock, wood or sea beside it. The proof plays every order of keys and doors, used-up keys and one-way doors as well, and asks of each moment whether the goal can still be reached. It also finds locks that one can walk around, and foes in passes one cell wide.

**From the side.** The hero of the game is measured first by letting it jump. Pieces follow each other, `<` to `>`, each chosen and stretched after the lines `tension` and `height`. Side ways lie in a cellar under the way or on planks above it. The proof plays the level with the hero's own movement, tick by tick, and runs where a player would run: what lies `on=jump_arc` lies over gaps, thorns and steps. `no traps`, `all rooms` and `every` look at everything it can get to.

**Dull.** `bones level check` and `many` (`Spread.dull`) say with line and remedy: a way without foes, end rooms with nothing in them, more than 40 steps or 24 columns of nothing, a piece again and again, one plan for all seeds, seeds nearly alike. A text without `place foe` counts as peaceful.

## Numbers
A desktop with an arm64 chip (Linux), one core, shared with other work; 1000 seeds of each text, all proved, none given up:

| | size | mean | at the first try | longest slice |
| --- | --- | --- | --- | --- |
| crypt | 64x40 | 0.5 ms | 96 % | 0.1 ms |
| cave | 72x44 | 0.4 ms | 99 % | 0.2 ms |
| farm | 80x65 | 2.0 ms | 95 % | 1.0 ms |
| island | 88x60 | 1.9 ms | 84 % | 0.7 ms |
| platformer, with all coins | 240x28 | 70 ms | 50 % | 1.0 ms |
| crypt, 100 rooms | 256x256 | 7 ms | 82 % | 0.7 ms |

In `game.wasm`, measured in the side-scrolling starter with `gzip -9`: 105 kB for levels from above, 78 kB from the side, 128 kB for both; nothing in a game that does not use it. A game holds the views it calls, `make` or `make_for`.

## Limits
- At most 65 536 cells, 120 rooms, 500 things of a line, 100 tries, some seconds of work: texts may come from players.
- From the side "no way found" may be wrong for a very odd level; "can be played" never is. No ladders, moving platforms, swimming, walls to jump off, locks or loops there. Foes are places: the proof only says where one has to be beaten.
- It says that a level can be won and what is dull, not that it is fun. Look at some.

## Where the ideas are from
Missions before space: Dormans 2010, Unexplored, Spelunky. Rhythm and what a jump can reach: Smith and others 2009. How different levels are: Smith and Whitehead 2010. Cheapest ways with buckets: Dial 1969. Closest word: Damerau 1964, Levenshtein 1966. The code is our own.
