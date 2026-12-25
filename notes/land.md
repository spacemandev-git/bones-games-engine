# land: what stands still, and what is done about it

## Finding of 25 December 2026: the two stops of `start_world` are people, not land

`start_world` stands still for 283 and 217 ms after play begins (0.5.0 the same). The brief takes that for land. It is not:

- The merger's own files (`join/build/cmp/big/start_world.join.*.txt`) put both gaps into the zone `simulate`, with 188 to 412 buffers made and 4 to 12 MB sent. The land is there by then.
- Profile of the untouched starter, one frame at a time (wasm with names, host answered by Node, Enter pressed at frame 30): frame 0 builds the land, before the first picture. Frames 33 to 39 each make one person:
  `Game.see` → `Game.dress` → `Kit.actor` → `cast.build_with` (engine/figure), nine tenths of each of those frames.
- The game dresses one person in a tick. A frame that was slow owes more ticks, and so dresses more people: that is how one gap grows to 283 ms.

Times are left out on purpose: the machine was busy. The shares and the frame numbers do not depend on that.

Who is touched: `Kit.actor` (engine/kit/hero.blood) and `cast.Job` (engine/figure: `looks`), and `live`, which makes things that appear during play over several frames. `cast.Job` can already be taken in steps.
Until one of you says that you have it, I take it, in small commits of its own: `Kit.actor` during play, the same bits, spread over frames.
