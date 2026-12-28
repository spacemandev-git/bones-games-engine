# motes: particles without compute shaders

Moves the particles of [vfx](../vfx/README.md) on the processor where the device has no compute shaders, as in browsers without WebGPU: births, motion, hits, order and the smoke's own shade.
No game calls it, and a game carries none of it: such browsers fetch it with `wgsl.wasm` ([rhi](../rhi/README.md#browsers-without-webgpu)). Natively `vfx` asks it straight, for its tests.

- It works out what the compute shaders of `vfx` do, record for record. Whoever changes one of the two changes the other; `games/vfx_test` compares them.
- `orders.blood` reads the words that `vfx` sends (`rhi.aside`) and answers with particles in the layout that the drawing shaders read.
- What effects do without there: [Limits of vfx](../vfx/README.md#limits).
