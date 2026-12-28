import { web } from '../suite.mjs'
/// A game over WebGL2 on a card with room for 32 bytes a texel in one pass, beside WebGPU: without what `ROOM` in webgl.js finds out, all but the sky is black there. The share is what the two ways differ by on any card.
export default { run: ['sh', '-c', 'tools/build-web.sh start_side && node tools/test/webgl.mjs start_side 40 --room=32 --share=0.02'], of: ['engine/rhi/web', 'tools/test/webgl.mjs'], reads: [...web, 'engine/', 'games/start_side', 'tools/test/suites/webgl-room.mjs'], guess: 90, card: true, extra: true }
