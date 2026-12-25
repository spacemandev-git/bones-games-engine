### Fixed
- Screens of 120 Hz and more: a game that cannot draw every picture there now shows each one equally long, 60 a second at 120 Hz, 72 at 144 and 82 at 165. Before, one stood for 8 ms and the next for 17, and `app.Quality` took that for good. It works in browsers and in windows, for every game, with nothing to call.
- `app.Quality`: a window that goes from a fast screen to a slower one, or a browser that shows fewer pictures than the screen could, no longer costs quality for a while.
