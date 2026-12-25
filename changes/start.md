### Fixed
- Safari 26.2 on a page that may share memory: a game no longer loads both its files, the one for several threads and the one for one. A packed game asks first which it can run, so its loading bar covers all that is loaded.
- A browser whose graphics card never answers no longer keeps a game from starting for ever: after forty seconds it is shown without WebGPU. A worker that starts and does not get ready is given up as well.
- Phones: the first tap on a game wakes its sound. Browsers count the lift of a finger, and only the touch was heard.

### Faster
- Games in a browser start sooner, most of all on a second visit. The page asks for the graphics card before it loads anything, and nothing waits for its loading picture any more. That picture is painted small and by the processor: its gradients took the graphics card half a second on a first visit, for shaders of the browser's own. It fades in 0.15 s and not in 0.6, and goes at once if it stood less than a second. A game that shows no picture of its own while it loads (`Kit.loading`) gets the page at its second picture and not at its eighth; `bones.stands()` tells a page of your own when.
- Chrome no longer makes all shaders that nothing has used yet as soon as the first picture stands, but four at a time, 0.7 s later. `show_sprites` stood still for half a second because of it, on its first visit on a Mac. There it also makes no more than ten at a time before the first picture: `show_worlds` asked for 47 at once, and its page stood still for up to 2.5 s, that of `show_players` for 3.2 s.
