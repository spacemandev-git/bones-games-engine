### Changed
- `ui`: sentences that a player makes larger keep the letters for reading. Up to now a text whose size passed 22 by `text_scale` turned into display letters, in some themes stencil capitals. A text that is written that large is as before.
- `ui`: a tip stands beside its part where there is room for all of it, and no longer moves or flickers while the pointer rests there.
- `ui`: a quiet button that lies straight on the world is drawn in the theme's colour for marks with a rim, as `scene_text` is, so it can be read on any ground. In a panel it is as before.
- `ui`: the slider for the size of the interface goes from 50 % to 150 % and acts when it is let go. A size below 70 % is no longer forgotten.

- `ui`: what `Ui.over` draws in a box ends with that box's window or corner of the screen: a window opened over it covers the drawing too. Up to now it showed through.
- `ui`: larger text grows only as far as its words have room, and down to its size at 100 % before a word is cut or breaks. Two words on a button stand in two lines rather than end in "…". Tabs are of one width only while every word fits.
- `library`: on a phone the ready screen `shop` has the name of a thing above its picture; the picture is 50 instead of 56 wide.

### Removed
- The theme `old`, how Bones 0.7 drew the screens. A game with `theme: "old"` or `"old Timber"` says that there is no such theme and gets the first one: name one of today's, or leave the line out for the one that suits the game. In a theme of your own take out the line `old false` or `old true`, which `ui.Theme.text` wrote.

### Added
- `.ui`: `right=NAME` for the places of a grid, told by `did(NAME)`, and `over=NAME`, told by the new `ui.Screens.over(NAME)`: which row the pointer is on.
- `ui.Screens.choose(screen, name, row)` and `ui.Screens.write(screen, name, text)`: the game chooses the first row of a list, or empties the field of a chat.
- `.ui`: `icon=things:sword` shows one part of a sheet that the game gives with `ui.Screens.sheet`. `bones ui look` and `check` read `things.png` and `things.json` beside the screen by themselves.
- `.ui`: `case=as-written` on a box, a heading, a button or tabs, and `ui.Button.as_written`, where a theme would write in capitals. Capitals stay the default.
- `.ui`: `fixed` holds a form at its place, `h=` gives a `bar` its height (`ui.Meter.h`), `off=` makes an `option` pale and deaf, `tone=` tints a picture.
- `bones ui look --theme FILE` and `bones ui check --theme FILE`: a screen in a theme of your own, before a game has it.

- `ui.Ui.look_last`, and in `.ui` `look=NAME` with `ui.Screens.look(NAME)`: the game draws a button, a field, a place of a grid, a switch, an option, a tab, a window or any other box itself. `ui.Own` tells the drawing how the part stands: pointer, press, focus, chosen, off, its words and its row. Keys, gamepad, touch, focus ring and `shows` stay as they are. `bones check` names a look that nobody draws.
- `.ui`: `field secret` hides what is typed and does not let it be copied, as `ui.Ui.secret` does in code. No reader is told how long the word is.
- `ui.Ui.arrows`: `false` for a game that turns its camera with the arrow keys. They walk through buttons then only in a window over the game.
- `.ui`: `field focus`, and `ui.Ui.focus_new` in code: the field has the cursor when it comes up.

### Fixed
- `start_blocks` keeps the settings that a player saved: sound, size of the text, theme and keys. It was the only starter that never called `k.ready()`.
- `ui`: with larger text the word on a button with an icon, such as "Resume" in the pause menu, no longer runs into the key shown beside it.
- `ui`: letters and a click or Tab that come in one picture go each to the field the player was in. Up to now a slow picture put them into the wrong one, or into both.
- `bones ui look` and `check` show and measure the letters of the themes. The three ready screens `shop`, `wardrobe` and `bag` are in order in every theme at 150 %, and `shop` and `wardrobe` in the theme Arcade also at 100 %.
- `ui.Ui.check` measures faces made of points as they were drawn.
- `.ui`: `w=` and `h=` work on every part that can have a size, `fill` too; where a part takes none, the check says so. A size given by the game may be above 1000.
- `ui`: numbers and single words no longer break in the middle beside something wide: what has more room gives first.
- `.ui`: a line of a list with one of two `option` shown by `if` keeps its whole width. The text of `empty=` has the width of the grid.
- `ui.Ui.over` outside any box counts from the corner of the screen, not from its middle.
- `ui.Ui.shows` tells all words that are drawn, also while the next frame is being made, and calls a place of a grid by what lies in it instead of `slot`.
- `bones check`: a field and a list of one name are no longer taken for each other, and a name that the code asks for in a loop does not make others count as never asked.

### Known limits
- `ui.minimap` has no marks of its own.
