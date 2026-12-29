import { web } from '../suite.mjs'
/// No pass of a game with plants repeats the draws that can hang an iPhone: counted in the page of two starters.
export default { run: ['node', 'tools/test/indirect.mjs'], of: ['engine/foliage', 'engine/vgeo', 'engine/vfx', 'engine/fluid', 'engine/rhi', 'starter', 'start_race', 'tools/test/indirect.mjs'], reads: [...web, '*.blood', 'tools/test/indirect.mjs'], guess: 90, card: true }
