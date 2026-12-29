### Added
- **`tools/bones guide "a bear runs after me and I hide in a cook's uniform"`: rules in everyday words.** 94 of them are understood in a sentence, alone or inside the idea of a whole game: how each is built, what to settle first with what we would take, and what two of them ask of each other. `bones guide mechanic` lists them, `bones guide mechanic climb` prints one with a tested example, and `bones new --idea` answers with them, too. They are about:
  - time, luck and turns: turning back time, echoes, dice, risk, bets, cards, the clock, rounds, the beat;
  - fights: the right moment to block, chains of blows, shots and recoil, blows from behind, shields, whom a foe goes for, waves, towers, how hard it is;
  - ways and places: jumps in the air, climbing, stamina, ice and belts, checkpoints, a circle that shrinks, places to hold, disguise, carrying, balance;
  - people and tasks: talk, bonds, promises, companions, orders, quizzes, letters, locks;
  - things and money: trade, auctions, a full backpack, hunger, wear, growth, places for charms, found things of which none is like another.
- `rule`, a package: the cores that such rules need and the engine lacked, as plain data to save and test: `Past`, `Echo`, `Pace`, `Turns`, `Rooms`, `Marks`, `Meter`, `Luck`, `Deck`, `Offer`, `Stock`, `Standing`, `Yard`, `Larder`, `Wear`, `Ballot`, and
  - `Window`: one moment in which a press counts, for a parry, a mark on a bar, a prompt: early, good, perfect, late or missed, and one press for each, so that hammering the key helps nobody;
  - `Slots`: few places for many, such as three of eight heroes in the fight or charms of different sizes. A swap keeps the place or changes nothing; who is wounded or used rests; the dead are gone;
  - `Affixes`: properties of found things out of a list by weight, never two alike or of one group, each a whole number between two ends; one can be thrown anew while the others stay, and the thing gets its name.

### Changed
- `tools/bones guide "…"`: an idea that says who the player is ("you're a mailman on a tiny island …") or names several things gets the plan of a game with its rules in it.

### Fixed
- `tools/bones api --find "load a level from a file"` names `kit.Level.open` first.
