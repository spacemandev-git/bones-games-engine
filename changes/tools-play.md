### Changed
- `tools/bones playtest` and `go`: the way that won last time is played first, and only where it wins no more the playtester looks for another. The answer says which of the two it was. `--full` on either looks for a way anew: do that before you hand a game in. A playtest that finds a fault keeps no way, so the next one looks for itself.

### Faster
- What a build bakes beforehand (levels, things to wear, lips of recordings) is kept in `build/cache/bake` and taken again as long as nothing that goes into it changed: 0.1 s in place of 1.7, and in place of half a minute where the baking program has to be built first. `BONES_BAKE=new` bakes anew.
