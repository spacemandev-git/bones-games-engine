# live

Models that a game thinks up while it runs: a sword for every chest, creatures, houses. Building, shading and finishing one takes 5 to 200 ms, which is a stop everybody sees. Here it is done a little in each
frame. `kit` and `stage` have this inside: `k.model(recipe, settings)` and `Stage.build` are all a game needs. Without them:

```blood
let l = live.Models {}                                        // once, beside the gfx.Batch
let id = l.ask(mut batch, mut share, model.Making.of(RECIPE, "size=2", [], model.Bake { ao_rays: 12, texture: 128 }))

share.begin(2.0)                                              // each frame: a par.Share, the milliseconds for all work that can wait
batch.clear()
l.turn(mut batch, mut share)                                  // before anything is pushed
batch.push(id, place)                                         // from the first frame on, whatever there is of it yet
batch.remove(id)                                              // nobody wants it any more: no more work is done for it
```

**What one sees**: nothing until the shape is there, which for most recipes is the same frame; then the model with its colours and textures, but without the shade in corners and gaps; some frames later the finished
one. The number stays, and with it all that was placed. `model.Making.of(…, 32)` makes hulls too, for a body: `l.hulls(batch, id)` gives them once, soon after the shape.

**The same bits**: a model is made in the same steps whether they are taken in a row or over many frames, with one thread or with ten. Only when it is there depends on the clock, so rules must not ask for that:
what they need (sizes, bodies) comes from numbers of your own, or build the parts with `model.build_text`, take their bounds and hulls, and hand them over with `model.Making.kit(parts, bake)`.

**All at once**: with `par.Share.whole()` the model is finished when `ask` returns. `kit` and `stage` do so before the first picture, without a window, in films and while a tool plays.

A mistake in a recipe is named in the log, and a grey box stands in, or what `Models.new(model)` was given.

## Limits
- The parts of a recipe are placed in one step, a millisecond or two for most. Its blobs are made in many small ones and each costly cut in one of its own, but
  after each of them the lines are gone through once more. What makes this step long: hundreds of parts, and dozens of lines that ask a finely divided part
  for a place on it, as `on=top.surface(…)` does. Such a recipe is better made before the game begins.
- The first model with a new kind of surface (glass, skin) still makes the graphics card compile a shader.
- A model that is first shown is uploaded twice: once without its shade.
