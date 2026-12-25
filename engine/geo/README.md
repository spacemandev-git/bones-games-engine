# geo

The shapes that packages hand to each other: meshes, materials, skeletons, clips, ground and hits. Plain data without a graphics card, so a generator, a file reader and the physics can share a model without knowing each other.

```blood
pub fn a_hill_with_a_roof() -> geo.Model {
    let land = geo.Heights.from_fn(65, 1.0) { x, z => (x * 0.1).sin() * 2.0 + z * 0.05 }     // 64 m a side, a sample each metre
    let hill = land.mesh()
    let roof = geo.Mesh { name: "roof" }
    let up = math.Vec3.new(0.0, 1.0, 0.0)
    let y = land.height(8.0, 8.0) + 3.0
    let a = roof.add(math.Vec3.new(6.0, y, 6.0), up, 0.0, 0.0)                               // place, normal, texture u and v
    let b = roof.add(math.Vec3.new(6.0, y, 10.0), up, 0.0, 1.0)
    let c = roof.add(math.Vec3.new(10.0, y, 6.0), up, 1.0, 0.0)
    roof.tri(a, b, c)
    roof.material = 1
    assert roof.problem() == ""                                                               // or what is wrong, in words
    geo.Model { meshes: [hill, roof], materials: [geo.Material {}, geo.Material { rough: 0.3, metal: 1.0 }] }
}
```

- **`Model`**: meshes, materials, textures, a tree of `Node`s, skeletons and clips. [`gltf`](../gltf/README.md) reads and writes it, [`model`](../model/README.md) makes it from text, `gfx.Batch` draws it.
- **`Mesh`**: flat arrays. `box`, `sphere`, `add`, `tri`, `bounds`, `smooth_normals`, `problem`; `morphs` for faces and other shapes to blend; `firm: true` keeps the thickness of skinned limbs where they bend and twist, and `loose` lets single vertices of it off (0..1), for hollows such as an armpit. `pieces` tells which triangles came from which part of a model, and which part keeps its shape in coarser levels.
- **`Material`**: colour, `rough`, `metal`, `clearcoat`, `sheen`, `translucency` (leaves, skin), `strands` (hair), `transmission` (glass), light of its own, textures.
- **`Heights`**: a square map of the ground. `height`, `normal`, `kind` (grass, sand, ice, …), `ray`. `terrain` makes it; plants, houses, physics, paths and effects stand on it.
- **`heaps`**: sorts places, copies or the triangles of a mesh (`Mesh.heaps`) into heaps of neighbours with a ball around each, so that a view can leave out those it does not see. `gfx.Batch` does it with every large mesh by itself; a painter with a pipeline of its own asks `gfx.View.rows` which heaps to draw.
- **`Hit`**: what a ray met: `t`, `pos`, `nrm`, `id`, `ground`. Every package that can be asked answers with this.
- **`a.mix(b, t)`**: the way from `a` to `b`, for `f32` and `math.Vec2`, `Vec3`, `Vec4`, in every package that names `geo` among its `deps`: `eye = eye.mix(goal, 0.2)`. `lerp` of Blood 0.0.23 does the same with more care for infinite numbers and takes many times as long.
- **`from_srgb`, `to_srgb`**: the colours of materials are linear light. Turn a hex code round first.

## Limits
- `Heights` is one height for each place: no caves and no overhangs. Outside the map it answers with the edge.
- Metres, y up, counter-clockwise triangles; models face -z.
- `Mesh.problem` finds broken arrays, not ugly shapes.
