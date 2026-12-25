import { node, whole } from '../suite.mjs'
// One collection of a small game takes another art style, and no other file of it may change by a byte.
export default { run: node('style'), of: ['tools/agent', 'games/style_tool', 'games/sprite_tool', 'games/studio', 'games/model_demo', 'library/styles'], reads: whole, guess: 40 }
