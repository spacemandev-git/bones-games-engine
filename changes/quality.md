### Added
- `gfx.Frame.shadow_mb()`: how many MB the shadow maps of the sun and of the lamps hold now.

### Faster
- `app.Quality` tries a better picture after some calm seconds even where the timers advise against it, and goes back in one step if pictures come late; each failure makes the next try wait six times as long. Cards that slow their clock when they have time to spare, as Apple's do, no longer stay on Medium.
- A new tier and its pixels come in one step in the first seconds, and in a browser together with the new canvas: the scene's targets are made once.
- A change of quality keeps every target of `gfx` whose size stays, and a scene that would grow by a pixel or two for rounding keeps its size.
- Memory of the graphics card: the shadow maps of the sun and of lamps, and the 16 MB sheet for the interface's pictures, are made when a game first needs them. A 2D game holds none of them.

### Fixed
- `app.Quality` stayed for ever where a full card was late with one picture in twenty; now it draws fewer pixels there.
