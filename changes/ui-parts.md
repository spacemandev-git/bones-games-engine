### Changed
- `ui`: text without a colour (`TextStyle {}`) takes the one that reads on what it stands on; it was white in every theme, also on light paper. Say `color: ui.WHITE` where you want white.
- `ui`: `title` inside a panel is a plain line of the theme, without the black rim, and `Ui.check` no longer calls it hard to read. On the scene it is as before.
- `Ui.rect_of` knows a widget of the last picture before it is made again, and forgets one that is gone.

### Added
- `kit`: marks on things in the world, one line each: `prompt_at` (the key and what it does, over the nearest thing; also to be held), `bar_over`, `number_at`, `marker_at` (metres, and an arrow at the edge when the place is out of sight) and `says_at`. On phones a prompt is a button; in a split screen every player sees them in their own part, with their own keys. `Level.sees` keeps them from showing through walls. A game without them carries none of it in a browser.
- `kit`: `abilities`, a row of actions with their keys and waiting times that becomes buttons at the thumb on phones, and `wheel`, to choose a tool while a key is held: by mouse, stick, finger, arrow keys and digits.
- `ui`: `Ui.cell` shows a picture or a sign, the rim of a rare thing, count, badge, lock, waiting time with seconds, what is left of an effect, and a key. `carries`, `lands` and `dropped` move things between cells by mouse, finger, keys and gamepad. `Ui.tip` is a small page about a thing, `Ui.refuse` a shake for no.
- `ui`: `Ui.under` and `Ui.over` draw with the canvas between widgets, in the units of `rect_of`.
- `tools/bones screenshot --play` and its kin: `drag x y to x y`, `drag finger …`, `mouse down` and `mouse up`.
