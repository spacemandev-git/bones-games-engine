### Changed
- `phys`: things rest where they touch, no longer 2 mm inside each other, and contacts settle faster. Every simulation goes other ways than in 0.8: record replays, ghosts and expected hashes anew, and let all players of a room have the same version. If a game's rules ask for exact heights of what rests, look at them again.
- `phys`: bodies now gain speed and move by fours, and each length in it is rounded once less than before. So every simulation ends with other last digits than before (`phys_bench hash 3000`: 9888975918775647997, was 9053350508233135548), the same ones everywhere: natively, in a browser, with any number of threads. Heaps, towers, ragdolls and cars are as steady as before, in 278 numbers judged over 288 runs. Where a ray or a sweep meets two things at the very same distance, another of the two may be named.

### Faster
- `phys` in a browser on one thread: a rain of 1,500 mixed shapes and heaps take at least a third less time, 2,000 hulls half, rays into a crowded scene a fifth less. Part of it: whole records are no longer copied only to be read, for each copy is a call out of the compiled code there.
- `phys`: `ray_all` and `sweep_all` no longer copy the trees they search.
- Browser builds with threads: a job of a single piece wakes nobody, so small worlds no longer pay for helpers.
- `phys`: a tick takes a quarter to a half less time than in 0.8: 5,000 bodies in a heap 6.4 ms instead of 10.7 on one thread and 2.6 instead of 4.0 on four, 160 ragdolls 1.7 instead of 2.3, a drum of tumbling things half.
- `phys`: cars on a mesh take half the time, and now share it among threads.
- Browser builds with threads: the solver no longer pays for atomic access that it does not need, and helpers stay awake where another job follows at once. Those that are awake share jobs from 0.01 ms of work on, no longer only from 0.03: with four threads 100 ragdolls take about a tenth less time, fast bullets a sixth in Chrome.

### Fixed
- `phys`: great pyramids and walls no longer sway for ever after some ways to set them down.
- `phys`: a chain with 1,000 times the weight of a link at its end opened by 0.9 m; now 0.14.
- `phys`: the wheels of a driving car sank up to 5 mm into the road and pushed its axles out of place.
- `phys`: a ball on a mesh or a height field rolled up to 7 % further than its spin allows, floated and hopped by up to 3 mm at the seams of triangles, and on hills lost up to 70 % of its energy in 2.5 seconds. Now it rolls as on a box. Games with balls or ball wheels on such ground: they roll further, so look at their speeds again.
