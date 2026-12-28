### Added
- `realm`: `--record FOLDER` writes down what goes into a world, and `--replay FOLDER` plays it again with the same program, without sockets and hundreds of times as fast. If something comes out otherwise, it names the first tick, the thing, the number and both values. Up to a tick with `--replay-to`,
  from the last whole state with `--replay-near`, one thing with `--replay-thing`. Off by default. Never in it: addresses, passwords, keys and tickets; names, words and saved records only with `--record-words`, or where the game says that they are harmless (`World.record`).
- `realm.World`: `record`, `save` and `load`, all three may be left out. `realm.Replay` plays a recording in a test.
- `net.packed`, `net.unpacked`: any data that derives `bind.Pack` as bytes and back.
### Changed
- `realm`: after a line stood still for a second, what a player does counts in time again after about 5 s instead of 20 (`net.Server.hurry`).
- A replay asked for a thing that never was (`--replay-thing N`) says so and names the numbers there are.
