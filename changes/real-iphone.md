### Added
- `tools/bones phone … --system ios --device phone`: the iPhone on the cable. It signs the app to try, puts it there, starts it, and `log`, `stop`, `picture` and `play` work as with the simulator; `play` puts real fingers on the glass, several at once.
  `--register`, once, lets Xcode enter the phone in your developer account. What only you can do on the phone is said with the place to tap.
  An iPhone for trying that has no passcode may sleep: the next command wakes it.
- `bones state`, `look` and `play` speak to a game on that iPhone, through the cable. The game listens only on the phone itself, and only in a build to try, never in one for the store.
- `phone play` knows `swipe`, `finger`, `away` and `turn` in the iPhone simulator, too, and `phone start --env` works on iOS.
