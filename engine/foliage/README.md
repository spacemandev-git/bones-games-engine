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

Presets: oak, birch, pine, spruce, palm, willow, cherry, dead_tree, bush, fern, reeds, flowers, maple, acacia, baobab, cypress,
kapok, banana, bamboo, cactus, agave, tussock, heather, mushroom. `recipe.in_season(.Autumn)` colours the leaves, `.Winter` drops them and
lays snow (`snow: 0` for none), `.Spring` brings blossom; `aged(0..2)` makes a sapling or an ancient tree, `sibling(i)` another of the kind.

**From a sentence.** The words that made a land with `terrain.Recipe.describe` also choose its plants:

```blood
let wild = foliage.Wild.describe("autumn forest with a waterfall", foliage.Site { size: m.recipe.size, sea: m.water.sea, snow: m.recipe.snow_line() })
wild.water(m.heights, m.damp())                                 // reeds on the banks, no tree in a lake or on a road
let scatter = foliage.Scatter.new(wild.plan.clone(), m.heights) // change wild.recipes and wild.plan.rules first if you like
let turf = foliage.Turf.new(frame, m.heights, wild.turf) { x, z => wild.grows(m.heights, scatter, x, z) }   // and wild.grass
```

By hand the same is `Planting.damp` with `Rule.damp_min`, `damp_max`, `fade` (metres over which a rule thins out towards its height limits)
and `only` (circles it keeps to).

**Climbing and felling.** Plain data for any physics:

```blood
let bones = [r.bones(0.1) for r in recipes]                     // trunk and thick boughs of each species
scatter.boughs(bones, x, z, 3.0)                                // the same as capsules in the world, with plant ids
let f = plant.fell(0.7, 0.05)                                   // f.stump and f.log are models, f.stays and f.falls the pieces to collide with
```

Both halves keep the plant's origin: `scatter.remove(id)`, draw them with the plant's matrix, make a body of `f.falls` and give it a turn about the
foot. With `phys`, set `rolling: 0.0` on that body. [`foliage_demo/chop.blood`](https://github.com/spacemandev-git/bones-games-engine/tree/v0.4.0/games/foliage_demo/chop.blood) of v0.4.0 does all of it.

`WIND` (`fw_*`) and
`TURF` (`turf_*`) are WGSL other packages may use, so cloth or water can feel the same gusts.
Pictures: `tools/bones terrain look "autumn forest with a waterfall"`.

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

The scenario `foliage` of `games/same`, before and after the work on 0.5: 330 → 293 ms (as wasm on one thread, NVIDIA GB10 (20 arm64 cores, Linux, shared with other work), Node 24, median of five). In a browser with threads
`Turf.from_mask` with `mask_row` shares the asking for what grows where; `Turf.new` stays on one.

Plants from a sentence (`terrain_demo`, 1920x1080, a plain M4 that other programs shared, least of 120 frames, with and without plants in turn, twice):

| | alpine, 148k plants | karst jungle, 623k | savanna, 167k | autumn wood, 303k |
|---|---|---|---|---|
| opaque pass, land alone -> with plants and grass | 5.5 -> 10.9 ms | 3.7 -> 5.8 | 5.4 -> 7.0 | 5.1 -> 5.4 |
| scatter / grow and bake, once | 0.33 / 0.19 s | 0.33 / 0.26 | 0.19 / 0.16 | 0.43 / 0.25 |

Growing and cutting an oak takes about 55 ms of CPU: do it once for a species, before it is needed.

## Limits

- Without WebGPU trees and bushes are chosen by the processor, one list for the camera and all shadows, and grass is left out: the ground keeps its colour.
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
- `trunks` are capsules without branches; `boughs` has them. Seasons and ages are recipes, not growth over time: a change means a new `Forest`.
- A felled tree is an ordinary model: it does not sway, and its leaves look a little duller than those of the `Forest`.
- `Wild` plants ferns, flowers and mushrooms only within `Site.reach` of one place.

## Papers

Weber and Penn 1995 (branching); Vogel 1979 (golden angle); Worley 1996 (clumps, bark); Wei 2008 (parallel blue
noise); Morton 1966 (chunk order); Cook et al. 2007 (stochastic thinning); Engelhardt and Dachsbacher 2008 (octahedral
impostors); Mikkelsen 2010 (normal maps without tangents); Greene et al. 1993 (hiding by a depth pyramid).
