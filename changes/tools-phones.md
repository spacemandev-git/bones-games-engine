### Added
- `tools/bones phone start GAME --web --system ios|android`: a game in the browser of a real phone on the cable, with one command. It builds, opens the page over the whole screen and answers when the first picture stands, with what the page has said and every error. The same command after an edit builds what changed; a scene or a model goes into the running game without a new page, code loads the page again. `--follow` does that after every save and prints what the page says. `--safari` takes Safari itself on an iPhone, `--full` the build that players get. `phone picture`, `play`, `log` and `stop` take `--web`, too.
- Every answer of `tools/bones phone` ends with what each step took: `build`, `files`, `resources`, `sign`, `Xcode`, `send`, `install`, `load`.
- Android and iOS: C code of a game or of its packages comes into the app. As a phone has no word of its own in `Ffi`, Android takes what `package.blood` names for `linux`, and iOS what it names for `macos`.
### Changed
- `tools/bones phone install`, `start` and `play` take a quick build and say so; `--full` takes the one that players get. `phone build` and `phone store` always make the full one.
### Faster
- After the first time only what changed goes to a phone. Android: the new program or the changed files are laid beside the app, which is neither signed nor installed again, so what the phone has compiled of its shaders stays. iPhone: changed files are copied alone, and a changed program is linked and signed without starting Xcode. Where a phone or Xcode refuses that, the whole app goes there as before.
- Levels worked out beforehand, icons and resources of an app are made again only when something they are made of has changed.
- `phone play` on Android no longer waits three seconds after a start: it asks the game whether it plays.
### Fixed
- Android: a game that asks a site with `plat.Ask`, and has no rooms or servers, had no permission for the network, so every question failed.
