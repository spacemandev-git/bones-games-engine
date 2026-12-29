### Fixed
- `bones playtest GAME --web` without `npm ci` says so at once, not after the native build.
- The playtester no longer takes a key that puts the player at the start for walking, and so does not ask the left stick to do the same ("dead gamepad control" in show_players).
- `bones playtest` says so when a goal has a marker but the game does not tell where the player is (`agent.player`). It said that there was no marker. In a browser it no longer asks for `agent.rewind`, which cannot help there.
- In a browser `bones go` and `bones playtest` no longer end with "nothing in it has read what tools ask for" when a game takes more than 10 s to load, as it does with several pages at once on Windows. `bones go` says into a file, too, what it is doing.
- On Windows a game that `bones run` keeps open stays open, too, when the tools of another Bones started that one.
