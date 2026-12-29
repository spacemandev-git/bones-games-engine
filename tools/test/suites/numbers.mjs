import { bones } from '../suite.mjs'
/// What two starters cost against what they cost before, on a kind of machine that has numbers. It measures, so nothing runs beside it.
export default { run: ['node', 'tools/test/numbers.mjs'], of: ['engine/', 'start_third', 'start_tiles', 'tools/test/numbers', 'tools/agent/measure.mjs', 'tools/quiet.mjs'], reads: [...bones, 'start_third', 'start_tiles'], guess: 120, card: true, alone: true }
