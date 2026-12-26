### Faster
- `cast`, `kit`: a character is made in about two thirds of the time, by `Kit.actor`, in `npc` blocks and wherever else a game makes people, to the same last bit. What was reckoned again for every point and every person is reckoned once: the pictures of cloth and hair are painted for the first and serve all others (`cast.Swatches`, `Job.finish_with`).
- `kit`: `Actor` no longer carries a copy of its triangles and pictures, 2 MB that were copied with every person a game copied.
- `kit`: somebody who comes while the game runs no longer stops it for the whole of the making. `Kit.actor` gives the person at once in the shape for the middle distance, with all joints and measures, and the shape for close up takes its place a moment later, made in `Kit.spare`, the share of a frame for work that can wait. In a browser on SpaceSpark the longest pause after the start of `start_world` went from 283 to 150 ms, that of `start_party` from 117 to 83. Games need no change; runs without a window, films and tools get everything at once as before. People in `look painted` are still made whole at once.

### Added
- `cast.Job.far_first`, `sketch` and `near`: a character whose near level is made last, for games that make people without `kit`.
