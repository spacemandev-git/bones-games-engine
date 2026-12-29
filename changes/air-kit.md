### Changed
- Nothing grows by itself on ground in space: a scene with `sky look=space` or `look=airless`, or with stars, a planet or asteroids in it, has grass and small stones only where it says `cover`.

### Added
- Scenes: `sky look=airless weight=0.165` makes a moon of a scene: a black sky with its stars and planets, hard shadows, no haze, dust in arcs, slow falls, and people who lope. `air=` and `weight=` also stand alone, for a world with thin air or a heavy one. Without them everything stays as it was.
- `games/show_moon`: a walk over craters under stars and a planet.
- `k.space("sky look=airless weight=0.165")` gives air and weight, too: to effects and to a `Level` by itself, to a world of your own by `k.nature.gravity()`.
- `bones new --empty --idea "a walk on the moon"` begins under a black sky, light on one's feet and on bare grey ground, and the plan of such an idea names `craters`. The words "the moon" for a land give the same picture as before.
