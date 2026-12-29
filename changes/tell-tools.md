### Added
- `bones run GAME --tell`: what a game tells its maker, in words in the terminal; `--tell out.jsonl` writes it to a file, and `--web` does the same from a browser. The game asks nobody then, and the letters stay on this machine. No link to a page can switch it on.
- `bones telemetry read FILE...` sums such files up, and those that an OpenTelemetry Collector writes: starts, speed and stops for each system and graphics card, rounds, your own events and numbers, where the game broke off, and what was left out. `--json` is for programs.
- `bones check` reads TELLS. It names a slip with its line, a name or fact that a call tells and TELLS does not have, a name that nothing tells, and a value that a player typed.
- `bones phone`: a game with an address in its TELLS gets the permission to send on Android, Apple's privacy list names what may be sent, and `check` says what to answer in both stores.
- [docs/TELEMETRY.md](docs/TELEMETRY.md): the lines to write, what players see, and a Collector that keeps a file for each month and no addresses of players.
