### Changed
- `logic.Inventory` saves one field more. Saves of 0.9 are read as before. A recording made with 0.9 (`BONES_RECORD`) of a game with an `Inventory` reports a difference at its first tick: record it anew.

### Added
- `logic` needs no rights any more: a package with `caps: []` can use it, `Dep { name: "logic", caps: [] }`. `caps: [.Scheduler]` stays right.
- `logic.Inventory.deal`: takes these and gives those in one step, or changes nothing and says what is missing or has no place. `logic.trade` does the same between two bags.
- `logic.Inventory` with `fixed: true`: things stay in the place where they lie, and `shift` moves, splits, joins and changes them. Numbers that a player sends can go in as they are.
- `logic.all_or_nothing`: one step over several parts of your rules, such as bag and purse, that leaves nothing half done when it fails.
- `logic.Table`: reads tables of rules, `steel sword  price=40 slot=main hand`, with bounds for numbers, and names each fault with its line and what was probably meant. `logic.nearest` is that "did you mean" alone.
- `logic.Slot`: the thirteen slots of `logic.SLOTS` as an enum, which reads `main hand` and `main_hand`.
- `logic.Books`: for tests with random wishes: finds the step that makes a thing out of nothing or loses one.
- `logic.Tally`: numbers from many plays, the middle, the lowest and the highest with their seeds, as a table: for trying out an economy or a fight before anybody plays it.
- `logic.ticks(2.0, 20.0)`: ticks at another pace than 60 a second, for servers.
- `logic.Vital`, `Hands` and `Threat`: fights of many against many: health with a shield, abilities with a shared wait and a wish that waits for its moment, whom a foe goes for, when it gives up, and rewards divided to the last piece. In whole numbers, and in ticks of whoever calls.
