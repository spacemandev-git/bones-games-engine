# worlds.Endless: a land without an end

How it is used, how it works, what it costs. What `Chart` does is in [README.md](README.md).

```blood
let rules = worlds.Rules {
    height: worlds.hills()                                       // peaks, fens, moors, mesas, or waves of your own
    things: [worlds.Thing { name: "oak", model: oak, solids: [worlds.trunk(0.35, 5.0)] }, worlds.Thing { name: "fern", model: fern }, worlds.Thing { name: "hut", model: hut, room: 5.0 }]
    plants: [worlds.Plant { thing: "oak", tall: true, high: 70.0 }, worlds.Plant { thing: "fern", woods: 1.0 }]
    places: [worlds.PlaceRule { name: "village", radius: 26.0, seat: true, parts: [worlds.Part { thing: "hut", least: 5, most: 8, near: 16.0, yaw: 3.14 }] }]
    regions: [worlds.Region { name: "hills" }, worlds.Region { name: "mountains", height: worlds.peaks(), woods: 1.5 }]
}
let w = worlds.Endless.new(seed.Seed.new(7), rules)              // rules.problem() says what is wrong, "" if nothing

w.follow(mut k.batch, eye, mut k.spare)                          // once a frame. par.Share.whole() before the first picture
if w.meadow(eye) is .Some(m) { k.grows(m.land, m.look, "meadow") }   // grass near the eye, in the colours of the land
foot.follow(mut w, mut world, [hero.pos])                        // worlds.Footing: ground, trunks and houses for phys, before the characters step
ways.follow(w, hero.pos, mut k.spare)                            // worlds.Ways: ways.mesh is a nav.Mesh that goes along; crowds and paths as ever

w.dig(x, z, 3.0, -1.0); w.fell(x, z, 4.0)                        // seen a few frames later, everywhere at once
let saved = w.log.text(); w.load(saved)                          // only what players changed
w.height(x, z); w.spot(x, z); w.country(x, z)                    // ground; metres to road and place; name of the region
w.nearest(x, z, "village", 12); w.roads_from(site)               // where to go, and along what
w.chart(x, z, 800.0)                                             // a piece as a Chart: water, slopes, claims, roads
w.attend([a, b], mut share, now); w.follow_all(mut batch, [a, b], mut share)   // without a card, for a server; for several who look
```

Rules are plain data: a game in a browser can keep them, and `Rules.mark` is one number for all that decides where something is.

**How it works.** `layers.blood` has the table: regions and bare land, then the best ground of every cell of 360 m, the seats of regions, places, trails between neighbouring cells, great roads between neighbouring regions, roads, ground, and last plants and furniture. A layer reads only lower ones, from a distance that is known, so everything comes out the same in any order and from any side, also a road over kilometres. What is far away is forgotten and made again. Ground comes in tiles of 64 m to 1 km. A tile is made when the eye is a third farther off than where it will be seen, so that no coarse land shows. A job is cut into steps of 0.1 to 0.4 ms, and `follow` stops at `slice` (1.8 ms) or when the frame's `Share` is spent.

**Changes.** The log is text with whole numbers: `cut` a plant's cell and place, `dig` middle, radius and depth. A save from other rules, or from an engine that makes another land (`MAKER`), keeps all of it: holes stay where they are, and where a tree was felled nothing tall grows. Broken or hostile text is refused in a sentence.

## Numbers

`games/show_endless`, three walks of ten minutes at 6 m/s with seeds 1, 2 and 3: 1.8 km out and the same way back, four to ten trees felled and ten holes and heaps on the way, somebody walking behind. A desktop with an arm64 chip (20 cores, Linux, 90 to 100 % busy with other work), one thread. "Own" leaves out the time that Linux let the thread stand in line for a processor.

