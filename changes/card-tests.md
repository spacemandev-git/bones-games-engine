### Fixed
- `gfx`: with the step below Low the very first picture is measured, too. It was not: games began too bright or too dark there and came right after two to three seconds.
- `kit`: who puts something on or takes it off no longer moves by a tick with it. In a game that stands still, such as behind an inventory, the arms went a little further with every change.

### Faster
- `gfx`: without light of the sun, at night or where `sun_color` is black, levels of detail no longer keep to the shadows that the sun would throw, and get coarser as early as their size allows.
- `mat`: of a group of things round the eye each counts for itself in the order of drawing. Walls to the left and right of the eye came after all that they hide.
