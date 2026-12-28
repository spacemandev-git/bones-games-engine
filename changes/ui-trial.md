### Added
- A ready screen `abilities`: `bones ui add my_game abilities` puts four abilities with keys and cool-downs, a wheel of tools on Q and bars over foes into a game, with its keys bound.
- Screens from text: an outermost box may name its place (`column top-left gap=6`), the kind of a text may stand before its words (`text small "…"`), and a wheel knows the part in use by its name as well as by its number.
- `bones check` names an icon that does not exist in a file's own list, with its line. It writes `[for x in xs { f(x) }]` and `.normalize()` right.

### Changed
- `bones new --idea` names the ready screens that an idea asks for. Its plan, `bones api --find` and the pages for whole games lead from "abilities", "tool wheel", "health bars over the enemies", "inventory" and "shop" to the text files and the ready screens.
- A playtest sees that a wheel opened and that an ability was used, and calls their keys dead no more.

### Fixed
- `bones ui add` put a screen's call after `g.k.show()`, so its window opened unseen in nearly every kind of game. It stands before it now, and the engine names whatever is drawn after the picture was finished.
- In a part of a screen's own file an empty place showed a blank tip and could be taken up. Empty tips are not shown at all now.
- A bar or another mark that stands inside the body of its own thing, such as a box for a foe, was hidden as if by a wall. `Level.sees` leaves out what the place is inside of.
