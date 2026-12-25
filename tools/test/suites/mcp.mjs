import { bones, node, played } from '../suite.mjs'
export default { run: node('mcp'), of: [...played, 'games/starter', 'tools/bones', 'tools/browser.mjs', 'tools/build-web.sh'], reads: [...bones, 'agent_demo', 'starter'], guess: 45, card: true }
