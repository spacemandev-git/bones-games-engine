import { node, played, whole } from '../suite.mjs'
export default { run: node('mcp'), of: [...played, 'games/starter', 'tools/bones', 'tools/browser.mjs', 'tools/build-web.sh'], reads: whole, guess: 45, card: true }
