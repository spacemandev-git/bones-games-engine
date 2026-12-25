### Added
- **Ground that is not bare**: `cover meadow` beside `terrain` in a scene grows grass that moves in the wind and gives way to whoever walks through it, with flowers, ferns and small stones, in the ground's own colours. Also `grass`, `lawn`, `dry`, `forest`, `sand`, `snow`, `stones`. Nothing grows on paths, in water, under things or on steep ground. It needs no compute shaders, so it grows over WebGL2 too.
- **Paths one can see**: `path points=… width=2 of=stones`, or `cobbles`, `planks`.
- **Copies that differ**: `vary` beside `terrain` gives every copy of a plant or rock its own size, turn, lean and tint, with its collision; other models get their own tint only.
- **Letters with a character**: `letters: "comic"` in `KitDesc` puts titles and counters in a display face. Eight come with the engine, one for each theme and art style: `comic`, `paper`, `block`, `stencil`, `carved`, `racing`, `bubble`, `future`; your own font works too. A build carries only the one it names (21 to 55 KB). Without kit it is `u.wear("comic")`.
- The starters and `bones new --empty` have these words. Games you already have look as before until you write them.
- `phys.World.grown` makes a convex hull larger without working it out again.
- Physics hulls of models are worked out faster, to the last bit as before: a village with 550 of them no longer depends on how well the compiler takes to the loop (it was 155 or 285 ms).
