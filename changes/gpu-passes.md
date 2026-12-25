### Added
- `gfx.Frame.grade` also fits soft shadow edges, occlusion and edges before the sky to a tier (`Post.soft_sun`, `ao_step`, `fine_edges`, `shadow_rest`), and `kit.Country.grades` the mirrors in the water.

### Faster
- Surfaces under `gi` find their bounce light with six reads of the screen textures instead of eight: 0.6 to 0.9 ms of `village` and `show_ruins` (M4, 1920x1080).
- The ground under `foliage` works out its relief from the slope of its noise instead of from three looks: 0.3 ms of a meadow (M4, 1920x1080).
- `terrain` finds mip levels and shifts of its materials once for a pixel, not once for every read: 0.1 ms.
- A sky that eases on spreads its reflections over three frames: 0.1 ms in a typical one, where every third took 0.8 (M4).
- Sun shadows leave out half of their search where the first looks agree: 1 ms of `show_jungle`. `Post.soft_sun: false` leaves out all of it, 2.2 ms there, and `Post.shadow_rest` keeps the farther shadow maps for longer (M4, 1920x1080).
- Pictures drawn at a `Post.scale` below 1 are enlarged with fewer reads, four in calm places and twelve elsewhere: 1.94 → 0.48 ms (M4, 1920x1080).
- `Post.fine_edges: false` lets the GPU average the samples of a pixel itself, which saves an Apple GPU 0.5 to 0.7 ms at 1920x1080. The last pass of the scene no longer writes back depth that nobody reads.
- Occlusion is looked for once in 3 x 3 pixels instead of 2 x 2 in pictures of 1600 lines or more, whose pixels are small: 1 to 2 ms at 3024x1964 (M4). `Post.ao_step` sets it.
- Shaders have the code for bounce light only once a game attaches a volume of `gi`. Chrome on an M4 paid for it in every lit pixel: `show_beacons` 18.5 → 14.1 ms a frame, `start_third` 13.6 → 11.8, `starter` 13.2 → 11.8 (1920x1080). `rhi.part(name)` does the same for parts of your own shaders.
