### Changed
- `k.burst` and `burst_as` are one event: an effect that loops, such as `poison_cloud` or a fire, plays for its own seconds and fades instead of going on for ever. What shall go on until `k.fx.stop` starts with the new `k.emit("fire", vfx.Place { pos })`: change it where you keep what `burst` returns. A game that moves or stops a loop after `burst` has ended it is told so in its log.
- The game's own name goes first: a `look=card` that you draw with `screens.look`, a picture that you hand over under the name of a sign (`coin`), and a sound or an effect that you teach under a name of the engine. A name taught twice means the last. `bones check` tells, with file and line, when `assets/coin.png` stays unseen because `coin` is a sign of the engine.

### Added
- `vfx.Vfx.once` plays a loop for its own `duration`; `outlived` tells who still steers it afterwards.
- When a game stops in the browser, `screenshot --web`, `playtest --web`, `go --web` and visits with `--keys` say so within seconds, say that it was the browser, and name the functions: "an index past the end in ui.Ui.look_at, called from my_game.Game.hud". A loop that never ends is told after 20 s, with its place. Until now they waited for minutes without a word.

### Fixed
- `ui`, `kit`: a browser game stopped when a second screen file with `look=` was shown for the first time: while the file was on its way, `look` drew the parts of the screen before.
- `bones check` no longer calls the lists of a screen unknown when it is shown with what a function returns, `show(.., "hand", cards())`.
