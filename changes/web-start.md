### Faster
- In Safari, which makes shaders one after the other, a game's first picture waits only for what it draws with. The rest is made after it, one at a time, while the game runs. Before, it waited for everything the game ever asked for.
- In Safari the first pictures do without what may come later, such as grass, plants, glass and effects, as in Chrome.

### Fixed
- A browser takes the graphics card away from a page now and then, above all on phones, and Safari gives it no other. The game now gets one last frame in which it hears `app.EV_BLUR`, as when the player leaves, and can save; then the page loads itself again and comes back plainer. If that happens twice within ten minutes it says so instead.
