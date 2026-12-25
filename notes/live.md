# live: models made while the game runs, without a hitch

Piece `live` of the second round, branch `r2/live`, from `join/0.5.1` 98fd6e48. The plan, written before the code; numbers follow when they are measured.

## What costs (audit `next-modelers`, 87 recipes of the library, one thread)
The median recipe takes 1.4 ms to build and 42 ms to shade; four fifths of the shade are rays. Building is slow only where blobs are meshed and
solids are cut: five recipes are four fifths of all building. So most of a stop is the shade, and the shape is there long before it.

## What was looked at and not taken
- **A thread of its own.** Blood's tasks end with the block that began them, and there is none that outlives a frame. In a browser helpers exist only
  on pages that share memory. It could never be the only way, so there would be two, and two ways can give two results.
- **Starting again from the top each frame with the costly answers kept** (`Tape`). The cheap part alone is over a frame's share for large recipes.

## The way
**One code path: every model is made in steps, and "at once" means taking all steps in a row.** So the same bits are not a promise but follow from it.
A step is work for a fraction of a millisecond. Steps with many equal pieces (rays, the field of a blob) share these out with `par.chunks`, so helper threads,
where there are any, make a step do more, and a browser with one thread takes more steps.

1. `par.Later<T>`: jobs in a row, each with a ticket; `turn` goes on with them as long as a function says that there is time, `drop` forgets one. For any kind
   of work: it knows nothing of models. The clock is the caller's, for a browser has none that a package could read.
2. `model.Making`: a recipe on its way. `Builder.run` calls itself for blocks today; it gets a list of what is still to do instead, so it can stop after any line.
   Blobs, cuts, the tree for the rays, the rays, each part's corners, patterns and hulls are steps too. `build_text`, `finish`, `shade` and `make` stay as they are for callers.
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
