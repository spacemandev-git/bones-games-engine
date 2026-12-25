### Added
- `bones api kit` lists what a package offers to your code: types with their fields and defaults, functions with their signatures and a line on what they do, grouped by what they are for. `bones api kit.KitDesc Ui.title_screen` tells names in full, `bones api --find save the game` finds a name by what it does, in all packages. It is read from the source at that moment, takes under a second, and a whole package fits one reading (20,000 characters at most; the source of `kit` is 340,000). What is left out is said, with how to get it. A wrong name gets the nearest ones. Agents have it over MCP as `api`.

### Changed
- Some 110 fields that had to be looked up in the source say what they mean and in which unit: in `kit`, `sprite`, `gfx`, `geo`, `phys`, `seq`, `mixer`, `ui`, `town`, `foliage`, `vehicle`, `rhi` and others.

### For the front page
- Never search the engine's source for a signature: `tools/bones api kit` lists a package, `tools/bones api kit.KitDesc Ui.title_screen` tells names in full, `tools/bones api --find save the game` finds one by what it does.
- `tools/blood show NAME --sig` leaves out the fields of a struct; `tools/bones api NAME` has them with defaults.
