### Changed
- `Input.wheel` has one measure everywhere: a notch of a wheel is 1, and a hundred points of a trackpad are too. On a Mac a notch was anything from 0.04 to 4 in browsers, and natively a trackpad turned ten times as far as in a browser.
- The `x` of `EV_WHEEL` is above 0 to the right in browsers, too; there it was the other way round. If your game reads it from `events` and turns the sign for browsers, take that out, or read `Input.wheel_x`.
- An action on `Wheel` is pressed once for each whole notch. Two fingers on a trackpad pressed it with every small part of their way.

### Added
- `Input.wheel_x`: sideways, above 0 to the right.
- `Input.steps`: whole notches, for what goes on one place at a time. Small parts of a trackpad are added up.
