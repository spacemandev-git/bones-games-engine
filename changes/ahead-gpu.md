### Faster
- On Apple GPUs a frame no longer waits until the one before is quite finished: what its last passes read (`gfx` look, `ui`) travels with the frame. `rhi.Relay` does the same for passes of your own.
- `gfx.Post.weighed`, with `bones_weigh` in the scene's shaders: the fine edges before a bright sky without writing all samples to memory first. `Frame.skip_late` leaves out a mean that nobody reads.
- `gfx`: exposure is metered only while it follows the picture or has some way to go, local exposure only where it is on, and lights are sorted into cells only while there are any.
- In a browser the GPU timers run now and then, once a second while a frame costs the same, instead of in every frame: a frame with timers cannot overlap with the one before it, which took half a millisecond of four in `show_isle` (M4).
- `gfx.shared_corners` finds the corners that the triangles of a shape of your own share, for the picture and, where far fewer count, for shadows.
- `show_isle`: a fifth less for the graphics card with the same picture (see its README); its shaders carry snow and northern lights only once a mod asks for them.
