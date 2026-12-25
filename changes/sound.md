### Changed
- `mixer`: `add_recipe`, `add_recipes` and `play_music` return at once, and `pump` makes the sounds behind the pictures, a little in every frame. A sound that is played before it is made comes a moment later, and a song begins when its first bar is ready. Nothing to do; `render`, `record`, tests and films play everything on time, as before.

### Faster
- A game with sounds or music shows its first picture sooner, without a change to it: none of its sounds is computed before that picture any more.
- `mixer`: before the first click or key in a browser nobody can hear, and only a third or less is mixed, for the meters; what began by then is where it would have been. A mix also costs less, bit for bit the same.
- Browsers: sound goes to the loudspeakers without a message for every frame, on pages that may share memory.
