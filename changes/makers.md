### Changed
- `bones model look` and `--view top` show a model from above without perspective and with north (-Z) up, as `--view above` does; before, its picture was turned by half, so a map lay upside down. `bottom` has no perspective either. Pictures that you made with `--view top` come out turned when you make them again: `--view "0 89.9"` gives the old one. In code: `model.View { flat: true }`.
- `#` and eight hexadecimal digits are a colour with its opacity in recipes, `#c0304080`; before, the line ended there without a word. After `=` a code with any other number of digits is refused.

### Added
- `bones model look` and `view` take `--draft`: a rougher picture in 0.2 to 0.4 s instead of 0.6 to 0.9 s, for the steps in between; `bones sprite draw --draft` gives a small preview.
- Model recipes: `style curve=0.002` gives every round shape the sides that keep it so near, in metres, to the true curve: few on a knob, many on a dome. Without it all shapes are as before. `bones model look` names the parts with the most triangles, and a value for `curve=` when small parts take many of them.
- Prints: `uv=whole` and `uv=fill` keep the shape of a picture on a side of another shape.
- Drawings: the shapes `arc` (gauges, pieces of a ring or a cake) and `gear`. `clip NAME` shows the lines below it only on what a part above covers, `cut NAME: OTHER` takes that away.
- `bones sprite check` tells of pages with a side of more than 8192 pixels, which some graphics cards refuse.
- `bones model check` tells when two lines give their part the same name, since `on=` and `edit` mean only the last.

### Faster
- After a checkout, a merge or a touched file whose text is the same, `bones` builds nothing again: a small game for the browser is ready in 0.1 s instead of 2.2 s, and no command waits for builds of others.

### Fixed
- `bones sprite pack`: a sheet becomes wider before it is higher than 8192 pixels, the most that WebGPU promises. Sheets that fitted keep their layout.
- `bones model check` compares sizes by whole words of a name: a `card` is no longer told that a car is 4.5 m long. Letters no longer flicker with themselves.
- `bones model guide` says in which order `rot=` turns: around z, then x, then y.
