### Added
- `bones sprite pack … --with static`: every picture of the sheet is a still under its own name, so `ruby-1` and `ruby-3` are two cards and not a clip `ruby`. The sheet's JSON says so, and games, `show` and `check` follow it. In code: `art.Options { static: true }`. `pack` and `check` hint at the word when the numbers in a clip have gaps.
- `bones model view RECIPE --variants LIST --save SHEET.png`: one recipe in many colours, sizes and views, as one static sheet; `bones model export RECIPE --variants LIST --save FOLDER` writes a .glb file of each. A list has one variant a line, `red-king body=#c02030 height=1.4`; see `bones model guide variants`.
- `art.variants` reads such a list for your own tools, and `art.still` makes a picture drawn in code ready for `art.pack`.