| ms a frame, 36,000 frames each | 1 in 100 | 1 in 1,000 | worst |
|---|---|---|---|
| land, own | 1.61 to 1.65 | 1.70 to 1.72 | 1.99 to 2.10 |
| land, by the clock | 1.63 to 1.66 | 1.76 to 2.63 | 5.9 to 15 |
| `Ways`, own | 0.92 to 0.93 | 1.00 to 1.04 | 1.31 to 1.36 |
| body, `Footing` and the one behind, by the clock | 0.21 to 0.27 | 2.1 to 2.3 | 5.6 to 9.3 |

- In most frames there is nothing to make: the middle is 0.0 for the land and 0.04 to 0.06 for the bodies.
- No frame had coarse land in place of fine, also at 12 m/s; no tick had the body below the ground; no ground had to be made in haste.
- 183 to 216 tiles and plantings came back after they had been forgotten, and all were what they had been.
- Kept: 610 to 660 pieces, 157 to 204 tiles in sight, 6,100 to 24,600 plants. The whole program takes 380 to 420 MB and does not grow after the second minute.
- Beginning: 0.53 to 0.62 s for all in sight, 0.03 to 0.05 s for `Ways`. The call of `dig` or `fell`: 0.06 ms, at worst 0.13. A save with 14 to 20 changes: 310 to 470 bytes.
- Size of a game in the browser: 4.48 MB with the land, 4.16 without; packed 1,736 KB and 1,615, so 121 KB for it.
- `games/same`: one hash natively with 1, 3 and all threads, as wasm, saved half way and rolled back.

**Digging under somebody.** Earth that is heaped comes up 18 m a second for `phys`, and carries crates, heroes and whoever follows by `nav`; one sees it at once. A hole lets them fall. Whoever ends on a side too steep for `nav` slides to the nearest ground where one can walk, up to 24 m off.

**Steep land.** A `phys.Character` keeps its feet on slopes up to 48.7 degrees (`max_slope: 0.85`), slides down what is steeper, and cannot come back up that way. `Ways.bake()` walks up to 45.8 (`slope: 0.8`). So a hero on a mountainside can stand
where no follower can: `Crowd.place(mesh, id, hero.pos)` looks 2 m far and finds nothing. Set it down at `mesh.nearest(hero.pos, 25.0).pos` instead. In walks of ten minutes over nine seeds this was the only reason for a follower without ground, for up to 86 s.
And let nobody who has slid down go home by the way he came: ask `nav` for one.

## Two players far apart

`follow_all` and `attend` take several eyes: pieces are made and kept round each, those they share once. Two who are more than 6 km apart cost twice the memory and twice the work; the slice stays, so each gets new land half as fast. Bodies: `Footing.follow` takes all walkers. `nav`: one `Ways` for each. Over a net only the seed and the log need to go, and then each change as one line; the land itself never. Who changes the same spot at the same time must be put in one order by the host, for digs add up.

## Limits

- Positions are 32-bit floats: a millimetre at 16 km from the middle, 8 mm at 100 km. Farther out things begin to tremble. Moving the middle along is not done.
- One height for each place: no caves and no overhangs. All water lies at one height, so there are no waterfalls; draw the water yourself at y = 0.
- A road that finds no way with 33 % climb, 13 m of cutting and bridges of 64 m is not built; about four in ten neighbouring seats have none.
- Tiles from 1 km on show no roads and places. Places and tall plants end at `tall_sight`; beyond, ground wears the colour of crowns.
- Grass reaches 60 m. `Ways` is a square of up to 400 m; whoever is outside of it stands still.
- Rules have no functions of your own. A new form of ground is a new `Form`.
- `chart` is for reading: what other makers do on it does not change the land.
- `foliage.Woods` plants closer and draws from the card's own lists; `Endless` keeps its own planting, whose models are things in the `Batch`. Both can stand on one land.

## Where ideas come from

Layers with margins: Johansen's LayerProcGen (2023), read as a description, no code. Places by jittered cells: Worley 1996. Rivers along the zero lines of noise: Perlin's noise as used by many. Ways: Dijkstra 1959 over lanes, prices in the manner of Galin et al. 2010. Tiles that halve: Ulrich's chunked level of detail, 2002. The first version was the trial `games/trial_endless`.
