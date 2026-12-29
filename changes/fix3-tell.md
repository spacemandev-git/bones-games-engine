### Added
- `rhi.Host.lost()`: 1 once the graphics card went away for good. `telemetry.Telemetry.broke()`: the game has to end although nobody wants it to, so the next start tells of it; `kit` says it by itself.
- `plat.AskDesc.bare`: a question from a browser that brings neither the cookies nor the address of the page along. Letters of `telemetry` go so; all other questions stay as they were.
### Fixed
- A player's no in one tab or window now stops the others too, with all that waits and is under way. A no that cannot be written down, as on a full disk, is written again until it stands, and nothing leaves meanwhile.
- A graphics card that went away was told to nobody. It is now a fault of the card and a game that broke off.
- On Linux and Android a site that hung up in the middle of a letter could end the game, where an older libcurl leaves the writing to OpenSSL.
- `bones phone`: an address in the TELLS of a package that the game is built on counts, and a TELLS that cannot be read before the game runs is named; the check no longer says then that no data is collected.
- `bones telemetry read` and `bones run --tell` show signs that would steer a terminal instead of sending them to it.
- A new event named `yes` or `always` is asked about like any other.
