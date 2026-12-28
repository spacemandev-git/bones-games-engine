# Fine detail, step 2a: relief as it was baked

A relief map says how the surface leans against the tangents of the mesh it was baked for. Bones made its own from the picture on the screen, so slopes were turned a little everywhere and seams showed.

## What others build on
- `geo.Material.baked`: this relief was baked for this mesh, against MikkTSpace tangents, green up. All readers in `gltf` say so of every normal map; `model.atlas` says so of what it bakes. Who bakes a map says it too.
- `geo.Mesh.tangents()`: four numbers a vertex. The same triangles, coordinates and normals must be used for baking and for showing: change none of them after the bake.
- `geo.Mesh.split_mirrored()`: vertices of their own for both sides of a mirrored seam. Call it **before** baking.
- `geo.Image.green_down()`: whether a map is DirectX's way round.
- Nothing is stored. On the card the tangent is an angle in the last five bits of both texture coordinates, `engine/gfx/lean.blood`.
- It is only in builds that hold models of other programs (`held.models()`). A game that makes `baked` maps itself and names no model file would not see them in a browser: say so when you need it, then `lean.blood` gets a second key.
- Not for hair, painted styles, reflections by rays, and `vgeo`.

## What was measured
| | |
| --- | --- |
| A soft cube with a baked relief against the true cube, on the card: standing, on joints, stretched, in a mirror | under 1.2 of 255; without tangents at least three times that |
| The same in Chromium, WebGPU and WebGL2 | 0.09 of 255 both |
| Models of other makers beside three.js 0.188, same file, same sun and sky, near by | under 2 of 255; without tangents never nearer |
| Stripes that a lamp threw on a face whose corners lean away from it | 5.2 of 255 before, 0.8 now |
| Two games that name no model file | 579 bytes more, 0.3 KB compressed |
| A hundred models made during play | 23.7 s against 23.9 s before: the same |

Three.js was given no shadows and ours an empty shadow map, so that only surfaces are compared. A thing many kilometres long can lose a part at its own size; at a hundredth of it nothing is missing.

## What looks different in old games
Green said down in our own patterns and up in everything else, so on them light seemed to come from below. Above as it was, below as it is; the sun stands above, to the right.

![brick, planks, cloth, roof tiles, scales, leather](pictures/relief-own-patterns.jpg)
