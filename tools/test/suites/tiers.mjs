import { bones } from '../suite.mjs'
/// The same input, the same game, whatever the quality.
const run = ['node', 'tools/test/tiers.mjs'], GAMES = ['show_isle', 'show_worlds', 'start_third', 'start_race', 'start_boat', 'start_tiles']
export default { run, of: ['engine/app', 'engine/input', 'engine/kit', 'engine/agent', ...GAMES, 'tools/test/tiers.mjs'], games: l => (l = l.filter(g => GAMES.includes(g))).length && [...run, ...l], reads: bones, guess: 60, card: true }
