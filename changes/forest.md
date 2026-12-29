### Changed
- `foliage.Forest.compute` takes the forest as `mut`: `pub fn draw(mut g: Game)` where it was `g: Game`.

### Faster
- Trees and bushes take about half as many draws: the far ones of all kinds share one a ring, in the picture and in the shadow maps. Nothing looks different. A desktop card takes as long as before.

### Fixed
- Trees and bushes no longer draw in the way that can hang the graphics card of an iPhone 15 Pro or a Mac with an M3 in Safari before 27.3 (WebKit bug 321876). There a game with plants could stop the whole device.
