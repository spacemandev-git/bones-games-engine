### Added
- `gfx.Light.daylit`: how much of the day reaches the place a lamp lights, 0 in a room to 1 in the open. A `kit.Level` finds it out for the lamps of its scene; for a lamp of your own that hangs in the open say `daylit: 1.0`, and it costs no shadow by day.
- `Frame.lamps_yield`: lamps that sun and sky outshine give no light either, not only no shadow. Every lit pixel is then spared the walk through them, and by day the walls beside a lamp lose their faint glow. New games and the starters say `k.frame.lamps_yield = true` after `k.ready()`, which takes 7 to 13 % off the graphics card's time by day in `start_third`; your game stays as it was until you write that line.

### Faster
- Lamps of a scene throw no shadow while sun and sky outshine them. Their shadows come by themselves as evening falls, and go in the morning. A lamp in a room keeps its shadow by day for whoever is within its reach.
  Whoever stands in the village of `start_third` by day has no lamp shadow map drawn, where it was four in every picture; near the lamp in the house it is two of three. Starters whose lamps outshine their evening sun keep all of theirs.
- The shadow map of a lamp draws only what its light reaches, and not all that stands behind that. No picture changes.
