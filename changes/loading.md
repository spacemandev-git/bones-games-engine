### Faster
- Games in a browser start sooner. The file and the helper threads load while the graphics card gets ready, and shaders are compiled while the game still builds its world instead of after it.
- In Chrome the first picture of a game waits only for the shaders it cannot do without. Leaves, grass, rocks, glass and effects are left out until theirs are ready, and so is an effect that appears for the first time in the middle of play, which used to stop the picture. A line `//#later` in a shader of your own does the same for it, and `BONES_WHOLE=1` in the address waits for everything, for pictures to compare (`engine/rhi/README.md`). A game without effects no longer waits for the shaders of `vfx`.
- Shaders that nothing uses yet are not read before the first picture: a game brings one to three megabytes of them.
- `kit.Kit.actor` and `cast.Actor.new` no longer copy the triangles and pictures of a character for every actor. Of actors with the same name and wishes only the first has `cast.models`.
- `terrain`: `ViewDesc.fine` is a shader of its own, so land without it compiles about three times as fast.
- `terrain`: the noise under land and rocks takes four corners at once. Every bit is as before.
- `terrain`: loose ground slides four samples at a time, and water finds its way with fewer checks. Rough land with `thermal` steps is ready sooner, bit for bit the same.
- `mixer.Mixer.add_recipes` renders many sounds at once, on all threads. `add_recipe` stays as it was.

### Fixed
- `Kit.loading` keeps a page's loading picture until the files are there. Last Post, `start_top` and `start_coop` showed their menu before a black or empty world for a moment.
- `bones.busy()` of a page stays true while the first pictures of a game still lack something, such as trees whose shaders are not ready.
- A game packed with `tools/pack.sh` shows its loading screen until the eighth picture. It went after the third, and a game that then built its world stood there black.
