### Changed
- `phys`: things rest where they touch, no longer 2 mm inside each other, and contacts settle faster. Every simulation goes other ways than in 0.8: record replays, ghosts and expected hashes anew, and let all players of a room have the same version. If a game's rules ask for exact heights of what rests, look at them again.

### Faster
- `phys`: a tick takes a quarter to a half less time than in 0.8: 5,000 bodies in a heap 6.4 ms instead of 10.7 on one thread and 2.6 instead of 4.0 on four, 160 ragdolls 1.7 instead of 2.3, a drum of tumbling things half.
- `phys`: cars on a mesh take half the time, and now share it among threads.
- Browser builds with threads: the solver no longer pays for atomic access that it does not need, and helpers stay awake where another job follows at once.

### Fixed
- `phys`: great pyramids and walls no longer sway for ever after some ways to set them down.
- `phys`: a chain with 1,000 times the weight of a link at its end opened by 0.9 m; now 0.14.
- `phys`: the wheels of a driving car sank up to 5 mm into the road and pushed its axles out of place.
- `phys`: a ball on a mesh or a height field rolled up to 7 % further than its spin allows, floated and hopped by up to 3 mm at the seams of triangles, and on hills lost up to 70 % of its energy in 2.5 seconds. Now it rolls as on a box. Games with balls or ball wheels on such ground: they roll further, so look at their speeds again.
