# Physics after 0.8: what is left open

Contacts that are kept, joints in lanes of four, threads that keep their share of a pass, solving on several threads in browsers, and `BodyDesc.steady` are in 0.8. How they work stands in `engine/phys/README.md`; the measurements behind them are on branch `bench/physics` of versus.git, `physics/README.md`.

- **A load 1,000 times as heavy** as the light boxes under it is too much. On one box it sinks 33 cm, with `steady` 4 cm; on a stack of five it comes down to the ground with and without. 100 times is held, by such a stack also without `steady`.
- **A steady group is all that hangs together**, through any number of bodies that can move. One steady body in a big heap makes the whole heap steady, at twice the cost.
- **Snapshots** grew by a quarter where bodies lie on each other. How the two bodies stood (48 bytes a pair) could be packed tighter.
- **Not measured**: this solver on a Mac and on Windows.
