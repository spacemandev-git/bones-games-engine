# Space looks: what was there, and the words proposed

Working notes of the branch. This folder goes before the branch is joined.

## What was there

1. `sky`: the sky over one Earth-like place, seen from the ground: air, clouds, a moon disc, about 9000 stars, a milky way. No space, no planet, the sun gives light only above the horizon.
2. `sky look=night|moonlit|stars …` in scenes: that sky by name. Nothing for a scene in orbit.
3. `globe`: one Earth to land on, from orbit to the ground. Rich and heavy (3.8 ms from orbit by its README), one kind of world, no words in scenes.
4. `terrain`: land under one's feet, not a ball.
5. `gfx.Sky`: any WGSL background, captured for reflections and ambient light. This is what a nebula needs, and it is used as it is.
6. `gfx.Batch`: instancing, levels and shadows. This is what a belt needs.
7. `vfx`: sparks and smoke, no nebula one can see from everywhere.
8. Until now a planet in a game was a `ball` with a flat colour in front of a black sky.
9. Missing: other kinds of worlds, moons, rings, belts, nebulae, air seen from outside, eclipses, a sun from below.
10. So there is a new package, `engine/space`; everything else is used, not copied.

## Words proposed

```
entity system
  sun azimuth=60 height=15
  stars milky_way
  nebula #8c1c3c #3c78a0 dense=0.5
  planet earthlike seed=4 at=0,0,-900 radius=300 clouds=0.5 air #6fa8ff night_lights
  moon rock craters at=500,80,-700 radius=60
entity giant
  planet gas bands=9 storm at=-4000,300,-9000 radius=2000
  rings inner=1.35 outer=2.3
  asteroids belt n=400 radius=5200 wide=900
```

Kinds: `earthlike ocean desert rock ice lava gas toxic`. Also understood: earth, mars, moon, jupiter, saturn, venus and other names a writer would try.
A field that is only on or off may stand alone (`storm`, `craters`, `night_lights`, `milky_way`), and a colour behind a word belongs to that word (`air #6fa8ff`).

From Blood: `space.Planet { kind: .Gas, seed: 4, at, radius: 300.0, storm: 1.0 }`, and `k.space("…")` with the words above.

## First pictures

![first](first.jpg)

## Second pictures

![second](second.jpg)
