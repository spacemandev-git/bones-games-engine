### Faster
- `cover` of a scene and `Kit.grows` send only the places where something grows. Of the triangles of a meadow 87 to 98 % were places that the shader threw away; the picture is the same bit for bit. On the lowest tier `start_third` sends 6,900 for its meadow where it sent 74,800, with and without WebGPU.
- `start_world`: a rope that is farther away than a few steps is a plain tube of 12 triangles in place of 288.
