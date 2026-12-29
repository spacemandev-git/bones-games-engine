### Fixed
- `bones playtest GAME --web` without `npm ci` says so at once, not after the native build.
- The playtester no longer takes a key that puts the player at the start for walking, and so does not ask the left stick to do the same ("dead gamepad control" in show_players).
- `bones playtest` says so when a goal has a marker but the game does not tell where the player is (`agent.player`). It said that there was no marker. In a browser it no longer asks for `agent.rewind`, which cannot help there.
