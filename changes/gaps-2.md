### Added
- `theme: "Hush"`: a quiet look of plain letters on dark, warm panels, 15 themes in all. Its `button Bare` is words alone, without a plate or a shadow, and serves your own themes too.
- `kit.Kit.idle()`: seconds since the player last walked, pressed or touched something, for words that teach.

### Fixed
- Menus take the button that a finger came down on. The first finger on a phone's title could press the button beside it, for the title changed under it from its form for keys to that for fingers. A phone or tablet in a browser is also known as one before the first touch.
- On touch screens boxes of your game at the upper edge stand below the pause button when it would cover them.
- A theme that names `accent` and not `accent2` has its accent in sliders, tabs and bars, too, and no longer the violet of the standard look.
- `kit.Kit.keys("walk")` says that there is no such control, and which there are; it was an empty text and silence.
