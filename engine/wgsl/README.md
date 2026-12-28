# wgsl: WGSL to GLSL ES 3.00

Turns one entry point of a WGSL text, and all it calls, into GLSL for WebGL2. Browsers without WebGPU load it as `wgsl.wasm` (`games/wgsl_lab`); see
[rhi](../rhi/README.md#browsers-without-webgpu). No game needs to call it.

```blood
let t = wgsl.translate(text, "fs")?        // else wgsl.Refused { line, text }: "line 6: `countOneBits` is not translated"
t.glsl                                     // the whole shader
t.binds                                    // what to bind: "uniform 0 2 B_screen", "data 0 0 b_items", "texture 0 4 0 1 t_lit_smooth_", "input 2 i", "first"
```

- It reads types as WGSL does and refuses what it does not know, by line. It never guesses: a wrong type is an error here, not a wrong picture there.
- Read-only storage buffers become textures of 2048 texels a row, four 32-bit numbers each; every field is read at the place WGSL gives it.
- A texture and the sampler it is read with become one name. Names get prefixes, so words that GLSL keeps for itself (`half`, `sample`, `input`) do no harm.
- Pictures keep their first row on top: the vertex stage turns y over, and depth from 0..1 to -1..1.
- A compute shader becomes a fragment shader when each invocation writes only the texel of its own `global_invocation_id` with `textureStore`. It then has `paint GROUP BINDING N` lines,
  one for each target, `work X Y Z`, the size of its workgroup, and the uniform `u_z`, the layer. Where every layer of a texel is painted or none, whatever `id.z` is (`layers.blood` follows what
  depends on it), it also has a line `layers N`: with `#define LAYERS` as its second line the text paints up to N layers in one draw, as many as the uniform `u_n` says.
- What a constant switches off is left out, with the textures only it reads. `const WEBGL2 = false;` is read as true.
- More lines of `binds`: `size GROUP BINDING NAME` and `levels GROUP BINDING NAME`, uniforms with what `textureDimensions` of a target and `textureNumLevels` say; `wide GROUP BINDING NAME`, the size of a texture that is read (`textureSize` lies in Chrome on Windows for a view that starts at a smaller level);
  `length GROUP BINDING BEFORE STRIDE NAME`, one with what `arrayLength` says.
- `ptr<function, T>` as a parameter becomes `inout`; hand over `&name`, `&(*p).field` or a pointer you were given.
- **Not translated**: other compute shaders, storage that is written, atomics, other pointers except to uniforms and read-only storage, `continuing`, `break if`, `<<=`, bit counting, texture gathers
  and offsets, storage and multisampled cube textures, textures handed to a function, structs with `@align` or `@size`. A multisampled texture is read as if it had one sample.
- **Refused for their size**: more than 300 values, calls and types in each other, arrays above 65,536 elements read in one piece, structs above 1 GB, and what
  becomes longer than 64 million letters on the way. So a shader ends in an answer, not in a trap or a page that stands still. Even so, never make shaders from text that came from a player, a graft or a room.

`tools/blood test engine/wgsl` has the rules one by one; `games/fuzz` breaks the shaders of `sprite`, `ui`, `gfx` and `sky` and feeds them back (100,000 times without a trap).
A shader of `ui` takes about 2 ms.
