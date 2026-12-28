### Changed
- `wgsl.wasm`, which only browsers without WebGPU fetch, moves the particles too. It belongs to the same build as `webgl.js` and `host.js`: upload all files of a build together. Where an older one is still kept, the page asks for it anew; if it stays old, the game plays without particles and the console says why.

### Added
- **Effects in browsers without WebGPU**: fire, smoke, explosions, sparks, trails, debris, marks on the ground, lightning, slashes and shock waves show there as with WebGPU, all presets and those of the library, by day and by night and in the drawn styles. The processor moves the particles, the same shaders draw them. A game changes nothing for it. Before, such players saw games without most particles.
- `?gpu=webgl2` in the address, or `BONES_GPU=webgl2` natively, shows it on any machine. `notes/next/effects/web` has pictures of both ways and says how to measure the cost.

### Fixed
- Without WebGPU on NVIDIA cards, a shader that names textures of several kinds but gets nothing from them drew nothing at all, without an error.

### Known limits
- Without WebGPU at most 12288 particles are in the air for all effects together, and an effect gets at most half of what is left when it starts. Heavy `rain` and `snow` are thinner there. The console says once that effects have fewer.
- Without WebGPU `collide scene` meets only the ground that the game has given (`set_ground`, `set_floor`), not walls and things.
- Without WebGPU effects are made ready one thing a picture, from a second and a half after a game has said that it may play some. One that is played before that may show late.
