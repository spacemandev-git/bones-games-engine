# live: models made while the game runs, without a hitch

Piece `live` of the second round, branch `r2/live`, from `join/0.5.1` 98fd6e48. The plan was written before the code; it says now what was built. What was measured, and what is still long, stands at the end.

## What costs (audit `next-modelers`, 87 recipes of the library, one thread)
The median recipe takes 1.4 ms to build and 42 ms to shade; four fifths of the shade are rays. Building is slow only where blobs are meshed and
solids are cut: five recipes are four fifths of all building. So most of a stop is the shade, and the shape is there long before it.

## What was looked at and not taken
- **A thread of its own.** Blood's tasks end with the block that began them, and there is none that outlives a frame. In a browser helpers exist only
  on pages that share memory. It could never be the only way, so there would be two, and two ways can give two results.
- **A builder that can stop after any line**, with a list of what is still to do instead of calling itself. It was the first plan. Measured, it is not worth it: without its blobs and cuts nearly
  every recipe is built in less than 10 ms, most in one or two. So the builder calls itself as before, and only stops where something costly is missing.

## The way
**One code path: every model is made in steps, and "at once" means taking all steps in a row.** So the same bits are not a promise but follow from it.
A step is work for a fraction of a millisecond. Steps with many equal pieces (rays, the field of a blob) share these out with `par.chunks`, so helper threads,
where there are any, make a step do more, and a browser with one thread takes more steps.

1. `par.Later<T>`: jobs in a row, each with a ticket; `turn` goes on with them as long as a function says that there is time, `drop` forgets one. For any kind
   of work: it knows nothing of models. The clock is the caller's, for a browser has none that a package could read.
2. `model.Making`: a recipe on its way. The builder runs until it needs a blob that nobody has made yet; there it ends, the blob is made in steps (`Casting`: its field by blocks of 8 cells, cells,
   points, faces; then `Thinning`), and the lines are gone through again with that answer kept (`Tape.slow`), up to the next one. The same after each costly cut. The tree for the rays, the rays,
   each part's corners, patterns and hulls are steps too. `build_text`, `finish`, `shade` and `make` take the same steps in a row. Blocks are the unit of the sparse bricks that come later.
3. `engine/live` (new, small): `Making`s and a `gfx.Batch`. `ask` gives the number of a model at once. Until the shape is there nothing is drawn under it; then the
   model itself without its baked shade is the stand-in; then the finished one takes its place under the same number, with everything placed or pushed.
4. `kit` and `stage` hold one of these and give it an eighth of a frame (2 ms at 60 pictures a second). `Stage.build` uses it by itself after the first pictures, so do
   recipes that `Level` meets when a scene changes during play: there the shape and what physics needs are made at once, as today, and only the shade comes later, so rules see
   no difference. New for makers: `Kit.model(recipe, settings)`.
5. Without a window, in films and when a tool plays, all is made at once: pictures and replays stay exact.

## What a game must have to gain
A game that calls `model.build_text(…).finish(…)` itself and adds the result gets the whole model from that call; the engine cannot give it later. It gains by one word:
`k.model(…)`, or `live.Models` for a game without `kit`.

## In files of others, in commits of their own
`gfx.Batch`: a number without a model yet, and a model that takes the place of another (`late` owns `gfx`). `kit/level.blood`, `kit/kit.blood`, `stage/stage.blood`: the calls.

