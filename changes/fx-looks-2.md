### Changed
- Blows have a body and a colour: `hit_impact` and `k.hit("light")`, `"heavy"`, `"critical"` burst in gold and orange, by day too, instead of white sticks, and leave sparks, crumbs and a puff.
- `landing_dust`, `ground_slam` and `k.hit("land")`, `k.hit("slam")` raise one cloud instead of a ring of balls. The dust of grass and earth is lighter, so that a landing is seen on a meadow.
- `sparks`, `hit_flash` and `muzzle_flash` have colour by day, and their lamps light what is near instead of a floor three times as wide as they are.
- `magic_charge` lets go at its end: a ring runs over the floor, ribbons and stars fly out, circle and light fade. Before, it was cut off after a white flash.
- `house_fire` lights the ground, its outline changes all the time and its foot is soft. `critical_hit`, `stardust_trail`, `dust_devil`, `sandstorm` and `candle_flame` are fuller, `level_up_beam` is gold and leaves the floor its colour.
- `show` of `hit_impact`, `landing_dust`, `ground_slam`, `hit_flash`, `pickup_glint` and `magic_charge` lasts until they are over.
- Styles `one-bit` and `woodcut`: fire is paper with a black rim, smoke is dots or cut lines. Before, solid black smoke hid the flame.
- `start_first`: the torch in the hand burns, with the effect `hand_torch.vfx`, instead of three smooth drops of glass.

### Fixed
- Effects whose ticks were lost in a long frame: what rides along (`ride 1`) stayed behind by as much as the effect had moved, and what burns for ever never appeared if it was to be born just then.
