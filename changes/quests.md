### Changed
- `logic`: `Facts`, `Journey` and `Talk` save a little more. Saves of 0.9 are read as before, and nothing has to be done. A recording made with 0.9 (`BONES_RECORD`) of a game with one of them reports a difference at its first tick: record it anew.
- `logic.Quests`: a goal whose words began with `@` now has its first word as its name. Two words in a condition, such as `[has ore]`, were a mistake and are now a question to the game.

### Added
- `logic.Quests`: goals can have names, `- @key Find the key [has_key]`. What a player has met is kept by name, so words, conditions and order may change after players have saved. A goal without a name goes by its condition: give it one before you change that.
- `logic.Journey.recall`: for saves of 0.9, which only count goals, when goals were put in, moved or taken out since: call it after loading with the text the players knew.
- `logic.Facts.answer`: talks and quests can ask the game, `[has ore >= 5]`, and a function of yours answers: `facts.answer(quests.asks) { kind, name => bag.count(name).to_i64() }`, each tick before the talk and the quests look.
- `logic.Facts.whole` and `set_whole`: whole numbers of any size in talks and quests, exactly.
- `logic.State` for `i64`.

### Fixed
- `logic.Quests`: a goal put in front of one that was met no longer pays that one's reward a second time, and one put behind the last no longer makes a finished quest unfinished.
- `logic.Talk`: a talk that was saved half way goes on behind the words said last, also when lines were put in front of them. It repeated a line, and paid its effect twice.
- `logic.Facts`: `gold += 1` does something beyond 16,777,216.
- The example for a talk greets once: `[met]` stands above the line that sets `met`. If you copied it, turn the two lines round.