## The public face, for `land` and all who have work that can wait (pushed 25 December, tested)
```blood
// engine/par/later.blood
par.Share                                            // the time one frame has for such work, shared by all: k.spare in a Kit
par.Later<T>                                         // jobs in a row, each with a ticket
let ticket = row.add(move job)                       // at the end of the row
row.hurry(ticket)                                    // to the front, somebody waits for it now
row.drop(ticket)                                     // nobody wants it any more; what was done for it is gone
while row.turn(mut k.spare, { => plat.Plat.now_ms() }, { ticket, mut job =>
    if job.step() { par.Go.On } else { par.Go.Done }  // par.Go.After: there is something to show already, let the others pass
}) is .Some(done) { /* done.0 the ticket, done.1 the job */ }
```
- `Kit.begin` fills `k.spare` in every frame: an eighth of what a picture may take (2 ms at 60), half of it while a menu is open. Do not begin it yourself. When it is spent, `turn` gives nothing until the next frame.
- `k.at_once()`: without a window, in films and when a tool plays. The share then has no end and `turn` finishes everything in the frame that asked: the same pictures and replays as before.
- One step should stay well below a millisecond on a slow core. The first step of a frame is always taken, however long it is, as long as something of the share is left.
- Rules must not depend on when a job is done: give what they need (sizes, bodies) at once.
- People (`Kit.actor`, `engine/kit/hero.blood`, `engine/figure`) belong to `land`; models to `live`.

## What came out
**The same bits.** 246 recipes (library, starters, demos), three ways to bake, model and hulls: the hashes are those of 98fd6e48, made at once and made step by step on one thread. Only `tree_stump` is another, on purpose.

**The longest step** of each recipe, one thread natively, each step the best of three runs, four recipes at a time, load 10 on 24 cores. "Before" is from an earlier run on a busy machine, so only its size counts:

| | median of the recipes | 95 of 100 | longest |
| --- | --- | --- | --- |
| Building the parts, before | 1.3 ms | 100 ms | 1000 ms (`treehouse`) |
| Building the parts, now | 1.1 ms | 12 ms | 73 ms (`burger`) |
| Any step of a blob | | 0.35 ms | 1.7 ms |
| Any step of shade, looks and hulls | 0.5 ms | 1.1 ms | 3.0 ms |

**In play, in a browser** (Chromium, 960x540, a new empty game of kind `third` that thinks up eight swords and four creatures of blobs within four seconds; the game's own time for a frame, the longest of 400; in turns, load 22 to 33 on 24 cores, so not quite quiet):

| | longest frame, middle (least to most) |
| --- | --- |
| `build_text(…).finish(…)`, one thread | 175 ms (163 to 195), 4 runs |
| `k.model(…)`, one thread | 19 ms (12 to 24), 4 runs |
| `k.model(…)`, several threads | 16 ms (13 to 32), 4 runs |

At load 13, before the turn moved to the end of the scene: 171 (156 to 173), 12 (10 to 15) and 10 (10 to 27).

**At once** nothing is slower: the 87 recipes of the library on four cores, base and new in turns, five runs each: building 1558 ms (1462 to 4170) and 1669 (1476 to 4160), shade 1798 (1524 to 3690) and
1731 (1526 to 3629), finish 200 and 207, hulls 3242 and 3137. No difference is larger than that between two runs.

No starter gains as it is: none makes a model during play but people, and those are `land`'s.

## What is still long, for later
- `on=part.surface(…)` puts the whole part together and makes a tree of it for every single question. That is all that `burger`, `owl` and the cap of `mushroom_house` still take; a tree that is kept until the part
  changes would help every build, at once or not. The seeds ride on the part they ask, so it has to know which riders are new.
- Recipes of hundreds of parts take 8 to 10 ms for their lines alone (`windmill`, `well`, `ship`).
- A cut is one step: 5 ms for the largest of the library.
- A game that calls `build_text(…).finish(…)` itself still stops: the engine cannot give it later what it asks for now.

## Found on the way
- In 0.5.1 and before: a blob with small cells could get false surfaces inside (told by the comparison with Bloodshot, mended here with a test).
- Nothing tries the recipes inside the examples of our guides: `docs` only compiles the code round them. An example of mine named a param like a material and passed.
- **What a browser fetches.** Calling `Models.turn` from `Kit.begin` put the whole modeller into every kit game: `start_tiles` grew from 2.1 to 3.2 MB. `held.scenes()` before it did not help (why is open), and a stored
  function may not be part of a game's state. So the turn stands at the end of `Kit.close_scene`, where a flat game never comes by. `start_tiles` has 9 kB more than before, games with scenes 65 to 80 kB. **Whoever moves
  that line back to `begin` loses the megabyte**; `tools/test.sh size` tells.
