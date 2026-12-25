import { bones, node, played } from '../suite.mjs'
export default { run: node('library'), of: [...played, 'library/', 'games/studio'], reads: [...bones, 'studio'], guess: 40, card: true }
