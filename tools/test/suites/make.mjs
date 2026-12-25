import { node, played, whole } from '../suite.mjs'
export default { run: node('make'), of: [...played, 'games/studio'], reads: whole, guess: 40, card: true }
