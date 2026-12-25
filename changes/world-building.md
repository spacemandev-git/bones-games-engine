### Added
- `par.spread`: `par.chunks` for functions that have no `Tasks` to hand on. Several threads in a browser, one natively.
- `tools/profile-cpu.mjs GAME`: what the wasm of a game does in a frame and while its world is built, function by function, how often it asks for memory, and the same on a slower processor. `BONES_KEEP_NAMES=1 tools/build-web.sh` keeps the names it needs.
- `foliage.mask_room`, `mask_row` and `Turf.from_mask`: what grows where, asked by several threads. `Turf.new` asks as before, on one.
- `ui.Canvas.blank()`: holds the place of a canvas that a function has taken out of its struct. `Canvas.new()` there unpacks four fonts, in every frame.

### Faster
- Materials made of recipes on the processor (`mat.Program.run`, and with it every level of `kit` that names one) take a third less time, and in a browser the threads share them. The pixels are the same.
- Sounds from recipes: in a browser the threads share the layers, and a layer that sounds alike on the left and the right is made once. The samples are the same.
- Rocks (`terrain.Rock.build`): the threads of a browser share them. `foliage` asks a path of many points only about the stretches that can be nearest.
- `water.Sea.tick`: the six transforms are shared among the threads of a browser.
- `cloth` rules out most things a body could touch with three products each.
- `model`: making a solid coarser (`reduce`, and with it every level of detail) no longer asks for memory at each edge it weighs, 27 times less in all for a level with a sculpted figure, and threads share the weighing.
- `ui`: the fonts are unpacked faster when a game starts.
- Building a world: `geo.Heights.height`, the flood that finds where water flows (`terrain`), the rounds in which plants find their places (`foliage`), paths and roads (`foliage`, `town`), walkable ground (`nav`) and the waves along a shore (`water.Shore.trace`) do less for the same result.
- `model.Kit.finish`, and with it every level and start kit made of recipes: the baked shade of all parts of a model is shared among the threads at once, not part by part: scenes of small things are built in two thirds of the time with four threads. `Bake.refine` no longer asks again about edges it left whole.
