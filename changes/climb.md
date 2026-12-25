### Added
- `App.loading`: set it on every frame of a loading screen of your own, and `app.Quality` learns nothing from it. `agent.Agent.loading` and `kit.Kit.loading` do that for you.

### Faster
- In a browser a strong machine has its best picture about a second after the loading screen, also on the first visit. Building the world and making pipelines no longer pass for slow code: in `show_worlds` that had kept the quality on Low for half a minute. A card with much time to spare goes up by several steps at once, and when a disturbance is over the picture is back in one step after a second or two. On weaker machines the quality climbs as carefully as before.
