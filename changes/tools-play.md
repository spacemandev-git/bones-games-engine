### Changed
- `tools/bones playtest` and `go`: the way that won last time is played first, and only where it wins no more the playtester looks for another. The answer says which of the two it was. `--full` on either looks for a way anew: do that before you hand a game in. A playtest that finds a fault keeps no way, so the next one looks for itself.
- `tools/bones go`: draws the start of the best run, the moments around each goal and one frame a second, not all it can. A slow step of the game is still found where nothing is drawn. `--full` draws as before.

### Faster
- `tools/bones playtest` and `go`: a game loads in its first tick, a level for seconds, and the playtester let its copies do that one after the other. Now all load at once, at the start, and so does the game for the last picture. The best run is drawn while the game is watched and disturbed, and what is drawn again goes back in the same process. `start_third` on four cores: 5 to 8 s of play in place of 16, with the browser 11 to 14.
- What a build bakes beforehand (levels, things to wear, lips of recordings) is kept in `build/cache/bake` and taken again as long as nothing that goes into it changed: 0.1 s in place of 1.7, and in place of half a minute where the baking program has to be built first. `BONES_BAKE=new` bakes anew.
