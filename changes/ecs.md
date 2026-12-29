### Changed
- `logic.Column.gen` is only to read now. A game that writes into it by hand uses `set` and `drop` instead, or queries pass over what it wrote.

### Faster
- `logic`: worlds of millions. `Ids.attach` and `Column.mark` take memory only once a game uses them, and only for the stretches of slots it touches. `each`, `each2`, `with`, `with2` and `with3` look at 64 slots at a time: full stretches run without a branch, empty ones are passed over. Same names, same order, same saves and recordings.
