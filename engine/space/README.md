# space

Planets, moons, rings, asteroids, nebulae and stars for games among them, from a few words. Nothing is downloaded: every world is computed on the graphics card from its seed, and the same words are the same world on every machine.

In a scene, or by `k.space("…")` with the same lines:

```
entity heavens
  sun azimuth=118 height=14                    # from wherever it stands, also from below: nothing has a horizon here
  stars milky_way                              # different in size and colour; many=2 for more
  nebula #a8506a #5a98b8 dense=0.5             # thin gas, gas near young stars; dark dust drifts in front
entity home at=0,0,-900
  planet earthlike seed=4 radius=300 clouds=0.5 air #6fa8ff night_lights
  asteroids belt n=400                         # round the planet; `asteroids field` is a cloud to fly through
entity luna at=0,0,-900
  moon craters radius=60 orbit=700             # goes round the place of its entity
entity giant at=4000,300,-9000
  planet gas bands=9 storm radius=2400 tilt=20
  rings inner=1.35 outer=2.3                   # in radii of the planet
```

Kinds: `earthlike ocean desert rock ice lava gas toxic`, and ready ones by name: `earth mars mercury venus jupiter saturn uranus neptune moon`. A word that is on or off stands alone (`storm`, `craters`, `cracks`, `night_lights`), a colour behind a word belongs to it (`air #6fa8ff`), a number needs `=`. What is left out is as the kind has it. `tools/bones api --find planet` lists all fields; a wrong word is refused with the right one.

```blood
/// The planet goes where the game wants it, and the ship is told what it hits.
fn fly(mut k: kit.Kit, ship: math.Vec3) -> bool {
    let c = k.cosmos[0]
    c.space.move_to(0, math.Vec3.new(0.0, 0.0, -900.0))
    if c.space.planet(0) is .Some(p) { if p.at.distance(ship) < p.radius { return true } }
    for b in c.belts { for i in 0..b.n { let s = b.stone(i, k.sky_time + k.app.time); if s.at.distance(ship) < s.radius { return true } } }
    false
}
```

`change` gives a world other words while the game runs: its new face is made aside and comes when it is ready. `k.leave_space()` goes back to the ground.

**Without `kit`**: `let s = space.Space.new(frame)`, `s.add(space.Planet { kind: .Gas, radius: 300.0, storm: 1.0 })`, `s.set_sky(space.Backdrop { nebula: 0.5 })`; every picture `s.update(mut frame, mut c, time, eye, fov, lines)` before the passes and `s.draw(mut c)` at the end of the opaque pass, with `gfx.Environment { open: true, .. }`. Asteroids are `space.Belt` and `space.Stones` in a `gfx.Batch`.

**Ground without air.** `sky look=airless weight=0.165` in a scene, or among the words of `k.space`, is the Moon: a black sky, hard shadows, dust in arcs, slow falls, people who lope. `air=` and `weight=` stand alone too, for thin air or a heavy world. In code `geo.Nature { air: 0.0, weight: 0.165 }` goes to `Vfx.live_in`, `anim.Walker.weight` and, as `nature.gravity()`, to a `phys.World`; `space.Backdrop.fill` lights the shade. In space nothing grows on the ground unless the scene says `cover`. `games/show_moon` is a walk there.

**How it is made.** Land, craters, bands and clouds go once into two cubes per world, a face a picture, in the size it has on the screen: finer when one comes near. Air, sea, shine, shadows of clouds, rings and moons, and the last detail close up are worked out for every pixel. The nebula is marched once into a cube, a piece per picture, and lights ships and rocks. Until something is ready a coarser one is shown. In WebGL2, where a shader can take seconds to make, they are made beside the game, the largest world first; until then each world is a plain ball in its colour, with its day, its night and its rim of air. Where a picture has to be exact, all is made before it: `kit` does so without a window, in films and while a tool plays (`Space.at_once`).

**What it costs.** Measured on an RTX 5080 (Windows, native, 1920x1080, the middle of 400 pictures, three rounds). Low is measured as a game draws it, with 1536x864 pixels enlarged to the window:

| The opaque pass, ms | High | Low |
| --- | --- | --- |
| only stars and the band of the galaxy | 0.05 | 0.03 |
| a planet with air, clouds, night lights and rings, whole in view | 0.26 | 0.16 |
| the same, filling the screen | 0.44 | 0.26 |
| a gas planet with rings | 0.21 | 0.13 |
| two worlds and a nebula | 0.24 | 0.14 |

Making a sky with a nebula and one world takes 34 pictures, 0.6 s at 60 a second. The dearest of them keeps the card busy for 3.0 ms on High and 1.2 ms on Low, all else in the picture included. Slower cards were **not** measured. The first start of the game `show_space` in Chrome, with no shader kept: the first picture after 1.4 s with WebGPU, smooth after 2.8 s; with WebGL2 after 2.2 s, and then the worlds come one by one until about 13 s, with stops of up to 1.1 s on the way. A second visit: 0.6 s both ways. A game that names a word of space downloads 54 kB more with gzip, 37 kB with Brotli; the others leave the part out.

**Limits.** One cannot land: coming near ends where a world fills the screen; for the way down to a doorway there is [globe](../globe/README.md). Nothing stops a ship by itself. There is one sun. Worlds shade each other, the four nearest of each; ships and asteroids throw no shadow on them.

Try it: `tools/bones run recipes` with the recipe `homeworld`, or the game [`show_space`](https://github.com/spacemandev-git/bones-games-engine/tree/v0.9.0/games/show_space) of 0.9.0.
