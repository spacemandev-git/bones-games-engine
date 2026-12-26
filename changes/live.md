### Added
- `k.model(RECIPE, "seed=7")` in a kit, for models that a game thinks up while it runs: a sword for every chest, a creature, a house. Its number is there at once and can be shown and placed; the model is made over the next frames, in an eighth of each at most, and no picture is late for it. It is seen as soon as its shape is there, gets its baked shade some frames later, and is then the same to the bit as from `build_text` and `finish`. `k.batch.remove(id)` stops the work for one that nobody wants any more. With a last argument, such as 16 corners, `k.models.hulls(k.batch, id)` gives the solids for its body.
- `engine/live` has the same for games without a kit, `model.Making` makes a model step by step, and `par.Later` with `par.Share` spreads any long work over frames: one share of a frame for all of it, `k.spare` in a kit. All of it works in a browser with one thread.
- `gfx.Batch.reserve` and `fill`: a number for a model that comes later.

### Faster
- `Stage.build` during play no longer stops the game: it makes the model over several frames. In a browser with one thread the longest frame of a game that thinks up swords and creatures falls from about 175 ms to between 12 and 24. Before the first picture, without a window, in films and for tools it makes it at once, as before.
- A recipe that a scene is given while it is edited does not wait for its shade any more: its shape and body stand there at once, its shade comes in the frames after.

### Fixed
- A blob with small cells could come out too large, with surfaces inside that nobody sees: `mushroom_house` with half its `cell` by 1.5 %. All library recipes and all recipes of the starters keep their shape to the bit at the cells they have.
- `tree_stump` in the library: its bark runs up the trunk, not sideways round it.
