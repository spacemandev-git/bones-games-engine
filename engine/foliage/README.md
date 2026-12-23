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
                                                                // or in steps: Planter.new, step(land) until true, finish(land)
let forest = foliage.Forest.new(frame, recipes, foliage.ForestDesc {})
forest.place(mut scatter)
let turf = foliage.Turf.new(frame, land, foliage.TurfDesc {}) { x, z => (1.0, scatter.cover_at(x, z), 0.0, 1.0) }  // grass, crowns, bare, flowers
let grass = foliage.Grass.new(frame, turf, foliage.GrassDesc {})

// Each frame, after Frame.begin:
forest.sync(mut scatter); turf.upload(frame); grass.upload(frame, land, [ball])   // ball: xyz, radius
forest.compute(frame, mut c); grass.compute(frame, turf, mut c)
forest.cast(mut c, k); grass.cast(turf, mut c, k)                // in shadow pass k
forest.draw(mut c); grass.draw(turf, mut c); turf.draw(mut c)   // in the opaque pass, ground last

scatter.trunks(x, z, 3.0)    // capsules for physics, each with its plant's id
scatter.remove(id); scatter.erase(x, z, 5.0); scatter.paint(land, 0, x, z, 5.0, 0.8); scatter.add(0, pos, yaw, 1.0)
turf.repaint(x, z, 14.0) { x, z => (1.0, scatter.cover_at(x, z), 0.0, 1.0) }   // ground and grass follow such a change
```

Shaped plants of your own: fill `Plant.lods` and `textures` and hand them to `Forest.of_plants(frame, plants, desc)`. `grow_in(recipe, .Some(bark))` grows
a recipe in a bark you painted, and `blank()` gives pictures for a part without triangles.
`forest.refine(detail, shade)` changes the detail while the game runs, as `grass.share` does for blades. `forest.push([ball])` (xyz, radius; at most 8) presses stems and leaves aside where somebody walks, `forest.open_view(eye,
to, radius)` leaves out what hides a figure from the camera, and `Recipe.gloss` 0..1 makes leaves waxy or wet.

Presets: oak, birch, pine, spruce, palm, willow, cherry, dead_tree, bush, fern, reeds, flowers. `WIND` (`fw_*`) and
`TURF` (`turf_*`) are WGSL other packages may use, so cloth or water can feel the same gusts.
Pictures: `games/foliage_demo`, `SCENE=meadow|forest|edge|aerial|nursery`; `FINE=1` with the forest or the meadow is the film version.

For slow films in 4K, not for play: `ForestDesc.picture: 2048` paints larger leaves and bark, gives bark real depth and
grows round trunks with roots; `TurfDesc.floor: 4096` turns the ground into leaves, path and moss that the eye's ray is
followed into; `GrassDesc.fine` gives blades and petals shapes of their own and shadows. `fallen_leaf` and `bark_pictures` make pictures for things lying about. All are off by default.

## Numbers

M4 Max, 1920x1080, release: GPU ms, the fastest tenth of about 120 frames, before and after the work on speed. Other
programs still used the GPU now and then, which moves single numbers by up to a third.

| | edge, on terrain | meadow, 162k plants | forest, 161k | aerial, 1.14M | nursery |
|---|---|---|---|---|---|
| whole opaque pass (timer 1) | 5.8 -> 3.2 | 6.9 -> 2.0 | 8.7 -> 3.5 | 10.7 -> 3.6 | 3.1 -> 2.0 |
| four shadow passes, as an average frame pays them | 2.5 -> 0.3 | 2.8 -> 0.4 | 4.7 -> 3.5 | 3.0 -> 0.4 | 0.1 |
| cull (`TIMER_FOREST`) / grass growth (`TIMER_GRASS`) | 0.15 / 0.19 | 0.19 / 0.17 | 0.12 / 0.15 | 0.16 / - | 0.08 / 0.16 |

Shadow passes overlap on Apple chips, so their sum overstates: drawn one at a time, those of the forest take about 1.9 ms.
Earlier in the work, on a busy plain M4, the opaque pass of the edge went from about 24 ms to 8.3.

How it gets there: leaves and impostors are drawn twice, first only their outline, then light where they are in front.
Impostors go from near to far, and whatever last frame's depth hides is not drawn (off while `Post.ao` is 0, so also in
`Post.STILL`). Grass is lit at its vertices and thins out with distance while blades widen. Beyond 30 m a leaf reads the
sun's shadow map once or twice instead of 16 times or more. Trees whose shadow cannot reach the picture cast none.

Scattering takes 72 ms of CPU for 162k plants and 435 ms for 1.14M; growing and baking 7 species 0.2 s; the ground mask
0.3 s. Blades use 20 MB of GPU memory.

## Limits

- 32 species; 15 rules (the sixteenth id range is for `add`); 8 grasses, 8 flowers, 32 movers.
- Grass shadows come from every fourth blade, in the first shadow cascade only. Bushes under 3 m cast only nearby.
- Trodden grass rises again over `GrassDesc.recover` seconds, remembered for 32 m around the camera.
- The `Turf` mask changes only where `repaint` is called.
- Past the edge of the land its mirror image goes on to the horizon (`TurfDesc.horizon`), flattening out, without plants.
- What stands behind something that vanished from one frame to the next shows up one frame late.
- `sync` appends; a scene that keeps adding more than `ForestDesc.spare` plants pays for a full upload now and then.
- `TurfDesc.floor` repeats every 3 m, takes 0.5 GB, and at very shallow angles smears the sides of steep leaves. Grass still
  takes its colour from the plain ground.
- `ForestDesc.shade` lowers the detail of shadows alone. In rally's wood 0.4 took the frame from 25.6 to 23.1 ms (M4, 1080p) without a visible change.
- Impostors are 128 px a view: up close (`ForestDesc.detail` under 0.5) they look soft.
- Trunks are capsules without branches. No seasons, growth over time, or breaking.

## Papers

Weber and Penn 1995 (branching); Vogel 1979 (golden angle); Worley 1996 (clumps, bark); Wei 2008 (parallel blue
noise); Morton 1966 (chunk order); Cook et al. 2007 (stochastic thinning); Engelhardt and Dachsbacher 2008 (octahedral
impostors); Mikkelsen 2010 (normal maps without tangents); Greene et al. 1993 (hiding by a depth pyramid).
