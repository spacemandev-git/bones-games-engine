### Added
- `bones new NAME --kind board`: an empty game of moves. Crates are pushed onto plates on a field seen from above, by keys, arrows, stick, click or finger; nothing happens until the player moves, every move can be taken back, a crate that can never move again turns red, and the level reached is kept. Its rules are one struct, `Field`, and one function, `Field.play`, which a test plays without a picture.
- The words of an idea such as cards, crates, chess, match three or minesweeper lead to it.

### Changed
- `bones guide board` begins with that game, says how the playtester is told what to press (`agent.note("level 1 by", "press right")`), and what to put in place of the crates for cards, chess and match three. The page of three lamps is gone.
- `bones playtest` asks no pursuer, no longer round and no chance of a game of moves: one without a figure, whose goals say what to press.
- `drive.md` and the empty games `top` and `tiles` are shorter, so that every page of a kind stays under its limit of reading.
