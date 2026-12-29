### Added
- Worlds with other air and other weight. `geo.Nature { air: 0.0, weight: 0.165 }` is the Moon, and `Nature {}` the Earth, where every picture and every motion stays as it was.
  - Effects: after `Vfx.live_in(nature)` dust flies in arcs and comes down, smoke does not rise, and wind blows nothing where there is no air. A glow or the signs of a spell go on as before.
  - People: `anim.Walker.weight` and the last argument of `Stride.plan`. Where things weigh little a run is a lope with long steps and more time in the air, begun at a lower speed; on a slope it stays closer to the ground.
  - Physics: `Nature.gravity` gives `phys.World.gravity`, and `geo.weight_of` the weight back.
- `stage airless` for effects, and `vfx.stage_env("airless")`: a black sky (`vfx.BLACK_SKY`), hard shadows, no haze, shade that one can just see into. Effects are reviewed there with the air and the weight of the Moon.
- `space.Backdrop.fill`: light for shade under a black sky.
- Land: `craters many=0.6 smallest=8 largest=300 worn=0.8` strews impacts of all sizes and ages, many small and few large, with sharp young ones among worn old ones. `crater` digs a single one as before.
  - `ground kind=mud rays=0.9` lays a kind of ground only where young ones lie, in bright rays round them. Give it a pale `tint`.
- Models: `dirt=#c8d2d8` on `style`, a part or a `material` is the colour of what gathers in corners, at the foot and on top. Without it dirt is brown as before.
