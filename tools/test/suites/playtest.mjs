import { bones, node, played } from '../suite.mjs'
export default { run: node('playtest'), of: played, reads: [...bones, 'agent_demo'], guess: 150, card: true }
