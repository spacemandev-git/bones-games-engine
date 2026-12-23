# show_decals

Three seconds on a wet street at dusk, for the trailer. Every 0.6 s a mark lands: a poster, the word BONES letter by letter, two tyre tracks, then a
neon tube goes on (an area light) and lies in the puddles while moss creeps up, and at last the wall cracks. Without a film it plays round and round.

All marks are laid anew for each frame (`Frame.decals.push`) as a function of the time, so any frame can be made alone and two runs are the same bits.

- `show.blood`: the street, the marks and their times. `assets/`: the recipes; `old_wall` and `mud_track` are this game's own, the others come from `library/decals`.
- The take is `games/trailer/shots/w_decals.shot`: `tools/film.sh [draft|2k] w_decals`.
- Try it: `BONES_ASSETS=games/show_decals/assets tools/shot.sh show_decals build/out.png 200`.
