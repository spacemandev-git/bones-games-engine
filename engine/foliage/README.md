# foliage

Plants grown from recipes, scattered by rule, and drawn by the million; grass and wildflowers grown on the GPU round
the camera. No asset files: meshes, leaf and bark pictures and impostors are all made at start. The same seed gives the
same plants everywhere.

```blood
let recipes = [foliage.oak(), foliage.Recipe { seed: 7, height: 14.0, ..foliage.birch() }, foliage.fern()]
let plan = foliage.Planting { seed: 3, kinds: [r.kind() for r in recipes], rules: [
    foliage.Rule { species: [foliage.Share { species: 0, weight: 1.0 }, foliage.Share { species: 1, weight: 0.5 }], spacing: 5.0 }
    foliage.Rule { species: [foliage.Share { species: 2, weight: 1.0 }], spacing: 0.9, near: 0, near_max: 6.0 }
], clearings: [foliage.Clearing { x: 0.0, z: 0.0, radius: 30.0 }] }
let scatter = foliage.Scatter.new(move plan, land)              // plan.problem(land) says what is wrong, "" if nothing
let forest = foliage.Forest.new(frame, recipes, foliage.ForestDesc {})
forest.place(mut scatter)
let turf = foliage.Turf.new(frame, land, foliage.TurfDesc {}) { x, z => (1.0, scatter.cover_at(x, z), 0.0, 1.0) }  // grass, crowns, bare, flowers
let grass = foliage.Grass.new(frame, turf, foliage.GrassDesc {})

// Each frame, after Frame.begin:
forest.sync(mut scatter); turf.upload(frame); grass.upload(frame, land, [ball])   // ball: xyz, radius
forest.compute(frame, mut c); grass.compute(frame, turf, mut c)
forest.cast(mut c, k)                                           // in shadow pass k
forest.draw(mut c); grass.draw(turf, mut c); turf.draw(mut c)   // in the opaque pass, ground last

scatter.trunks(x, z, 3.0)    // capsules for physics, each with its plant's id
scatter.remove(id); scatter.erase(x, z, 5.0); scatter.paint(land, 0, x, z, 5.0, 0.8); scatter.add(0, pos, yaw, 1.0)
```

Shaped plants of your own: fill `Plant.lods` and `textures` and hand them to `Forest.of_plants(frame, plants, desc)`.
`forest.push([ball])` (xyz, radius; at most 8) presses stems and leaves aside where somebody walks, `forest.open_view(eye,
to, radius)` leaves out what hides a figure from the camera, and `Recipe.gloss` 0..1 makes leaves waxy or wet.

Presets: oak, birch, pine, spruce, palm, willow, cherry, dead_tree, bush, fern, reeds, flowers. `WIND` (`fw_*`) and
`TURF` (`turf_*`) are WGSL other packages may use, so cloth or water can feel the same gusts.
Pictures: `games/foliage_demo`, `SCENE=meadow|forest|aerial|nursery`.

## Numbers

M4, 1920x1080, release. The GPU and CPU were shared with many other builds (load 20-40), so these are the least seen
over the last few builds and may still be too high. **The 16 ms goal is not shown to be met.**

| | meadow, 162k plants | forest, 161k | aerial, 1.14M |
|---|---|---|---|
| scatter / upload, CPU ms | 72 / 8 | 80 / 8 | 435 / 265 |
| cull, GPU ms (timer 10) | 0.03 | 0.03 | 0.34 |
| grass growth, GPU ms (timer 11) | 0.48 | 0.44 | - |
| whole opaque pass, GPU ms (timer 1) | 16 | 18 | 28 |
| whole demo frame, CPU ms | 2.9 | 2.8 | 2.3 |

Of the meadow's opaque time about 3 ms is ground. Shadow passes have no timer of their own and overlap the opaque one;
without tree shadows it fell to 11-13 ms. Quartering the pixels hardly helps: the cost is in the vertices. Growing and
baking 7 species takes 0.2 s at best, the ground mask 0.3 s. Blades use 20 MB of GPU memory.

## Limits

- 32 species; 15 rules (the sixteenth id range is for `add`); 8 grasses, 8 flowers, 32 movers.
- Grass casts no shadow and springs back at once when a mover leaves. Bushes and flowers under 3 m cast only nearby.
- The `Turf` mask is made once: ground does not change colour where plants are later erased or painted.
- `sync` appends; a scene that keeps adding more than `ForestDesc.spare` plants pays for a full upload now and then.
- Impostors are 128 px a view: up close (`ForestDesc.detail` under 0.5) they look soft.
- Trunks are capsules without branches. No seasons, growth over time, or breaking.

## Papers

Weber and Penn 1995 (branching); Vogel 1979 (golden angle); Worley 1996 (clumps, bark); Wei 2008 (parallel blue
noise); Morton 1966 (chunk order); Cook et al. 2007 (stochastic thinning); Engelhardt and Dachsbacher 2008 (octahedral
impostors); Mikkelsen 2010 (normal maps without tangents).
