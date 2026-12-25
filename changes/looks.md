### Added
- **Ground that is not bare**: `cover meadow` beside `terrain` in a scene grows grass that moves in the wind and gives way to whoever walks through it, with flowers, ferns and small stones, in the ground's own colours. Also `grass`, `lawn`, `dry`, `forest`, `sand`, `snow`, `stones`. Nothing grows on paths, in water, under things or on steep ground. It needs no compute shaders, so it grows over WebGL2 too.
- **Paths one can see**: `path points=… width=2 of=stones`, or `cobbles`, `planks`.
- **Copies that differ**: `vary` beside `terrain` gives every copy of a plant or rock its own size, turn, lean and tint, with its collision; other models get their own tint only.
- The starters and `bones new --empty` have these words. Games you already have look as before until you write them into their scenes.
- `phys.World.grown` makes a convex hull larger without working it out again.
