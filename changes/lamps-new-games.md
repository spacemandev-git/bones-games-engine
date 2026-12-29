### Changed
- New games leave out lamps of a scene while sun and sky outshine them: the starters, and what `bones new` writes, say `k.frame.lamps_yield = true` after `k.ready()`. In `start_third` that takes 7 to 13 % off the graphics card's time by day; the warm glow under its lamps goes, and comes back as evening falls. Your game stays as it was until you write that line.
