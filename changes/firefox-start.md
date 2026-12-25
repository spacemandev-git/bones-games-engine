### Faster
- In Firefox a game shows its first picture sooner: on a first visit `show_sprites` after 0.9 s and not 2.8, `show_players` after 3.3 s and not 4.7. Firefox makes shaders strictly one after the other, and a game waited for all it had asked for. Now only those are made that something is drawn with, and once the game runs also those that compute, one at a time. One that appears for the first time in play holds up the picture there for as long as it is compiled: on a first visit `dogfight` starts 2.3 s sooner and stops three times for up to 0.8 s when its trees come in.

### Fixed
- The line about a long start in the browser's console no longer calls a pipeline slow that only waited its turn behind others.
