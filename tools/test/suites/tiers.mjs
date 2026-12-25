import { bones } from '../suite.mjs'
/// The same input, the same game, whatever the quality.
export default { run: ['node', 'tools/test/tiers.mjs'], of: ['engine/app', 'engine/input', 'engine/kit', 'engine/agent', 'show_isle', 'show_worlds', 'start_third', 'start_race', 'start_boat', 'start_tiles', 'tools/test/tiers.mjs'], reads: bones, guess: 60, card: true }
