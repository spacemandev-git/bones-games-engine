### Faster
- `vfx`: 64 particles at a time find out which lamps reach them, and each asks only those, no longer every lamp of the scene: 0.02 instead of 0.10 to 0.16 ms in `show_worlds` with its 144 lamps (RTX 5090). The pictures are the same.
- `gfx`: the light meter and the local exposure of `Post` take 0.04 instead of 0.10 ms (`show_worlds`, 1920x1080, RTX 5090). The pictures are the same.
