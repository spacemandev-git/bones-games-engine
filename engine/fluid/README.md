# fluid

Simulated matter on the GPU, WebGPU limits only: liquids and grains (`Liquid`), smoke and fire (`Gas`), fur and hair
(`Strands`). All three feel the same `Solids` and `Collider`s, are lit by gfx and sort correctly with the scene.

```
let solids = fluid.Solids.new(.Some(heights), [ring_mesh])      // or Solids.none()
let pool = fluid.Liquid.new(frame, solids, fluid.LiquidDesc { matter: fluid.Matter.honey(), cell: 0.02, fills: [..] })
pool.emitters = [fluid.Source { pos, size, vel, rate: 0.005 }]  // drains the same way
let _ = pool.tick(solids, colliders)                            // per 60 Hz tick; skip it to pause
frame.begin(.., pool.lights()); pool.upload(frame); pool.compute(frame, mut cmd)
pool.cast(mut cmd)       // in the shadow passes
pool.draw(mut cmd)       // in the opaque pass
pool.draw_late(mut cmd)  // in the late pass
let m = pool.mesh()      // the matter as a mesh, for a file or a frozen splash
pool.push(i)             // force and torque on collider i, a few frames old
```

`Gas` works the same (no `cast` or `draw`; `lights()` is the fire). `Strands.new(frame, solids, desc, mesh) { pos, normal =>
length }` grows on a mesh, skinned or not; `place(joint, matrix)` moves it. `problem()` says in words what is wrong with a
description. `to_text()` and `parse()` turn descriptions into lines such as `matter honey`, `cell 0.02`,
`fill box at 0 1 0 size .2 .2 .2`. `Quality` scales cells, iterations and strand counts.
Materials: water, honey, mud, lava, slime, sand, snow, or any `Matter` with your own fields.

## Liquid that runs down a mesh

`Coat` pours a thick liquid over an upright mesh: caps on the upper sides, streams that join, drops that hang, stretch and
fall, pools and stains below. See it on the letters of `site/scene/meadow`.

```
let coat = fluid.Coat.new(frame, model, place, heights, fluid.CoatDesc {})   // blood; set the colours for paint, honey, slime
coat.tick()                     // per 60 Hz step
coat.upload(); coat.compute(mut cmd)
coat.draw_first(mut cmd)        // in the opaque pass, before the mesh, which is then not lit where the liquid hides it
coat.draw(mut cmd)              // after the mesh: soft edges and drops; draw_pools(mut cmd) after the ground
coat.draw_late(mut cmd)         // in the late pass: stains on grass and whatever stands near a pool
```

It keeps two height maps, seen along z from the front and from behind, so the mesh must stand still, and parts hidden from
both sides stay dry. `cell` sets how fine it is, `pour` and `most` how much, `warm` how long it has run when first seen, and `fine_drops`
is for drops that fill the picture.
A cell of the map takes 16 bytes on the GPU and 10 in memory: together 10 MB on 38 m of letters at 3.4 cm, 2.5 MB at 6.8 cm.
The same letters at 1920x1080, near enough to fill the view: drawing takes 1.0 to 1.2 ms on an M4 and 0.3 ms on an M4 Max (what
the opaque pass takes longer with it than without, lower quartile of 225 frames each, other programs running).

## Numbers

Apple M4 Max, 1920x1080, [`fluid_demo`](https://github.com/spacemandev-git/bones-games-engine/tree/v0.4.0/games/fluid_demo) of v0.4.0 (`SCENE=dam` ...), GPU ms, least of several runs with other programs on the machine. A plain M4
needs three to four times as much. "Surface" is the depth image and its smoothing; "draw" the gfx pass the matter is shaded in, with
everything else in the scene.

| scene | size | simulate | surface | draw |
|---|---|---|---|---|
| dam, high (the default) | 257k particles | 2.3 calm, 3.5 while it splashes | 0.6 | 0.8 to 1.6 |
| sand / snow | 106k+ / 260k | 1.2 / 1.8 | 0.5 / 1.0 | 1.7 / 2.7 |

Splashing costs more than calm water: thin sheets fill twice as many blocks of the grid. `Quality` low has 61k particles, medium 132k, ultra 410k.
Measured earlier on a busy plain M4: honey, mud and lava 4 to 9 ms with their surface, gas 3.8 to 4.3, fur 1.2 and hair 0.6 to simulate.

CPU: 0.05 to 0.6 ms for the demo's whole frame.

## Limits

- Without WebGPU nothing of it is drawn, and the log says so once. Rules must not wait for it.
- One material per volume, and volumes do not mix. Matter leaves at the edge of its box. Gas grids are bounded, not sparse.
- 8 emitters, 4 drains, 24 colliders, 8 signed-distance meshes of 40^3; 4 ticks per frame. Colliders thinner than two cells leak.
- Films thinner than a cell break up. Each liquid volume keeps screen-sized textures. The surface is an image;
  `mesh()` makes a mesh of it on the CPU, natively only and too slowly for every frame.
- Clear liquids cast no shadow; their light patterns are drawn, not traced. Volumes that overlap on screen are not sorted.
- Same ticks, same result, on one machine. `push` and `lights` arrive late by an amount that varies, so whatever you move with
  them is not repeatable. Damp it: the demo's crates show how. Without a window, wait for the GPU or they lag by many frames.
- Forces miss the half cell the grid cuts off; for spheres, boxes and capsules this is corrected (a ball 3.6 cells in
  radius gets 93% of its true lift), for meshes not.

## Papers

Liquids: Zhu and Bridson 2005; Batty and Bridson 2008; Narain et al. 2010 (one-sided density constraint); Jiang et al. 2015
(APIC); Hu et al. 2018 (MLS-MPM); solver after Beck and Teboulle 2009, O'Donoghue and Candes 2015. Surface: Yu and Turk 2013;
Truong and Yuksel 2018; Ihmsen et al. 2012. Gas: Stam 1999; Fedkiw et al. 2001; Selle et al. 2008; Wyman et al. 2013; Wrenninge
et al. 2013. Strands: Marschner et al. 2003; Petrovic et al. 2005; Han and Harada 2012; Mueller et al. 2012; Karis 2016.
Signed distances: Jacobson et al. 2013.
