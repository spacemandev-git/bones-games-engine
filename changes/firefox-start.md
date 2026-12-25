### Faster
- In Firefox a game shows its first picture sooner: on a first visit `show_sprites` after 0.9 s and not 2.8, `show_players` after 3.3 s and not 4.7. Firefox makes shaders strictly one after the other, and a game waited for all it had asked for. Now only those come first that something is drawn with. The others are made one at a time, while the player touches nothing. A shader that appears for the first time in play still holds up the picture there for as long as it is compiled.

### Fixed
- The line about a long start in the browser's console no longer calls a pipeline slow that only waited its turn behind others.
