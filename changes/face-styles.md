### Added
- `library/styles/faces.wgsl` and `folds.wgsl`: what a look of your own needs to keep a face of planes readable: `look_mark_planes`, `look_mark_lips`, `look_mark_under`, `look_mark_skin`, `look_turn` and `look_fold` (README of engine/style).
- `games/show_styles` has a fourth place with eight people in a row, to look a face in the eye in every look, by day and by night (`SHOW_NIGHT=1`), and with recipes of your own (`SHOW_PEOPLE`), animals too.

### Fixed
- Looks: people of `look facet` keep mouth, nose and brows in `pencil`, `woodcut` and `one-bit`, and dark skin is darker than pale skin there and in `vaporwave`. Faces lose the rash of large dots in `halftone`, black patches over the eye in `comic-ink`, dark streaks in `leaded-glass`, grey-white patches in `watercolour`, and thin lines on foreheads and noses in `cel`, `clear-line`, `comic-ink` and `halftone`. `clay` has no rings in hair and no grey plates on dark skin. In `one-bit` heads far away have solid hair, eyes and a mouth; the cuts of `woodcut` stay calm on a face that turns.
- `tools/bones style list looks` also names `comic-ink` and `cut-paper`, which a game can wear as well as a drawing.
