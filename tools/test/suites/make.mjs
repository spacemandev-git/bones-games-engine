import { bones, node, played } from '../suite.mjs'
export default { run: node('make'), of: [...played, 'games/studio'], reads: [...bones, 'studio'], guess: 40, card: true }
