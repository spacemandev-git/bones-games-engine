### Added
- `bones guide "a game idea in your own words"` answers with a plan of at most 2,500 characters: the starter to take, the player, the camera, the screens and the sound, two or three calls for each thing the idea asks for, by name what the engine has nothing ready for, and the order of work. It works offline, by word lists; words that it does not know are named. Over MCP it is `guide` with `topic` or `idea`.
- `bones guide` takes the title of a recipe (`bones guide "Day and night"`), the name of a technique (`bones guide coyote time`) and a question about one thing (`bones guide how do I make a door`).

### Changed
- `bones guide --idea` gives the same plan when the idea is about a game. The techniques it named before are still in it, in full as long as there is room, else by name. An idea about feel or light alone, and `--short`, answer as before.
- `bones new --idea` finds the starter by more words: "chess with cats" begins with the mouse, "a helicopter rescues people" with the plane. Without a clear word it is still the bare starter, and `--kind` still wins.

### For the front page
- Start from the idea: `tools/bones guide "two pirates look for gold on an island"` prints the starter, the calls for each need and the order of work in one answer.
- Its `Nothing ready for` and `Not understood` lines name what you have to make yourself.
