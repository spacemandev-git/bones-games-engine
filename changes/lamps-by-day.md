### Added
- `gfx.Light.daylit`: how much of the day reaches the place a lamp lights, 0 in a room to 1 in the open. A `kit.Level` finds it out for the lamps of its scene; for a lamp of your own that hangs in the open say `daylit: 1.0`, and it costs no shadow by day.
- `Frame.lamps_yield`, off by default: lamps that sun and sky outshine give no light either, not only no shadow. Every lit pixel is then spared the walk through them, and by day the walls beside a lamp lose their faint glow. `k.frame.lamps_yield = true` in `setup`.

### Faster
- Lamps of a scene throw no shadow while sun and sky outshine them. Their shadows come by themselves as evening falls, and go in the morning. A lamp in a room keeps its shadow by day for whoever is within its reach.
  The village of `start_third` draws no lamp shadow map by day, where it drew eight in every picture.
- The shadow map of a lamp draws only what its light reaches, and not all that stands behind that. No picture changes.
- `mat.Painter` gives a shadow map only the things that it sees, and a map in which nothing has changed is not drawn again, as for `gfx.Batch`: one painter kept every map busy before. A shader of your own with `displace` still has all its things drawn, and one that uses `time` or `wind` in `displace` or `cutout` keeps the maps that show it busy.
- The shadow maps of lamps take turns while what they show hardly moves, as people who stand and breathe do: each is then drawn in one picture of four, and at once when something has moved by more than 4 mm since. On Low the second map of the sun likewise rests every other picture while nothing in it moves by more than half a texel in a picture; before, anybody in it kept it busy.
- The nearest shadow map of the sun reaches past whom a camera follows. A chase camera 15 m behind its plane had that map end 9 m from the eye with `shadow_distance` 210: it was drawn in every picture for nothing, and the plane stood in the second map, which rests. Now the shadow of whoever is followed is as sharp and as quick as the nearest map gives it. The orbit, shoulder, chase, top, watch and group cameras say it by themselves; for one of your own set `gfx.Camera.follows` to the distance in metres.
- A drawer of your own can say how far its things moved: `c.still(from, stamp, haste, rest, stir)`.
