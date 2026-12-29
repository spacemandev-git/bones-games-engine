### Changed
- `ui`: sentences that a player makes larger keep the letters for reading. Up to now a text whose size passed 22 by `text_scale` turned into display letters, in some themes stencil capitals. A text that is written that large is as before.
- `ui`: a tip stands beside its part where there is room for all of it, and no longer moves or flickers while the pointer rests there.
- `ui`: a quiet button that lies straight on the world is drawn in the theme's colour for marks with a rim, as `scene_text` is, so it can be read on any ground. In a panel it is as before.
- `ui`: the slider for the size of the interface goes from 50 % to 150 % and acts when it is let go. A size below 70 % is no longer forgotten.

### Removed
- The theme `old`, how Bones 0.7 drew the screens. A game with `theme: "old"` or `"old Timber"` says that there is no such theme and gets the first one: name one of today's, or leave the line out for the one that suits the game. In a theme of your own take out the line `old false` or `old true`, which `ui.Theme.text` wrote.

### Added
- `.ui`: `right=NAME` for the places of a grid, told by `did(NAME)`, and `over=NAME`, told by the new `ui.Screens.over(NAME)`: which row the pointer is on.
- `ui.Screens.choose(screen, name, row)` and `ui.Screens.write(screen, name, text)`: the game chooses the first row of a list, or empties the field of a chat.
- `.ui`: `icon=things:sword` shows one part of a sheet that the game gives with `ui.Screens.sheet`. `bones ui look` and `check` read `things.png` and `things.json` beside the screen by themselves.
- `.ui`: `case=as-written` on a box, a heading, a button or tabs, and `ui.Button.as_written`, where a theme would write in capitals. Capitals stay the default.
- `.ui`: `fixed` holds a form at its place, `h=` gives a `bar` its height (`ui.Meter.h`), `off=` makes an `option` pale and deaf, `tone=` tints a picture.
- `bones ui look --theme FILE` and `bones ui check --theme FILE`: a screen in a theme of your own, before a game has it.

### Fixed
- `.ui`: `w=` and `h=` work on every part that can have a size, `fill` too; where a part takes none, the check says so. A size given by the game may be above 1000.
- `ui`: numbers and single words no longer break in the middle beside something wide: what has more room gives first.
- `.ui`: a line of a list with one of two `option` shown by `if` keeps its whole width. The text of `empty=` has the width of the grid.
- `ui.Ui.over` outside any box counts from the corner of the screen, not from its middle.
- `ui.Ui.shows` tells all words that are drawn, also while the next frame is being made, and calls a place of a grid by what lies in it instead of `slot`.
- `bones check`: a field and a list of one name are no longer taken for each other, and a name that the code asks for in a loop does not make others count as never asked.

### Known limits
- `ui.minimap` has no marks of its own. The arrow keys move the focus also while they turn a camera.
