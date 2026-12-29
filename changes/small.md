### Added
- `bones sprite show SHEET --with "at=32"`: every picture of a sheet at the size at which a game shows it, on dark, on light and in grey, with the five pairs that look most alike there.

### Fixed
- `bones api TYPE` shows every call of a type, also one that so far only the engine uses: `nav.Spot.found` was missing. `bones api --find "turn from three axes"` finds `anim.quat_of`.
- The check of a model no longer takes a name such as `lamp_post` for a lamp, nor parts of two different shapes for namesakes.
- A file that a program does not find is told with the places where it was looked for, and with what to do when `BONES_ASSETS` is not set.
- `theme: "auto"` waits in a browser for the light of the first scene when a tool looks on, as it does for a player.
- Starter `world`: a player stands at the gate from the first picture on, no longer in the middle of the hill until the server answers.
- `tools/bench/solver` is a package of its own in `tools/bench_solver`, so its test runs under its own name.
- A car with the handbrake pulled no longer drives backwards against it when the brake pedal is pressed too. In the starter `race` the speedometer showed 3 km/h on the grid.
