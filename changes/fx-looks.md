### Added
- Effects: a negative `delay` on a layer with a `rate` lets it begin full, as if it had run so long already: `delay -3`. Snow, rain, leaves, mist, blizzards, fires and smoke of the library use it.
- Effects: meshes with `facing motion` lie along their flight and are made long with `aspect`, for spikes of ice.
- Effects: `drop` with `erode 1` is opaque, for slime, blood and paint.

### Changed
- Effects of the library and the presets look better, under the same names. Fire is one body of flame with a hot core. Blasts show their shape in the first picture and no longer turn the screen white. Water is a clear film with round drops. Dust, sand, snow and ice hold together as one mass. Glass is clear.
- Lamps of effects are no wider than what shines: sparks, laser hits, slashes and muzzle flashes no longer lay a bright pool on the floor, and fires light what stands round them and not the whole place.
- Rain, snow, waterfalls and paper streamers no longer glow by night; smoke, dust and water take the light of sky and moon instead and stay visible, black smoke too: its shape shows against a dark sky.
- What lasts as long as its effect (`life 1000`: portals, shields, flames, lamps) opens in 0.3 seconds.
- `sword_slash` has the size for a person of 1.7 m.
- "Ice fire" and other cold fires from words keep their flames.

### Fixed
- `dust_puff` and other smoke showed a square corner.
- Specks smaller than ten centimetres no longer throw shadows like blades under a low lamp.
- The shadow of thin dust goes when the dust goes.
