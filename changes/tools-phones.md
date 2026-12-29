### Added
- `tools/bones phone start GAME --web --system ios|android`: a game in the browser of a real phone on the cable, with one command. It builds, opens the page over the whole screen and answers when the first picture stands, with what the page has said and every error. The same command after an edit builds what changed; a scene or a model goes into the running game without a new page, code loads the page again. `--follow` does that after every save and prints what the page says. `--safari` takes Safari itself on an iPhone, `--full` the build that players get. `phone picture`, `play`, `log` and `stop` take `--web`, too.
- Every answer of `tools/bones phone` ends with what each step took: `build`, `files`, `resources`, `sign`, `Xcode`, `send`, `install`, `load`. A start on an iPhone also says when the first picture came by the game's own clock.
- Android and iOS: C code of a game or of its packages comes into the app. As a phone has no word of its own in `Ffi`, Android takes what `package.blood` names for `linux`, and iOS what it names for `macos`.
### Changed
- `tools/bones phone install`, `start` and `play` take a quick build and say so; `--full` takes the one that players get. `phone build` and `phone store` always make the full one.
- Android: what is only tried is signed with one key for the whole computer, `~/.config/bones/android-debug.keystore`, and no longer with one for each checkout, which could not replace each other's app. The first checkout that builds brings the key it has. An app signed with another key is still never taken off by itself.
- No answer of `tools/bones phone` names a phone by its number or by the name its owner gave it: it is "the phone", and with several each has a short name such as `phone-3f2a`, which `--device` takes.
### Faster
- After the first time only what changed goes to a phone. Android: the new program or the changed files are laid beside the app, which is neither signed nor installed again, so what the phone has compiled of its shaders stays. iPhone: changed files are copied alone, and a changed program is linked and signed without starting Xcode. Where a phone or Xcode refuses that, the whole app goes there as before.
- Levels worked out beforehand, icons and resources of an app are made again only when something they are made of has changed.
- A page on a phone that stands as it should is not loaded again when nothing was edited.
- A start on an iPhone asks the phone while the game is built, and once where it asked five or six times, one after the other.
- `phone play` on Android no longer waits three seconds after a start: it asks the game whether it plays.
- Android apps keep what the driver has compiled of their shaders from one start to the next, in their own `code_cache`. The log says at the first picture how many pipelines there were, how long the driver took and how much was kept. The first start after an install takes as long as before.
### Fixed
- `phone picture` and `play` on Android filmed and touched whatever the phone showed, also when the game did not run. Now nothing is touched or kept unless the game is in front, before and after the picture. In Safari on an iPhone only the page is filmed, without the tabs round it.
- Android: a game that asks a site with `plat.Ask`, and has no rooms or servers, had no permission for the network, so every question failed.
- `phone picture` and `play` with `--web` on Android took the page for being in front while the home screen lay over Chrome. Now the phone itself is asked: Chrome is brought to the front first, and if it does not come, nothing is touched or filmed.
- An iPhone that answers Xcode slowly, as it often does right after a stop, is waited for up to a minute instead of 30 seconds, and the command says that it waits. The advice after that begins with waiting half a minute and trying again, before the cable.
- `phone log --web` gave lines from a worker the time of the worker's own clock. All lines now count from the opening of the page.
