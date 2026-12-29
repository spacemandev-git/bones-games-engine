import { readdirSync } from 'node:fs'
import { bones, node, played } from '../suite.mjs'
const games = readdirSync(new URL('../../../games/', import.meta.url)).filter(g => g.startsWith('show_'))
/// Every place of the example games, for a third of a second and without a graphics card.
export default { run: node('places'), of: [...played, ...games, ...games.map(g => `games/${g}/`)], reads: [...bones, 'games/show_'], guess: 60 }
