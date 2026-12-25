# vgeo

Draws meshes of millions of triangles at the detail the screen can show, from a fixed amount of GPU memory. Also a mesh simplifier, and impostors for the far field.

```blood
let v = vgeo.Vgeo.new(f, vgeo.Desc { pixels: 1.0, pages: 1024 })      // f: gfx.Frame; 1024 pages = 128 MB
let rock = v.add(vgeo.build(model))                                    // or vgeo.Asset.load(bytes)?, from asset.save()
let id = v.place(rock, vgeo.Place { pos, rot, scale: 2.0, tint })      // also move_to, remove, v.drop(rock); `stretch` scales the axes

f.begin(..)
v.upload(f)                        // streams pages, reads v.stats
v.compute(f, mut c)                // outside passes, before the shadow passes
for k in f.shadows() { f.begin_shadow(mut c, k); v.cast(mut c, k); c.end() }
v.light(f, mut c)                  // optional: the sun's shadow once per pixel, so `draw` costs a third less
f.begin_opaque(mut c); v.draw(mut c); c.end()

let tree = vgeo.Impostor.bake(f, model, vgeo.ImpostorDesc { tile: 256, from: 40.0, to: 50.0 })
tree.set(copies)                   // [Copy { pos, yaw, scale, tint }]; then tree.cast(mut c), tree.draw(mut c)
tree.draw_from(mut c, tree.bind(buffer), args, 0)                      // copies and count written by your own compute pass

let small = vgeo.simplify(mesh, 500)                                   // .mesh, .error in metres
let chain = vgeo.lods(mesh, 4, 0.25)                                   // 4 levels, a quarter of the triangles each
```

`v.look = .Clusters` or `.Levels` shows the structure; `v.frozen` keeps the selection while you fly around it.
`v.dress(f, wgsl, layout, group)` puts a surface shader of your own on the triangles, with textures in group 2: [`show_ruins`](https://github.com/spacemandev-git/bones-games-engine/tree/v0.4.0/games/show_ruins) of v0.4.0 adds chisel marks and moss with it.

**How.** `build` cuts a mesh into clusters of 128 triangles, joins about 16 neighbours, halves them with their outer edge locked, and repeats. Errors and bounds only grow towards the root, so clusters choose alone and still agree on every edge. Compute walks the hierarchy for the camera and four cascades at once, culls by frustum, normal cone (not for stretched copies) and last frame's depth, looks again at what was hidden, and writes an index buffer for one indirect draw per view. A page loads after the coarser pages it needs and leaves before them. The same mesh gives the same bytes on any number of threads.

**Numbers.** 1920x1080, 4x MSAA, 46.7 billion source triangles in 29,998 instances, 1 pixel of accepted error: 1.26 M triangles drawn for the camera, 2.14 M for shadows, 418 of 3146 pages. Apple M4 Max, least of several runs with other programs on the machine; a plain M4 needs three to four times as much:

| | Cull + depth + cull again | `light` | Opaque pass, 4,280 pines included |
|---|---|---|---|
| with `light` | 0.65 + 0.24 + 0.21 ms | 0.26 ms | 1.5 ms |
| without | the same | none | 2.3 ms |

At 2 pixels of error 0.55 M triangles and 300 pages are enough. CPU: 0.6 ms a frame for the whole demo. Building 0.94 M triangles: 0.4 to 0.6 s on 10 threads. Files: 14 to 18 bytes per source triangle, all levels included.
No cracks: from inside a closed shell, 60 random jumps with 12 of 85 pages loaded leave no pixel uncovered. No pops: along a flight, 1 pixel of error differs from full detail by 0.07/255 on average and 3.7/255 in the worst 8x8 block (`games/vgeo_test`).

**Limits.** Without WebGPU the processor chooses the clusters: one list for camera and shadow, 160,000 triangles at most. One camera: a `Vgeo` streams and culls for the frame's own view, is left out of further views and split screens, and says so once in the log. Colour textures are baked into vertices; no textures at run time. A page has no room for texture coordinates. Opaque only: no skinning, cut-outs or glass. Positions lie on a 65,536-step grid across each mesh. At most 1023 materials per mesh. Packed pages stay in main memory until `drop`, which rebuilds the shared tables like `add`. Loose leaves simplify badly: use impostors. So do heaps of small separate pieces, such as roof tiles: a village keeps two fifths of its triangles at any distance. Impostors write the depth of a flat card and take one roughness. GPU memory at the defaults: 128 MB of pages, 96 MB of indices, 6 MB of queues. In the browser `build` runs on one thread: load saved files there.

**Read.** Garland and Heckbert 1997 (quadric error). Cignoni et al. 2005 and Ponchio 2008 (cluster hierarchies without cracks). Karis, Stubbe and Wihlidal 2021 (screen-error cuts, two-phase culling). Greene et al. 1993 (depth pyramid). Mara and McGuire 2013 (bounds of a projected sphere). Skilling 2004 (Hilbert order). Badoiu and Clarkson 2003 (enclosing balls). Meyer et al. 2010 (octahedral normals). Brucks 2018 (octahedral impostors).
