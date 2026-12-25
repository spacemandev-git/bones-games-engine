### Added
- `bones sprite draw RECIPE`: 2D pictures from a text recipe, as models have them: cards, badges, icons. One recipe gives one transparent picture, or a sheet of named frames with its `.json`. `bones sprite guide` teaches the language, with 52 playing cards as the example.
- Package `draw`: the same in code, `draw.pictures(text, "rank=7 size=256")`. It needs no graphics card and gives the same bytes on every machine.
- `ui.Painter.picture`: a canvas as a picture with a clear ground and straight alpha, for games that draw their own cards or icons headless.

### Fixed
- `ui.Painter.draw`: a ground with alpha, such as `ui.CLEAR`, was always painted opaque. Now it stays clear.
