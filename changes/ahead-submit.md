### Faster
- `vfx`: 64 particles at a time find out which lamps reach them, and each asks only those, no longer every lamp of the scene: 0.02 instead of 0.10 to 0.16 ms in `show_worlds` with its 144 lamps (RTX 5090). The pictures are the same.
- `gfx`: the light meter and the local exposure of `Post` take 0.04 instead of 0.10 ms (`show_worlds`, 1920x1080, RTX 5090). The pictures are the same.
- In a browser the picture is drawn into the canvas itself, no longer into a texture that is then copied: 0.01 ms of an RTX 5090 at 1920x1080, 0.02 at 3840x2160, more where memory is slow. Games that begin a frame by clearing `rhi.SCREEN` have it, and those made with `gfx`, `sprite` or `kit` do so by themselves.
- In Chrome on Linux and Android the canvas has the order of colours the browser wants, which saves it another copy of every picture. `BGRA8` stays blue first for a game that reads or writes such a texture.
- `sprite`: the glow of a 2D picture is worked out in one compute pass instead of seven drawn ones, half the time on an RTX 5090, and not at all where `Sky.bloom` is 0.
- In a browser, passes that follow each other on the same picture without clearing it are one pass for the graphics card, such as the interface after the scene. Measuring (`BONES_PROFILE=1`) still shows each.
