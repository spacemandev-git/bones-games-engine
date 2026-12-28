### Changed
- `tools/bones screenshot --play` draws the frame in which a key falls, and all while a window of `kit.Screens` is open, so that screens hear it.

### Added
- Screens as text files: `assets/bag.ui` says what a display, an inventory or a shop shows, `g.screens.show(mut g.k, "bag", g.bag)` shows it with a struct of the game (`@derive(ui.Shown)`), and `g.screens.did("use")` tells what was pressed and in which row. Places, rows, grids, cards, windows, bars, slots whose things are dragged by mouse or finger and carried by keys or gamepad, tabs, tables, conditions and sample values stand in the file; mouse, touch, keys, gamepad, phones, letters of 150 % and right to left come with every part. A saved file is taken while the game runs, in browsers too. A game without screens carries none of it.
- `tools/bones ui`: `list` shows the ready screens, `add GAME NAME` puts one into a game with the Blood it needs, `look FILE` draws one with its sample values without the game (`--all`: five themes on desktop and phones), and `check FILE` goes through every theme, six sizes, letters of 150 %, right to left and empty lists. Ready to take: `hud`, `bag`, `shop`. The page to read is `tools/bones guide screens`.
- `tools/bones check GAME` reads screens and the text of a theme: every wrong word at once, each with its line and the words that exist; also a value that the game has not, a button nobody asks for, and a screen that is not there.
- `ui`: `Ui.table`, `Ui.window`, `Ui.cell`, `Ui.meter` and `Ui.tip_box`, the parts of these screens as calls. An icon may be a picture of the game's own (`icon=bread` is `assets/bread.png`). `Image.sharp` keeps the pixels of a small picture hard-edged, `Area.narrow` gives a row another direction on a phone, `ui.theme_faults` tells all faults of a theme's text.
- Steps for `--play`: `drag 272 231 to 488 231 0.5s` with the mouse, `swipe` with a finger.
- `tools/bones check` puts a constant list right: `const NAMES: [str; 2] = …` for `[str]`, which the compiler refuses without a word of help.
- `Ui.check` tells of a word that is wider than its room and breaks in the middle, and of a button that lies outside the box it is in.

### Faster
- A page for players asks its server once for each scene, screen and other file that it follows. It asked for each two to four times a second for as long as somebody played. On the maker's own machine or net a saved file is still taken at once; elsewhere `?BONES_FOLLOW=1` does it.
- Every game made with the kit is 20 kB smaller in browsers (10 kB as it is sent): the search for faults of an interface goes only into builds with a tool link.
