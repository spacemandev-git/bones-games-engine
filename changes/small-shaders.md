### Faster
- In a browser each pipeline gets only the part of its shader that it reaches: 1.25 MB of text instead of 2.55 in dogfight. All its pipelines are ready 3 to 6% sooner in Chrome on Linux; the first picture hardly gains by this alone. Lines and columns in messages stay your own. A mistake in a function that nothing calls is now told natively and by `rhi.try_shader`, not in the browser.
- In a browser equal pipelines are made once. A game with two `vfx.Vfx` made two dozen of them twice.
