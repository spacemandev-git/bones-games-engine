### Faster
- In Safari, which makes shaders one after the other, a game's first picture waits only for what it draws with. The rest is made after it, one at a time, while the game runs. Before, it waited for everything the game ever asked for.
- In Safari the first pictures do without what may come later, such as grass, plants, glass and effects, as in Chrome.
- A browser build is one game file for both visits. Up to now the second visit, which may use several threads, downloaded another file as large as the first. `game.threads.wasm` is gone; `game.wasm` runs on one thread and on several. Building a game for browsers takes one link instead of two.

### Fixed
- A browser takes the graphics card away from a page now and then, above all on phones, and Safari gives it no other. The game now gets one last frame in which it hears `app.EV_BLUR`, as when the player leaves, and can save; then the page loads itself again and comes back plainer. If that happens twice within ten minutes it says so instead.
